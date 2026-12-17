import registrationTranslations from "./registrationTranslations";

const formTranslations = {
  ru: {
    assistant: {
      footerNoteWithVoiceActions:
        "Можно просматривать данные, а также создавать, переносить и отменять записи после подтверждения. История диалога хранится до перезагрузки страницы.",
      oldStartsAt: "Прежнее время",
      actionExecuted: "Выполнено",
      realtimeFailed: "Не удалось подключить потоковое распознавание речи.",
      realtimePhraseTimeout:
        "Фраза слишком длинная. Включите микрофон и попробуйте снова.",
      audioPlaybackUnsupported:
        "Браузер не поддерживает воспроизведение звука.",
      title: "Ассистент",
      voiceSubtitle: "Вопросы о записях, клиентах и материалах",
      notice:
        "Просмотр данных и создание записей с подтверждением. История диалога хранится до перезагрузки страницы.",
      chatLabel: "Сообщения чата",
      you: "Вы",
      message: "Ваш вопрос",
      textQuestion: "Напишите вопрос",
      placeholder: "Какие записи на сегодня?",
      sending: "Отправляем…",
      send: "Отправить",

      voiceControls: "Голосовой помощник",
      voiceReady: "Включите микрофон и говорите",
      voiceStarting: "Подключаю микрофон…",
      listening: "Слушаю…",
      transcribing: "Распознаю…",
      thinking: "Думаю…",
      speaking: "Отвечаю…",
      voiceStart: "Включить голосовой режим",
      voiceStop: "Выключить голосовой режим",
      mute: "Выключить озвучку",
      unmute: "Включить озвучку",
      voiceRequirements:
        "Для голосового режима нужен поддерживаемый браузер и HTTPS или localhost.",
      voiceFailed: "Голосовой режим остановлен.",
      voiceRateLimit:
        "Слишком много запросов. Подождите минуту и попробуйте снова.",

      microphone: "🎤 Диктовать",
      stopMicrophone: "⏹ Завершить диктовку",
      microphoneFailed: "Не удалось включить микрофон.",
      microphoneDenied: "Разрешите доступ к микрофону в настройках браузера.",
      voiceUnsupported:
        "Этот браузер не поддерживает диктовку. Используйте текстовый ввод.",
      readAloud: "🔊 Озвучить",
      stopSpeaking: "⏹ Остановить озвучку",

      recordingUnsupported:
        "Голосовой режим или нужный формат записи недоступен в этом браузере.",
      recordingHint:
        "Запись до 60 секунд. После завершения или достижения лимита аудио отправляется сервису распознавания. Проверьте текст перед отправкой вопроса.",
      recordingFailed:
        "Не удалось записать или прочитать аудио. Попробуйте ещё раз.",
      recordingEmpty: "Речь не распознана. Попробуйте снова.",
      audioTooLarge: "Запись слишком большая. Запишите короче.",
      invalidAudio: "Запись пустая или слишком большая.",
      transcriptionFailed: "Не удалось распознать речь. Попробуйте позже.",
      invalidResponse: "Сервер вернул некорректный ответ.",
      emptyReply: "Сервер не вернул ответ ассистента.",
      requestTimeout: "Время ожидания истекло. Попробуйте снова.",
      speechFailed:
        "Озвучка недоступна. Выключите звук и включите голосовой режим снова.",
      speechTimeout: "Озвучка не завершилась. Включите голосовой режим снова.",

      createAppointment: "Создание записи",
      client: "Клиент",
      services: "Услуги",
      startsAt: "Начало",
      duration: "Длительность",
      minutes: "мин.",
      price: "Стоимость",
      notes: "Заметка",
      confirm: "Подтвердить",
      reject: "Отклонить",
      appointmentCreated: "Запись создана.",
      proposalRejected: "Предложение отклонено",
      actionRejected: "Предложение отклонено. Запись не создана.",
      confirmationExpired: "Срок подтверждения истёк",
      actionFailed: "Не удалось обработать действие.",
      footerNote:
        "Просмотр данных и создание записей с подтверждением. История диалога хранится до перезагрузки страницы.",

      voiceErrors: {
        "not-allowed": "Разрешите браузеру доступ к микрофону.",
        "service-not-allowed": "Сервис распознавания речи недоступен.",
        "audio-capture": "Микрофон не найден или недоступен.",
        "no-speech": "Речь не распознана. Попробуйте ещё раз.",
        network: "Ошибка соединения с сервисом распознавания речи.",
        "language-not-supported":
          "Распознавание речи на выбранном языке не поддерживается.",
        aborted: "Распознавание речи остановлено.",
        unknown: "Не удалось распознать речь.",
      },
    },

    setup: {
      loading: "Загружаем ваш профиль…",
      saving: "Сохраняем настройки…",
      retry: "Попробовать снова",
      invalidProfile: "Сервер не вернул статус настройки аккаунта.",
      saveFailed:
        "Не удалось сохранить завершение настройки. Попробуйте ещё раз.",
      subtitle: "Настроим ваш кабинет перед началом работы",
      unsavedConfirm:
        "В форме есть несохранённые изменения. Перейти дальше без их сохранения?",
      services: {
        step: "Шаг 1 из 2",
        title: "Добавьте свои услуги",
        description:
          "Укажите название, стоимость и длительность. Добавьте хотя бы одну активную услугу, затем перейдите к клиентам.",
        later: "Другие услуги можно добавить позже в своём кабинете.",
        continue: "Далее: клиенты →",
      },
      clients: {
        step: "Шаг 2 из 2",
        title: "Добавьте клиентов",
        description:
          "Добавьте первого клиента, чтобы затем выбрать его при создании записи. Этот шаг можно пропустить.",
        later:
          "Вы сможете добавлять и редактировать клиентов в своём кабинете.",
        continue: "Перейти к календарю →",
        skip: "Пропустить и открыть календарь →",
      },
    },

    form: {
      close: "Закрыть",
      loading: "Загружаем клиентов и услуги…",
      client: "Клиент",
      chooseClient: "Выберите клиента",
      noClients: "Клиентов пока нет. Для создания записи нужен клиент.",
      dateTime: "Дата и время по Праге",
      newDateTime: "Новая дата и время по Праге",
      services: "Услуги",
      noServices: "Нет доступных услуг.",
      notes: "Заметка",
      minutes: "{{count}} мин.",
      total: "Итого: {{price}}",
      saving: "Сохраняем…",
      create: "Создать запись",
      saveChanges: "Сохранить изменения",
      editTitle: "Редактирование записи №{{id}}",
      editHint:
        "Время начала останется прежним. Услуги и стоимость изменятся только при включённой замене услуг.",
      savedServices: "Сохранённые услуги",
      replaceServices: "Заменить услуги",
      newServices: "Новый состав услуг",
      replacementHint:
        "Выберите полный новый список, а не только добавляемые услуги. Старые позиции будут заменены. Все выбранные услуги получат текущие цены и длительности из раздела «Услуги».",
      noReplacementServices: "Нет активных услуг для замены.",
      newPrice: "Новая стоимость: {{price}}",
      rescheduleTitle: "Перенос записи №{{id}}",
      rescheduleHint:
        "Изменится только время начала. Услуги и стоимость сохранятся.",
      rescheduling: "Переносим…",
      saveReschedule: "Сохранить перенос",
      required: "Выберите клиента, дату, время и хотя бы одну услугу.",
      clientRequired: "Выберите клиента.",
      serviceRequired: "Выберите хотя бы одну услугу для замены.",
      invalidTime:
        "Некорректное или несуществующее время, возможно из-за перевода часов. Выберите другое.",
      ambiguousTime:
        "Это время встречается дважды из-за перевода часов. Выберите другое.",
    },

    backendErrors: {
      appointment_date_invalid:
        "Укажите существующую дату в формате ГГГГ-ММ-ДД.",
      appointment_date_filter_conflict:
        "Выберите либо конкретную дату, либо диапазон дат.",
      appointment_date_range_invalid:
        "Конец периода не может быть раньше начала.",
      service_name_required: "Введите название услуги.",
      service_price_required: "Введите цену.",
      service_price_invalid: "Введите корректную цену.",
      service_price_too_low: "Цена ниже допустимого минимума.",
      service_price_too_high: "Цена превышает допустимый максимум.",
      service_price_precision: "Слишком много знаков после запятой в цене.",
      service_duration_required: "Введите длительность.",
      service_duration_invalid: "Длительность должна быть целым числом минут.",
      service_duration_too_low: "Длительность меньше допустимого минимума.",
      service_duration_too_high: "Длительность превышает допустимый максимум.",
      service_active_invalid: "Некорректное значение активности услуги.",
      client_name_required: "Введите имя клиента.",
      client_email_invalid: "Введите корректный email.",
      field_too_long: "Превышена допустимая длина поля.",
      auth_email_required: "Введите email.",
      auth_email_invalid: "Введите корректный email.",
      auth_email_exists: "Пользователь с таким email уже существует.",
      auth_password_required: "Введите пароль.",
      auth_password_too_short: "Пароль слишком короткий.",
      auth_password_too_common:
        "Этот пароль слишком распространён. Выберите другой.",
      auth_password_numeric: "Пароль не должен состоять только из цифр.",
      auth_password_too_similar: "Пароль слишком похож на ваши личные данные.",
      auth_password_invalid:
        "Пароль не соответствует требованиям безопасности.",
      auth_invalid_credentials: "Неверный email или пароль.",
      auth_missing_access:
        "Сервер не вернул токен доступа. Попробуйте войти снова.",
      appointment_overlap:
        "Это время занято другой записью. Выберите свободное время.",
      appointment_duplicate_service:
        "Одна услуга не должна повторяться в записи.",
    },

    apiErrors: {
      cancelFailed: "Не удалось отменить запись.",
      invalidJson: "Сервер вернул ответ не в формате JSON. Статус: {{status}}.",
      sessionExpired: "Сессия истекла. Выйдите и войдите заново.",
      requestFailed: "Ошибка запроса: {{status}}",
      invalidList: "Неожиданный формат списка от сервера.",
      missingAppointment:
        "Сервер не вернул обновлённую запись. Обновите список.",
      saveFailed: "Не удалось сохранить изменения.",
      rescheduleFailed: "Не удалось перенести запись.",
    },
  },

  uk: {
    assistant: {
      footerNoteWithVoiceActions:
        "Можна переглядати дані, а також створювати, переносити та скасовувати записи після підтвердження. Історія діалогу зберігається до перезавантаження сторінки.",
      oldStartsAt: "Попередній час",
      actionExecuted: "Виконано",
      realtimeFailed:
        "Не вдалося підключити розпізнавання мовлення в реальному часі.",
      realtimePhraseTimeout:
        "Фраза задовга. Увімкніть мікрофон і спробуйте ще раз.",
      audioPlaybackUnsupported: "Браузер не підтримує відтворення звуку.",
      title: "Асистент",
      voiceSubtitle: "Запитання про записи, клієнтів і матеріали",
      notice:
        "Перегляд даних і створення записів із підтвердженням. Історія діалогу зберігається до перезавантаження сторінки.",
      chatLabel: "Повідомлення чату",
      you: "Ви",
      message: "Ваше запитання",
      textQuestion: "Напишіть запитання",
      placeholder: "Які записи на сьогодні?",
      sending: "Надсилаємо…",
      send: "Надіслати",

      voiceControls: "Голосовий помічник",
      voiceReady: "Увімкніть мікрофон і говоріть",
      voiceStarting: "Підключаю мікрофон…",
      listening: "Слухаю…",
      transcribing: "Розпізнаю…",
      thinking: "Думаю…",
      speaking: "Відповідаю…",
      voiceStart: "Увімкнути голосовий режим",
      voiceStop: "Вимкнути голосовий режим",
      mute: "Вимкнути озвучення",
      unmute: "Увімкнути озвучення",
      voiceRequirements:
        "Для голосового режиму потрібні підтримуваний браузер і HTTPS або localhost.",
      voiceFailed: "Голосовий режим зупинено.",
      voiceRateLimit: "Забагато запитів. Зачекайте хвилину й спробуйте знову.",

      microphone: "🎤 Диктувати",
      stopMicrophone: "⏹ Завершити диктування",
      microphoneFailed: "Не вдалося ввімкнути мікрофон.",
      microphoneDenied:
        "Дозвольте доступ до мікрофона в налаштуваннях браузера.",
      voiceUnsupported:
        "Цей браузер не підтримує диктування. Введіть текст вручну.",
      readAloud: "🔊 Озвучити",
      stopSpeaking: "⏹ Зупинити озвучення",

      recordingUnsupported:
        "Голосовий режим або потрібний формат запису недоступний у цьому браузері.",
      recordingHint:
        "Запис до 60 секунд. Після завершення або досягнення ліміту аудіо надсилається сервісу розпізнавання. Перевірте текст перед надсиланням запитання.",
      recordingFailed:
        "Не вдалося записати або прочитати аудіо. Спробуйте ще раз.",
      recordingEmpty: "Мовлення не розпізнано. Спробуйте знову.",
      audioTooLarge: "Запис завеликий. Запишіть коротше.",
      invalidAudio: "Запис порожній або завеликий.",
      transcriptionFailed: "Не вдалося розпізнати мовлення. Спробуйте пізніше.",
      invalidResponse: "Сервер повернув некоректну відповідь.",
      emptyReply: "Сервер не повернув відповідь асистента.",
      requestTimeout: "Час очікування минув. Спробуйте знову.",
      speechFailed:
        "Озвучення недоступне. Вимкніть звук і знову увімкніть голосовий режим.",
      speechTimeout:
        "Озвучення не завершилося. Знову увімкніть голосовий режим.",

      createAppointment: "Створення запису",
      client: "Клієнт",
      services: "Послуги",
      startsAt: "Початок",
      duration: "Тривалість",
      minutes: "хв.",
      price: "Вартість",
      notes: "Примітка",
      confirm: "Підтвердити",
      reject: "Відхилити",
      appointmentCreated: "Запис створено.",
      proposalRejected: "Пропозицію відхилено",
      actionRejected: "Пропозицію відхилено. Запис не створено.",
      confirmationExpired: "Термін підтвердження минув",
      actionFailed: "Не вдалося виконати дію.",
      footerNote:
        "Перегляд даних і створення записів із підтвердженням. Історія діалогу зберігається до перезавантаження сторінки.",

      voiceErrors: {
        "not-allowed": "Дозвольте браузеру доступ до мікрофона.",
        "service-not-allowed": "Сервіс розпізнавання мовлення недоступний.",
        "audio-capture": "Мікрофон не знайдено або він недоступний.",
        "no-speech": "Мовлення не розпізнано. Спробуйте ще раз.",
        network: "Помилка з’єднання із сервісом розпізнавання мовлення.",
        "language-not-supported":
          "Розпізнавання мовлення вибраною мовою не підтримується.",
        aborted: "Розпізнавання мовлення зупинено.",
        unknown: "Не вдалося розпізнати мовлення.",
      },
    },

    setup: {
      loading: "Завантажуємо ваш профіль…",
      saving: "Зберігаємо налаштування…",
      retry: "Спробувати ще раз",
      invalidProfile:
        "Сервер не повернув статус налаштування облікового запису.",
      saveFailed:
        "Не вдалося зберегти завершення налаштування. Спробуйте ще раз.",
      subtitle: "Налаштуймо ваш кабінет перед початком роботи",
      unsavedConfirm:
        "У формі є незбережені зміни. Продовжити без їх збереження?",
      services: {
        step: "Крок 1 із 2",
        title: "Додайте свої послуги",
        description:
          "Укажіть назву, вартість і тривалість. Додайте хоча б одну активну послугу, потім перейдіть до клієнтів.",
        later: "Інші послуги можна додати пізніше у своєму кабінеті.",
        continue: "Далі: клієнти →",
      },
      clients: {
        step: "Крок 2 із 2",
        title: "Додайте клієнтів",
        description:
          "Додайте першого клієнта, щоб потім вибрати його під час створення запису. Цей крок можна пропустити.",
        later: "Ви зможете додавати й редагувати клієнтів у своєму кабінеті.",
        continue: "Перейти до календаря →",
        skip: "Пропустити й відкрити календар →",
      },
    },

    form: {
      close: "Закрити",
      loading: "Завантажуємо клієнтів і послуги…",
      client: "Клієнт",
      chooseClient: "Виберіть клієнта",
      noClients: "Клієнтів поки немає. Для створення запису потрібен клієнт.",
      dateTime: "Дата й час за Прагою",
      newDateTime: "Нова дата й час за Прагою",
      services: "Послуги",
      noServices: "Немає доступних послуг.",
      notes: "Нотатка",
      minutes: "{{count}} хв.",
      total: "Разом: {{price}}",
      saving: "Зберігаємо…",
      create: "Створити запис",
      saveChanges: "Зберегти зміни",
      editTitle: "Редагування запису №{{id}}",
      editHint:
        "Час початку залишиться незмінним. Послуги й вартість зміняться лише за умови ввімкненої заміни послуг.",
      savedServices: "Збережені послуги",
      replaceServices: "Замінити послуги",
      newServices: "Новий склад послуг",
      replacementHint:
        "Виберіть повний новий список, а не лише послуги, які додаєте. Старі позиції буде замінено. Усі вибрані послуги отримають поточні ціни й тривалість із розділу «Послуги».",
      noReplacementServices: "Немає активних послуг для заміни.",
      newPrice: "Нова вартість: {{price}}",
      rescheduleTitle: "Перенесення запису №{{id}}",
      rescheduleHint:
        "Зміниться лише час початку. Послуги й вартість залишаться незмінними.",
      rescheduling: "Переносимо…",
      saveReschedule: "Зберегти перенесення",
      required: "Виберіть клієнта, дату, час і хоча б одну послугу.",
      clientRequired: "Виберіть клієнта.",
      serviceRequired: "Виберіть хоча б одну послугу для заміни.",
      invalidTime:
        "Некоректний або неіснуючий час, можливо через переведення годинника. Виберіть інший.",
      ambiguousTime:
        "Цей час трапляється двічі через переведення годинника. Виберіть інший.",
    },

    backendErrors: {
      appointment_date_invalid: "Укажіть дійсну дату у форматі РРРР-ММ-ДД.",
      appointment_date_filter_conflict:
        "Виберіть або конкретну дату, або діапазон дат.",
      appointment_date_range_invalid:
        "Кінець періоду не може бути раніше початку.",
      service_name_required: "Введіть назву послуги.",
      service_price_required: "Введіть ціну.",
      service_price_invalid: "Введіть коректну ціну.",
      service_price_too_low: "Ціна нижча за допустимий мінімум.",
      service_price_too_high: "Ціна перевищує допустимий максимум.",
      service_price_precision: "Забагато знаків після коми в ціні.",
      service_duration_required: "Введіть тривалість.",
      service_duration_invalid: "Тривалість має бути цілим числом хвилин.",
      service_duration_too_low: "Тривалість менша за допустимий мінімум.",
      service_duration_too_high: "Тривалість перевищує допустимий максимум.",
      service_active_invalid: "Некоректне значення активності послуги.",
      client_name_required: "Введіть ім’я клієнта.",
      client_email_invalid: "Введіть коректну електронну пошту.",
      field_too_long: "Перевищено допустиму довжину поля.",
      auth_email_required: "Введіть електронну пошту.",
      auth_email_invalid: "Введіть коректну електронну пошту.",
      auth_email_exists: "Користувач із такою електронною поштою вже існує.",
      auth_password_required: "Введіть пароль.",
      auth_password_too_short: "Пароль занадто короткий.",
      auth_password_too_common: "Цей пароль занадто поширений. Виберіть інший.",
      auth_password_numeric: "Пароль не повинен складатися лише з цифр.",
      auth_password_too_similar: "Пароль занадто схожий на ваші особисті дані.",
      auth_password_invalid: "Пароль не відповідає вимогам безпеки.",
      auth_invalid_credentials: "Неправильна електронна пошта або пароль.",
      auth_missing_access:
        "Сервер не повернув токен доступу. Спробуйте увійти знову.",
      appointment_overlap:
        "Цей час зайнятий іншим записом. Виберіть вільний час.",
      appointment_duplicate_service:
        "Одна послуга не повинна повторюватися в записі.",
    },

    apiErrors: {
      cancelFailed: "Не вдалося скасувати запис.",
      invalidJson:
        "Сервер повернув відповідь не у форматі JSON. Статус: {{status}}.",
      sessionExpired: "Сесія закінчилася. Вийдіть і увійдіть знову.",
      requestFailed: "Помилка запиту: {{status}}",
      invalidList: "Неочікуваний формат списку від сервера.",
      missingAppointment: "Сервер не повернув оновлений запис. Оновіть список.",
      saveFailed: "Не вдалося зберегти зміни.",
      rescheduleFailed: "Не вдалося перенести запис.",
    },
  },

  cs: {
    assistant: {
      footerNoteWithVoiceActions:
        "Můžete si prohlížet údaje a po potvrzení vytvářet, přesouvat nebo rušit termíny. Historie chatu se při opětovném načtení stránky smaže.",
      oldStartsAt: "Původní čas",
      actionExecuted: "Hotovo",
      realtimeFailed:
        "Nepodařilo se připojit ke službě pro rozpoznávání řeči v reálném čase.",
      realtimePhraseTimeout:
        "Mluvili jste příliš dlouho. Zapněte mikrofon a zkuste to znovu.",
      audioPlaybackUnsupported: "Prohlížeč nepodporuje přehrávání zvuku.",
      title: "Asistent",
      voiceSubtitle: "Dotazy na termíny, klienty a materiály",
      notice:
        "Prohlížení dat a vytváření termínů s potvrzením. Historie konverzace se uchovává do opětovného načtení stránky.",
      chatLabel: "Zprávy chatu",
      you: "Vy",
      message: "Váš dotaz",
      textQuestion: "Napište dotaz",
      placeholder: "Jaké termíny mám dnes?",
      sending: "Odesílání…",
      send: "Odeslat",

      voiceControls: "Hlasový asistent",
      voiceReady: "Zapněte mikrofon a mluvte",
      voiceStarting: "Připojuji mikrofon…",
      listening: "Poslouchám…",
      transcribing: "Přepisuji řeč…",
      thinking: "Přemýšlím…",
      speaking: "Odpovídám…",
      voiceStart: "Zapnout hlasový režim",
      voiceStop: "Vypnout hlasový režim",
      mute: "Vypnout hlasové odpovědi",
      unmute: "Zapnout hlasové odpovědi",
      voiceRequirements:
        "Hlasový režim vyžaduje podporovaný prohlížeč a HTTPS nebo localhost.",
      voiceFailed: "Hlasový režim byl zastaven.",
      voiceRateLimit:
        "Příliš mnoho požadavků. Počkejte minutu a zkuste to znovu.",

      microphone: "🎤 Diktovat",
      stopMicrophone: "⏹ Ukončit diktování",
      microphoneFailed: "Nepodařilo se zapnout mikrofon.",
      microphoneDenied: "Povolte přístup k mikrofonu v nastavení prohlížeče.",
      voiceUnsupported:
        "Tento prohlížeč nepodporuje diktování. Zadejte text ručně.",
      readAloud: "🔊 Přečíst nahlas",
      stopSpeaking: "⏹ Zastavit čtení",

      recordingUnsupported:
        "Hlasový režim nebo požadovaný formát nahrávání není v tomto prohlížeči dostupný.",
      recordingHint:
        "Nahrávka může trvat nejvýše 60 sekund. Po ukončení nebo dosažení limitu se audio odešle službě rozpoznávání řeči. Před odesláním dotazu zkontrolujte text.",
      recordingFailed:
        "Nepodařilo se nahrát nebo přečíst audio. Zkuste to znovu.",
      recordingEmpty: "Řeč nebyla rozpoznána. Zkuste to znovu.",
      audioTooLarge: "Nahrávka je příliš velká. Nahrajte kratší zprávu.",
      invalidAudio: "Nahrávka je prázdná nebo příliš velká.",
      transcriptionFailed: "Nepodařilo se rozpoznat řeč. Zkuste to později.",
      invalidResponse: "Server vrátil neplatnou odpověď.",
      emptyReply: "Server nevrátil odpověď asistenta.",
      requestTimeout: "Časový limit vypršel. Zkuste to znovu.",
      speechFailed:
        "Hlasový výstup není dostupný. Vypněte zvuk a znovu zapněte hlasový režim.",
      speechTimeout:
        "Hlasová odpověď nebyla dokončena. Znovu zapněte hlasový režim.",

      createAppointment: "Vytvoření termínu",
      client: "Klient",
      services: "Služby",
      startsAt: "Začátek",
      duration: "Délka",
      minutes: "min.",
      price: "Cena",
      notes: "Poznámka",
      confirm: "Potvrdit",
      reject: "Odmítnout",
      appointmentCreated: "Termín byl vytvořen.",
      proposalRejected: "Návrh byl odmítnut",
      actionRejected: "Návrh byl odmítnut. Termín nebyl vytvořen.",
      confirmationExpired: "Lhůta pro potvrzení vypršela",
      actionFailed: "Akci se nepodařilo provést.",
      footerNote:
        "Prohlížení dat a vytváření termínů s potvrzením. Historie konverzace se uchovává do opětovného načtení stránky.",

      voiceErrors: {
        "not-allowed": "Povolte prohlížeči přístup k mikrofonu.",
        "service-not-allowed": "Služba rozpoznávání řeči není dostupná.",
        "audio-capture": "Mikrofon nebyl nalezen nebo není dostupný.",
        "no-speech": "Řeč nebyla rozpoznána. Zkuste to znovu.",
        network: "Chyba připojení ke službě rozpoznávání řeči.",
        "language-not-supported":
          "Rozpoznávání řeči ve zvoleném jazyce není podporováno.",
        aborted: "Rozpoznávání řeči bylo zastaveno.",
        unknown: "Nepodařilo se rozpoznat řeč.",
      },
    },

    setup: {
      loading: "Načítáme váš profil…",
      saving: "Ukládáme nastavení…",
      retry: "Zkusit znovu",
      invalidProfile: "Server nevrátil stav nastavení účtu.",
      saveFailed: "Dokončení nastavení se nepodařilo uložit. Zkuste to znovu.",
      subtitle: "Než začnete, nastavíme váš účet",
      unsavedConfirm:
        "Ve formuláři jsou neuložené změny. Chcete pokračovat bez jejich uložení?",
      services: {
        step: "Krok 1 ze 2",
        title: "Přidejte své služby",
        description:
          "Zadejte název, cenu a délku trvání. Přidejte alespoň jednu aktivní službu a poté přejděte ke klientům.",
        later: "Další služby můžete přidat později ve svém účtu.",
        continue: "Dále: klienti →",
      },
      clients: {
        step: "Krok 2 ze 2",
        title: "Přidejte klienty",
        description:
          "Přidejte prvního klienta, abyste ho mohli vybrat při vytváření rezervace. Tento krok můžete přeskočit.",
        later: "Klienty můžete přidávat a upravovat ve svém účtu.",
        continue: "Přejít do kalendáře →",
        skip: "Přeskočit a otevřít kalendář →",
      },
    },

    form: {
      close: "Zavřít",
      loading: "Načítání klientů a služeb…",
      client: "Klient",
      chooseClient: "Vyberte klienta",
      noClients:
        "Zatím nejsou žádní klienti. Pro vytvoření rezervace je potřeba klient.",
      dateTime: "Datum a čas v časovém pásmu Prahy",
      newDateTime: "Nové datum a čas v časovém pásmu Prahy",
      services: "Služby",
      noServices: "Nejsou k dispozici žádné služby.",
      notes: "Poznámka",
      minutes: "{{count}} min.",
      total: "Celkem: {{price}}",
      saving: "Ukládání…",
      create: "Vytvořit rezervaci",
      saveChanges: "Uložit změny",
      editTitle: "Úprava rezervace č. {{id}}",
      editHint:
        "Čas začátku zůstane stejný. Služby a cena se změní pouze při zapnutém nahrazení služeb.",
      savedServices: "Uložené služby",
      replaceServices: "Nahradit služby",
      newServices: "Nový seznam služeb",
      replacementHint:
        "Vyberte celý nový seznam, nejen přidávané služby. Původní položky budou nahrazeny. Všechny vybrané služby budou mít aktuální ceny a délky trvání ze sekce „Služby“.",
      noReplacementServices:
        "Pro nahrazení nejsou k dispozici žádné aktivní služby.",
      newPrice: "Nová cena: {{price}}",
      rescheduleTitle: "Přesunutí rezervace č. {{id}}",
      rescheduleHint:
        "Změní se pouze čas začátku. Služby a cena zůstanou stejné.",
      rescheduling: "Přesouvání…",
      saveReschedule: "Uložit přesunutí",
      required: "Vyberte klienta, datum, čas a alespoň jednu službu.",
      clientRequired: "Vyberte klienta.",
      serviceRequired: "Vyberte alespoň jednu službu pro nahrazení.",
      invalidTime:
        "Neplatný nebo neexistující čas, možná kvůli změně času. Vyberte jiný.",
      ambiguousTime:
        "Tento čas nastává dvakrát kvůli změně času. Vyberte jiný.",
    },

    backendErrors: {
      appointment_date_invalid: "Zadejte platné datum ve formátu RRRR-MM-DD.",
      appointment_date_filter_conflict:
        "Vyberte buď konkrétní datum, nebo rozsah dat.",
      appointment_date_range_invalid:
        "Konec období nesmí být před jeho začátkem.",
      service_name_required: "Zadejte název služby.",
      service_price_required: "Zadejte cenu.",
      service_price_invalid: "Zadejte platnou cenu.",
      service_price_too_low: "Cena je nižší než povolené minimum.",
      service_price_too_high: "Cena překračuje povolené maximum.",
      service_price_precision: "Cena obsahuje příliš mnoho desetinných míst.",
      service_duration_required: "Zadejte délku trvání.",
      service_duration_invalid: "Délka trvání musí být celé číslo v minutách.",
      service_duration_too_low: "Délka trvání je kratší než povolené minimum.",
      service_duration_too_high: "Délka trvání překračuje povolené maximum.",
      service_active_invalid: "Neplatná hodnota aktivity služby.",
      client_name_required: "Zadejte jméno klienta.",
      client_email_invalid: "Zadejte platný e-mail.",
      field_too_long: "Byla překročena maximální délka pole.",
      auth_email_required: "Zadejte e-mail.",
      auth_email_invalid: "Zadejte platný e-mail.",
      auth_email_exists: "Uživatel s tímto e-mailem již existuje.",
      auth_password_required: "Zadejte heslo.",
      auth_password_too_short: "Heslo je příliš krátké.",
      auth_password_too_common: "Toto heslo je příliš běžné. Zvolte jiné.",
      auth_password_numeric: "Heslo nesmí obsahovat pouze číslice.",
      auth_password_too_similar:
        "Heslo je příliš podobné vašim osobním údajům.",
      auth_password_invalid: "Heslo nesplňuje bezpečnostní požadavky.",
      auth_invalid_credentials: "Nesprávný e-mail nebo heslo.",
      auth_missing_access:
        "Server nevrátil přístupový token. Zkuste se znovu přihlásit.",
      appointment_overlap:
        "Tento čas je obsazen jinou rezervací. Vyberte volný čas.",
      appointment_duplicate_service:
        "Stejná služba nesmí být v rezervaci uvedena vícekrát.",
    },

    apiErrors: {
      cancelFailed: "Rezervaci se nepodařilo zrušit.",
      invalidJson:
        "Server vrátil odpověď, která není ve formátu JSON. Stav: {{status}}.",
      sessionExpired:
        "Platnost relace vypršela. Odhlaste se a znovu přihlaste.",
      requestFailed: "Chyba požadavku: {{status}}",
      invalidList: "Neočekávaný formát seznamu ze serveru.",
      missingAppointment:
        "Server nevrátil aktualizovanou rezervaci. Obnovte seznam.",
      saveFailed: "Změny se nepodařilo uložit.",
      rescheduleFailed: "Rezervaci se nepodařilo přesunout.",
    },
  },

  en: {
    assistant: {
      footerNoteWithVoiceActions:
        "You can view information and, after confirming, create, reschedule or cancel appointments. Chat history is cleared when you reload the page.",
      oldStartsAt: "Previous time",
      actionExecuted: "Completed",
      realtimeFailed: "Could not connect to real-time speech recognition.",
      realtimePhraseTimeout:
        "You spoke for too long. Turn on the microphone and try again.",
      audioPlaybackUnsupported: "This browser does not support audio playback.",
      title: "Assistant",
      voiceSubtitle: "Questions about appointments, clients and materials",
      notice:
        "View data and create appointments with confirmation. Conversation history is kept until the page is reloaded.",
      chatLabel: "Chat messages",
      you: "You",
      message: "Your question",
      textQuestion: "Type your question",
      placeholder: "What appointments do I have today?",
      sending: "Sending…",
      send: "Send",

      voiceControls: "Voice assistant",
      voiceReady: "Turn on the microphone and speak",
      voiceStarting: "Connecting the microphone…",
      listening: "Listening…",
      transcribing: "Transcribing…",
      thinking: "Thinking…",
      speaking: "Speaking…",
      voiceStart: "Turn on voice mode",
      voiceStop: "Turn off voice mode",
      mute: "Turn off spoken replies",
      unmute: "Turn on spoken replies",
      voiceRequirements:
        "Voice mode requires a supported browser and HTTPS or localhost.",
      voiceFailed: "Voice mode has stopped.",
      voiceRateLimit: "Too many requests. Wait a minute and try again.",

      microphone: "🎤 Dictate",
      stopMicrophone: "⏹ Finish dictation",
      microphoneFailed: "Could not start the microphone.",
      microphoneDenied: "Allow microphone access in your browser settings.",
      voiceUnsupported:
        "This browser does not support dictation. Please type your message.",
      readAloud: "🔊 Read aloud",
      stopSpeaking: "⏹ Stop reading",

      recordingUnsupported:
        "Voice mode or the required recording format is unavailable in this browser.",
      recordingHint:
        "Record up to 60 seconds. When recording ends or reaches the limit, audio is sent to the speech recognition service. Check the text before sending your question.",
      recordingFailed: "Could not record or read the audio. Please try again.",
      recordingEmpty: "No speech was recognised. Please try again.",
      audioTooLarge: "The recording is too large. Record a shorter message.",
      invalidAudio: "The recording is empty or too large.",
      transcriptionFailed:
        "Could not transcribe speech. Please try again later.",
      invalidResponse: "The server returned an invalid response.",
      emptyReply: "The server did not return an assistant reply.",
      requestTimeout: "The request timed out. Please try again.",
      speechFailed:
        "Spoken replies are unavailable. Turn off sound and restart voice mode.",
      speechTimeout: "The spoken reply did not finish. Restart voice mode.",

      createAppointment: "Create appointment",
      client: "Client",
      services: "Services",
      startsAt: "Start",
      duration: "Duration",
      minutes: "min.",
      price: "Price",
      notes: "Note",
      confirm: "Confirm",
      reject: "Reject",
      appointmentCreated: "Appointment created.",
      proposalRejected: "Proposal rejected",
      actionRejected: "Proposal rejected. No appointment was created.",
      confirmationExpired: "Confirmation has expired",
      actionFailed: "Could not process the action.",
      footerNote:
        "View data and create appointments with confirmation. Conversation history is kept until the page is reloaded.",

      voiceErrors: {
        "not-allowed": "Allow the browser to access your microphone.",
        "service-not-allowed": "The speech recognition service is unavailable.",
        "audio-capture": "The microphone was not found or is unavailable.",
        "no-speech": "No speech was recognised. Please try again.",
        network: "Could not connect to the speech recognition service.",
        "language-not-supported":
          "Speech recognition is not supported for the selected language.",
        aborted: "Speech recognition was stopped.",
        unknown: "Could not recognise speech.",
      },
    },

    setup: {
      loading: "Loading your profile…",
      saving: "Saving your settings…",
      retry: "Try again",
      invalidProfile: "The server did not return the account setup status.",
      saveFailed: "Could not save setup completion. Please try again.",
      subtitle: "Let’s set up your account before you get started",
      unsavedConfirm:
        "There are unsaved changes in the form. Continue without saving them?",
      services: {
        step: "Step 1 of 2",
        title: "Add your services",
        description:
          "Enter the name, price and duration. Add at least one active service, then continue to clients.",
        later: "You can add more services later in your account.",
        continue: "Next: clients →",
      },
      clients: {
        step: "Step 2 of 2",
        title: "Add your clients",
        description:
          "Add your first client so you can select them when creating an appointment. You can skip this step.",
        later: "You can add and edit clients in your account.",
        continue: "Go to calendar →",
        skip: "Skip and open calendar →",
      },
    },

    form: {
      close: "Close",
      loading: "Loading clients and services…",
      client: "Client",
      chooseClient: "Choose a client",
      noClients:
        "No clients yet. A client is required to create an appointment.",
      dateTime: "Date and time in Prague time",
      newDateTime: "New date and time in Prague time",
      services: "Services",
      noServices: "No services available.",
      notes: "Note",
      minutes: "{{count}} min.",
      total: "Total: {{price}}",
      saving: "Saving…",
      create: "Create appointment",
      saveChanges: "Save changes",
      editTitle: "Edit appointment #{{id}}",
      editHint:
        "The start time will stay the same. Services and price will change only if service replacement is enabled.",
      savedServices: "Saved services",
      replaceServices: "Replace services",
      newServices: "New service list",
      replacementHint:
        "Select the entire new list, not just the services you are adding. The old items will be replaced. All selected services will use current prices and durations from the Services section.",
      noReplacementServices: "No active services available for replacement.",
      newPrice: "New price: {{price}}",
      rescheduleTitle: "Reschedule appointment #{{id}}",
      rescheduleHint:
        "Only the start time will change. Services and price will stay the same.",
      rescheduling: "Rescheduling…",
      saveReschedule: "Save reschedule",
      required: "Choose a client, date, time and at least one service.",
      clientRequired: "Choose a client.",
      serviceRequired: "Choose at least one replacement service.",
      invalidTime:
        "Invalid or nonexistent time, possibly due to a clock change. Choose another time.",
      ambiguousTime:
        "This time occurs twice due to a clock change. Choose another time.",
    },

    backendErrors: {
      appointment_date_invalid: "Enter a valid date in YYYY-MM-DD format.",
      appointment_date_filter_conflict:
        "Choose either a specific date or a date range.",
      appointment_date_range_invalid:
        "The end date cannot be before the start date.",
      service_name_required: "Enter the service name.",
      service_price_required: "Enter the price.",
      service_price_invalid: "Enter a valid price.",
      service_price_too_low: "The price is below the allowed minimum.",
      service_price_too_high: "The price exceeds the allowed maximum.",
      service_price_precision: "The price has too many decimal places.",
      service_duration_required: "Enter the duration.",
      service_duration_invalid: "Duration must be a whole number of minutes.",
      service_duration_too_low: "Duration is below the allowed minimum.",
      service_duration_too_high: "Duration exceeds the allowed maximum.",
      service_active_invalid: "Invalid service activity value.",
      client_name_required: "Enter the client's name.",
      client_email_invalid: "Enter a valid email.",
      field_too_long: "The field exceeds the maximum allowed length.",
      auth_email_required: "Enter your email.",
      auth_email_invalid: "Enter a valid email.",
      auth_email_exists: "A user with this email already exists.",
      auth_password_required: "Enter your password.",
      auth_password_too_short: "The password is too short.",
      auth_password_too_common:
        "This password is too common. Choose another one.",
      auth_password_numeric: "The password must not contain only digits.",
      auth_password_too_similar:
        "The password is too similar to your personal information.",
      auth_password_invalid:
        "The password does not meet security requirements.",
      auth_invalid_credentials: "Incorrect email or password.",
      auth_missing_access:
        "The server did not return an access token. Try signing in again.",
      appointment_overlap:
        "This time overlaps another appointment. Choose an available time.",
      appointment_duplicate_service:
        "The same service cannot appear more than once in an appointment.",
    },

    apiErrors: {
      cancelFailed: "Unable to cancel the appointment.",
      invalidJson:
        "The server returned a non-JSON response. Status: {{status}}.",
      sessionExpired: "Your session has expired. Sign out and sign in again.",
      requestFailed: "Request error: {{status}}",
      invalidList: "Unexpected list format from the server.",
      missingAppointment:
        "The server did not return the updated appointment. Refresh the list.",
      saveFailed: "Unable to save changes.",
      rescheduleFailed: "Unable to reschedule the appointment.",
    },
  },
};

for (const language of Object.keys(formTranslations)) {
  formTranslations[language].registration = registrationTranslations[language];
}

export default formTranslations;
