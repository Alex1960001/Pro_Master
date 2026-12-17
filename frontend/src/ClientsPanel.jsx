import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import i18n from "./i18n";
import formatApiError from "./formatApiError";
import ClientHistory from "./ClientHistory";
import { isUnfinishedAppointment } from "./appointmentStatus";
import "./ClientsPanel.css";

const emptyForm = {
  name: "",
  phone: "",
  email: "",
  instagram: "",
  notes: "",
};

function normalizeInstagram(value) {
  const text = value.trim();
  if (!text) return "";

  const username = text
    .replace(/^(?:https?:\/\/)?(?:www\.)?instagram\.com\//i, "")
    .replace(/^@/, "")
    .replace(/[?#].*$/, "")
    .replace(/\/$/, "");

  if (!/^[a-zA-Z0-9._]{1,30}$/.test(username) || /^\.+$/.test(username)) {
    return null;
  }

  return `https://www.instagram.com/${username}/`;
}

function InstagramLink({ value }) {
  const text = String(value ?? "").trim();

  const username = text
    .replace(/^(?:https?:\/\/)?(?:www\.)?instagram\.com\//i, "")
    .replace(/^@/, "")
    .replace(/[?#].*$/, "")
    .replace(/\/$/, "");

  if (!/^[a-zA-Z0-9._]{1,30}$/.test(username) || /^\.+$/.test(username)) {
    return text;
  }

  return (
    <a
      href={`https://www.instagram.com/${username}/`}
      target="_blank"
      rel="noopener noreferrer"
    >
      @{username}
    </a>
  );
}

async function request(url, token, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
  });

  const text = await response.text();
  let data = null;

  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      throw new Error(
        i18n.t("apiErrors.invalidJson", { status: response.status }),
      );
    }
  }

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error(i18n.t("apiErrors.sessionExpired"));
    }

    throw new Error(formatApiError(data, response.status));
  }

  return data;
}

