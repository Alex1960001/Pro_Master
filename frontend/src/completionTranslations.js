const completionTranslations = {
  ru: {
    summaryTitle: "Итоги выбранного месяца",
    summaryCount: "Завершено процедур",
    summaryNotice:
      "Учитываются только завершённые записи по дате их начала. Стоимость услуг не подтверждает получение оплаты. Сумма после материалов — не чистая прибыль. Если расход не записан, себестоимость будет занижена.",
    title: "Завершение процедуры",
    hint: "Укажите фактический расход. При завершении материалы спишутся со склада.",
    loading: "Загружаем материалы…",
    reload: "Обновить материалы",
    select: "Выберите материал",
    quantity: "Расход",
    remove: "Убрать",
    add: "Добавить материал",
    noMaterials: "Материалы не добавлены. Можно завершить без расхода.",
    services: "Стоимость услуг",
    estimatedCost: "Предварительная себестоимость",
    actualCost: "Себестоимость материалов",
    afterMaterials: "После вычета материалов",
    estimateHint:
      "Окончательная стоимость рассчитывается сервером при завершении. Это не чистая прибыль.",
    submit: "Завершить",
    close: "Закрыть",
    confirm:
      "Завершить запись и списать указанные материалы? Редактирование завершённой записи пока недоступно.",
    confirmEmpty: "Завершить запись без расхода материалов?",
    invalidRow: "Выберите материал и укажите положительное количество.",
    insufficient: "Недостаточно материала «{{name}}». Проверьте остаток.",
    retry: "Повторить завершение",
    retryHint:
      "Результат сохранения нужно проверить. Повторная отправка использует тот же расход. Если закрываете форму, обновите записи и проверьте статус.",
    usedMaterials: "Расход материалов",
    noRecordedMaterials: "Расход материалов не записан.",
  },

  uk: {
    summaryTitle: "Підсумки вибраного місяця",
    summaryCount: "Завершено процедур",
    summaryNotice:
      "Враховуються лише завершені записи за датою їх початку. Вартість послуг не підтверджує отримання оплати. Сума після матеріалів — не чистий прибуток. Якщо витрату не записано, собівартість буде занижена.",
    title: "Завершення процедури",
    hint: "Укажіть фактичну витрату. Після завершення матеріали спишуться зі складу.",
    loading: "Завантажуємо матеріали…",
    reload: "Оновити матеріали",
    select: "Виберіть матеріал",
    quantity: "Витрата",
    remove: "Прибрати",
    add: "Додати матеріал",
    noMaterials: "Матеріали не додано. Можна завершити без витрати.",
    services: "Вартість послуг",
    estimatedCost: "Попередня собівартість",
    actualCost: "Собівартість матеріалів",
    afterMaterials: "Після вирахування матеріалів",
    estimateHint:
      "Остаточну вартість розраховує сервер під час завершення. Це не чистий прибуток.",
    submit: "Завершити",
    close: "Закрити",
    confirm:
      "Завершити запис і списати зазначені матеріали? Редагування завершеного запису поки недоступне.",
    confirmEmpty: "Завершити запис без витрати матеріалів?",
    invalidRow: "Виберіть матеріал і вкажіть додатну кількість.",
    insufficient: "Недостатньо матеріалу «{{name}}». Перевірте залишок.",
    retry: "Повторити завершення",
    retryHint:
      "Перевірте результат збереження. Повторна відправка використовує ту саму витрату. Якщо закриваєте форму, оновіть записи та перевірте статус.",
    usedMaterials: "Витрата матеріалів",
    noRecordedMaterials: "Витрату матеріалів не записано.",
  },

  cs: {
    summaryTitle: "Souhrn vybraného měsíce",
    summaryCount: "Dokončené procedury",
    summaryNotice:
      "Zahrnuty jsou pouze dokončené termíny podle data jejich začátku. Cena služeb nepotvrzuje přijetí platby. Částka po odečtení materiálů není čistý zisk. Nezaznamenaná spotřeba snižuje vykázané náklady.",
    title: "Dokončení procedury",
    hint: "Zadejte skutečnou spotřebu. Při dokončení se materiály odečtou ze skladu.",
    loading: "Načítání materiálů…",
    reload: "Obnovit materiály",
    select: "Vyberte materiál",
    quantity: "Spotřeba",
    remove: "Odebrat",
    add: "Přidat materiál",
    noMaterials: "Nejsou přidány žádné materiály. Lze dokončit bez spotřeby.",
    services: "Cena služeb",
    estimatedCost: "Předběžné náklady",
    actualCost: "Náklady na materiály",
    afterMaterials: "Po odečtení materiálů",
    estimateHint:
      "Konečné náklady vypočítá server při dokončení. Nejde o čistý zisk.",
    submit: "Dokončit",
    close: "Zavřít",
    confirm:
      "Dokončit termín a odečíst uvedené materiály? Dokončený termín zatím nelze upravovat.",
    confirmEmpty: "Dokončit termín bez spotřeby materiálů?",
    invalidRow: "Vyberte materiál a zadejte kladné množství.",
    insufficient: "Nedostatek materiálu „{{name}}“. Zkontrolujte zásobu.",
    retry: "Zkusit dokončení znovu",
    retryHint:
      "Ověřte výsledek uložení. Opakované odeslání používá stejnou spotřebu. Pokud formulář zavřete, obnovte termíny a zkontrolujte stav.",
    usedMaterials: "Spotřeba materiálů",
    noRecordedMaterials: "Spotřeba materiálů nebyla zaznamenána.",
  },

  en: {
    summaryTitle: "Selected month summary",
    summaryCount: "Completed appointments",
    summaryNotice:
      "Only completed appointments are included, based on their start date. Service totals do not confirm payment received. The amount after materials is not net profit. Unrecorded usage understates material costs.",
    title: "Complete appointment",
    hint: "Enter actual usage. Materials will be deducted from stock on completion.",
    loading: "Loading materials…",
    reload: "Refresh materials",
    select: "Select material",
    quantity: "Usage",
    remove: "Remove",
    add: "Add material",
    noMaterials: "No materials added. You can complete without usage.",
    services: "Service total",
    estimatedCost: "Estimated material cost",
    actualCost: "Material cost",
    afterMaterials: "After material costs",
    estimateHint:
      "The server calculates the final cost on completion. This is not net profit.",
    submit: "Complete",
    close: "Close",
    confirm:
      "Complete the appointment and deduct these materials? Completed appointments cannot be edited yet.",
    confirmEmpty: "Complete without material usage?",
    invalidRow: "Select a material and enter a positive quantity.",
    insufficient: "Insufficient stock of “{{name}}”. Check stock levels.",
    retry: "Retry completion",
    retryHint:
      "Check the save result. Retrying sends the same usage. If you close this form, refresh appointments and check the status.",
    usedMaterials: "Materials used",
    noRecordedMaterials: "No material usage recorded.",
  },
};

export default completionTranslations;
