import { motion } from 'framer-motion';
import { Check, ClipboardList, MonitorCog, Moon, SunMedium } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useOutletContext } from 'react-router-dom';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import { REVISION_PLANS } from '../utils/RevisionEngine';
import { useTr } from '../i18n/tr';
import { pagesLabel } from '../utils/arabicNumber';

const OPTIONS = [
  {
    id: 'dark',
    title: 'Dark',
    titleAr: 'داكن',
    subtitle: 'Focused contrast with softer glare for long review sessions.',
    subtitleAr: 'تباين مركّز ووهج أهدأ لجلسات المراجعة الطويلة.',
    icon: Moon,
  },
  {
    id: 'light',
    title: 'Light',
    titleAr: 'فاتح',
    subtitle: 'Bright paper-like surfaces with calmer shadows and lighter glass.',
    subtitleAr: 'أسطح فاتحة كالورق بظلال أهدأ وزجاج أخف.',
    icon: SunMedium,
  },
];

const Settings = () => {
  const tr = useTr();
  const { theme, setTheme } = useTheme();
  const context = useOutletContext() || {};
  const { progress, refreshData } = context;
  const { showSuccess, showError } = useToast();

  const STRATEGY_OPTIONS = Object.values(REVISION_PLANS).concat([{ id: 'NONE', label: 'No Plan', labelAr: 'بدون خطة', pages: 0 }]);

  const handleUpdateGoal = async (goalId) => {
    try {
      const res = await api.put('/progress/goal', { goal: goalId });
      if (res.data.success) {
        showSuccess(tr('Revision strategy updated.', 'تم تحديث خطة المراجعة.'));
        void refreshData?.();
      }
    } catch (err) {
      showError(err.message);
    }
  };

  return (
    <div className="page-shell space-y-8">
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28 }}
        className="glass-card p-6 sm:p-8"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2">
            <p className="eyebrow">{tr('Preferences', 'التفضيلات')}</p>
            <h1 className="text-xl font-bold tracking-tight text-foreground">{tr('Settings', 'الإعدادات')}</h1>
            <p className="max-w-2xl text-sm text-[color:var(--theme-text-muted)]">
              {tr('Fine-tune the visual environment for memorization, correction drills, and nightly review.', 'اضبط البيئة البصرية للحفظ وتدريبات التصحيح والمراجعة الليلية.')}
            </p>
          </div>
          <div className="inline-flex items-center gap-2 rounded-full border border-[color:var(--theme-border-strong)] bg-[color:var(--theme-surface-elevated)] px-4 py-2 text-xs font-black uppercase tracking-[0.24em] text-[color:var(--theme-text-muted)]">
            <MonitorCog className="h-4 w-4 text-emerald-500" />
            {tr('Saved to this device', 'محفوظ على هذا الجهاز')}
          </div>
        </div>
      </motion.section>

      <motion.section
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.34, delay: 0.05 }}
        className="glass-card p-6 sm:p-8"
      >
        <div className="mb-6 space-y-2">
          <p className="eyebrow">{tr('Appearance', 'المظهر')}</p>
          <h2 className="text-xl font-black text-foreground">{tr('Theme Engine', 'محرّك المظهر')}</h2>
          <p className="max-w-xl text-sm text-[color:var(--theme-text-muted)]">
            {tr('Switch instantly between dark and light palettes. The whole dashboard, charts, cards, and navigation update together.', 'بدّل فورًا بين الوضعين الداكن والفاتح. تتغير اللوحة والرسوم والبطاقات والتنقل معًا.')}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {OPTIONS.map((option) => {
            const Icon = option.icon;
            const isActive = theme === option.id;

            return (
              <motion.button
                key={option.id}
                type="button"
                whileHover={{ y: -3 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setTheme(option.id)}
                className={`theme-option-card ${isActive ? 'theme-option-card--active' : ''}`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-4 text-start">
                    <div className="theme-option-icon">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="space-y-1">
                      <h3 className="text-lg font-black text-foreground">{tr(option.title, option.titleAr)}</h3>
                      <p className="text-sm text-[color:var(--theme-text-muted)]">{tr(option.subtitle, option.subtitleAr)}</p>
                    </div>
                  </div>
                  <div className={`theme-option-check ${isActive ? 'theme-option-check--active' : ''}`}>
                    <Check className="h-4 w-4" />
                  </div>
                </div>
              </motion.button>
            );
          })}
        </div>
      </motion.section>

      <motion.section
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.34, delay: 0.1 }}
        className="glass-card p-6 sm:p-8"
      >
        <div className="mb-6 space-y-2">
          <p className="eyebrow">{tr('Pedagogy', 'المنهجية')}</p>
          <h2 className="text-xl font-black text-foreground">{tr('Revision Strategy', 'خطة المراجعة')}</h2>
          <p className="max-w-xl text-sm text-[color:var(--theme-text-muted)]">
            {tr("Choose your daily revision quota. Following Sheikh Alaa Hamed's methodology, this \"Active Plan\" ensures you rotate through your memorization before adding new verses.", 'اختر حصتك اليومية من المراجعة. وفق منهجية الشيخ علاء حامد، تضمن «الخطة النشطة» أن تدور على محفوظك قبل إضافة آيات جديدة.')}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {STRATEGY_OPTIONS.map((option) => {
            const isActive = progress?.revisionGoal === option.id;

            return (
              <motion.button
                key={option.id}
                type="button"
                whileHover={{ y: -3 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => handleUpdateGoal(option.id)}
                className={`theme-option-card ${isActive ? 'theme-option-card--active' : ''}`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-4 text-start">
                    <div className="theme-option-icon">
                      <ClipboardList className="h-5 w-5" />
                    </div>
                    <div className="space-y-1">
                      <h3 className="text-lg font-black text-foreground">{tr(option.label, option.labelAr)}</h3>
                      <p className="text-sm text-[color:var(--theme-text-muted)]">
                        {option.id === 'NONE' 
                          ? tr('Manual revision only. Gatekeeping disabled.', 'مراجعة يدوية فقط. البوابة معطّلة.')
                          : tr(`Maintain consistency by reviewing ${option.pages} pages daily.`, `حافظ على الاستمرار بمراجعة ${pagesLabel(option.pages)} يوميًا.`)}
                      </p>
                    </div>
                  </div>
                  <div className={`theme-option-check ${isActive ? 'theme-option-check--active' : ''}`}>
                    <Check className="h-4 w-4" />
                  </div>
                </div>
              </motion.button>
            );
          })}
        </div>
      </motion.section>
    </div>
  );
};

export default Settings;
