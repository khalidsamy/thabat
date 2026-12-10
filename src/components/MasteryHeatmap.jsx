import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { getJuzMasteryData } from '../utils/RevisionEngine';
import { Info } from 'lucide-react';
import { useTr } from '../i18n/tr';

const MasteryHeatmap = ({ user, progress, itemVariants }) => {
  const tr = useTr();
  const juzData = useMemo(() => {
    return getJuzMasteryData(user, progress);
  }, [user, progress]);

  const [tip, setTip] = useState(null);
  // Nothing logged yet means the grid would be thirty identical empty cells, so
  // say that in one line and keep the grid behind a tap for anyone curious.
  const [showAllJuz, setShowAllJuz] = useState(false);
  const hasLoggedJuz = useMemo(() => juzData.some((j) => (j.reviewCount || 0) > 0), [juzData]);

  const showTip = (e, idx) => {
    const cell = e.currentTarget.getBoundingClientRect();
    const cardEl = e.currentTarget.closest('.glass-card') || e.currentTarget.parentElement;
    const card = cardEl.getBoundingClientRect();
    const tipW = Math.min(160, Math.max(120, card.width - 16));
    let leftInCard = cell.left + cell.width / 2 - card.left - tipW / 2;
    leftInCard = Math.max(8, Math.min(leftInCard, card.width - tipW - 8));
    // the tooltip's offset parent is the cell, so convert from card coordinates
    setTip({ idx, left: leftInCard + (card.left - cell.left), width: tipW });
  };

  const getLevelColor = (level) => {
    switch (level) {
      case 0: return 'bg-[color:var(--theme-surface-muted)] border-[color:var(--theme-border)] text-[color:var(--theme-text-muted)]';
      case 1: return 'bg-rose-500/25 border-rose-500/50 text-[color:var(--theme-rose-ink)]';
      case 2: return 'bg-[color:var(--theme-accent-soft)] border-[color:var(--theme-border)] text-foreground';
      case 3: return 'bg-[color:var(--theme-accent)]/45 border-[color:var(--theme-accent)]/50 text-foreground';
      case 4: return 'bg-[color:var(--theme-accent)] border-[color:var(--theme-accent)] text-[color:var(--theme-background)]';
      default: return 'bg-[color:var(--theme-surface-muted)] border-[color:var(--theme-border)]';
    }
  };

  return (
    <motion.div variants={itemVariants} initial="hidden" animate="visible" className="lg:col-span-12">
      <div className="glass-card relative overflow-hidden p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-foreground">
            {tr('Juz stability', 'ثبات الأجزاء')}
          </h2>

          <div className="flex items-center gap-2">
            <div className="flex gap-1">
              {[0, 1, 2, 3, 4].map(l => (
                  <div key={l} className={`h-2.5 w-2.5 rounded-sm border ${getLevelColor(l)}`} />
              ))}
            </div>
            <span className="text-2xs text-[color:var(--theme-text-muted)]">
              {tr('Stability', 'مستوى الثبات')}
            </span>
          </div>
        </div>

        {!hasLoggedJuz && !showAllJuz ? (
          <div className="flex flex-col gap-3 rounded-2xl border border-[color:var(--theme-border)] bg-[color:var(--theme-surface-muted)] p-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm font-medium leading-relaxed text-[color:var(--theme-text-muted)]">
              {tr('Nothing logged yet. Your first recitation fills the first cell.', 'لسه مفيش تسميع مسجّل. أول تسميع هيملا أول خانة.')}
            </p>
            <button
              type="button"
              onClick={() => setShowAllJuz(true)}
              className="shrink-0 self-start rounded-xl border border-[color:var(--theme-border)] bg-[color:var(--theme-surface)] px-4 py-2 text-xs font-bold text-foreground sm:self-auto"
            >
              {tr('Show all 30 juz', 'اعرض الأجزاء الثلاثين')}
            </button>
          </div>
        ) : (
        <div className="relative z-10 grid grid-cols-6 gap-1.5 sm:grid-cols-10">
          {juzData.map((juz, idx) => (
            <motion.div
              key={juz.juzNum}
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: idx * 0.02 }}
              whileHover={{ scale: 1.06, zIndex: 20 }}
              className="group relative cursor-pointer"
              onMouseEnter={(e) => showTip(e, idx)}
              onMouseLeave={() => setTip(null)}
            >
              <div className={`flex aspect-square items-center justify-center rounded-md border text-2xs font-semibold tabular-nums ${getLevelColor(juz.level)}`}>
                {juz.juzNum}
              </div>

              {/* Tooltip */}
              <div
                style={tip && tip.idx === idx ? { left: tip.left, width: tip.width, transform: 'none' } : undefined}
                className={`absolute bottom-full mb-3 p-3 glass-assistive rounded-xl pointer-events-none transition-opacity duration-200 z-50 text-center shadow-2xl border-emerald-500/20 ${tip && tip.idx === idx ? 'opacity-100' : 'opacity-0 left-1/2 -translate-x-1/2 w-40'}`}
              >
                <p className="mb-1 text-2xs font-semibold text-[color:var(--theme-accent)]">{tr('Juz', 'الجزء')} {juz.juzNum}</p>
                <p className="mb-2 text-2xs font-semibold text-foreground">{juz.status}</p>
                <div className="mb-2 h-px w-full bg-[color:var(--theme-border)]" />
                <p className="text-2xs text-[color:var(--theme-text-muted)]">
                    {juz.reviewCount > 0 ? tr(`${juz.reviewCount} Recitations Logged`, `${juz.reviewCount} تسميعات مسجلة`) : tr('No recent recitations', 'لا توجد تسميعات حديثة')}
                </p>
                <div className="absolute top-full left-1/2 -translate-x-1/2 -mt-1 border-4 border-transparent border-t-emerald-900/40" />
              </div>
            </motion.div>
          ))}
        </div>
        )}

        <div className="mt-3 flex flex-wrap gap-2 border-t border-[color:var(--theme-border)] pt-3">
            <div className="flex items-start gap-2">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[color:var(--theme-text-muted)]" />
                <p className="max-w-md text-2xs leading-relaxed text-[color:var(--theme-text-muted)]">
                    {tr('Colors indicate stability based on recency, accuracy (3-Error Wall), and voice evaluation scores.', 'تعكس الألوان مدى الثبات بحسب قرب المراجعة ودقتها (جدار الأخطاء الثلاثة) وتقييم التسميع الصوتي.')}
                </p>
            </div>
        </div>
      </div>
    </motion.div>
  );
};

export default MasteryHeatmap;
