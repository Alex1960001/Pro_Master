import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import i18n from "./i18n";
import formatApiError from "./formatApiError";
import DatePicker from "./DatePicker";
import "./MaterialPurchases.css";

function today() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Prague",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const get = (type) => parts.find((part) => part.type === type).value;

  return `${get("year")}-${get("month")}-${get("day")}`;
}

async function request(url, token, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
  });

  if (response.status === 401) {
    throw new Error(i18n.t("apiErrors.sessionExpired"));
  }

  const text = await response.text();
  let data = null;

  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      throw new Error(
        i18n.t("apiErrors.invalidJson", {
          status: response.status,
        }),
      );
    }
  }

  if (!response.ok) {
    throw new Error(
      formatApiError(data, response.status, {
        material: "materials.name",
        purchased_at: "purchases.date",
        quantity: "purchases.quantity",
        total_price: "purchases.total",
        notes: "form.notes",
      }),
    );
  }

  return data;
}

export default function MaterialPurchases({ material, token, onSaved }) {
  const { t, i18n } = useTranslation();

  const [date, setDate] = useState(today);
  const [quantity, setQuantity] = useState("");
  const [total, setTotal] = useState("");
  const [notes, setNotes] = useState("");

  const [purchases, setPurchases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [reload, setReload] = useState(0);

  // Сохраняем идентификатор для повторной отправки того же запроса.
  const operation = useRef(null);
  const submitting = useRef(false);

  const locale = i18n.resolvedLanguage || "ru";
  const unit = t(`materials.units.${material.unit}`);

  function number(value, digits = 3) {
    return Number(value).toLocaleString(locale, {
      maximumFractionDigits: digits,
    });
  }

  useEffect(() => {
    const controller = new AbortController();

    async function loadPurchases() {
      setLoading(true);
      setError("");

      try {
        let url = "/api/material-purchases/";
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
          setPurchases(
            result.filter((purchase) => purchase.material === material.id),
          );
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

    loadPurchases();

    return () => controller.abort();
  }, [token, material.id, reload]);

  async function handleSubmit(event) {
    event.preventDefault();

    if (submitting.current) return;

    setError("");
    setSuccess(false);

    const payload = {
      material: material.id,
      purchased_at: date,
      quantity,
      total_price: total,
      notes: notes.trim(),
    };

    const signature = JSON.stringify(payload);

    if (!operation.current || operation.current.signature !== signature) {
      operation.current = {
        signature,
        id: crypto.randomUUID(),
      };
    }

    submitting.current = true;
    setSaving(true);

    try {
      await request("/api/material-purchases/", token, {
        method: "POST",
        body: JSON.stringify({
          ...payload,
          operation_id: operation.current.id,
        }),
      });
    } catch (err) {
      setError(err.message);
      return;
    } finally {
      submitting.current = false;
      setSaving(false);
    }

    operation.current = null;
    setQuantity("");
    setTotal("");
    setNotes("");
    setSuccess(true);
    setReload((value) => value + 1);
    onSaved();
  }

  const previewCost =
    Number(quantity) > 0 && total !== ""
      ? Number(total) / Number(quantity)
      : null;

  return (
    <section className="material-purchases">
      <h3>{t("purchases.title")}</h3>

      {error && (
        <p className="error" role="alert" style={{ whiteSpace: "pre-wrap" }}>
          {error}
        </p>
      )}

      {success && (
        <p className="success-message" role="status">
          {t("purchases.saved")}
        </p>
      )}

      {material.is_active && (
        <form className="purchase-form" onSubmit={handleSubmit}>
          <DatePicker
            label={t("purchases.date")}
            value={date}
            onChange={setDate}
            disabled={saving}
          />

          <label>
            {t("purchases.quantity")} · {unit}
            <input
              type="number"
              min={material.unit === "pcs" ? "1" : "0.001"}
              max="999999999.999"
              step={material.unit === "pcs" ? "1" : "0.001"}
              value={quantity}
              onChange={(event) => setQuantity(event.target.value)}
              required
              disabled={saving}
            />
          </label>

          <label>
            {t("purchases.total")}
            <input
              type="number"
              min="0"
              max="9999999999.99"
              step="0.01"
              value={total}
              onChange={(event) => setTotal(event.target.value)}
              required
              disabled={saving}
            />
          </label>

          <p className="muted">{t("purchases.hint")}</p>

          {previewCost !== null && (
            <p className="material-cost-preview">
              {t("materials.unitCost")}:{" "}
              <strong>{number(previewCost, 6)}</strong>
              {" / "}
              {unit}
            </p>
          )}

          <label>
            {t("form.notes")}
            <textarea
              rows={2}
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              disabled={saving}
            />
          </label>

          <button type="submit" disabled={saving}>
            {saving ? t("form.saving") : t("purchases.submit")}
          </button>
        </form>
      )}

      <h3>{t("purchases.history")}</h3>

      {loading ? (
        <p className="muted" role="status">
          {t("purchases.loading")}
        </p>
      ) : (
        <div className="purchase-list">
          {!error && purchases.length === 0 && (
            <p className="muted">{t("purchases.empty")}</p>
          )}

          {purchases.map((purchase) => (
            <article className="purchase-entry" key={purchase.id}>
              <div className="toolbar">
                <time dateTime={purchase.purchased_at}>
                  {new Date(
                    `${purchase.purchased_at}T12:00:00`,
                  ).toLocaleDateString(locale)}
                </time>

                <strong>
                  +{number(purchase.quantity)} {unit}
                </strong>
              </div>

              <p>
                {t("purchases.total")}: {number(purchase.total_price, 2)}
              </p>

              <p className="muted">
                {t("materials.unitCost")}: {number(purchase.unit_cost, 6)} /{" "}
                {unit}
              </p>

              {purchase.notes && <p className="notes">{purchase.notes}</p>}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
