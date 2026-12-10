import React from 'react';
import { motion } from 'framer-motion';
import { Sparkles, ArrowRight } from 'lucide-react';
import { useTr } from '../i18n/tr';

/**
 * The assistant's front door.
 *
 * It sat behind the More sheet, which is where features go to be forgotten.
 * This is a quiet card at the top of the dashboard: the assistant's own entry
 * in the page, with the questions a person actually asks. Each one opens the
 * panel with the question already sent, so the first thing they see is an
 * answer about their own portion rather than an empty box.
 */
const AssistantCard = ({ progress = {}, user = {}, itemVariants }) => {
  const tr = useTr();

  const surah = progress?.currentSurahName || user?.currentTargetSurah || '';
  const pagesPerDay = user?.dailyTarget || progress?.dailyTarget || '';
  const streak = progress?.streak || 0;
  const mastery = progress?.masteryPercent || 0;

  // The facts go into the question so the answer is about this person's portion
  // rather than generic advice. The assistant never guesses at their progress.
  const context = [
    surah ? `السورة الحالية: ${surah}` : null,
    mastery ? `نسبة الإتقان: ${mastery}%` : null,
    pagesPerDay ? `الورد اليومي: ${pagesPerDay} صفحة` : null,
    streak ? `سلسلة الأيام: ${streak}` : null,
  ]
    .filter(Boolean)
    .join(' · ');

  const ask = (question) => {
    window.dispatchEvent(new CustomEvent('thabat:assistant-open', { detail: { question, context } }));
  };

  const starters = [
    { label: tr('Why this surah?', 'ليه السورة دي؟'), question: tr('Why am I on this surah now, and is it the right next step for me?', 'ليه أنا في السورة دي دلوقتي، وهل دي الخطوة الصح ليّا؟') },
    { label: tr('Plan my day', 'رتّب لي يومي'), question: tr('Look at my portion and tell me how to split today between new memorisation and review.', 'بص على وردي وقوللي أقسم النهاردة إزاي بين الحفظ الجديد والمراجعة.') },
    { label: tr('Test me', 'اختبرني'), question: tr('Ask me one question from the part I have memorised, then wait for my answer.', 'اسألني سؤال واحد من اللي حفظته، واستنّى إجابتي.') },
  ];

  return (
    <motion.div variants={itemVariants}>
      <div className="rounded-2xl border border-[color:var(--theme-border)] bg-[color:var(--theme-surface-raised)] p-4">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[color:var(--theme-accent-soft)]">
            <Sparkles className="h-4 w-4 text-[color:var(--theme-accent)]" strokeWidth={2} />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-bold text-foreground">{tr('Your assistant', 'مساعدك')}</p>
            <p className="text-2xs text-[color:var(--theme-text-muted)]">
              {tr('Knows your portion and your plan', 'عارف وردك وخطتك')}
            </p>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          {starters.map((starter) => (
            <button
              key={starter.label}
              type="button"
              onClick={() => ask(starter.question)}
              className="flex items-center gap-1.5 rounded-xl border border-[color:var(--theme-border)] bg-[color:var(--theme-surface-muted)] px-3 py-2 text-xs font-semibold text-foreground transition-colors hover:border-[color:var(--theme-accent)]"
            >
              {starter.label}
              <ArrowRight className="h-3.5 w-3.5 text-[color:var(--theme-text-muted)] rtl:rotate-180" />
            </button>
          ))}
        </div>
      </div>
    </motion.div>
  );
};

export default AssistantCard;
