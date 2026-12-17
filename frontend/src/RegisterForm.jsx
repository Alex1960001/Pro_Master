import { useState } from "react";
import { useTranslation } from "react-i18next";
import LanguageSwitcher from "./LanguageSwitcher";
import formatApiError from "./formatApiError";

export default function RegisterForm({ onBack }) {
  const { t } = useTranslation();

  const [email, setEmail] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [created, setCreated] = useState(false);

  async function register(event) {
    event.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      const response = await fetch("/api/auth/register/", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: email.trim(),
          display_name: displayName.trim(),
          password,
        }),
      });

      const text = await response.text();
      let data = null;

      if (text) {
        try {
          data = JSON.parse(text);
        } catch {
          throw new Error(
            t("apiErrors.invalidJson", {
              status: response.status,
            }),
          );
        }
      }

      if (!response.ok) {
        throw new Error(formatApiError(data, response.status));
      }

      setPassword("");
      setCreated(true);
    } catch (err) {
      setError(err.message || t("registration.failed"));
    } finally {
      setSubmitting(false);
    }
  }

  if (created) {
    return (
      <main className="welcome-page">
        <section className="panel welcome-card welcome-login registration-card">
          <LanguageSwitcher />

          <h1>{t("registration.title")}</h1>
          <p role="status">{t("registration.success")}</p>

          <button type="button" onClick={() => onBack(email.trim())}>
            {t("registration.back")}
          </button>
        </section>
      </main>
    );
  }

  return (
    <main className="welcome-page">
      <form
        className="panel welcome-card welcome-login registration-card"
        onSubmit={register}
      >
        <LanguageSwitcher />

        <h1>{t("registration.title")}</h1>
        <p className="muted">
          {t("registration.setupDescription", {
            defaultValue:
              "Создайте аккаунт мастера. После входа настроим ваши услуги и добавим клиентов.",
          })}
        </p>

        <label>
          {t("registration.displayName")}
          <input
            type="text"
            autoComplete="name"
            value={displayName}
            onChange={(event) => setDisplayName(event.target.value)}
            disabled={submitting}
            required
          />
        </label>

        <label>
          {t("auth.email")}
          <input
            type="email"
            autoComplete="username"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            disabled={submitting}
            required
          />
        </label>

        <label>
          {t("auth.password")}
          <input
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            disabled={submitting}
            aria-describedby="registration-password-hint"
            required
          />
        </label>

        <p className="muted" id="registration-password-hint">
          {t("registration.hint")}
        </p>

        {error && (
          <p className="error" role="alert" style={{ whiteSpace: "pre-line" }}>
            {error}
          </p>
        )}

        <button type="submit" disabled={submitting}>
          {submitting ? t("registration.submitting") : t("registration.submit")}
        </button>

        <button
          type="button"
          className="secondary"
          disabled={submitting}
          onClick={() => onBack()}
        >
          {t("registration.back")}
        </button>
      </form>
    </main>
  );
}
