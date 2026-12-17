import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { DateTime } from "luxon";
import "./App.css";
import AppointmentForm, { loadAll } from "./AppointmentForm";
import ServicesPanel from "./ServicesPanel";
import ClientsPanel from "./ClientsPanel";
import AppointmentRescheduleForm from "./AppointmentRescheduleForm";
import AppointmentEditForm from "./AppointmentEditForm";
import LanguageSwitcher from "./LanguageSwitcher";
import appI18n from "./i18n";
import formatApiError from "./formatApiError";
import RegisterForm from "./RegisterForm";
import MaterialsPanel from "./MaterialsPanel";
import AppointmentCompleteForm from "./AppointmentCompleteForm";
import FinancesPanel from "./FinancesPanel";
import AppointmentHistory from "./AppointmentHistory";
import AppointmentCalendar, { getCalendarRange } from "./AppointmentCalendar";
import AssistantPanel from "./AssistantPanel";
import { isUnfinishedAppointment } from "./appointmentStatus";
import Subscriptions from "./Subscriptions";

const CALENDAR_ZONE = "Europe/Prague";

const SUBSCRIPTION_LABELS = {
  ru: {
    title: "Подписки",
    chatLocked: "Письменный помощник доступен на тарифах Asistent и Pro.",
    unknown: "Не удалось определить текущий тариф.",
    viewPlans: "Посмотреть тарифы",
  },
  uk: {
    title: "Підписки",
    chatLocked: "Текстовий помічник доступний на тарифах Asistent і Pro.",
    unknown: "Не вдалося визначити поточний тариф.",
    viewPlans: "Переглянути тарифи",
  },
  cs: {
    title: "Předplatné",
    chatLocked: "Textový asistent je dostupný v tarifech Asistent a Pro.",
    unknown: "Aktuální tarif se nepodařilo zjistit.",
    viewPlans: "Zobrazit tarify",
  },
  en: {
    title: "Subscriptions",
    chatLocked:
      "The text assistant is available on the Asistent and Pro plans.",
    unknown: "Could not determine your current plan.",
    viewPlans: "View plans",
  },
};

function normalizePlanId(plan) {
  switch (plan) {
    case "assistant":
    case "asistent":
      return "asistent";
    case "free":
    case "pro":
      return plan;
    default:
      return null;
  }
}

function scrollToElement(id) {
  window.requestAnimationFrame(() => {
    document.getElementById(id)?.scrollIntoView({ block: "start" });
  });
}

function scrollToAppointmentDetails() {
  scrollToElement("appointment-details");
}

function errorText(data, status) {
  if (!data || typeof data !== "object") {
    return appI18n.t("errors.requestFailed");
  }

  return formatApiError(data, status);
}

