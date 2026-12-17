const materialTranslations = {
  ru: {
    materials: {
      averageCost: "Средняя закупочная цена",
      title: "Материалы",
      add: "Добавить материал",
      edit: "Редактирование материала",
      name: "Название",
      unit: "Единица измерения",
      units: { g: "г", ml: "мл", pcs: "шт." },
      packagePrice: "Цена упаковки",
      packageQuantity: "Количество в упаковке",
      stock: "Остаток",
      threshold: "Порог предупреждения",
      unitCost: "Цена единицы",
      active: "Используется",
      inactive: "Не используется",
      saved: "Материал сохранён",
      search: "Поиск материалов",
      searchPlaceholder: "Название или заметки",
      onlyLow: "Только заканчивающиеся",
      low: "Заканчивается",
      warning: "Материалы требуют закупки: {{count}}",
      loading: "Загружаем материалы…",
      empty: "Материалов пока нет",
      noResults: "Материалы не найдены",
      manualHint:
        "Пока остаток вводится вручную. Сохранение не учитывается как закупка или расход.",
    },
    backendErrors: {
      appointment_completion_too_early:
        "Завершить процедуру можно только после её запланированного окончания.",
      appointment_duplicate_material:
        "Материал указан несколько раз. Объедините расход в одну строку.",
      appointment_completion_conflict:
        "Запись уже завершена с другим расходом материалов. Обновите страницу.",
      appointment_completion_not_scheduled:
        "Завершить можно только запланированную запись.",
      appointment_material_unavailable:
        "Один из материалов недоступен или больше не используется.",
      appointment_material_insufficient:
        "Недостаточно материалов на складе. Проверьте остатки.",
      appointment_use_complete_action:
        "Используйте завершение записи с указанием расхода материалов.",
      appointment_completed_readonly:
        "Завершённую запись пока нельзя редактировать.",
      material_unit_locked:
        "Единицу измерения нельзя менять. Создайте новый материал.",
      material_name_required: "Введите название материала.",
      material_quantity_whole_required:
        "Для штучного материала укажите целое количество.",
      material_filter_invalid: "Некорректный фильтр материалов.",
    },
  },

  uk: {
    materials: {
      averageCost: "Середня закупівельна ціна",
      title: "Матеріали",
      add: "Додати матеріал",
      edit: "Редагування матеріалу",
      name: "Назва",
      unit: "Одиниця вимірювання",
      units: { g: "г", ml: "мл", pcs: "шт." },
      packagePrice: "Ціна упаковки",
      packageQuantity: "Кількість в упаковці",
      stock: "Залишок",
      threshold: "Поріг попередження",
      unitCost: "Ціна одиниці",
      active: "Використовується",
      inactive: "Не використовується",
      saved: "Матеріал збережено",
      search: "Пошук матеріалів",
      searchPlaceholder: "Назва або нотатки",
      onlyLow: "Лише ті, що закінчуються",
      low: "Закінчується",
      warning: "Матеріали потребують закупівлі: {{count}}",
      loading: "Завантажуємо матеріали…",
      empty: "Матеріалів поки немає",
      noResults: "Матеріалів не знайдено",
      manualHint:
        "Поки залишок вводиться вручну. Збереження не враховується як закупівля чи витрата.",
    },
    backendErrors: {
      appointment_completion_too_early:
        "Завершити процедуру можна лише після її запланованого закінчення.",
      appointment_duplicate_material:
        "Матеріал указано кілька разів. Об’єднайте витрату в один рядок.",
      appointment_completion_conflict:
        "Запис уже завершено з іншою витратою матеріалів. Оновіть сторінку.",
      appointment_completion_not_scheduled:
        "Завершити можна лише запланований запис.",
      appointment_material_unavailable:
        "Один із матеріалів недоступний або більше не використовується.",
      appointment_material_insufficient:
        "Недостатньо матеріалів на складі. Перевірте залишки.",
      appointment_use_complete_action:
        "Використовуйте завершення запису із зазначенням витрати матеріалів.",
      appointment_completed_readonly:
        "Завершений запис поки не можна редагувати.",
      material_unit_locked:
        "Одиницю вимірювання не можна змінювати. Створіть новий матеріал.",
      material_name_required: "Введіть назву матеріалу.",
      material_quantity_whole_required:
        "Для штучного матеріалу вкажіть цілу кількість.",
      material_filter_invalid: "Некоректний фільтр матеріалів.",
    },
  },

  cs: {
    materials: {
      averageCost: "Průměrná nákupní cena",
      title: "Materiály",
      add: "Přidat materiál",
      edit: "Úprava materiálu",
      name: "Název",
      unit: "Měrná jednotka",
      units: { g: "g", ml: "ml", pcs: "ks" },
      packagePrice: "Cena balení",
      packageQuantity: "Množství v balení",
      stock: "Zásoba",
      threshold: "Hranice upozornění",
      unitCost: "Jednotková cena",
      active: "Používá se",
      inactive: "Nepoužívá se",
      saved: "Materiál byl uložen",
      search: "Vyhledat materiály",
      searchPlaceholder: "Název nebo poznámky",
      onlyLow: "Pouze docházející",
      low: "Dochází",
      warning: "Materiály k dokoupení: {{count}}",
      loading: "Načítání materiálů…",
      empty: "Zatím nejsou žádné materiály",
      noResults: "Nebyly nalezeny žádné materiály",
      manualHint:
        "Zásoba se zatím zadává ručně. Uložení se neeviduje jako nákup ani spotřeba.",
    },
    backendErrors: {
      appointment_completion_too_early:
        "Proceduru lze dokončit až po jejím plánovaném konci.",
      appointment_duplicate_material:
        "Materiál je uveden vícekrát. Sloučte spotřebu do jednoho řádku.",
      appointment_completion_conflict:
        "Termín již byl dokončen s jinou spotřebou materiálů. Obnovte stránku.",
      appointment_completion_not_scheduled:
        "Dokončit lze pouze naplánovaný termín.",
      appointment_material_unavailable:
        "Jeden z materiálů není dostupný nebo se již nepoužívá.",
      appointment_material_insufficient:
        "Nedostatek materiálu na skladě. Zkontrolujte zásoby.",
      appointment_use_complete_action:
        "Použijte dokončení termínu se zadáním spotřeby materiálů.",
      appointment_completed_readonly: "Dokončený termín zatím nelze upravovat.",
      material_unit_locked:
        "Měrnou jednotku nelze změnit. Vytvořte nový materiál.",
      material_name_required: "Zadejte název materiálu.",
      material_quantity_whole_required:
        "U kusového materiálu zadejte celé množství.",
      material_filter_invalid: "Neplatný filtr materiálů.",
    },
  },

  en: {
    materials: {
      averageCost: "Average purchase cost",
      title: "Materials",
      add: "Add material",
      edit: "Edit material",
      name: "Name",
      unit: "Unit",
      units: { g: "g", ml: "ml", pcs: "pcs" },
      packagePrice: "Package price",
      packageQuantity: "Quantity per package",
      stock: "Stock remaining",
      threshold: "Low-stock threshold",
      unitCost: "Unit cost",
      active: "In use",
      inactive: "Not in use",
      saved: "Material saved",
      search: "Search materials",
      searchPlaceholder: "Name or notes",
      onlyLow: "Low stock only",
      low: "Low stock",
      warning: "Materials to restock: {{count}}",
      loading: "Loading materials…",
      empty: "No materials yet",
      noResults: "No materials found",
      manualHint:
        "Stock is entered manually for now. Saving is not recorded as a purchase or usage.",
    },
    backendErrors: {
      appointment_completion_too_early:
        "The appointment can only be completed after its scheduled end time.",
      appointment_duplicate_material:
        "A material appears more than once. Combine its usage into one row.",
      appointment_completion_conflict:
        "This appointment was already completed with different material usage. Refresh the page.",
      appointment_completion_not_scheduled:
        "Only scheduled appointments can be completed.",
      appointment_material_unavailable:
        "One of the materials is unavailable or no longer in use.",
      appointment_material_insufficient:
        "Insufficient materials in stock. Check stock levels.",
      appointment_use_complete_action:
        "Use appointment completion with material usage.",
      appointment_completed_readonly:
        "Completed appointments cannot be edited yet.",
      material_unit_locked:
        "The unit cannot be changed. Create a new material.",
      material_name_required: "Enter the material name.",
      material_quantity_whole_required:
        "Enter a whole quantity for materials measured in pieces.",
      material_filter_invalid: "Invalid material filter.",
    },
  },
};

export default materialTranslations;
