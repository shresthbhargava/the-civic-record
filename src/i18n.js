// The masthead tagline in the main language of the chosen state
export const translations = {
  en: { tagline: "Accountability • Transparency • Justice" },
  hi: { tagline: "जवाबदेही • पारदर्शिता • न्याय" },
  mr: { tagline: "उत्तरदायित्व • पारदर्शकता • न्याय" },
  bn: { tagline: "জবাবদিহিতা • স্বচ্ছতা • ন্যায়বিচার" },
  ta: { tagline: "பொறுப்புக்கூறல் • வெளிப்படைத்தன்மை • நீதி" },
};

export const getTranslation = (lang, key) => translations[lang]?.[key] || translations.en[key];

// Map specific states to their primary language codes
export const stateToLanguageMap = {
  'mh': 'mr', // Maharashtra -> Marathi
  'tn': 'ta', // Tamil Nadu -> Tamil
  'wb': 'bn', // West Bengal -> Bengali
  'up': 'hi', // Uttar Pradesh -> Hindi
  'dl': 'hi', // Delhi -> Hindi
  'rj': 'hi', // Rajasthan -> Hindi
  'br': 'hi', // Bihar -> Hindi
  'gj': 'hi', // Gujarat (fallback Hindi/English if Guj not req)
  'ka': 'en', // Karnataka (fallback Eng if Kannada not req)
};