export default function App() {
  const { t, i18n } = useTranslation();
  const language = (i18n.resolvedLanguage || "ru").split("-")[0];

  const locale =
    { ru: "ru-RU", uk: "uk-UA", cs: "cs-CZ", en: "en-GB" }[language] || "ru-RU";

  const subscriptionLabels =
    SUBSCRIPTION_LABELS[language] || SUBSCRIPTION_LABELS.en;

  const dateFormat = {
    format(date) {
      return DateTime.fromJSDate(date, { zone: CALENDAR_ZONE }).toFormat(
        "dd-MM-yyyy",
      );
    },
  };

  const timeFormat = new Intl.DateTimeFormat(locale, {
    timeZone: CALENDAR_ZONE,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });

  const [token, setToken] = useState(
    () => sessionStorage.getItem("access") || "",
  );
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showRegister, setShowRegister] = useState(false);
  const [showLogin, setShowLogin] = useState(false);

  const [setupStep, setSetupStep] = useState("");
  const [profileStatus, setProfileStatus] = useState(() =>
    sessionStorage.getItem("access") ? "loading" : "idle",
  );
  const [profileError, setProfileError] = useState("");
  const [profileRetry, setProfileRetry] = useState(0);
  const [finishingSetup, setFinishingSetup] = useState(false);

  const [calendarDate, setCalendarDate] = useState(() =>
    DateTime.now().setZone(CALENDAR_ZONE).toISODate(),
  );
  const [calendarView, setCalendarView] = useState(() =>
    window.matchMedia("(max-width: 640px)").matches ? "day" : "week",
  );

  const [initialStartsAt, setInitialStartsAt] = useState("");
  const [selectedAppointmentId, setSelectedAppointmentId] = useState(null);

  const { from: rangeFrom, to: rangeTo } = getCalendarRange(
    calendarDate,
    calendarView,
  );

  const [appointments, setAppointments] = useState([]);
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);
  const [showForm, setShowForm] = useState(false);
  const [activeTab, setActiveTab] = useState("appointments");
  const [effectivePlan, setEffectivePlan] = useState(null);

  const activePlanId = normalizePlanId(effectivePlan);
  const canUseChat = activePlanId === "asistent" || activePlanId === "pro";
  const canUseVoice = activePlanId === "pro";

  const [updatingId, setUpdatingId] = useState(null);
  const [rescheduling, setRescheduling] = useState(null);
  const [editing, setEditing] = useState(null);
  const [completing, setCompleting] = useState(null);
  const [currentTime, setCurrentTime] = useState(() => Date.now());

  const logout = useCallback(() => {
    sessionStorage.removeItem("access");
    sessionStorage.removeItem("setupStep");
    sessionStorage.removeItem("setupEmail");

    setSetupStep("");
    setProfileStatus("idle");
    setProfileError("");
    setFinishingSetup(false);

    setToken("");
    setEffectivePlan(null);
    setShowLogin(false);
    setShowRegister(false);
    setPassword("");
    setAppointments([]);
    setClients([]);
    setError("");
    setLoading(false);
    setShowForm(false);
    setActiveTab("appointments");
    setUpdatingId(null);
    setRescheduling(null);
    setEditing(null);
    setCompleting(null);
    setSelectedAppointmentId(null);
    setInitialStartsAt("");
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => setCurrentTime(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!token) return;

    const controller = new AbortController();

    async function loadProfile() {
      setProfileStatus("loading");
      setProfileError("");

      try {
        const response = await fetch("/api/auth/me/", {
          headers: { Authorization: `Bearer ${token}` },
          signal: controller.signal,
        });

        if (controller.signal.aborted) return;

        if (response.status === 401) {
          logout();
          setShowLogin(true);
          setError(appI18n.t("apiErrors.sessionExpired"));
          return;
        }

        const data = await response.json();
        if (controller.signal.aborted) return;

        if (!response.ok) {
          throw new Error(errorText(data, response.status));
        }

        if (typeof data.onboarding_completed !== "boolean") {
          throw new Error(
            appI18n.t("setup.invalidProfile", {
              defaultValue: "Сервер не вернул статус настройки аккаунта.",
            }),
          );
        }

        sessionStorage.removeItem("setupEmail");

        if (data.onboarding_completed) {
          sessionStorage.removeItem("setupStep");
          setSetupStep("");
        } else {
          const savedStep = sessionStorage.getItem("setupStep");
          const nextStep = savedStep === "clients" ? "clients" : "services";
          sessionStorage.setItem("setupStep", nextStep);
          setSetupStep(nextStep);
        }

        setEffectivePlan(data.effective_plan ?? null);
        setProfileStatus("ready");
      } catch (err) {
        if (controller.signal.aborted) return;
        setProfileError(err.message || appI18n.t("errors.requestFailed"));
        setProfileStatus("error");
      }
    }

    loadProfile();
    return () => controller.abort();
  }, [token, profileRetry, logout]);

  useEffect(() => {
    if (!token || profileStatus !== "ready" || setupStep) return;

    const controller = new AbortController();

    async function loadClients() {
      try {
        const data = await loadAll("/api/clients/", token, controller.signal);

        if (!controller.signal.aborted) {
          setClients(data);
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(err.message || t("errors.requestFailed"));
        }
      }
    }

    loadClients();
    return () => controller.abort();
  }, [token, profileStatus, setupStep, reload, t]);

  useEffect(() => {
    if (
      !token ||
      profileStatus !== "ready" ||
      setupStep ||
      !rangeFrom ||
      !rangeTo
    ) {
      return;
    }

    const controller = new AbortController();

    async function loadAppointments() {
      setLoading(true);
      setError("");
      setAppointments([]);

      try {
        const params = new URLSearchParams({
          date_from: rangeFrom,
          date_to: rangeTo,
        });

        let url = `/api/appointments/?${params}`;
        const all = [];

        while (url) {
          const response = await fetch(url, {
            headers: { Authorization: `Bearer ${token}` },
            signal: controller.signal,
          });

          if (controller.signal.aborted) return;

          if (response.status === 401) {
            logout();
            setShowLogin(true);
            setError(appI18n.t("apiErrors.sessionExpired"));
            return;
          }

          const data = await response.json();
          if (controller.signal.aborted) return;

          if (!response.ok) {
            throw new Error(errorText(data, response.status));
          }

          all.push(...(Array.isArray(data) ? data : data.results));

          if (!Array.isArray(data) && data.next) {
            const next = new URL(data.next, window.location.origin);
            url = next.pathname + next.search;
          } else {
            url = null;
          }
        }

        all.sort((a, b) => new Date(a.starts_at) - new Date(b.starts_at));

        if (!controller.signal.aborted) {
          setAppointments(all);
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(err.message || appI18n.t("errors.requestFailed"));
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadAppointments();
    return () => controller.abort();
  }, [token, profileStatus, setupStep, rangeFrom, rangeTo, reload, logout]);

  async function login(event) {
    event.preventDefault();
    setError("");
    setSigningIn(true);

    try {
      const response = await fetch("/api/auth/login/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });

      const text = await response.text();
      let data = null;

      if (text) {
        try {
          data = JSON.parse(text);
        } catch {
          throw new Error(
            t("apiErrors.invalidJson", { status: response.status }),
          );
        }
      }

      if (!response.ok) {
        throw new Error(errorText(data, response.status));
      }

      if (!data?.access) {
        throw new Error(t("backendErrors.auth_missing_access"));
      }

      sessionStorage.setItem("access", data.access);
      sessionStorage.removeItem("setupStep");
      sessionStorage.removeItem("setupEmail");

      setSetupStep("");
      setProfileStatus("loading");
      setProfileError("");
      setActiveTab("appointments");
      setPassword("");
      setToken(data.access);
    } catch (err) {
      setError(err.message || t("errors.requestFailed"));
    } finally {
      setSigningIn(false);
    }
  }

  async function finishSetup() {
    if (!token || finishingSetup) return;

    setFinishingSetup(true);
    setError("");

    try {
      const response = await fetch("/api/auth/me/", {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ onboarding_completed: true }),
      });

      if (response.status === 401) {
        logout();
        setShowLogin(true);
        setError(t("apiErrors.sessionExpired"));
        return;
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(errorText(data, response.status));
      }

      if (data.onboarding_completed !== true) {
        throw new Error(
          t("setup.saveFailed", {
            defaultValue:
              "Не удалось сохранить завершение настройки. Попробуйте ещё раз.",
          }),
        );
      }

      sessionStorage.removeItem("setupStep");
      sessionStorage.removeItem("setupEmail");

      setSetupStep("");
      setActiveTab("appointments");
      setShowForm(false);
      setSelectedAppointmentId(null);
      setInitialStartsAt("");
      setReload((value) => value + 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setError(err.message || t("errors.requestFailed"));
    } finally {
      setFinishingSetup(false);
    }
  }

  function openCompletion(appointment) {
    if (completing !== null || !isUnfinishedAppointment(appointment)) return;

    setShowForm(false);
    setRescheduling(null);
    setEditing(null);
    setCompleting(appointment);
    scrollToElement("appointment-completion");
  }

  async function cancelAppointment(appointment) {
    const confirmed = window.confirm(
      t("appointments.cancelConfirm", {
        date: dateFormat.format(new Date(appointment.starts_at)),
        time: timeFormat.format(new Date(appointment.starts_at)),
      }),
    );

    if (!confirmed) return;

    setUpdatingId(appointment.id);
    setError("");

    try {
      const response = await fetch(`/api/appointments/${appointment.id}/`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ status: "cancelled" }),
      });

      if (response.status === 401) {
        logout();
        setShowLogin(true);
        setError(t("apiErrors.sessionExpired"));
        return;
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(errorText(data, response.status));
      }

      setAppointments((current) =>
        current.map((item) => (item.id === data.id ? data : item)),
      );
      setReload((value) => value + 1);
    } catch (err) {
      setError(err.message || t("apiErrors.cancelFailed"));
    } finally {
      setUpdatingId(null);
    }
  }

  function openTab(id) {
    setActiveTab(id);
    setShowForm(false);
    setRescheduling(null);
    setEditing(null);
    setCompleting(null);
    setSelectedAppointmentId(null);
    setInitialStartsAt("");
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  if (!token && showRegister) {
    return (
      <RegisterForm
        onBack={(registeredEmail) => {
          if (registeredEmail) setEmail(registeredEmail.trim());

          setPassword("");
          setError("");
          setShowRegister(false);
          setShowLogin(Boolean(registeredEmail));
        }}
      />
    );
  }

  if (!token) {
    return (
      <main className="welcome-page">
        <div className="welcome-layout">
          <section className="welcome-intro">
            <span className="welcome-badge">
              {t("welcome.badge", {
                defaultValue: "Ваш личный кабинет мастера",
              })}
            </span>

            <h1>{t("app.title")}</h1>
            <h2>
              {t("welcome.heading", {
                defaultValue: "Больше времени для любимого дела",
              })}
            </h2>

            <p className="welcome-description">
              {t("welcome.description", {
                defaultValue:
                  "Записи, клиенты, услуги и финансы — в одном удобном пространстве.",
              })}
            </p>

            <div className="welcome-features">
              <span>
                {t("welcome.calendar", { defaultValue: "Удобный календарь" })}
              </span>
              <span>
                {t("welcome.clients", { defaultValue: "База клиентов" })}
              </span>
              <span>
                {t("welcome.finances", { defaultValue: "Контроль доходов" })}
              </span>
            </div>
          </section>

          <section className="panel welcome-card">
            <div className="welcome-card-top">
              <LanguageSwitcher />
            </div>

            {!showLogin ? (
              <>
                <h2>
                  {t("welcome.title", { defaultValue: "Добро пожаловать!" })}
                </h2>
                <p className="muted">
                  {t("welcome.start", {
                    defaultValue:
                      "Создайте аккаунт или войдите в свой кабинет.",
                  })}
                </p>

                {error && (
                  <p className="error" role="alert">
                    {error}
                  </p>
                )}

                <div className="welcome-actions">
                  <button
                    type="button"
                    onClick={() => {
                      setError("");
                      setPassword("");
                      setShowRegister(true);
                    }}
                  >
                    {t("registration.open")}
                  </button>
                  <button
                    type="button"
                    className="secondary"
                    onClick={() => {
                      setError("");
                      setShowLogin(true);
                    }}
                  >
                    {t("auth.login")}
                  </button>
                </div>
              </>
            ) : (
              <form className="welcome-login" onSubmit={login}>
                <h2>{t("auth.login")}</h2>
                <p className="muted">{t("auth.subtitle")}</p>

                <label>
                  {t("auth.email")}
                  <input
                    type="email"
                    autoComplete="username"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    required
                    disabled={signingIn}
                  />
                </label>

                <label>
                  {t("auth.password")}
                  <input
                    type="password"
                    autoComplete="current-password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    required
                    disabled={signingIn}
                  />
                </label>

                {error && (
                  <p className="error" role="alert">
                    {error}
                  </p>
                )}

                <button type="submit" disabled={signingIn}>
                  {signingIn ? t("auth.loggingIn") : t("auth.login")}
                </button>
                <button
                  type="button"
                  className="secondary"
                  disabled={signingIn}
                  onClick={() => {
                    setPassword("");
                    setError("");
                    setShowLogin(false);
                  }}
                >
                  {t("welcome.back", { defaultValue: "Назад" })}
                </button>
              </form>
            )}
          </section>
        </div>
      </main>
    );
  }

  if (profileStatus !== "ready") {
    return (
      <main className="container">
        <section className="panel">
          <div className="toolbar">
            <h1>{t("app.title")}</h1>
            <LanguageSwitcher />
          </div>

          {profileStatus === "error" ? (
            <>
              <p className="error" role="alert">
                {profileError}
              </p>
              <button
                type="button"
                onClick={() => {
                  setProfileError("");
                  setProfileStatus("loading");
                  setProfileRetry((value) => value + 1);
                }}
              >
                {t("setup.retry", { defaultValue: "Попробовать снова" })}
              </button>
            </>
          ) : (
            <p className="muted" role="status">
              {t("setup.loading", {
                defaultValue: "Загружаем ваш профиль…",
              })}
            </p>
          )}

          <button type="button" className="secondary" onClick={logout}>
            {t("auth.logout")}
          </button>
        </section>
      </main>
    );
  }

  if (setupStep) {
    return (
      <main className="container">
        <header className="toolbar" style={{ marginBottom: 24 }}>
          <div>
            <h1>{t("app.title")}</h1>
            <p className="muted">
              {t("setup.subtitle", {
                defaultValue: "Настроим ваш кабинет перед началом работы",
              })}
            </p>
          </div>

          <div className="toolbar">
            <LanguageSwitcher />
            <button
              type="button"
              className="secondary"
              onClick={logout}
              disabled={finishingSetup}
            >
              {t("auth.logout")}
            </button>
          </div>
        </header>

        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}

        {finishingSetup && (
          <p className="muted" role="status">
            {t("setup.saving", { defaultValue: "Сохраняем настройки…" })}
          </p>
        )}

        {setupStep === "services" && (
          <ServicesPanel
            token={token}
            onboarding
            onContinue={() => {
              sessionStorage.setItem("setupStep", "clients");
              setError("");
              setSetupStep("clients");
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          />
        )}

        {setupStep === "clients" && (
          <ClientsPanel
            token={token}
            onboarding
            onContinue={finishingSetup ? undefined : finishSetup}
          />
        )}
      </main>
    );
  }

  const appointmentActionBusy =
    updatingId !== null ||
    rescheduling !== null ||
    editing !== null ||
    completing !== null;

  const historyProps = {
    token,
    onComplete: openCompletion,
    appointmentsRevision: reload,
    completionOpen: completing !== null,
  };

  return (
    <main className="container app-shell">
      <header className="toolbar app-header">
        <div>
          <h1>{t("app.title")}</h1>
          <p className="muted">{t("app.timezone")}</p>
        </div>

        <div className="toolbar">
          <LanguageSwitcher />
          <button type="button" className="secondary" onClick={logout}>
            {t("auth.logout")}
          </button>
        </div>
      </header>

      <nav
        className="toolbar app-navigation"
        aria-label={
          {
            ru: "Разделы кабинета",
            uk: "Розділи кабінету",
            cs: "Sekce aplikace",
            en: "App sections",
          }[language] || "App sections"
        }
      >
        {[
          ["appointments", t("tabs.appointments"), "▦"],
          [
            "history",
            { ru: "История", uk: "Історія", cs: "Historie", en: "History" }[
              language
            ] || "History",
            "◷",
          ],
          [
            "finances",
            { ru: "Финансы", uk: "Фінанси", cs: "Finance", en: "Finances" }[
              language
            ] || "Finances",
            "↗",
          ],
          ["clients", t("tabs.clients"), "♙"],
          ["services", t("tabs.services"), "✧"],
          ["materials", t("materials.title"), "▤"],
          [
            "assistant",
            t("assistant.title", { defaultValue: "Ассистент" }),
            "✦",
          ],
          ["subscriptions", subscriptionLabels.title, "◇"],
        ].map(([id, title, icon]) => (
          <button
            key={id}
            type="button"
            className={`secondary app-nav-button ${activeTab === id ? "is-active" : ""}`}
            aria-pressed={activeTab === id}
            onClick={() => openTab(id)}
          >
            <span className="app-nav-icon" aria-hidden="true">
              {icon}
            </span>
            <span className="app-nav-label">{title}</span>
          </button>
        ))}
      </nav>

      {completing && (
        <div id="appointment-completion" className="appointment-form-anchor">
          <AppointmentCompleteForm
            key={completing.id}
            token={token}
            appointment={completing}
            onCancel={() => setCompleting(null)}
            onCompleted={() => {
              setCompleting(null);
              setReload((value) => value + 1);
            }}
          />
        </div>
      )}

      {activeTab === "appointments" && (
        <>
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          {loading && <p className="muted">{t("appointments.loading")}</p>}

          <AppointmentCalendar
            token={token}
            appointments={appointments}
            appointmentsRevision={reload}
            currentTime={currentTime}
            date={calendarDate}
            view={calendarView}
            loading={loading}
            disabled={loading || showForm || appointmentActionBusy}
            selectedId={selectedAppointmentId}
            onComplete={openCompletion}
            onDateChange={(date) => {
              setCalendarDate(date);
              setSelectedAppointmentId(null);
            }}
            onViewChange={(view) => {
              setCalendarView(view);
              setSelectedAppointmentId(null);
            }}
            onRefresh={() => setReload((value) => value + 1)}
            onCreate={(startsAt) => {
              setInitialStartsAt(startsAt);
              setSelectedAppointmentId(null);
              setShowForm(true);
              scrollToAppointmentDetails();
            }}
            onSelect={(appointment) => {
              setSelectedAppointmentId(appointment.id);
              scrollToAppointmentDetails();
            }}
          />

          <div id="appointment-details" className="appointment-form-anchor">
            {selectedAppointmentId !== null && (
              <div className="toolbar">
                <h2>{t("calendar.details")}</h2>
                <button
                  type="button"
                  className="secondary"
                  disabled={showForm || appointmentActionBusy}
                  onClick={() => setSelectedAppointmentId(null)}
                >
                  {t("calendar.closeDetails")}
                </button>
              </div>
            )}
          </div>

          {showForm && (
            <div className="appointment-form-anchor">
              <AppointmentForm
                key={initialStartsAt || "new"}
                token={token}
                initialStartsAt={initialStartsAt}
                onCancel={() => {
                  setShowForm(false);
                  setInitialStartsAt("");
                }}
                onCreated={(appointment) => {
                  setCalendarDate(
                    DateTime.fromISO(appointment.starts_at, {
                      zone: CALENDAR_ZONE,
                    }).toISODate(),
                  );
                  setSelectedAppointmentId(appointment.id);
                  setShowForm(false);
                  setInitialStartsAt("");
                  setReload((value) => value + 1);
                }}
              />
            </div>
          )}

          {rescheduling && (
            <div className="appointment-form-anchor">
              <AppointmentRescheduleForm
                key={rescheduling.id}
                token={token}
                appointment={rescheduling}
                onCancel={() => setRescheduling(null)}
                onSaved={(appointment) => {
                  setCalendarDate(
                    DateTime.fromISO(appointment.starts_at, {
                      zone: CALENDAR_ZONE,
                    }).toISODate(),
                  );
                  setSelectedAppointmentId(appointment.id);
                  setRescheduling(null);
                  setReload((value) => value + 1);
                }}
              />
            </div>
          )}

          {editing && (
            <div style={{ marginTop: 24, marginBottom: 24 }}>
              <AppointmentEditForm
                key={editing.id}
                token={token}
                appointment={editing}
                onCancel={() => setEditing(null)}
                onSaved={() => {
                  setEditing(null);
                  setReload((value) => value + 1);
                }}
              />
            </div>
          )}

          <section className="appointments">
            {appointments
              .filter((appointment) => appointment.id === selectedAppointmentId)
              .map((appointment) => {
                const canComplete = isUnfinishedAppointment(
                  appointment,
                  currentTime,
                );

                return (
                  <article className="panel" key={appointment.id}>
                    <div className="toolbar">
                      <h2>
                        {dateFormat.format(new Date(appointment.starts_at))}
                      </h2>
                      <span className={`status ${appointment.status}`}>
                        {t(`appointments.statuses.${appointment.status}`, {
                          defaultValue: appointment.status,
                        })}
                      </span>
                    </div>

                    <p className="time">
                      {timeFormat.format(new Date(appointment.starts_at))}
                      {" — "}
                      {timeFormat.format(new Date(appointment.ends_at))}
                    </p>

                    <p className="muted">
                      {clients.find(
                        (client) =>
                          String(client.id) === String(appointment.client),
                      )?.name ||
                        t("appointments.client", { id: appointment.client })}
                    </p>

                    <ul>
                      {(appointment.items || []).map((item) => (
                        <li key={item.id}>{item.name}</li>
                      ))}
                    </ul>

                    <p className="muted">
                      {t("appointments.minutes", {
                        count: appointment.total_duration_minutes,
                      })}
                    </p>

                    {appointment.notes && (
                      <p className="notes">{appointment.notes}</p>
                    )}

                    {appointment.status === "completed" && (
                      <div className="completion-summary">
                        <h3>{t("completion.usedMaterials")}</h3>
                        {appointment.material_usages?.length > 0 ? (
                          <ul>
                            {appointment.material_usages.map((usage) => (
                              <li key={usage.id}>
                                {usage.name}
                                {" — "}
                                {Number(usage.quantity).toLocaleString(locale, {
                                  maximumFractionDigits: 3,
                                })}{" "}
                                {t(`materials.units.${usage.unit}`)}
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <p className="muted">
                            {t("completion.noRecordedMaterials")}
                          </p>
                        )}
                      </div>
                    )}

                    {appointment.status === "scheduled" && (
                      <div className="toolbar" style={{ marginTop: 16 }}>
                        <button
                          type="button"
                          disabled={appointmentActionBusy || !canComplete}
                          title={
                            !canComplete
                              ? t(
                                  "backendErrors.appointment_completion_too_early",
                                )
                              : undefined
                          }
                          onClick={() => openCompletion(appointment)}
                        >
                          {t("completion.submit")}
                        </button>

                        <button
                          type="button"
                          className="secondary"
                          disabled={appointmentActionBusy}
                          onClick={() => {
                            setShowForm(false);
                            setRescheduling(null);
                            setEditing(appointment);
                          }}
                        >
                          {t("appointments.edit")}
                        </button>

                        <button
                          type="button"
                          className="secondary"
                          disabled={appointmentActionBusy}
                          onClick={() => {
                            setShowForm(false);
                            setEditing(null);
                            setRescheduling(appointment);
                          }}
                        >
                          {t("appointments.reschedule")}
                        </button>

                        <button
                          type="button"
                          className="secondary"
                          disabled={appointmentActionBusy}
                          onClick={() => cancelAppointment(appointment)}
                        >
                          {updatingId === appointment.id
                            ? t("appointments.cancelling")
                            : t("appointments.cancel")}
                        </button>
                      </div>
                    )}
                  </article>
                );
              })}
          </section>
        </>
      )}

      {activeTab === "clients" && <ClientsPanel {...historyProps} />}
      {activeTab === "history" && <AppointmentHistory {...historyProps} />}
      {activeTab === "finances" && <FinancesPanel token={token} />}
      {activeTab === "services" && <ServicesPanel token={token} />}
      {activeTab === "materials" && <MaterialsPanel token={token} />}

      {activeTab === "subscriptions" && (
        <Subscriptions language={language} activePlanId={activePlanId} />
      )}

      {activeTab === "assistant" && !canUseChat && (
        <section className="panel" aria-labelledby="assistant-access-heading">
          <h2 id="assistant-access-heading">
            {t("assistant.title", { defaultValue: "Ассистент" })}
          </h2>

          <p className="muted">
            {activePlanId === null
              ? subscriptionLabels.unknown
              : subscriptionLabels.chatLocked}
          </p>

          <button type="button" onClick={() => openTab("subscriptions")}>
            {subscriptionLabels.viewPlans}
          </button>
        </section>
      )}

      {canUseChat && (
        <AssistantPanel
          token={token}
          isOpen={activeTab === "assistant"}
          canUseVoice={canUseVoice}
          onSessionExpired={() => {
            logout();
            setShowLogin(true);
            setError(t("apiErrors.sessionExpired"));
          }}
          onAppointmentsChanged={() => setReload((value) => value + 1)}
        />
      )}
    </main>
  );
}
