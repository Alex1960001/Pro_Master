import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import financialLabels from "./financialLabels";
import "./AppointmentMonthSummary.css";

export default function AppointmentMonthSummary({ appointments, locale }) {
  const { t, i18n } = useTranslation();
  const language = (i18n.resolvedLanguage || "ru").split("-")[0];
  const finance = financialLabels(language);

  const totals = useMemo(() => {
    const completed = appointments.filter(
      (appointment) => appointment.status === "completed",
    );

    let servicesCents = 0;
    let adjustmentCents = 0;
    let materialsCents = 0;

    for (const appointment of completed) {
      servicesCents += Math.round(Number(appointment.total_price) * 100);

      adjustmentCents += Math.round(
        Number(appointment.adjustment_amount ?? 0) * 100,
      );

      materialsCents += Math.round(
        Number(appointment.materials_cost ?? 0) * 100,
      );
    }

    const finalCents = servicesCents + adjustmentCents;

    return {
      count: completed.length,
      servicesCents,
      adjustmentCents,
      finalCents,
      materialsCents,
      afterMaterialsCents: finalCents - materialsCents,
    };
  }, [appointments]);

  function money(cents) {
    return (cents / 100).toLocaleString(locale, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  }

  return (
    <section
      className="panel month-summary"
      aria-labelledby="month-summary-title"
    >
      <h2 id="month-summary-title">{t("completion.summaryTitle")}</h2>

      <dl className="month-summary-grid">
        <div>
          <dt>{t("completion.summaryCount")}</dt>
          <dd>{totals.count}</dd>
        </div>

        <div>
          <dt>{t("completion.services")}</dt>
          <dd>{money(totals.servicesCents)}</dd>
        </div>

        <div
          className={
            totals.adjustmentCents > 0
              ? "adjustment-positive"
              : totals.adjustmentCents < 0
                ? "adjustment-negative"
                : "adjustment-neutral"
          }
        >
          <dt>{finance.adjustment}</dt>
          <dd>{money(totals.adjustmentCents)}</dd>
        </div>

        <div className="summary-final">
          <dt>{finance.finalPrice}</dt>
          <dd>{money(totals.finalCents)}</dd>
        </div>

        <div>
          <dt>{t("completion.actualCost")}</dt>
          <dd>{money(totals.materialsCents)}</dd>
        </div>

        <div className="summary-after-materials">
          <dt>{t("completion.afterMaterials")}</dt>
          <dd>{money(totals.afterMaterialsCents)}</dd>
        </div>
      </dl>

      <p className="muted month-summary-note">
        {t("completion.summaryNotice")}
      </p>
    </section>
  );
}
