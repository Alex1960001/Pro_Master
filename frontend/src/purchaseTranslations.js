const purchaseTranslations = {
  ru: {
    purchases: {
      open: "Закупка",
      title: "Новая закупка",
      date: "Дата закупки",
      quantity: "Купленное количество",
      total: "Общая стоимость",
      submit: "Сохранить закупку",
      saved: "Закупка сохранена. Остаток увеличен.",
      history: "История закупок",
      loading: "Загружаем закупки…",
      empty: "Закупок пока нет",
      hint: "Введите суммарное количество, не число упаковок. Например: 2 тюбика по 100 г — это 200 г.",
    },
    manualHint:
      "Начальный остаток задаётся при создании. Для пополнения используйте «Закупка».",
    backendErrors: {
      material_inactive: "Материал больше не используется.",
      material_operation_conflict:
        "Эта операция уже сохранена с другими данными. Обновите страницу и проверьте историю закупок.",
      material_stock_too_high: "Превышен допустимый остаток.",
      material_stock_readonly:
        "Остаток нельзя менять напрямую. Используйте закупки.",
    },
  },

  uk: {
    purchases: {
      open: "Закупівля",
      title: "Нова закупівля",
      date: "Дата закупівлі",
      quantity: "Придбана кількість",
      total: "Загальна вартість",
      submit: "Зберегти закупівлю",
      saved: "Закупівлю збережено. Залишок збільшено.",
      history: "Історія закупівель",
      loading: "Завантажуємо закупівлі…",
      empty: "Закупівель поки немає",
      hint: "Введіть загальну кількість, а не число упаковок. Наприклад: 2 тюбики по 100 г — це 200 г.",
    },
    manualHint:
      "Початковий залишок задається під час створення. Для поповнення використовуйте «Закупівля».",
    backendErrors: {
      material_inactive: "Матеріал більше не використовується.",
      material_operation_conflict:
        "Цю операцію вже збережено з іншими даними. Оновіть сторінку та перевірте історію закупівель.",
      material_stock_too_high: "Перевищено допустимий залишок.",
      material_stock_readonly:
        "Залишок не можна змінювати напряму. Використовуйте закупівлі.",
    },
  },

  cs: {
    purchases: {
      open: "Nákup",
      title: "Nový nákup",
      date: "Datum nákupu",
      quantity: "Zakoupené množství",
      total: "Celková cena",
      submit: "Uložit nákup",
      saved: "Nákup byl uložen. Zásoba byla navýšena.",
      history: "Historie nákupů",
      loading: "Načítání nákupů…",
      empty: "Zatím nejsou žádné nákupy",
      hint: "Zadejte celkové množství, nikoli počet balení. Například: 2 tuby po 100 g znamenají 200 g.",
    },
    manualHint:
      "Počáteční zásoba se zadává při vytvoření. Pro doplnění použijte „Nákup“.",
    backendErrors: {
      material_inactive: "Materiál se již nepoužívá.",
      material_operation_conflict:
        "Tato operace již byla uložena s jinými údaji. Obnovte stránku a zkontrolujte historii nákupů.",
      material_stock_too_high: "Byla překročena maximální povolená zásoba.",
      material_stock_readonly: "Zásobu nelze měnit přímo. Použijte nákupy.",
    },
  },

  en: {
    purchases: {
      open: "Purchase",
      title: "New purchase",
      date: "Purchase date",
      quantity: "Quantity purchased",
      total: "Total cost",
      submit: "Save purchase",
      saved: "Purchase saved. Stock increased.",
      history: "Purchase history",
      loading: "Loading purchases…",
      empty: "No purchases yet",
      hint: "Enter the total quantity, not the number of packages. For example: 2 tubes of 100 g means 200 g.",
    },
    manualHint:
      "Initial stock is entered when creating a material. Use Purchase to add stock.",
    backendErrors: {
      material_inactive: "This material is no longer in use.",
      material_operation_conflict:
        "This operation was already saved with different details. Refresh the page and check purchase history.",
      material_stock_too_high: "The maximum allowed stock has been exceeded.",
      material_stock_readonly:
        "Stock cannot be edited directly. Use purchases.",
    },
  },
};

export default purchaseTranslations;
