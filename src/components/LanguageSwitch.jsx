import React from 'react';
import { useTranslation } from 'react-i18next';
import { Globe } from 'lucide-react';

/**
 * Language switch for the screens shown before sign-in, where the dashboard
 * navbar is not mounted yet.
 */
const LanguageSwitch = ({ className = '' }) => {
  const { i18n } = useTranslation();
  const isAr = (i18n.language || 'ar').startsWith('ar');

  return (
    <button
      type="button"
      onClick={() => i18n.changeLanguage(isAr ? 'en' : 'ar')}
      aria-label={isAr ? 'Switch to English' : 'التبديل إلى العربية'}
      className={`inline-flex items-center gap-2 rounded-full border border-[color:var(--theme-border-strong)] bg-[color:var(--theme-surface-elevated)] px-3.5 py-2 text-xs font-black text-[color:var(--theme-text-muted)] transition-colors hover:text-foreground ${className}`}
    >
      <Globe className="h-4 w-4 text-emerald-500" />
      {isAr ? 'English' : 'العربية'}
    </button>
  );
};

export default LanguageSwitch;
