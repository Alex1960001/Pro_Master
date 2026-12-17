import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import formTranslations from "./formTranslations";
import panelTranslations from "./panelTranslations";
import historySearchTranslations from "./historySearchTranslations";
import materialTranslations from "./materialTranslations";
import purchaseTranslations from "./purchaseTranslations";
import completionTranslations from "./completionTranslations";
import calendarTranslations from "./calendarTranslations";

const resources = {
  ru: {
    translation: {
      ...formTranslations.ru,
      ...formTranslations.ru,
      ...panelTranslations.ru,
      language: "Язык",

      app: {
        title: "Кабинет мастера",
        timezone: "",
      },
      errors: {
        requestFailed: "Не удалось выполнить запрос.",
      },
      auth: {
        subtitle: "Войдите, чтобы управлять записями",
        email: "Email",
        password: "Пароль",
        login: "Войти",
        loggingIn: "Входим…",
        logout: "Выйти",
      },
      tabs: {
        appointments: "Записи",
        clients: "Клиенты",
        services: "Услуги",
      },
      appointments: {
        create: "Новая запись",
        month: "Месяц",
        refresh: "Обновить",
        loading: "Загружаем записи…",
        empty: "В этом месяце записей пока нет.",
        client: "Клиент №{{id}}",
        cost: "стоимость",
        minutes: "{{count}} мин.",
        edit: "Редактировать",
        reschedule: "Перенести",
        cancel: "Отменить запись",
        cancelling: "Отменяем…",
        cancelConfirm: "Отменить запись на {{date}} в {{time}}?",
        statuses: {
          scheduled: "Запланирована",
          completed: "Завершена",
          cancelled: "Отменена",
        },
      },
    },
  },

  uk: {
    translation: {
      ...formTranslations.uk,
      ...formTranslations.uk,
      ...panelTranslations.uk,
      language: "Мова",
      app: {
        title: "Кабінет майстра",
        timezone: "",
      },
      errors: {
        requestFailed: "Не вдалося виконати запит.",
      },
      auth: {
        subtitle: "Увійдіть, щоб керувати записами",
        email: "Електронна пошта",
        password: "Пароль",
        login: "Увійти",
        loggingIn: "Входимо…",
        logout: "Вийти",
      },
      tabs: {
        appointments: "Записи",
        clients: "Клієнти",
        services: "Послуги",
      },
      appointments: {
        create: "Новий запис",
        month: "Місяць",
        refresh: "Оновити",
        loading: "Завантажуємо записи…",
        empty: "Цього місяця записів поки немає.",
        client: "Клієнт №{{id}}",
        cost: "вартість",
        minutes: "{{count}} хв.",
        edit: "Редагувати",
        reschedule: "Перенести",
        cancel: "Скасувати запис",
        cancelling: "Скасовуємо…",
        cancelConfirm: "Скасувати запис на {{date}} о {{time}}?",
        statuses: {
          scheduled: "Заплановано",
          completed: "Завершено",
          cancelled: "Скасовано",
        },
      },
    },
  },

  cs: {
    translation: {
      ...formTranslations.cs,
      ...formTranslations.cs,
      ...panelTranslations.cs,
      language: "Jazyk",
      app: {
        title: "Správa rezervací",
        timezone: "",
      },
      errors: {
        requestFailed: "Požadavek se nepodařilo provést.",
      },
      auth: {
        subtitle: "Přihlaste se a spravujte své rezervace",
        email: "E-mail",
        password: "Heslo",
        login: "Přihlásit se",
        loggingIn: "Přihlašování…",
        logout: "Odhlásit se",
      },
      tabs: {
        appointments: "Rezervace",
        clients: "Klienti",
        services: "Služby",
      },
      appointments: {
        create: "Nová rezervace",
        month: "Měsíc",
        refresh: "Obnovit",
        loading: "Načítání rezervací…",
        empty: "V tomto měsíci zatím nejsou žádné rezervace.",
        client: "Klient č. {{id}}",
        cost: "cena",
        minutes: "{{count}} min.",
        edit: "Upravit",
        reschedule: "Přesunout",
        cancel: "Zrušit rezervaci",
        cancelling: "Rušení…",
        cancelConfirm: "Zrušit rezervaci na {{date}} v {{time}}?",
        statuses: {
          scheduled: "Naplánováno",
          completed: "Dokončeno",
          cancelled: "Zrušeno",
        },
      },
    },
  },

  en: {
    translation: {
      ...formTranslations.en,
      ...formTranslations.en,
      ...panelTranslations.en,
      language: "Language",
      app: {
        title: "Appointment dashboard",
        timezone: "",
      },
      errors: {
        requestFailed: "Unable to complete the request.",
      },
      auth: {
        subtitle: "Sign in to manage appointments",
        email: "Email",
        password: "Password",
        login: "Sign in",
        loggingIn: "Signing in…",
        logout: "Sign out",
      },
      tabs: {
        appointments: "Appointments",
        clients: "Clients",
        services: "Services",
      },
      appointments: {
        create: "New appointment",
        month: "Month",
        refresh: "Refresh",
        loading: "Loading appointments…",
        empty: "No appointments this month yet.",
        client: "Client #{{id}}",
        cost: "price",
        minutes: "{{count}} min.",
        edit: "Edit",
        reschedule: "Reschedule",
        cancel: "Cancel appointment",
        cancelling: "Cancelling…",
        cancelConfirm: "Cancel the appointment on {{date}} at {{time}}?",
        statuses: {
          scheduled: "Scheduled",
          completed: "Completed",
          cancelled: "Cancelled",
        },
      },
    },
  },
};
for (const [language, extra] of Object.entries(historySearchTranslations)) {
  const translation = resources[language].translation;

  translation.clientHistory = {
    ...translation.clientHistory,
    ...extra.clientHistory,
  };

  translation.panels = {
    ...translation.panels,

    clients: {
      ...translation.panels?.clients,
      ...extra.clients,
    },

    services: {
      ...translation.panels?.services,
      ...extra.services,
    },
  };
}
for (const [language, extra] of Object.entries(materialTranslations)) {
  const translation = resources[language].translation;

  translation.materials = extra.materials;

  translation.backendErrors = {
    ...translation.backendErrors,
    ...extra.backendErrors,
  };
}
for (const [language, extra] of Object.entries(purchaseTranslations)) {
  const translation = resources[language].translation;

  translation.purchases = extra.purchases;

  translation.materials = {
    ...translation.materials,
    manualHint: extra.manualHint,
  };

  translation.backendErrors = {
    ...translation.backendErrors,
    ...extra.backendErrors,
  };
}
for (const [language, translations] of Object.entries(completionTranslations)) {
  resources[language].translation.completion = translations;
}
for (const [language, translations] of Object.entries(calendarTranslations)) {
  resources[language].translation.calendar = translations;
}
const welcomeSetupTranslations = {
  ru: {
    welcome: {
      badge: "Ваш личный кабинет мастера",
      heading: "Больше времени для любимого дела",
      description:
        "Записи, клиенты, услуги и финансы — в одном удобном пространстве.",
      calendar: "Удобный календарь",
      clients: "База клиентов",
      finances: "Контроль доходов",
      title: "Добро пожаловать!",
      start: "Создайте аккаунт или войдите в свой кабинет.",
      back: "Назад",
    },
    setup: {
      subtitle: "Настроим ваш кабинет перед началом работы",
      loading: "Загружаем ваш профиль…",
      saving: "Сохраняем настройки…",
      retry: "Попробовать снова",
      invalidProfile: "Сервер не вернул статус настройки аккаунта.",
      saveFailed:
        "Не удалось сохранить завершение настройки. Попробуйте ещё раз.",
    },
  },

  uk: {
    welcome: {
      badge: "Ваш особистий кабінет майстра",
      heading: "Більше часу для улюбленої справи",
      description:
        "Записи, клієнти, послуги та фінанси — в одному зручному просторі.",
      calendar: "Зручний календар",
      clients: "База клієнтів",
      finances: "Контроль доходів",
      title: "Ласкаво просимо!",
      start: "Створіть обліковий запис або увійдіть до свого кабінету.",
      back: "Назад",
    },
    setup: {
      subtitle: "Налаштуймо ваш кабінет перед початком роботи",
      loading: "Завантажуємо ваш профіль…",
      saving: "Зберігаємо налаштування…",
      retry: "Спробувати ще раз",
      invalidProfile:
        "Сервер не повернув статус налаштування облікового запису.",
      saveFailed:
        "Не вдалося зберегти завершення налаштування. Спробуйте ще раз.",
    },
  },

  cs: {
    welcome: {
      badge: "Váš osobní prostor pro správu podnikání",
      heading: "Více času na práci, kterou máte rádi",
      description:
        "Rezervace, klienti, služby a finance — vše přehledně na jednom místě.",
      calendar: "Přehledný kalendář",
      clients: "Databáze klientů",
      finances: "Přehled příjmů",
      title: "Vítejte!",
      start: "Vytvořte si účet nebo se přihlaste.",
      back: "Zpět",
    },
    setup: {
      subtitle: "Než začnete, nastavíme váš účet",
      loading: "Načítání vašeho profilu…",
      saving: "Ukládání nastavení…",
      retry: "Zkusit znovu",
      invalidProfile: "Server nevrátil stav nastavení účtu.",
      saveFailed: "Nepodařilo se uložit dokončení nastavení. Zkuste to znovu.",
    },
  },

  en: {
    welcome: {
      badge: "Your personal business dashboard",
      heading: "More time for the work you love",
      description:
        "Appointments, clients, services and finances — all in one convenient place.",
      calendar: "Easy-to-use calendar",
      clients: "Client database",
      finances: "Income tracking",
      title: "Welcome!",
      start: "Create an account or sign in to your dashboard.",
      back: "Back",
    },
    setup: {
      subtitle: "Let's set up your dashboard before you get started",
      loading: "Loading your profile…",
      saving: "Saving settings…",
      retry: "Try again",
      invalidProfile: "The server did not return the account setup status.",
      saveFailed: "Unable to save setup completion. Please try again.",
    },
  },
};

for (const [language, translations] of Object.entries(
  welcomeSetupTranslations,
)) {
  const translation = resources[language].translation;

  translation.welcome = {
    ...translation.welcome,
    ...translations.welcome,
  };

  translation.setup = {
    ...translation.setup,
    ...translations.setup,
  };
}
const supportedLanguages = ["ru", "uk", "cs", "en"];

function readLanguage() {
  try {
    const saved = localStorage.getItem("language");

    if (supportedLanguages.includes(saved)) {
      return saved;
    }
  } catch {
    // Если хранилище недоступно, используем русский.
  }

  return "ru";
}

function updateDocumentLanguage(language) {
  document.documentElement.lang = language;
}

i18n.use(initReactI18next).init({
  resources,
  lng: readLanguage(),
  fallbackLng: "ru",
  supportedLngs: supportedLanguages,
  interpolation: {
    escapeValue: false,
  },
});

updateDocumentLanguage(i18n.language);

i18n.on("languageChanged", (language) => {
  updateDocumentLanguage(language);

  try {
    localStorage.setItem("language", language);
  } catch {
    // Переключение работает и без сохранения выбора.
  }
});

export default i18n;
