import i18n from "./i18n";

const fieldTranslationKeys = {
  starts_at: "form.dateTime",
  service_ids: "form.services",
  client: "form.client",
  email: "auth.email",
  password: "auth.password",
  display_name: "registration.displayName",

  name: "panels.clients.name",
  phone: "panels.clients.phone",
  instagram: "panels.clients.instagram",
  notes: "form.notes",
};

function translateMessage(value) {
  if (Array.isArray(value)) {
    return value.map(translateMessage).join(" ");
  }

  if (value && typeof value === "object") {
    return Object.entries(value)
      .map(([field, message]) => `${field}: ${translateMessage(message)}`)
      .join("\n");
  }

  const message = String(value);
  const key = `backendErrors.${message}`;

  return i18n.exists(key) ? i18n.t(key) : message;
}

export default function formatApiError(data, status, fieldKeys = {}) {
  if (!data || typeof data !== "object") {
    return i18n.t("apiErrors.requestFailed", { status });
  }

  if (Array.isArray(data)) {
    return translateMessage(data);
  }

  const messages = Object.entries(data).map(([field, value]) => {
    const message = translateMessage(value);

    if (field === "detail" || field === "non_field_errors") {
      return message;
    }

    const fieldKey = fieldKeys[field] || fieldTranslationKeys[field];
    const label = fieldKey ? i18n.t(fieldKey) : field;

    return `${label}: ${message}`;
  });

  return messages.join("\n") || i18n.t("apiErrors.requestFailed", { status });
}
