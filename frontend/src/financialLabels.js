const texts = {
  ru: {
    adjustment: "Прочее: скидка / доплата",
    hint: "Минус — скидка, плюс — доплата клиента. Например: -100 или 150.",
    note: "Комментарий к корректировке",
    finalPrice: "Итоговая стоимость",
    invalid: "Введите корректную сумму: не более двух знаков после запятой.",
    tooMuch: "Скидка не может превышать стоимость услуг.",
  },
  uk: {
    adjustment: "Інше: знижка / доплата",
    hint: "Мінус — знижка, плюс — доплата клієнта. Наприклад: -100 або 150.",
    note: "Коментар до коригування",
    finalPrice: "Підсумкова вартість",
    invalid: "Введіть коректну суму: не більше двох знаків після коми.",
    tooMuch: "Знижка не може перевищувати вартість послуг.",
  },
  cs: {
    adjustment: "Ostatní: sleva / příplatek",
    hint: "Záporná částka je sleva, kladná příplatek klienta. Například -100 nebo 150.",
    note: "Poznámka k úpravě",
    finalPrice: "Výsledná cena",
    invalid: "Zadejte platnou částku s nejvýše dvěma desetinnými místy.",
    tooMuch: "Sleva nesmí překročit cenu služeb.",
  },
  en: {
    adjustment: "Other: discount / surcharge",
    hint: "Negative for a discount, positive for a client surcharge. For example: -100 or 150.",
    note: "Adjustment comment",
    finalPrice: "Final price",
    invalid: "Enter a valid amount with no more than two decimal places.",
    tooMuch: "The discount cannot exceed the service total.",
  },
};

export default function financialLabels(language = "ru") {
  return texts[language.split("-")[0]] || texts.ru;
}
