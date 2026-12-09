import { useTranslation } from 'react-i18next';

/**
 * Inline bilingual helper for strings that were hard-coded in English.
 * tr('English text', 'النص العربي') returns the one for the active language.
 * Reads the language from i18n so it re-renders on a language switch.
 */
export const useTr = () => {
  const { i18n } = useTranslation();
  const ar = (i18n.language || 'ar').startsWith('ar');
  return (en, arText) => (ar ? arText : en);
};

export default useTr;

/**
 * Same as useTr, for plain (non-React) modules such as the revision engine.
 * Reads the language the app stores; components that call these helpers must
 * recompute when the language changes.
 */
export const trNow = (en, arText) => {
  let lang = 'ar';
  try { lang = localStorage.getItem('thabat_lang') || 'ar'; } catch { /* default */ }
  return lang.startsWith('ar') ? arText : en;
};
