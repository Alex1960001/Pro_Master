import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import formatApiError from "./formatApiError";
import "./AssistantPanel.css";

const SILENCE_MS = 900;
const MAX_PHRASE_MS = 30_000;
const USE_REALTIME_TRANSCRIPTION = true;
const SPEECH_THRESHOLD = 0.025;
const LISTEN_RESTART_MS = 350;
const PLAYBACK_GAIN = 0.55;

const VOICE_DECISIONS = {
  ru: {
    confirm: "подтверждаю",
    reject: "отклоняю",
    prompt: "Скажите «подтверждаю» или «отклоняю».",
    expired: "Срок подтверждения истёк. Повторите исходную команду.",
  },
  uk: {
    confirm: "підтверджую",
    reject: "відхиляю",
    prompt: "Скажіть «підтверджую» або «відхиляю».",
    expired: "Термін підтвердження минув. Повторіть початкову команду.",
  },
  cs: {
    confirm: "potvrzuji",
    reject: "zamítám",
    prompt: "Řekněte „potvrzuji“ nebo „zamítám“.",
    expired: "Platnost potvrzení vypršela. Zopakujte původní příkaz.",
  },
  en: {
    confirm: "confirm",
    reject: "reject",
    prompt: 'Say "confirm" or "reject".',
    expired: "The confirmation expired. Repeat the original request.",
  },
};

function normalizeVoiceCommand(text, language) {
  return text
    .normalize("NFC")
    .trim()
    .toLocaleLowerCase(language)
    .replace(/[.!?…]+$/u, "")
    .trim();
}

function speechWords(text, language) {
  return (
    text
      .normalize("NFC")
      .toLocaleLowerCase(language)
      .match(/[\p{L}\p{N}]+/gu) ?? []
  );
}

function looksLikePlaybackEcho(transcript, spokenText, language) {
  if (!spokenText) return false;

  const words = speechWords(transcript, language);

  // Короткие перебивания вроде «нет» и «подожди» не отбрасываем.
  if (words.length < 4) return false;

  const source = ` ${speechWords(spokenText, language).join(" ")} `;
  return source.includes(` ${words.join(" ")} `);
}

function formatAppointmentTime(value, language) {
  if (typeof value !== "string") return "";

  // Сервер передаёт локальное время кабинета.
  const wallTime = value.replace(/(?:Z|[+-]\d{2}:\d{2})$/i, "");
  const date = new Date(`${wallTime}Z`);

  if (!Number.isFinite(date.getTime())) return value;

  return date.toLocaleString(language, {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "UTC",
  });
}

function formatPreviewServices(services) {
  if (!Array.isArray(services)) return "";

  return services
    .filter((service) => typeof service === "string" && service.trim())
    .map((service) => service.trim())
    .join(", ");
}

function isPendingAction(action) {
  return (
    action?.status === "pending" && Date.parse(action.expires_at) > Date.now()
  );
}

function getPlanErrorCode(status, data) {
  if (status !== 403) return null;

  const code = data?.code ?? data?.detail?.code;

  return code === "assistant_plan_required" || code === "pro_plan_required"
    ? code
    : null;
}

