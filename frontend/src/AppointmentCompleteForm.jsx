import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import i18n from "./i18n";
import formatApiError from "./formatApiError";
import financialLabels from "./financialLabels";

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
    throw new Error(formatApiError(data, response.status));
  }

  return data;
}

export default function AppointmentCompleteForm({
  token,
  appointment,
  onCancel,
  onCompleted,
}) {
  const { t, i18n } = useTranslation();

  const [materials, setMaterials] = useState([]);
  const [rows, setRows] = useState([]);
  const [adjustmentAmount, setAdjustmentAmount] = useState("0");
  const [adjustmentNote, setAdjustmentNote] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);

  const submitting = useRef(false);
  const nextRowId = useRef(1);

  // После неопределённого результата повторяем тот же запрос.
  const pendingPayload = useRef(null);
  const [retryOnly, setRetryOnly] = useState(false);

  const locale = i18n.resolvedLanguage || "ru";
  const finance = financialLabels(locale);

  const normalizedAdjustment = adjustmentAmount.trim().replace(",", ".");
  const adjustmentValue = Number(normalizedAdjustment || "0");

  const adjustmentValid =
    /^[+-]?\d+(?:\.\d{1,2})?$/.test(normalizedAdjustment || "0") &&
    Number.isFinite(adjustmentValue) &&
    Math.abs(adjustmentValue) <= 99999999.99;

  const servicesCents = Math.round(Number(appointment.total_price) * 100);

  const adjustmentCents = adjustmentValid
    ? Math.round(adjustmentValue * 100)
    : 0;

  const finalCents = servicesCents + adjustmentCents;

  function number(value, digits = 2) {
    return Number(value).toLocaleString(locale, {
      maximumFractionDigits: digits,
    });
  }

  useEffect(() => {
    const controller = new AbortController();

    async function loadMaterials() {
      setLoading(true);
      setLoadError("");

      try {
        let url = "/api/materials/?is_active=true";
        const all = [];

        while (url) {
          const data = await request(url, token, {
            signal: controller.signal,
          });

          if (Array.isArray(data)) {
            all.push(...data);
            break;
          }

          if (!Array.isArray(data?.results)) {
            throw new Error(i18n.t("apiErrors.invalidList"));
          }

          all.push(...data.results);

          if (data.next) {
            const next = new URL(data.next, window.location.origin);
            url = next.pathname + next.search;
          } else {
            url = null;
          }
        }

        if (!controller.signal.aborted) {
          setMaterials(all);
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setLoadError(err.message);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadMaterials();

    return () => controller.abort();
  }, [token, reload]);

  function addRow() {
    const id = nextRowId.current++;

    setRows((current) => [...current, { id, material: "", quantity: "" }]);
  }

  function changeRow(id, field, value) {
    setRows((current) =>
      current.map((row) => (row.id === id ? { ...row, [field]: value } : row)),
    );
    setError("");
  }

  function findMaterial(row) {
    return materials.find((material) => String(material.id) === row.material);
  }

  const estimatedCost = rows.reduce((total, row) => {
    const material = findMaterial(row);

    if (!material || Number(row.quantity) <= 0) return total;

    // Предварительная оценка; окончательный расчёт делает сервер.
    const cost = Number(row.quantity) * Number(material.average_unit_cost);

    return total + Math.round((cost + Number.EPSILON) * 100) / 100;
  }, 0);

  async function handleSubmit(event) {
    event.preventDefault();

    if (submitting.current) return;

    setError("");

    let payload = pendingPayload.current;

    if (!payload) {
      if (!adjustmentValid) {
        setError(finance.invalid);
        return;
      }

      if (finalCents < 0) {
        setError(finance.tooMuch);
        return;
      }
      const ids = rows.map((row) => row.material);

      if (new Set(ids).size !== ids.length) {
        setError(t("backendErrors.appointment_duplicate_material"));
        return;
      }

      for (const row of rows) {
        const material = findMaterial(row);
        const quantity = Number(row.quantity);

        if (!material || !Number.isFinite(quantity) || quantity <= 0) {
          setError(t("completion.invalidRow"));
          return;
        }

        if (quantity > Number(material.stock_quantity)) {
          setError(
            t("completion.insufficient", {
              name: material.name,
            }),
          );
          return;
        }

        if (material.unit === "pcs" && !Number.isInteger(quantity)) {
          setError(t("backendErrors.material_quantity_whole_required"));
          return;
        }
      }

      const confirmed = window.confirm(
        t(rows.length === 0 ? "completion.confirmEmpty" : "completion.confirm"),
      );

      if (!confirmed) return;

      payload = {
        materials: rows.map((row) => ({
          material: Number(row.material),
          quantity: row.quantity,
        })),
        adjustment_amount: (adjustmentCents / 100).toFixed(2),
        adjustment_note: adjustmentNote.trim(),
      };
    }

    pendingPayload.current = payload;
    submitting.current = true;
    setSaving(true);

    let completed;

    try {
      completed = await request(
        `/api/appointments/${appointment.id}/complete/`,
        token,
        {
          method: "POST",
          body: JSON.stringify(payload),
        },
      );
    } catch (err) {
      // Сохранение могло пройти, даже если ответ не дошёл.
      // Поэтому оставляем тот же расход для повторной отправки.
      setRetryOnly(true);
      setError(err.message);
      return;
    } finally {
      submitting.current = false;
      setSaving(false);
    }

    pendingPayload.current = null;
    onCompleted(completed);
  }

  const locked = saving || retryOnly;

  return (
    <form className="panel completion-form" onSubmit={handleSubmit}>
      <h2>{t("completion.title")}</h2>
      <p className="muted">{t("completion.hint")}</p>

      {loadError && (
        <div>
          <p className="error" role="alert">
            {loadError}
          </p>
          <button
            type="button"
            className="secondary"
            disabled={loading || locked}
            onClick={() => setReload((value) => value + 1)}
          >
            {t("completion.reload")}
          </button>
        </div>
      )}

      {loading && (
        <p className="muted" role="status">
          {t("completion.loading")}
        </p>
      )}

      {!loading && !loadError && (
        <>
          {rows.length === 0 && (
            <p className="muted">{t("completion.noMaterials")}</p>
          )}

          {rows.map((row) => {
            const material = findMaterial(row);

            return (
              <div className="completion-row" key={row.id}>
                <label>
                  {t("materials.name")}
                  <select
                    value={row.material}
                    required
                    disabled={locked}
                    onChange={(event) =>
                      changeRow(row.id, "material", event.target.value)
                    }
                  >
                    <option value="">{t("completion.select")}</option>

                    {materials.map((item) => (
                      <option
                        key={item.id}
                        value={item.id}
                        disabled={rows.some(
                          (other) =>
                            other.id !== row.id &&
                            other.material === String(item.id),
                        )}
                      >
                        {item.name}
                        {" — "}
                        {number(item.stock_quantity, 3)}{" "}
                        {t(`materials.units.${item.unit}`)}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  {t("completion.quantity")}
                  {material && ` · ${t(`materials.units.${material.unit}`)}`}

                  <input
                    type="number"
                    value={row.quantity}
                    min={material?.unit === "pcs" ? "1" : "0.001"}
                    max={material?.stock_quantity || "999999999.999"}
                    step={material?.unit === "pcs" ? "1" : "0.001"}
                    required
                    disabled={locked}
                    onChange={(event) =>
                      changeRow(row.id, "quantity", event.target.value)
                    }
                  />
                </label>

                {material && (
                  <p className="muted">
                    {t("materials.averageCost")}:{" "}
                    {number(material.average_unit_cost, 6)}
                    {" / "}
                    {t(`materials.units.${material.unit}`)}
                  </p>
                )}

                <button
                  type="button"
                  className="secondary"
                  disabled={locked}
                  onClick={() =>
                    setRows((current) =>
                      current.filter((item) => item.id !== row.id),
                    )
                  }
                >
                  {t("completion.remove")}
                </button>
              </div>
            );
          })}

          <button
            type="button"
            className="secondary"
            disabled={locked || rows.length >= materials.length}
            onClick={addRow}
          >
            {t("completion.add")}
          </button>
          <div className="completion-adjustment">
            <label>
              {finance.adjustment}

              <input
                type="text"
                value={adjustmentAmount}
                placeholder="-100 / 150"
                disabled={locked}
                onChange={(event) => {
                  setAdjustmentAmount(event.target.value);
                  setError("");
                }}
              />
            </label>

            <p className="muted">{finance.hint}</p>

            <label>
              {finance.note}

              <input
                type="text"
                value={adjustmentNote}
                maxLength={255}
                disabled={locked}
                onChange={(event) => {
                  setAdjustmentNote(event.target.value);
                  setError("");
                }}
              />
            </label>

            {!adjustmentValid && (
              <p className="error" role="alert">
                {finance.invalid}
              </p>
            )}

            {adjustmentValid && finalCents < 0 && (
              <p className="error" role="alert">
                {finance.tooMuch}
              </p>
            )}
          </div>

          <div className="completion-summary">
            <p>
              {t("completion.services")}:{" "}
              <strong>{number(appointment.total_price)}</strong>
            </p>

            {adjustmentValid && (
              <>
                <p>
                  {finance.adjustment}:{" "}
                  <strong>{number(adjustmentCents / 100)}</strong>
                </p>

                <p>
                  {finance.finalPrice}:{" "}
                  <strong>{number(finalCents / 100)}</strong>
                </p>
              </>
            )}

            <p>
              {t("completion.estimatedCost")}:{" "}
              <strong>{number(estimatedCost)}</strong>
            </p>

            {adjustmentValid && finalCents >= 0 && (
              <p>
                {t("completion.afterMaterials")}:{" "}
                <strong>
                  {number((finalCents - Math.round(estimatedCost * 100)) / 100)}
                </strong>
              </p>
            )}

            <p className="muted">{t("completion.estimateHint")}</p>
          </div>
        </>
      )}

      {error && (
        <p className="error" role="alert" style={{ whiteSpace: "pre-wrap" }}>
          {error}
        </p>
      )}

      {retryOnly && <p className="muted">{t("completion.retryHint")}</p>}

      <div className="toolbar">
        <button
          type="submit"
          disabled={saving || loading || Boolean(loadError)}
        >
          {saving
            ? t("form.saving")
            : retryOnly
              ? t("completion.retry")
              : t("completion.submit")}
        </button>

        <button
          type="button"
          className="secondary"
          disabled={saving}
          onClick={onCancel}
        >
          {t("completion.close")}
        </button>
      </div>
    </form>
  );
}
