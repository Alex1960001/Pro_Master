import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import i18n from "./i18n";
import formatApiError from "./formatApiError";
import MaterialPurchases from "./MaterialPurchases";
import "./MaterialsPanel.css";

const emptyForm = {
  name: "",
  unit: "g",
  package_price: "",
  package_quantity: "",
  stock_quantity: "",
  low_stock_threshold: "",
  notes: "",
  is_active: true,
};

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
        i18n.t("apiErrors.invalidJson", {
          status: response.status,
        }),
      );
    }
  }

  if (response.status === 401) {
    throw new Error(i18n.t("apiErrors.sessionExpired"));
  }

  if (!response.ok) {
    throw new Error(
      formatApiError(data, response.status, {
        name: "materials.name",
        unit: "materials.unit",
        package_price: "materials.packagePrice",
        package_quantity: "materials.packageQuantity",
        stock_quantity: "materials.stock",
        low_stock_threshold: "materials.threshold",
        notes: "form.notes",
      }),
    );
  }

  return data;
}

export default function MaterialsPanel({ token }) {
  const { t, i18n } = useTranslation();

  const [materials, setMaterials] = useState([]);
  const [form, setForm] = useState({ ...emptyForm });
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState("");
  const [onlyLowStock, setOnlyLowStock] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [reload, setReload] = useState(0);
  const [purchaseMaterialId, setPurchaseMaterialId] = useState(null);

  const locale = i18n.resolvedLanguage || "ru";

  function formatNumber(value, digits = 3) {
    return Number(value).toLocaleString(locale, {
      maximumFractionDigits: digits,
    });
  }

  useEffect(() => {
    const controller = new AbortController();

    async function loadMaterials() {
      setLoading(true);
      setError("");

      try {
        let url = "/api/materials/";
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
          setMaterials(result);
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

    loadMaterials();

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

  function startEditing(material) {
    setEditingId(material.id);

    setForm({
      name: material.name,
      unit: material.unit,
      package_price: material.package_price,
      package_quantity: material.package_quantity,
      stock_quantity: material.stock_quantity,
      low_stock_threshold: material.low_stock_threshold,
      notes: material.notes || "",
      is_active: material.is_active,
    });

    setError("");
    setSuccess("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (!form.name.trim()) {
      setError(t("backendErrors.material_name_required"));
      return;
    }

    setSaving(true);

    try {
      const isEditing = editingId !== null;
      const payload = {
        ...form,
        name: form.name.trim(),
        notes: form.notes.trim(),
      };

      if (isEditing) {
        delete payload.stock_quantity;
      }

      await request(
        isEditing ? `/api/materials/${editingId}/` : "/api/materials/",
        token,
        {
          method: isEditing ? "PATCH" : "POST",
          body: JSON.stringify(payload),
        },
      );

      resetForm();
      setSuccess("materials.saved");
      setReload((value) => value + 1);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  const query = search.trim().toLocaleLowerCase();

  const filteredMaterials = materials.filter((material) => {
    const matchesSearch = [material.name, material.notes].some((value) =>
      String(value || "")
        .toLocaleLowerCase()
        .includes(query),
    );

    return matchesSearch && (!onlyLowStock || material.is_low_stock);
  });

  const lowStockCount = materials.filter(
    (material) => material.is_low_stock,
  ).length;

  const previewCost =
    Number(form.package_quantity) > 0
      ? Number(form.package_price) / Number(form.package_quantity)
      : null;

  const quantityStep = form.unit === "pcs" ? "1" : "0.001";

  return (
    <section className="clients-section materials-section">
      <div className="toolbar">
        <h2>{t("materials.title")}</h2>
        <span className="client-count">{materials.length}</span>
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

      {!loading && lowStockCount > 0 && (
        <div className="materials-warning" role="status">
          {t("materials.warning", { count: lowStockCount })}
        </div>
      )}

      <div className="clients-layout">
        <form className="panel client-form" onSubmit={handleSubmit}>
          <h2>
            {editingId !== null ? t("materials.edit") : t("materials.add")}
          </h2>

          <label>
            {t("materials.name")}
            <input
              name="name"
              value={form.name}
              onChange={handleChange}
              maxLength={150}
              required
              disabled={saving}
            />
          </label>

          <label>
            {t("materials.unit")}
            <select
              name="unit"
              value={form.unit}
              onChange={handleChange}
              disabled={saving || editingId !== null}
            >
              {["g", "ml", "pcs"].map((unit) => (
                <option value={unit} key={unit}>
                  {t(`materials.units.${unit}`)}
                </option>
              ))}
            </select>
          </label>

          <label>
            {t("materials.packagePrice")}
            <input
              type="number"
              name="package_price"
              min="0"
              max="9999999999.99"
              step="0.01"
              value={form.package_price}
              onChange={handleChange}
              required
              disabled={saving}
            />
          </label>

          <label>
            {t("materials.packageQuantity")}
            <input
              type="number"
              name="package_quantity"
              min={quantityStep}
              max="999999999.999"
              step={quantityStep}
              value={form.package_quantity}
              onChange={handleChange}
              required
              disabled={saving}
            />
          </label>

          {previewCost !== null && (
            <p className="material-cost-preview">
              {t("materials.unitCost")}:{" "}
              <strong>{formatNumber(previewCost, 6)}</strong>
              {" / "}
              {t(`materials.units.${form.unit}`)}
            </p>
          )}

          <label>
            {t("materials.stock")}
            <input
              type="number"
              name="stock_quantity"
              min="0"
              max="999999999.999"
              step={quantityStep}
              value={form.stock_quantity}
              onChange={handleChange}
              required
              disabled={saving || editingId !== null}
            />
          </label>

          <label>
            {t("materials.threshold")}
            <input
              type="number"
              name="low_stock_threshold"
              min="0"
              max="999999999.999"
              step={quantityStep}
              value={form.low_stock_threshold}
              onChange={handleChange}
              required
              disabled={saving}
            />
          </label>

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

          <label className="material-checkbox">
            <input
              type="checkbox"
              checked={form.is_active}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  is_active: event.target.checked,
                }))
              }
              disabled={saving}
            />
            {t("materials.active")}
          </label>

          <p className="muted">{t("materials.manualHint")}</p>

          <button type="submit" disabled={saving}>
            {saving
              ? t("form.saving")
              : editingId !== null
                ? t("form.saveChanges")
                : t("materials.add")}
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
              {t("materials.search")}
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={t("materials.searchPlaceholder")}
              />
            </label>

            <label className="material-checkbox materials-filter">
              <input
                type="checkbox"
                checked={onlyLowStock}
                onChange={(event) => setOnlyLowStock(event.target.checked)}
              />
              {t("materials.onlyLow")}
            </label>
          </div>

          {loading ? (
            <p className="muted" role="status">
              {t("materials.loading")}
            </p>
          ) : (
            <div className="clients-list">
              {!error && filteredMaterials.length === 0 && (
                <div className="panel clients-empty">
                  {t(
                    materials.length === 0
                      ? "materials.empty"
                      : "materials.noResults",
                  )}
                </div>
              )}

              {filteredMaterials.map((material) => (
                <article
                  className={`panel material-card ${
                    material.is_low_stock ? "material-card-low" : ""
                  }`}
                  key={material.id}
                >
                  <div className="toolbar">
                    <h2>{material.name}</h2>

                    {material.is_low_stock ? (
                      <span className="material-low-badge">
                        {t("materials.low")}
                      </span>
                    ) : (
                      <span className="status">
                        {t(
                          material.is_active
                            ? "materials.active"
                            : "materials.inactive",
                        )}
                      </span>
                    )}
                  </div>

                  <div className="material-stock">
                    <strong>{formatNumber(material.stock_quantity)}</strong>
                    <span>
                      {t(`materials.units.${material.unit}`)}
                      {" · "}
                      {t("materials.stock")}
                    </span>
                  </div>

                  <div className="client-details">
                    <p>
                      <span>{t("materials.packagePrice")}</span>
                      {formatNumber(material.package_price, 2)}
                    </p>

                    <p>
                      <span>{t("materials.packageQuantity")}</span>
                      <span className="material-value">
                        {formatNumber(material.package_quantity)}{" "}
                        {t(`materials.units.${material.unit}`)}
                      </span>
                    </p>

                    <p>
                      <span>{t("materials.averageCost")}</span>
                      <span className="material-value">
                        {formatNumber(material.average_unit_cost, 6)}
                        {" / "}
                        {t(`materials.units.${material.unit}`)}
                      </span>
                    </p>

                    <p>
                      <span>{t("materials.threshold")}</span>
                      <span className="material-value">
                        {formatNumber(material.low_stock_threshold)}{" "}
                        {t(`materials.units.${material.unit}`)}
                      </span>
                    </p>
                  </div>

                  {material.notes && <p className="notes">{material.notes}</p>}

                  <div className="client-actions">
                    <button
                      type="button"
                      className="secondary"
                      onClick={() => startEditing(material)}
                      disabled={saving}
                    >
                      {t("panels.edit")}
                    </button>

                    <button
                      type="button"
                      className="secondary"
                      aria-expanded={purchaseMaterialId === material.id}
                      onClick={() =>
                        setPurchaseMaterialId((current) =>
                          current === material.id ? null : material.id,
                        )
                      }
                    >
                      {purchaseMaterialId === material.id
                        ? t("form.close")
                        : t("purchases.open")}
                    </button>
                  </div>

                  {purchaseMaterialId === material.id && (
                    <MaterialPurchases
                      key={material.id}
                      material={material}
                      token={token}
                      onSaved={() => setReload((value) => value + 1)}
                    />
                  )}
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