export default function ClientsPanel({
  token,
  onboarding = false,
  onContinue,
  onComplete,
  appointmentsRevision = 0,
  completionOpen = false,
}) {
  const { t } = useTranslation();
  const formRef = useRef(null);
  const [clients, setClients] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({ ...emptyForm });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [reload, setReload] = useState(0);
  const [search, setSearch] = useState("");
  const [historyClientId, setHistoryClientId] = useState(null);
  const [reminderAppointments, setReminderAppointments] = useState([]);
  const [reminderError, setReminderError] = useState("");
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    async function loadReminderAppointments() {
      setReminderError("");
      setReminderAppointments([]);

      try {
        let url = "/api/appointments/";
        const result = [];

        while (url) {
          const data = await request(url, token, {
            signal: controller.signal,
          });

          if (Array.isArray(data)) {
            result.push(...data);
            break;
          }

          if (!Array.isArray(data?.results)) {
            throw new Error(i18n.t("apiErrors.invalidList"));
          }

          result.push(...data.results);

          if (data.next) {
            const next = new URL(data.next, window.location.origin);
            url = next.pathname + next.search;
          } else {
            url = null;
          }
        }

        if (!controller.signal.aborted) {
          setReminderAppointments(result);
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setReminderError(err.message);
        }
      }
    }

    loadReminderAppointments();
    return () => controller.abort();
  }, [token, appointmentsRevision]);

  const unfinishedByClient = new Map();

  for (const appointment of reminderAppointments) {
    if (!isUnfinishedAppointment(appointment, now)) continue;

    const id =
      appointment.client_id ??
      (typeof appointment.client === "object"
        ? appointment.client?.id
        : appointment.client);

    if (id == null) continue;

    const key = String(id);
    unfinishedByClient.set(key, (unfinishedByClient.get(key) ?? 0) + 1);
  }

  const query = search.trim().toLocaleLowerCase();

  const filteredClients = clients.filter((client) =>
    [client.name, client.phone, client.email, client.instagram].some((value) =>
      String(value || "")
        .toLocaleLowerCase()
        .includes(query),
    ),
  );

  useEffect(() => {
    const controller = new AbortController();

    async function loadClients() {
      setLoading(true);
      setError("");

      try {
        let url = "/api/clients/";
        const result = [];

        while (url) {
          const data = await request(url, token, {
            signal: controller.signal,
          });

          if (Array.isArray(data)) {
            result.push(...data);
            break;
          }

          if (!Array.isArray(data?.results)) {
            throw new Error(i18n.t("apiErrors.invalidList"));
          }

          result.push(...data.results);

          if (data.next) {
            const next = new URL(data.next, window.location.origin);
            url = next.pathname + next.search;
          } else {
            url = null;
          }
        }

        if (!controller.signal.aborted) {
          setClients(result);
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(err.message);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadClients();
    return () => controller.abort();
  }, [token, reload]);

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  }

  function resetForm() {
    setEditingId(null);
    setForm({ ...emptyForm });
  }

  function startEditing(client) {
    setEditingId(client.id);

    setForm({
      name: client.name || "",
      phone: client.phone || "",
      email: client.email || "",
      instagram: client.instagram || "",
      notes: client.notes || "",
    });

    setError("");
    setSuccess("");
    requestAnimationFrame(() => {
      formRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (!form.name.trim()) {
      setError(t("panels.clients.nameRequired"));
      return;
    }

    const instagram = normalizeInstagram(form.instagram);

    if (instagram === null) {
      setError(
        t("panels.clients.instagramInvalid", {
          defaultValue: "Укажите ник Instagram или ссылку на профиль.",
        }),
      );
      return;
    }

    setSaving(true);

    try {
      const isEditing = editingId !== null;

      await request(
        isEditing ? `/api/clients/${editingId}/` : "/api/clients/",
        token,
        {
          method: isEditing ? "PATCH" : "POST",
          body: JSON.stringify({
            name: form.name.trim(),
            phone: form.phone.trim(),
            email: form.email.trim(),
            instagram,
            notes: form.notes.trim(),
          }),
        },
      );

      resetForm();

      setSuccess(
        isEditing ? "panels.clients.updated" : "panels.clients.created",
      );

      setReload((value) => value + 1);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="clients-section">
      {onboarding && (
        <div className="panel setup-intro">
          <span className="setup-step">
            {t("setup.clients.step", {
              defaultValue: "Шаг 2 из 2",
            })}
          </span>

          <h2>
            {t("setup.clients.title", {
              defaultValue: "Добавьте клиентов",
            })}
          </h2>

          <p className="muted">
            {t("setup.clients.description", {
              defaultValue:
                "Добавьте первого клиента, чтобы затем выбрать его при создании записи. Этот шаг можно пропустить.",
            })}
          </p>
        </div>
      )}

      <div className="toolbar">
        <h2>{t("panels.clients.title")}</h2>
        <span className="client-count">{clients.length}</span>
      </div>

      {error && (
        <p className="error" role="alert" style={{ whiteSpace: "pre-wrap" }}>
          {error}
        </p>
      )}

      {success && (
        <p className="success-message" role="status">
          {t(success)}
        </p>
      )}

      <div className="clients-layout">
        <form
          ref={formRef}
          className="panel client-form"
          onSubmit={handleSubmit}
        >
          <h2>
            {editingId !== null
              ? t("panels.clients.editing")
              : t("panels.clients.add")}
          </h2>

          {[
            ["name", "text"],
            ["phone", "tel"],
            ["email", "email"],
            ["instagram", "text"],
          ].map(([name, type]) => (
            <label key={name}>
              {t(`panels.clients.${name}`)}
              <input
                type={type}
                name={name}
                value={form[name]}
                onChange={handleChange}
                required={name === "name"}
                disabled={saving}
              />
            </label>
          ))}

          <label>
            {t("form.notes")}
            <textarea
              name="notes"
              rows={3}
              value={form.notes}
              onChange={handleChange}
              disabled={saving}
            />
          </label>

          <button type="submit" disabled={saving}>
            {saving
              ? t("form.saving")
              : editingId !== null
                ? t("form.saveChanges")
                : t("panels.clients.add")}
          </button>

          {editingId !== null && (
            <button
              type="button"
              className="secondary"
              onClick={resetForm}
              disabled={saving}
            >
              {t("panels.cancelEditing")}
            </button>
          )}
        </form>

        <div className="clients-content">
          <div className="panel clients-search">
            <label>
              {t("panels.clients.search", {
                defaultValue: "Поиск клиентов",
              })}
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={t("panels.clients.searchPlaceholder", {
                  defaultValue: "Имя, телефон, email или Instagram",
                })}
              />
            </label>
          </div>

          {reminderError && (
            <p className="error" role="alert">
              {t("clientHistory.remindersLoadError", {
                defaultValue: "Не удалось загрузить напоминания о записях.",
              })}{" "}
              {reminderError}
            </p>
          )}

          {loading ? (
            <p className="muted" role="status">
              {t("panels.clients.loading")}
            </p>
          ) : (
            <div className="clients-list">
              {filteredClients.length === 0 && (
                <div className="panel clients-empty">
                  {clients.length === 0
                    ? t("panels.clients.empty")
                    : t("panels.clients.noResults", {
                        defaultValue: "Клиенты не найдены",
                      })}
                </div>
              )}

              {filteredClients.map((client) => (
                <article className="panel client-card" key={client.id}>
                  <div className="client-heading">
                    <span className="client-avatar" aria-hidden="true">
                      {client.name?.trim().slice(0, 1).toLocaleUpperCase() ||
                        "•"}
                    </span>

                    <h2>{client.name}</h2>
                  </div>

                  <div className="client-details">
                    {client.phone && (
                      <p>
                        <span>{t("panels.clients.phone")}</span>
                        <a href={`tel:${client.phone.replace(/[^\d+]/g, "")}`}>
                          {client.phone}
                        </a>
                      </p>
                    )}

                    {client.email && (
                      <p>
                        <span>{t("panels.clients.email")}</span>
                        <a href={`mailto:${client.email}`}>{client.email}</a>
                      </p>
                    )}

                    {client.instagram && (
                      <p>
                        <span>{t("panels.clients.instagram")}</span>
                        <InstagramLink value={client.instagram} />
                      </p>
                    )}
                  </div>

                  {client.notes && <p className="notes">{client.notes}</p>}

                  <div className="client-actions">
                    <button
                      type="button"
                      className="secondary"
                      onClick={() => startEditing(client)}
                      disabled={saving}
                    >
                      {t("panels.edit")}
                    </button>

                    {unfinishedByClient.has(String(client.id)) && (
                      <button
                        type="button"
                        className="secondary history-reminder"
                        onClick={() => setHistoryClientId(client.id)}
                        aria-expanded={historyClientId === client.id}
                      >
                        {t("clientHistory.unfinishedCount", {
                          defaultValue: "Незавершённые записи: {{count}}",
                          count: unfinishedByClient.get(String(client.id)),
                        })}
                      </button>
                    )}

                    <button
                      type="button"
                      className="secondary history-button"
                      aria-expanded={historyClientId === client.id}
                      onClick={() =>
                        setHistoryClientId((current) =>
                          current === client.id ? null : client.id,
                        )
                      }
                    >
                      {historyClientId === client.id
                        ? t("clientHistory.hide", {
                            defaultValue: "Скрыть историю",
                          })
                        : t("clientHistory.show", {
                            defaultValue: "История",
                          })}
                    </button>
                  </div>

                  {historyClientId === client.id && (
                    <ClientHistory
                      key={client.id}
                      clientId={client.id}
                      token={token}
                      now={now}
                      onComplete={onComplete}
                      appointmentsRevision={appointmentsRevision}
                      completionOpen={completionOpen}
                    />
                  )}
                </article>
              ))}
            </div>
          )}
        </div>
      </div>

      {onboarding && (
        <div className="panel setup-footer">
          <p className="muted">
            {t("setup.clients.later", {
              defaultValue:
                "Вы сможете добавлять и редактировать клиентов в своём кабинете.",
            })}
          </p>

          <button
            type="button"
            disabled={loading || saving || typeof onContinue !== "function"}
            onClick={() => {
              const hasDraft =
                editingId !== null ||
                Object.values(form).some((value) => value.trim() !== "");

              if (
                hasDraft &&
                !window.confirm(
                  t("setup.unsavedConfirm", {
                    defaultValue:
                      "В форме есть несохранённые изменения. Перейти дальше без их сохранения?",
                  }),
                )
              ) {
                return;
              }

              onContinue();
            }}
          >
            {clients.length > 0
              ? t("setup.clients.continue", {
                  defaultValue: "Перейти к календарю →",
                })
              : t("setup.clients.skip", {
                  defaultValue: "Пропустить и открыть календарь →",
                })}
          </button>
        </div>
      )}
    </section>
  );
}
