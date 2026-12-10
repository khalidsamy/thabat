import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { Star, Mountain, Gem, Flame, Crown } from 'lucide-react';
import { MILESTONES } from '../utils/rankManager';
import { useTr } from '../i18n/tr';

// One line icon per milestone, drawn from the icon set the rest of the app uses,
// so a badge looks the same on every phone instead of borrowing the platform emoji.
const BADGE_ICONS = {
  juz_30: Star,
  al_baqarah: Mountain,
  juz_10: Gem,
  juz_20: Flame,
  full_quran: Crown,
};

// Short labels so five badges fit across a 390px phone without truncation.
const BADGE_LABELS = {
  juz_30: ['Juz 30', 'الجزء 30'],
  al_baqarah: ['Al-Baqarah', 'البقرة'],
  juz_10: ['10 juz', '10 أجزاء'],
  juz_20: ['20 juz', '20 جزءًا'],
  full_quran: ['The crown', 'الختم'],
};

const AchievementBadges = ({ pages = 0 }) => {
  const tr = useTr();
  const { t } = useTranslation();
  const unlocked = MILESTONES.filter((m) => pages >= m.pages).length;

  return (
    <section className="rounded-2xl border border-[color:var(--theme-border)] bg-[color:var(--theme-surface)] p-4">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h3 className="text-base font-bold text-foreground">{t('achievements.title')}</h3>
        <span className="rounded-full border border-[color:var(--theme-border)] bg-[color:var(--theme-surface-muted)] px-2.5 py-1 text-[11px] font-semibold text-[color:var(--theme-text-muted)]">
          {unlocked} / {MILESTONES.length} {t('achievements.unlocked')}
        </span>
      </div>

      <div className="grid grid-cols-5 gap-1.5">
        {MILESTONES.map((milestone) => {
          const isUnlocked = pages >= milestone.pages;
          const Icon = BADGE_ICONS[milestone.id] || Star;
          const pct = Math.min(Math.round((pages / milestone.pages) * 100), 100);

          return (
            <motion.div
              key={milestone.id}
              whileTap={{ scale: 0.97 }}
              className={`min-w-0 overflow-hidden rounded-xl border px-1 py-2 text-center ${
                isUnlocked
                  ? 'border-[color:var(--theme-border-strong)] bg-[color:var(--theme-surface-muted)]'
                  : 'border-[color:var(--theme-border)] bg-transparent'
              }`}
            >
              <div
                className={`mx-auto flex h-9 w-9 items-center justify-center rounded-lg ${
                  isUnlocked
                    ? 'bg-[color:var(--theme-accent-soft)] text-[color:var(--theme-accent)]'
                    : 'bg-[color:var(--theme-surface-muted)] text-[color:var(--theme-text-muted)]'
                }`}
              >
                <Icon className="h-4 w-4" strokeWidth={1.75} />
              </div>
              <p
                className={`mt-1.5 h-[22px] overflow-hidden text-[9px] font-semibold leading-[1.15] ${
                  isUnlocked ? 'text-foreground' : 'text-[color:var(--theme-text-muted)]'
                }`}
              >
                {BADGE_LABELS[milestone.id]
                  ? tr(BADGE_LABELS[milestone.id][0], BADGE_LABELS[milestone.id][1])
                  : tr(milestone.titleEn, milestone.title)}
              </p>
              {isUnlocked ? (
                <p className="mt-1 text-[8px] font-semibold uppercase text-[color:var(--theme-accent)]">
                  {t('achievements.unlocked')}
                </p>
              ) : (
                <div className="mt-1.5 h-[3px] w-full overflow-hidden rounded-full bg-[color:var(--theme-border)]">
                  <div
                    className="h-full rounded-full bg-[color:var(--theme-accent)]"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              )}
            </motion.div>
          );
        })}
      </div>
    </section>
  );
};

export default AchievementBadges;
