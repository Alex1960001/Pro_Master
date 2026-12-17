import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import i18n from "./i18n";
import formatApiError from "./formatApiError";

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

    throw new Error(
      formatApiError(data, response.status, {
        name: "panels.services.name",
        price: "panels.services.price",
        duration_minutes: "panels.services.duration",
        description: "panels.services.description",
      }),
    );
  }

  return data;
}

export default function ServicesPanel({
  token,
  onboarding = false,
  onContinue,
}) {
  const { t } = useTranslation();

  const locale =
    {
      ru: "ru-RU",
      uk: "uk-UA",
      cs: "cs-CZ",
      en: "en-GB",
    }[i18n.resolvedLanguage] || "ru-RU";
  const [services, setServices] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [duration, setDuration] = useState("");
  const [description, setDescription] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [reload, setReload] = useState(0);
  const [search, setSearch] = useState("");

  const query = search.trim().toLocaleLowerCase();

  const filteredServices = services.filter((service) =>
    [service.name, service.description].some((value) =>
      String(value || "")
        .toLocaleLowerCase()
        .includes(query),
    ),
  );

  useEffect(() => {
    const controller = new AbortController();

    async function loadServices() {
      setLoading(true);
      setError("");

      try {
        let url = "/api/services/";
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
          setServices(result);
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

    loadServices();

    return () => controller.abort();
  }, [token, reload]);
  function resetForm() {
    setEditingId(null);
    setName("");
    setPrice("");
    setDuration("");
    setDescription("");
  }

  function startEditing(service) {
    setEditingId(service.id);
    setName(service.name);
    setPrice(String(service.price));
    setDuration(String(service.duration_minutes));
    setDescription(service.description || "");
    setError("");
    setSuccess("");
  }

  async function toggleActive(service) {
    setError("");
    setSuccess("");
    setSaving(true);

    try {
      await request(`/api/services/${service.id}/`, token, {
        method: "PATCH",
        body: JSON.stringify({
          is_active: !service.is_active,
        }),
      });

      setSuccess(
        service.is_active
          ? "panels.services.disabled"
          : "panels.services.enabled",
      );
      setReload((value) => value + 1);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }
  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (!name.trim()) {
      setError(t("panels.services.nameRequired"));
      return;
    }

    setSaving(true);

    try {
      const isEditing = editingId !== null;

      const payload = {
        name: name.trim(),
        price,
        duration_minutes: Number(duration),
        description: description.trim(),
      };

      if (!isEditing) {
        payload.is_active = true;
      }

      await request(
        isEditing ? `/api/services/${editingId}/` : "/api/services/",
        token,
        {
          method: isEditing ? "PATCH" : "POST",
          body: JSON.stringify(payload),
        },
      );

      resetForm();
      setSuccess(
        isEditing ? "panels.services.updated" : "panels.services.created",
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
            {t("setup.services.step", {
              defaultValue: "Шаг 1 из 2",
            })}
          </span>

          <h2>
            {t("setup.services.title", {
              defaultValue: "Добавьте свои услуги",
            })}
          </h2>

          <p className="muted">
            {t("setup.services.description", {
              defaultValue:
                "Укажите название, стоимость и длительность. Добавьте хотя бы одну активную услугу, затем перейдите к клиентам.",
            })}
          </p>
        </div>
      )}
      <div className="toolbar">
        <h2>{t("panels.services.title")}</h2>
        <span className="client-count">{services.length}</span>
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
        <form className="panel client-form" onSubmit={handleSubmit}>
          <h2>
            {editingId !== null
              ? t("panels.services.editing")
              : t("panels.services.add")}
          </h2>

          <label>
            {t("panels.services.name")}
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder={t("panels.services.placeholder")}
              maxLength={150}
              required
              disabled={saving}
            />
          </label>

          <div className="service-form-row">
            <label>
              {t("panels.services.price")}
              <input
                type="number"
                min="0"
                max="99999999.99"
                step="0.01"
                value={price}
                onChange={(event) => setPrice(event.target.value)}
                required
                disabled={saving}
              />
            </label>

            <label>
              {t("panels.services.duration")}
              <input
                type="number"
                min="1"
                step="1"
                value={duration}
                onChange={(event) => setDuration(event.target.value)}
                required
                disabled={saving}
              />
            </label>
          </div>

          <label>
            {t("panels.services.description")}
            <textarea
              rows={3}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              disabled={saving}
            />
          </label>

          <button type="submit" disabled={saving}>
            {saving
              ? t("form.saving")
              : editingId !== null
                ? t("form.saveChanges")
                : t("panels.services.add")}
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
              {t("panels.services.search", {
                defaultValue: "Поиск услуг",
              })}
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={t("panels.services.searchPlaceholder", {
                  defaultValue: "Название или описание",
                })}
              />
            </label>
          </div>

          {loading ? (
            <p className="muted" role="status">
              {t("panels.services.loading")}
            </p>
          ) : (
            <div className="clients-list">
              {filteredServices.length === 0 && (
                <div className="panel clients-empty">
                  {services.length === 0
                    ? t("panels.services.empty")
                    : t("panels.services.noResults", {
                        defaultValue: "Услуги не найдены",
                      })}
                </div>
              )}

              {filteredServices.map((service) => (
                <article
                  className={`panel service-card ${
                    service.is_active ? "" : "service-card-inactive"
                  }`}
                  key={service.id}
                >
                  <div className="toolbar">
                    <h2>{service.name}</h2>

                    <span
                      className={`status ${
                        service.is_active
                          ? "service-active"
                          : "service-inactive"
                      }`}
                    >
                      {service.is_active
                        ? t("panels.services.active")
                        : t("panels.services.inactive")}
                    </span>
                  </div>

                  <div className="service-summary">
                    <strong className="service-price">
                      {t("panels.services.cost", {
                        price: Number(service.price).toLocaleString(locale),
                      })}
                    </strong>

                    <span className="service-duration">
                      {t("form.minutes", {
                        count: service.duration_minutes,
                      })}
                    </span>
                  </div>

                  {service.description && (
                    <p className="notes">{service.description}</p>
                  )}

                  <div className="service-actions">
                    <button
                      type="button"
                      className="secondary"
                      onClick={() => startEditing(service)}
                      disabled={saving}
                    >
                      {t("panels.edit")}
                    </button>

                    <button
                      type="button"
                      className="secondary"
                      onClick={() => toggleActive(service)}
                      disabled={saving}
                    >
                      {service.is_active
                        ? t("panels.services.disable")
                        : t("panels.services.enable")}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>

      {onboarding && (
        <div className="panel setup-footer">
          <p className="muted">
            {t("setup.services.later", {
              defaultValue:
                "Другие услуги можно добавить позже в своём кабинете.",
            })}
          </p>

          <button
            type="button"
            disabled={
              loading ||
              saving ||
              Boolean(error) ||
              !services.some((service) => service.is_active) ||
              typeof onContinue !== "function"
            }
            onClick={() => {
              const hasDraft =
                editingId !== null ||
                name.trim() !== "" ||
                price !== "" ||
                duration !== "" ||
                description.trim() !== "";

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
            {t("setup.services.continue", {
              defaultValue: "Далее: клиенты →",
            })}
          </button>
        </div>
      )}
    </section>
  );
}