export default function AssistantPanel({
  token,
  onSessionExpired,
  onAppointmentsChanged,
  isOpen = true,
  plansHref,
}) {
  const { t, i18n } = useTranslation();

  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);
  const [error, setError] = useState("");
  const [voiceEnabled, setVoiceEnabled] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [phase, setPhase] = useState("off");
  const [sending, setSending] = useState(false);
  const [voiceProposal, setVoiceProposal] = useState(null);

  const engineRef = useRef(null);
  const bottomRef = useRef(null);
  const soundRef = useRef(true);
  const messagesRef = useRef([]);
  messagesRef.current = messages;

  const callbacksRef = useRef({ t, onSessionExpired, onAppointmentsChanged });
  callbacksRef.current = { t, onSessionExpired, onAppointmentsChanged };

  const language = (i18n.language || i18n.resolvedLanguage || "ru")
    .toLowerCase()
    .split(/[-_]/)[0];

  const transcriptionLanguage = Object.hasOwn(VOICE_DECISIONS, language)
    ? language
    : "ru";

  const canSpeak =
    typeof window !== "undefined" &&
    Boolean(window.AudioContext || window.webkitAudioContext);

  const canRecord =
    canSpeak &&
    Boolean(navigator.mediaDevices?.getUserMedia) &&
    (USE_REALTIME_TRANSCRIPTION
      ? "RTCPeerConnection" in window
      : "MediaRecorder" in window);

  function tr(key, defaultValue) {
    return t(`assistant.${key}`, { defaultValue });
  }

  useEffect(() => {
    let disposed = false;
    let enabled = false;
    let busy = false;
    let pendingVoiceAction = null;
    let queuedVoiceDecision = null;
    let generation = 0;

    let stream = null;
    let audioContext = null;
    let source = null;
    let analyser = null;
    let recorder = null;

    let monitor = null;
    let restartTimer = null;
    let requestController = null;
    let speechFinish = null;
    let realtimePeer = null;
    let realtimeChannel = null;
    let realtimeController = null;
    let realtimeTimer = null;
    let realtimeListening = false;
    let realtimeItemId = null;
    let bargeInArmed = false;
    let activeSpokenText = "";
    let interruptedSpokenText = "";

    const commands = VOICE_DECISIONS[transcriptionLanguage];
    const translate = (key, defaultValue) =>
      callbacksRef.current.t(`assistant.${key}`, { defaultValue });

    const isCurrent = (id) => !disposed && id === generation;

    function setTracksEnabled(value) {
      stream?.getAudioTracks().forEach((track) => {
        track.enabled = value;
      });
    }

    function stopRecorder() {
      clearInterval(monitor);
      monitor = null;

      const current = recorder;
      recorder = null;
      if (!current) return;

      current.ondataavailable = null;
      current.onstop = null;
      current.onerror = null;

      if (current.state !== "inactive") {
        try {
          current.stop();
        } catch {
          // Запись уже могла завершиться.
        }
      }
    }

    function releaseAudio() {
      stopRecorder();

      stream?.getTracks().forEach((track) => track.stop());
      stream = null;

      source?.disconnect();
      source = null;
      analyser = null;

      const context = audioContext;
      audioContext = null;

      if (context && context.state !== "closed") {
        void context.close().catch(() => {});
      }
    }

    function clearVoiceProposal() {
      pendingVoiceAction = null;
      setVoiceProposal(null);
    }

    function stop(updateState = true) {
      enabled = false;
      busy = false;
      pendingVoiceAction = null;
      queuedVoiceDecision = null;
      generation += 1;

      clearTimeout(realtimeTimer);
      realtimeTimer = null;
      realtimeController?.abort();
      realtimeController = null;
      realtimeListening = false;
      realtimeItemId = null;

      if (realtimeChannel) {
        realtimeChannel.onopen = null;
        realtimeChannel.onmessage = null;
        realtimeChannel.onclose = null;
        realtimeChannel.close();
        realtimeChannel = null;
      }

      realtimePeer?.close();
      realtimePeer = null;

      clearTimeout(restartTimer);
      restartTimer = null;

      requestController?.abort();
      requestController = null;

      speechFinish?.();
      bargeInArmed = false;
      activeSpokenText = "";
      interruptedSpokenText = "";

      releaseAudio();

      if (updateState && !disposed) {
        setVoiceProposal(null);
        setVoiceEnabled(false);
        setPhase("off");
        setSending(false);
      }
    }

    function reportError(err, fallback) {
      setError(
        err?.planCode ? { planCode: err.planCode } : err?.message || fallback,
      );
    }

    function fail(err) {
      stop();

      if (!disposed) {
        reportError(
          err,
          translate("voiceFailed", "Голосовой режим остановлен."),
        );
      }
    }

    function restartListening(id, delay = LISTEN_RESTART_MS) {
      if (!isCurrent(id) || !enabled) return;

      clearTimeout(restartTimer);
      restartTimer = setTimeout(
        () => {
          restartTimer = null;
          if (!isCurrent(id) || !enabled) return;

          const choice = queuedVoiceDecision;
          if (choice) {
            queuedVoiceDecision = null;
            void resolveAction(choice.actionId, choice.decision, true);
            return;
          }

          listen(id);
        },
        queuedVoiceDecision ? 0 : delay,
      );
    }

    async function requestJson(url, options, id) {
      const controller = new AbortController();
      requestController = controller;
      const timeout = setTimeout(() => controller.abort(), 90_000);

      try {
        const response = await fetch(url, {
          ...options,
          signal: controller.signal,
        });

        if (!isCurrent(id)) return null;

        if (response.status === 401) {
          stop();
          callbacksRef.current.onSessionExpired?.();
          return null;
        }

        const raw = await response.text();
        if (!isCurrent(id)) return null;

        if (response.status === 429) {
          throw new Error(
            translate(
              "voiceRateLimit",
              "Слишком много запросов. Подождите минуту и попробуйте снова.",
            ),
          );
        }

        let data = null;

        if (raw) {
          try {
            data = JSON.parse(raw);
          } catch {
            throw new Error(
              translate("invalidResponse", "Сервер вернул некорректный ответ."),
            );
          }
        }

        if (!response.ok) {
          const planCode = getPlanErrorCode(response.status, data);
          if (planCode) {
            const err = new Error(planCode);
            err.planCode = planCode;
            throw err;
          }

          throw new Error(formatApiError(data, response.status));
        }

        return data;
      } catch (err) {
        if (!isCurrent(id)) return null;

        if (err.name === "AbortError") {
          throw new Error(
            translate(
              "requestTimeout",
              "Время ожидания истекло. Попробуйте снова.",
            ),
          );
        }

        throw err;
      } finally {
        clearTimeout(timeout);
        if (requestController === controller) requestController = null;
      }
    }

    async function say(text, id, allowBargeIn = false) {
      const context = audioContext;

      if (!isCurrent(id) || !enabled || !soundRef.current || !context) {
        return false;
      }

      const cleaned = text
        .replace(/```[\s\S]*?```/g, "")
        .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
        .replace(/[*#`_]/g, "")
        .trim();

      if (!cleaned) return false;

      const spokenText = Array.from(cleaned).slice(0, 4000).join("");

      return new Promise((resolve) => {
        const controller = new AbortController();
        let player = null;
        let outputGain = null;
        let finished = false;
        let timer;

        function finish(interrupted = false) {
          if (finished) return;
          finished = true;

          clearTimeout(timer);
          controller.abort();
          speechFinish = null;

          if (player) {
            player.onended = null;
            try {
              player.stop();
            } catch {
              // Воспроизведение могло ещё не начаться.
            }
            player.disconnect();
          }

          outputGain?.disconnect();

          const wasArmed = bargeInArmed;
          bargeInArmed = false;
          activeSpokenText = "";

          if (wasArmed && !interrupted) {
            realtimeListening = false;
            setTracksEnabled(false);
          }

          resolve(interrupted);
        }

        function speechFailed() {
          if (finished) return;

          if (isCurrent(id) && enabled && soundRef.current) {
            setError(
              translate(
                "speechFailed",
                "Не удалось озвучить ответ. Текст остался в чате.",
              ),
            );
          }

          finish();
        }

        speechFinish = finish;
        timer = setTimeout(speechFailed, 35_000);

        void (async () => {
          try {
            const response = await fetch("/api/assistant/speech/", {
              method: "POST",
              headers: {
                Authorization: `Bearer ${token}`,
                "Content-Type": "application/json",
              },
              body: JSON.stringify({ text: spokenText }),
              signal: controller.signal,
            });

            if (finished || !isCurrent(id)) return;

            if (response.status === 401) {
              stop();
              callbacksRef.current.onSessionExpired?.();
              return;
            }

            if (response.status === 403) {
              const data = await response.json().catch(() => null);
              if (finished || !isCurrent(id)) return;

              const planCode = getPlanErrorCode(response.status, data);
              if (planCode) {
                fail({ planCode });
                return;
              }
            }

            const contentType = response.headers.get("Content-Type") || "";
            if (
              !response.ok ||
              !contentType.toLowerCase().startsWith("audio/mpeg")
            ) {
              throw new Error(`Speech request failed: HTTP ${response.status}`);
            }

            const bytes = await response.arrayBuffer();
            if (finished || !isCurrent(id)) return;

            const decoded = await context.decodeAudioData(bytes);
            if (finished || !isCurrent(id)) return;

            if (context.state !== "running") {
              await context.resume();
            }
            if (finished || !isCurrent(id)) return;

            player = context.createBufferSource();
            player.buffer = decoded;

            outputGain = context.createGain();
            outputGain.gain.value = PLAYBACK_GAIN;
            player.connect(outputGain);
            outputGain.connect(context.destination);

            player.onended = () => finish();

            // Обычный ответ можно перебить. При подтверждении микрофон выключен.
            bargeInArmed =
              allowBargeIn &&
              !pendingVoiceAction &&
              USE_REALTIME_TRANSCRIPTION &&
              realtimeChannel?.readyState === "open";

            realtimeListening = bargeInArmed;
            setTracksEnabled(bargeInArmed);
            setPhase("speaking");

            activeSpokenText = bargeInArmed ? spokenText : "";
            clearTimeout(timer);
            timer = setTimeout(speechFailed, (decoded.duration + 5) * 1000);
            player.start();
          } catch {
            speechFailed();
          }
        })();
      });
    }

    function describeAction(action) {
      const preview = action.preview;
      const oldTime = formatAppointmentTime(
        preview.old_starts_at,
        transcriptionLanguage,
      );
      const newTime = formatAppointmentTime(
        preview.starts_at,
        transcriptionLanguage,
      );

      return [
        preview.title,
        preview.client_name,
        formatPreviewServices(preview.services),
        oldTime && `${translate("oldStartsAt", "Прежнее время")}: ${oldTime}`,
        newTime && `${translate("startsAt", "Начало")}: ${newTime}`,
        preview.total_price != null &&
          `${translate("price", "Стоимость")}: ${preview.total_price}`,
        preview.notes && `${translate("notes", "Заметка")}: ${preview.notes}`,
      ]
        .filter(Boolean)
        .join(". ");
    }

    async function sendText(text, fromVoice = false, id = generation) {
      const trimmed = text.trim().slice(0, 4000);
      if (!trimmed || !token || busy || !isCurrent(id)) return;

      const history = messagesRef.current.slice(-12).map(({ role, text }) => ({
        role,
        text: text.slice(0, 4000),
      }));

      busy = true;
      setSending(true);
      setPhase("thinking");
      setError("");
      setMessage("");

      setMessages((current) => [...current, { role: "user", text: trimmed }]);

      try {
        const data = await requestJson(
          "/api/assistant/chat/",
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              message: trimmed,
              history,
              language: transcriptionLanguage,
            }),
          },
          id,
        );

        if (!isCurrent(id)) return;

        if (typeof data?.reply !== "string" || !data.reply.trim()) {
          throw new Error(
            translate("emptyReply", "Сервер не вернул ответ ассистента."),
          );
        }

        const actions = Array.isArray(data.actions) ? data.actions : [];

        setMessages((current) => [
          ...current,
          { role: "assistant", text: data.reply, actions },
        ]);

        setSending(false);

        if (!fromVoice || !enabled) {
          setPhase("off");
          return;
        }

        if (actions.length) {
          const [action] = actions;

          if (actions.length !== 1 || !isPendingAction(action)) {
            // Не выбираем одну карточку из нескольких за пользователя.
            await say(data.reply, id);
            if (isCurrent(id)) stop();
            return;
          }

          const summary = describeAction(action);
          pendingVoiceAction = action;
          setVoiceProposal({ id: action.id, summary });
          await say(`${summary}. ${commands.prompt}`, id);
        } else {
          const interrupted = await say(data.reply, id, true);

          // Новая фраза уже принимается. Не сбрасываем её realtimeItemId.
          if (interrupted) return;
        }

        restartListening(id);
      } catch (err) {
        if (isCurrent(id)) {
          setMessage(trimmed);
          fail(err);
        }
      } finally {
        if (isCurrent(id)) {
          busy = false;
          setSending(false);
        }
      }
    }

    async function handleVoiceTranscript(text, id) {
      if (!isCurrent(id) || !enabled || busy) return;

      const spoken = normalizeVoiceCommand(text, transcriptionLanguage);
      const decision =
        spoken === commands.confirm
          ? "confirm"
          : spoken === commands.reject
            ? "reject"
            : null;

      const pending = pendingVoiceAction;

      if (pending && !isPendingAction(pending)) {
        busy = true;
        clearVoiceProposal();

        try {
          setError(commands.expired);
          await say(commands.expired, id);
        } catch (err) {
          if (isCurrent(id)) fail(err);
        } finally {
          if (isCurrent(id)) {
            busy = false;
            restartListening(id);
          }
        }
        return;
      }

      if (pending && decision) {
        await resolveAction(pending.id, decision, true);
        return;
      }

      if (pending) {
        // Неясная фраза ничего не меняет и не отправляется в модель.
        busy = true;
        try {
          await say(commands.prompt, id);
        } catch (err) {
          if (isCurrent(id)) fail(err);
        } finally {
          if (isCurrent(id)) {
            busy = false;
            restartListening(id);
          }
        }
        return;
      }

      if (decision || !text.trim()) {
        restartListening(id);
        return;
      }

      await sendText(text, true, id);
    }

    async function processAudio(blob, id) {
      if (!isCurrent(id) || !enabled) return;
      setPhase("transcribing");

      try {
        if (!blob.size || blob.size > 10 * 1024 * 1024) {
          throw new Error(
            translate("invalidAudio", "Запись пустая или слишком большая."),
          );
        }

        const mime = blob.type.split(";")[0].toLowerCase();
        const extension = {
          "audio/webm": "webm",
          "audio/ogg": "ogg",
          "audio/mp4": "mp4",
          "audio/x-m4a": "m4a",
        }[mime];

        if (!extension) {
          throw new Error(
            translate("recordingFailed", "Не удалось записать аудио."),
          );
        }

        const form = new FormData();
        form.append("audio", blob, `recording.${extension}`);
        form.append("language", transcriptionLanguage);

        const data = await requestJson(
          "/api/assistant/transcribe/",
          {
            method: "POST",
            headers: { Authorization: `Bearer ${token}` },
            body: form,
          },
          id,
        );

        if (!isCurrent(id) || !enabled) return;

        if (typeof data?.text !== "string" || !data.text.trim()) {
          throw new Error(
            translate(
              "recordingEmpty",
              "Речь не распознана. Попробуйте снова.",
            ),
          );
        }

        await handleVoiceTranscript(data.text, id);
      } catch (err) {
        if (isCurrent(id)) fail(err);
      }
    }

    async function connectRealtime(id) {
      const data = await requestJson(
        "/api/assistant/realtime-token/",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ language: transcriptionLanguage }),
        },
        id,
      );

      if (!isCurrent(id) || !enabled) return;

      const connectionError = () =>
        new Error(
          translate(
            "realtimeFailed",
            "Не удалось подключить потоковое распознавание.",
          ),
        );

      const track = stream?.getAudioTracks()[0];

      if (!data?.token || !track || !window.RTCPeerConnection) {
        throw connectionError();
      }

      const peer = new RTCPeerConnection();
      realtimePeer = peer;
      track.enabled = false;
      peer.addTrack(track, stream);

      const channel = peer.createDataChannel("oai-events");
      realtimeChannel = channel;

      function armTimeout(ms, message) {
        clearTimeout(realtimeTimer);
        realtimeTimer = setTimeout(() => {
          if (isCurrent(id) && enabled) fail(new Error(message));
        }, ms);
      }

      channel.onopen = () => {
        if (!isCurrent(id) || !enabled) return;
        clearTimeout(realtimeTimer);
        realtimeTimer = null;
        listen(id);
      };

      channel.onclose = () => {
        if (isCurrent(id) && enabled) fail(connectionError());
      };

      channel.onmessage = ({ data: raw }) => {
        if (!isCurrent(id) || !enabled) return;

        let event;
        try {
          event = JSON.parse(raw);
        } catch {
          return;
        }

        if (!event || typeof event !== "object") return;

        if (event.type === "error") {
          fail(connectionError());
          return;
        }

        if (event.type === "input_audio_buffer.speech_started") {
          if (
            (busy && !bargeInArmed) ||
            !realtimeListening ||
            realtimeItemId ||
            !event.item_id
          ) {
            return;
          }

          realtimeItemId = event.item_id;
          interruptedSpokenText = bargeInArmed ? activeSpokenText : "";

          if (bargeInArmed) {
            // Останавливаем озвучку; микрофон продолжает принимать фразу.
            speechFinish?.(true);
            setPhase("listening");
          }

          armTimeout(
            MAX_PHRASE_MS,
            translate(
              "realtimePhraseTimeout",
              "Фраза слишком длинная. Включите микрофон и попробуйте снова.",
            ),
          );
          return;
        }

        if (!realtimeItemId || event.item_id !== realtimeItemId) return;

        if (event.type === "input_audio_buffer.speech_stopped") {
          realtimeListening = false;
          track.enabled = false;
          setPhase("transcribing");

          armTimeout(
            20_000,
            translate(
              "requestTimeout",
              "Время ожидания истекло. Попробуйте снова.",
            ),
          );
          return;
        }

        if (
          event.type === "conversation.item.input_audio_transcription.failed"
        ) {
          fail(
            new Error(
              translate("recordingFailed", "Не удалось распознать аудио."),
            ),
          );
          return;
        }

        if (
          event.type === "conversation.item.input_audio_transcription.completed"
        ) {
          clearTimeout(realtimeTimer);
          realtimeTimer = null;
          realtimeItemId = null;
          realtimeListening = false;
          track.enabled = false;

          const text =
            typeof event.transcript === "string" ? event.transcript : "";

          const spokenText = interruptedSpokenText;
          interruptedSpokenText = "";

          if (looksLikePlaybackEcho(text, spokenText, transcriptionLanguage)) {
            restartListening(id);
            return;
          }

          void handleVoiceTranscript(text, id);
        }
      };

      const controller = new AbortController();
      realtimeController = controller;
      armTimeout(15_000, connectionError().message);

      const offer = await peer.createOffer();
      if (!isCurrent(id)) return;

      await peer.setLocalDescription(offer);
      if (!isCurrent(id)) return;

      const response = await fetch("https://api.openai.com/v1/realtime/calls", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${data.token}`,
          "Content-Type": "application/sdp",
        },
        body: peer.localDescription.sdp,
        signal: controller.signal,
      });

      if (!isCurrent(id)) return;

      if (!response.ok) {
        throw new Error(`${connectionError().message} HTTP ${response.status}`);
      }

      const answer = await response.text();
      if (!isCurrent(id)) return;

      await peer.setRemoteDescription({ type: "answer", sdp: answer });
      if (realtimeController === controller) realtimeController = null;
    }

    function listen(id) {
      if (!isCurrent(id) || !enabled || busy || !stream) return;

      try {
        if (USE_REALTIME_TRANSCRIPTION) {
          if (realtimeChannel?.readyState !== "open") return;

          realtimeItemId = null;
          interruptedSpokenText = "";
          realtimeListening = true;
          setTracksEnabled(true);
          setPhase("listening");
          return;
        }

        if (!analyser) return;

        stopRecorder();
        setTracksEnabled(true);

        const mimeType = [
          "audio/webm;codecs=opus",
          "audio/webm",
          "audio/ogg;codecs=opus",
          "audio/ogg",
          "audio/mp4",
        ].find((type) => MediaRecorder.isTypeSupported(type));

        if (!mimeType) {
          throw new Error(
            translate(
              "recordingUnsupported",
              "Этот браузер не поддерживает нужный формат записи.",
            ),
          );
        }

        const current = new MediaRecorder(stream, { mimeType });
        recorder = current;

        const chunks = [];
        const samples = new Float32Array(analyser.fftSize);
        const startedAt = performance.now();

        let lastSpeechAt = startedAt;
        let voicedMs = 0;
        let detectedSpeech = false;
        let sendRecording = false;
        let previousTick = startedAt;

        current.ondataavailable = (event) => {
          if (event.data.size) chunks.push(event.data);
        };

        current.onerror = () => {
          if (isCurrent(id)) {
            fail(
              new Error(
                translate("recordingFailed", "Не удалось записать аудио."),
              ),
            );
          }
        };

        current.onstop = () => {
          if (recorder !== current || !isCurrent(id) || !enabled) return;

          clearInterval(monitor);
          monitor = null;
          recorder = null;
          setTracksEnabled(false);

          if (!sendRecording) {
            restartListening(id, 100);
            return;
          }

          const blob = new Blob(chunks, {
            type: current.mimeType || mimeType,
          });

          void processAudio(blob, id);
        };

        current.start(250);
        setPhase("listening");

        monitor = setInterval(() => {
          if (!isCurrent(id) || current.state !== "recording") return;

          analyser.getFloatTimeDomainData(samples);

          let sum = 0;
          for (const value of samples) sum += value * value;

          const rms = Math.sqrt(sum / samples.length);
          const now = performance.now();
          const elapsed = now - previousTick;
          previousTick = now;

          if (rms > SPEECH_THRESHOLD) {
            voicedMs += elapsed;
            lastSpeechAt = now;

            if (voicedMs >= 250) detectedSpeech = true;
          }

          const phraseFinished =
            detectedSpeech && now - lastSpeechAt >= SILENCE_MS;
          const reachedLimit = now - startedAt >= MAX_PHRASE_MS;

          if (phraseFinished || reachedLimit) {
            sendRecording = detectedSpeech;
            clearInterval(monitor);
            monitor = null;
            current.stop();
          }
        }, 80);
      } catch (err) {
        if (isCurrent(id)) fail(err);
      }
    }

    async function start() {
      if (enabled || busy || !token || disposed) return;

      stop();
      enabled = true;
      const id = generation;

      setError("");
      setVoiceEnabled(true);
      setPhase("starting");

      try {
        const AudioContextClass =
          window.AudioContext || window.webkitAudioContext;

        if (
          !navigator.mediaDevices?.getUserMedia ||
          (USE_REALTIME_TRANSCRIPTION
            ? !window.RTCPeerConnection
            : !window.MediaRecorder)
        ) {
          throw new Error(
            translate(
              "recordingUnsupported",
              "Голосовой режим недоступен в этом браузере.",
            ),
          );
        }

        if (!AudioContextClass) {
          throw new Error("Браузер не поддерживает воспроизведение звука.");
        }

        audioContext = new AudioContextClass();
        await audioContext.resume();
        if (!isCurrent(id) || !enabled) return;

        const acquiredStream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: false,
          },
        });

        if (!isCurrent(id) || !enabled) {
          acquiredStream.getTracks().forEach((track) => track.stop());
          return;
        }

        stream = acquiredStream;
        setTracksEnabled(false);

        if (USE_REALTIME_TRANSCRIPTION) {
          await connectRealtime(id);
        } else {
          source = audioContext.createMediaStreamSource(stream);
          analyser = audioContext.createAnalyser();
          analyser.fftSize = 2048;
          source.connect(analyser);
          listen(id);
        }
      } catch (err) {
        if (!isCurrent(id)) return;

        const denied =
          err.name === "NotAllowedError" || err.name === "SecurityError";

        fail(
          denied
            ? new Error(
                translate(
                  "microphoneDenied",
                  "Разрешите доступ к микрофону в настройках браузера.",
                ),
              )
            : err,
        );
      }
    }

    async function resolveAction(actionId, decision, fromVoice = false) {
      const id = generation;
      if (busy || !token || !isCurrent(id)) return;
      if (decision !== "confirm" && decision !== "reject") return;

      if (fromVoice) {
        if (
          !enabled ||
          pendingVoiceAction?.id !== actionId ||
          !isPendingAction(pendingVoiceAction)
        ) {
          restartListening(id);
          return;
        }

        clearVoiceProposal();
      } else if (enabled) {
        return;
      }

      busy = true;
      setSending(true);
      setPhase("thinking");
      setError("");

      try {
        const data = await requestJson(
          `/api/assistant/actions/${encodeURIComponent(actionId)}/${decision}/`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ language: transcriptionLanguage }),
          },
          id,
        );

        if (!isCurrent(id)) return;

        if (data?.status !== "executed" && data?.status !== "rejected") {
          throw new Error(
            translate("invalidResponse", "Сервер вернул некорректный ответ."),
          );
        }

        const reply =
          typeof data.reply === "string" && data.reply.trim()
            ? data.reply
            : data.status === "executed"
              ? translate("actionExecuted", "Выполнено")
              : translate("proposalRejected", "Предложение отклонено");

        setMessages((current) => [
          ...current.map((item) =>
            item.actions
              ? {
                  ...item,
                  actions: item.actions.map((action) =>
                    action.id === actionId
                      ? { ...action, status: data.status }
                      : action,
                  ),
                }
              : item,
          ),
          { role: "assistant", text: reply },
        ]);

        if (data.status === "executed") {
          try {
            void Promise.resolve(
              callbacksRef.current.onAppointmentsChanged?.(),
            ).catch((err) => {
              console.error("Could not refresh appointments:", err);
            });
          } catch (err) {
            console.error("Could not refresh appointments:", err);
          }
        }

        if (fromVoice) {
          try {
            await say(reply, id);
          } catch (err) {
            // Результат уже в чате. Операцию не повторяем.
            if (isCurrent(id)) {
              setError(
                err?.message ||
                  translate(
                    "speechFailed",
                    "Не удалось озвучить ответ. Результат есть в чате.",
                  ),
              );
            }
          }
        }
      } catch (err) {
        if (isCurrent(id)) {
          if (fromVoice) stop();

          reportError(
            err,
            translate("actionFailed", "Не удалось обработать действие."),
          );
        }
      } finally {
        if (isCurrent(id)) {
          busy = false;
          setSending(false);

          if (fromVoice && enabled) {
            restartListening(id);
          } else {
            setPhase("off");
          }
        }
      }
    }

    function chooseAction(actionId, decision) {
      if (!enabled) {
        return resolveAction(actionId, decision);
      }

      if (
        queuedVoiceDecision ||
        pendingVoiceAction?.id !== actionId ||
        !isPendingAction(pendingVoiceAction) ||
        requestController ||
        (busy && !speechFinish)
      ) {
        return;
      }

      queuedVoiceDecision = { actionId, decision };

      // Пока обрабатываем нажатие, не принимаем голосовое подтверждение.
      clearTimeout(realtimeTimer);
      realtimeTimer = null;
      realtimeItemId = null;
      interruptedSpokenText = "";
      realtimeListening = false;
      setTracksEnabled(false);
      stopRecorder();

      if (busy) {
        speechFinish?.();
      } else {
        restartListening(generation, 0);
      }
    }

    const engine = {
      start,
      stop,
      chooseAction,
      send: (text) => sendText(text),
      mute: () => speechFinish?.(),
    };

    engineRef.current = engine;

    function handleVisibility() {
      if (document.hidden && enabled) stop();
    }

    document.addEventListener("visibilitychange", handleVisibility);

    setVoiceProposal(null);
    setVoiceEnabled(false);
    setPhase("off");
    setSending(false);

    return () => {
      disposed = true;
      stop(false);
      document.removeEventListener("visibilitychange", handleVisibility);

      if (engineRef.current === engine) engineRef.current = null;
    };
  }, [token, transcriptionLanguage]);

  useEffect(() => {
    messagesRef.current = [];
    setMessages([]);
    setMessage("");
    setError("");
  }, [token]);

  useEffect(() => {
    if (isOpen) {
      bottomRef.current?.scrollIntoView({ block: "nearest" });
    }
  }, [messages, phase, isOpen]);

  function toggleSound() {
    const next = !soundRef.current;
    soundRef.current = next;
    setSoundEnabled(next);

    if (!next) engineRef.current?.mute();
  }

  function handleSubmit(event) {
    event.preventDefault();

    if (!voiceEnabled && !sending && message.trim()) {
      void engineRef.current?.send(message);
    }
  }

  const voicePrompt = VOICE_DECISIONS[transcriptionLanguage].prompt;

  const phaseLabels = {
    off: tr("voiceReady", "Включите микрофон и говорите"),
    starting: tr("voiceStarting", "Подключаю микрофон…"),
    listening: voiceProposal ? voicePrompt : tr("listening", "Слушаю…"),
    transcribing: tr("transcribing", "Распознаю…"),
    thinking: tr("thinking", "Думаю…"),
    speaking: tr("speaking", "Отвечаю…"),
  };

  const planCode = typeof error === "object" ? error?.planCode : null;

  const errorText =
    planCode === "assistant_plan_required"
      ? tr(
          "assistantPlanRequired",
          "Для чата и действий нужен тариф «Ассистент» или Pro.",
        )
      : planCode === "pro_plan_required"
        ? tr("proPlanRequired", "Для голосового режима нужен тариф Pro.")
        : error;

  function renderError(className) {
    if (!errorText) return null;

    return (
      <div className={className}>
        <div role="alert">{errorText}</div>
        {planCode && plansHref && (
          <a href={plansHref}>{tr("viewPlans", "Посмотреть тарифы")}</a>
        )}
      </div>
    );
  }

  return (
    <>
      <section
        className="panel assistant-panel"
        style={isOpen ? undefined : { display: "none" }}
      >
        <header className="assistant-header">
          <div>
            <h2>{tr("title", "Ассистент")}</h2>
            <p className="muted assistant-subtitle">
              {tr("voiceSubtitle", "Вопросы о записях, клиентах и материалах")}
            </p>
          </div>
        </header>

        <div
          className="assistant-messages"
          role="log"
          aria-live="polite"
          aria-relevant="additions"
          aria-label={tr("chatLabel", "Сообщения чата")}
        >
          {messages.map((item, index) => (
            <div
              key={index}
              className={`assistant-message assistant-message--${item.role}`}
            >
              <strong>
                {item.role === "user"
                  ? tr("you", "Вы")
                  : tr("title", "Ассистент")}
              </strong>
              <p>{item.text}</p>

              {item.actions?.map((action) => {
                const preview = action.preview;
                const services = formatPreviewServices(preview.services);
                const pending = isPendingAction(action);

                const buttonsDisabled =
                  sending ||
                  !token ||
                  (voiceEnabled && voiceProposal?.id !== action.id) ||
                  (!USE_REALTIME_TRANSCRIPTION && phase === "transcribing");

                return (
                  <div className="assistant-action-card" key={action.id}>
                    <strong>{preview.title}</strong>

                    <p>
                      {tr("client", "Клиент")}: {preview.client_name}
                      {services && (
                        <>
                          <br />
                          {tr("services", "Услуги")}: {services}
                        </>
                      )}
                      {preview.old_starts_at && (
                        <>
                          <br />
                          {tr("oldStartsAt", "Прежнее время")}:{" "}
                          {formatAppointmentTime(
                            preview.old_starts_at,
                            transcriptionLanguage,
                          )}
                        </>
                      )}
                      <br />
                      {tr("startsAt", "Начало")}:{" "}
                      {formatAppointmentTime(
                        preview.starts_at,
                        transcriptionLanguage,
                      )}
                      {preview.duration_minutes != null && (
                        <>
                          <br />
                          {tr("duration", "Длительность")}:{" "}
                          {preview.duration_minutes} {tr("minutes", "мин.")}
                        </>
                      )}
                      {preview.total_price != null && (
                        <>
                          <br />
                          {tr("price", "Стоимость")}: {preview.total_price}
                        </>
                      )}
                    </p>

                    {preview.notes && (
                      <p>
                        {tr("notes", "Заметка")}: {preview.notes}
                      </p>
                    )}

                    {pending ? (
                      <>
                        {voiceProposal?.id === action.id && (
                          <p className="muted">{voicePrompt}</p>
                        )}

                        <div className="assistant-action-buttons">
                          <button
                            type="button"
                            disabled={buttonsDisabled}
                            onClick={() =>
                              void engineRef.current?.chooseAction(
                                action.id,
                                "confirm",
                              )
                            }
                          >
                            {tr("confirm", "Подтвердить")}
                          </button>

                          <button
                            type="button"
                            disabled={buttonsDisabled}
                            onClick={() =>
                              void engineRef.current?.chooseAction(
                                action.id,
                                "reject",
                              )
                            }
                          >
                            {tr("reject", "Отклонить")}
                          </button>
                        </div>
                      </>
                    ) : (
                      <p className="muted">
                        {action.status === "executed"
                          ? tr("actionExecuted", "Выполнено")
                          : action.status === "rejected"
                            ? tr("proposalRejected", "Предложение отклонено")
                            : tr(
                                "confirmationExpired",
                                "Срок подтверждения истёк",
                              )}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          ))}

          <div ref={bottomRef} />
        </div>

        {isOpen && renderError("error")}

        <form className="assistant-form" onSubmit={handleSubmit}>
          <label htmlFor="assistant-message">
            {tr("textQuestion", "Напишите вопрос")}
          </label>

          <div className="assistant-input-row">
            <textarea
              id="assistant-message"
              rows={2}
              maxLength={4000}
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              disabled={sending || voiceEnabled || !token}
              placeholder={tr("placeholder", "Какие записи на сегодня?")}
              required
            />

            <button
              type="submit"
              className="assistant-send-button"
              disabled={sending || voiceEnabled || !token || !message.trim()}
              aria-label={tr("send", "Отправить")}
            >
              <span aria-hidden="true">↑</span>
            </button>
          </div>
        </form>

        <p className="muted assistant-footer-note">
          {tr(
            "footerNoteWithVoiceActions",
            "Просмотр данных, создание, перенос и отмена записей с подтверждением. История диалога хранится до перезагрузки страницы.",
          )}
        </p>
      </section>

      {typeof document !== "undefined" &&
        createPortal(
          <aside
            className="app-voice-dock"
            aria-label={tr("voiceControls", "Голосовой помощник")}
          >
            {!isOpen && renderError("app-voice-error")}

            <div className="app-voice-controls" data-phase={phase}>
              <button
                type="button"
                className={`app-global-mic ${voiceEnabled ? "is-active" : ""}`}
                disabled={!canRecord || !token || (sending && !voiceEnabled)}
                aria-pressed={voiceEnabled}
                aria-label={
                  voiceEnabled
                    ? tr("voiceStop", "Выключить голосовой режим")
                    : tr("voiceStart", "Включить голосовой режим")
                }
                onClick={() => {
                  if (voiceEnabled) engineRef.current?.stop();
                  else void engineRef.current?.start();
                }}
              >
                {voiceEnabled ? (
                  <span className="app-global-stop" aria-hidden="true" />
                ) : (
                  <svg
                    width="36"
                    height="36"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    aria-hidden="true"
                  >
                    <rect x="9" y="2" width="6" height="12" rx="3" />
                    <path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3M8 22h8" />
                  </svg>
                )}
              </button>

              {canSpeak && (
                <button
                  type="button"
                  className="app-global-sound"
                  onClick={toggleSound}
                  aria-pressed={soundEnabled}
                  aria-label={
                    soundEnabled
                      ? tr("mute", "Выключить озвучку")
                      : tr("unmute", "Включить озвучку")
                  }
                  title={
                    soundEnabled
                      ? tr("mute", "Выключить озвучку")
                      : tr("unmute", "Включить озвучку")
                  }
                >
                  <span aria-hidden="true">{soundEnabled ? "🔊" : "🔇"}</span>
                </button>
              )}

              <p className="app-global-phase" role="status">
                {!isOpen && voiceProposal && phase === "listening" && (
                  <>
                    {voiceProposal.summary}
                    <br />
                  </>
                )}
                {phaseLabels[phase]}
              </p>

              {!canRecord && (
                <p className="app-voice-requirements">
                  {tr(
                    "voiceRequirements",
                    "Для голосового режима нужен поддерживаемый браузер и HTTPS или localhost.",
                  )}
                </p>
              )}
            </div>
          </aside>,
          document.body,
        )}
    </>
  );
}
