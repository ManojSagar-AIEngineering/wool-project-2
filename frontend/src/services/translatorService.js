export const translateText = async (text, targetLang, sourceLang = 'en') => {
    if (!text || targetLang === sourceLang) return text;

    try {
        const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${sourceLang}&tl=${targetLang}&dt=t&q=${encodeURIComponent(text)}`;
        const response = await fetch(url);

        if (!response.ok) {
            throw new Error('Translation failed');
        }

        const data = await response.json();
        // The API returns an array, where the first element is an array of translated segments.
        // E.g. [ [ ["Hola", "Hello", null, null, 1] ], null, "en" ]
        const translatedText = data[0].map((item) => item[0]).join('');
        return translatedText;
    } catch (error) {
        console.error("Translation Error:", error);
        return text; // Fallback to original text if translation fails
    }
};
