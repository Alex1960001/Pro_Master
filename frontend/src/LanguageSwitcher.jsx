import { useTranslation } from "react-i18next";
import ThemeSwitcher from "./ThemeSwitcher";

export default function LanguageSwitcher() {
  const { t, i18n } = useTranslation();
  const language = (i18n.resolvedLanguage || "ru").split("-")[0];

  return (
    <div className="display-controls">
      <label className="language-control">
        <span className="sr-only">{t("language")}</span>

        <select
          value={language}
          onChange={(event) => {
            i18n.changeLanguage(event.target.value);
          }}
        >
          <option value="ru">Русский</option>
          <option value="uk">Українська</option>
          <option value="cs">Čeština</option>
          <option value="en">English</option>
        </select>
      </label>

      <ThemeSwitcher />
    </div>
  );
}
