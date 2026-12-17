import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

function initialTheme() {
  try {
    const saved = localStorage.getItem("promaster-theme");

    if (saved === "light" || saved === "dark") {
      return saved;
    }
  } catch {
    // Тема работает и при недоступном localStorage.
  }

  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

const labels = {
  ru: ["Включить тёмную тему", "Включить светлую тему"],
  uk: ["Увімкнути темну тему", "Увімкнути світлу тему"],
  cs: ["Zapnout tmavý režim", "Zapnout světlý režim"],
  en: ["Switch to dark mode", "Switch to light mode"],
};

export default function ThemeSwitcher() {
  const { i18n } = useTranslation();
  const [theme, setTheme] = useState(initialTheme);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;

    try {
      localStorage.setItem("promaster-theme", theme);
    } catch {
      // Сохранение настройки необязательно.
    }
  }, [theme]);

  const language = (i18n.resolvedLanguage || "ru").split("-")[0];
  const text = labels[language] || labels.en;
  const label = text[theme === "dark" ? 1 : 0];

  return (
    <button
      type="button"
      className="theme-toggle secondary"
      onClick={() =>
        setTheme((current) => (current === "dark" ? "light" : "dark"))
      }
      aria-label={label}
      title={label}
    >
      <span aria-hidden="true">{theme === "dark" ? "☀" : "☾"}</span>
    </button>
  );
}
