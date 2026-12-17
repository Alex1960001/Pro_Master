import "./Subscriptions.css";

const plans = [
  { id: "free", name: "Free" },
  { id: "asistent", name: "Asistent" },
  { id: "pro", name: "Pro" },
];

const translations = {
  ru: {
    title: "Подписки",
    current: "Текущий тариф",
    unavailable: "Данные о текущем тарифе пока не подключены.",
    free: "Бесплатный тариф",
    soon: "Подключение скоро",
  },
  uk: {
    title: "Підписки",
    current: "Поточний тариф",
    unavailable: "Дані про поточний тариф ще не підключено.",
    free: "Безкоштовний тариф",
    soon: "Підключення незабаром",
  },
  cs: {
    title: "Předplatné",
    current: "Aktuální tarif",
    unavailable: "Údaje o aktuálním tarifu zatím nejsou dostupné.",
    free: "Bezplatný tarif",
    soon: "Brzy k dispozici",
  },
  en: {
    title: "Subscriptions",
    current: "Current plan",
    unavailable: "Your current plan is not available yet.",
    free: "Free plan",
    soon: "Coming soon",
  },
};
const planDescriptions = {
  ru: {
    free: "Без помощника",
    asistent: "Письменный помощник: общение в чате",
    pro: "Письменный и голосовой помощник",
  },
  uk: {
    free: "Без помічника",
    asistent: "Текстовий помічник: спілкування в чаті",
    pro: "Текстовий і голосовий помічник",
  },
  cs: {
    free: "Bez asistenta",
    asistent: "Textový asistent: komunikace v chatu",
    pro: "Textový a hlasový asistent",
  },
  en: {
    free: "No assistant",
    asistent: "Text assistant: chat by typing",
    pro: "Text and voice assistant",
  },
};

export default function Subscriptions({ language, activePlanId }) {
  const text = translations[language] ?? translations.en;
  const descriptions = planDescriptions[language] ?? planDescriptions.en;
  const activePlan = plans.find((plan) => plan.id === activePlanId);

  return (
    <section className="panel" aria-labelledby="subscriptions-heading">
      <h2 id="subscriptions-heading">{text.title}</h2>

      <p className="muted">
        {activePlan ? (
          <>
            {text.current}: <strong>{activePlan.name}</strong>
          </>
        ) : (
          text.unavailable
        )}
      </p>

      <div className="subscription-plans">
        {plans.map((plan) => {
          const isActive = plan.id === activePlan?.id;

          return (
            <article
              key={plan.id}
              className={`subscription-plan${isActive ? " is-current" : ""}`}
            >
              <h3>{plan.name}</h3>
              <p>{descriptions[plan.id]}</p>
              <p className="muted">
                {isActive
                  ? text.current
                  : plan.id === "free"
                    ? text.free
                    : text.soon}
              </p>
            </article>
          );
        })}
      </div>
    </section>
  );
}
