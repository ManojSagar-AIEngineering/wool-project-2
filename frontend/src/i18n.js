import i18n from "i18next";
import { initReactI18next } from "react-i18next";

// Import translation files
import en from "./locales/en.json";
import kn from "./locales/kn.json";
import mr from "./locales/mr.json";
import te from "./locales/te.json";

const resources = {
    en: { translation: en },
    kn: { translation: kn },
    mr: { translation: mr },
    te: { translation: te },
};

i18n
    .use(initReactI18next)
    .init({
        resources,
        lng: "en", // default language
        fallbackLng: "en",
        interpolation: {
            escapeValue: false, // react already safes from xss
        },
    });

export default i18n;
