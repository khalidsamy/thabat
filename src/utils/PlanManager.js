/**
 * PlanManager: Implements Alaa Hamed's "Thabat" (Stabilization) Methodology
 * 
 * CORE PRINCIPLE:
 * 1. New Hifz (Daily): The fresh pages assigned for today.
 * 2. Close Review (Daily): Review the last 5-10 pages mastered (Intensive).
 * 3. Distant Review (Daily): Review 1/8 Juz (approx 2.5 pages) of older memorization.
 * 4. Weekly Test: Saturday is for cumulative review of the entire week's new portion.
 */

export const THABAT_PLAN = {
  DAILY_PORTION: 1, // Default 1 page
  INTENSIVE_REVIEW_SIZE: 5, // Last 5 pages
  DISTANT_REVIEW_FRACTION: 2.5, // 1/8 of a Juz
};

export const getDailyTasks = (totalMemorized = 0, currentPage = 1) => {
  const isWeekend = new Date().getDay() === 6; // Saturday in JS is 6
  const intensivePages = Math.min(totalMemorized, THABAT_PLAN.INTENSIVE_REVIEW_SIZE);
  // The new portion is the pages after the last one memorized, so a one-page
  // portion from page 1 is page 2 alone, not "page 2 to 3".
  const newStart = currentPage + 1;
  const newEnd = currentPage + THABAT_PLAN.DAILY_PORTION;
  const newRange = newEnd > newStart ? `Page ${newStart} to ${newEnd}` : `Page ${newStart}`;
  const newRangeAr = newEnd > newStart ? `من صفحة ${newStart} إلى ${newEnd}` : `صفحة ${newStart}`;

  if (isWeekend) {
    return [{
      id: 'weekly_review',
      title: 'مراجعة الأسبوع (Weekly Cumulative)',
      desc: 'Review everything you memorized this week to ensure it is rock-solid.',
      descAr: 'راجع كل ما حفظته هذا الأسبوع ليثبت في صدرك.',
      pages: THABAT_PLAN.DAILY_PORTION * 5,
      icon: 'Calendar',
    }];
  }

  return [
    {
      id: 'new_hifz',
      title: 'الحفظ الجديد (الورد الجديد)',
      pages: THABAT_PLAN.DAILY_PORTION,
      desc: newRange,
      descAr: newRangeAr,
      icon: 'BookOpen',
    },
    {
      id: 'intensive_review',
      title: 'المراجعة القريبة (Intensive)',
      pages: intensivePages,
      desc: intensivePages > 0
        ? `Stabilizing the last ${intensivePages} ${intensivePages === 1 ? 'page' : 'pages'} mastered.`
        : 'Stabilizing the pages you have mastered.',
      descAr: intensivePages > 0
        ? `تثبيت آخر ${intensivePages} صفحة من محفوظك.`
        : 'تثبيت الصفحات التي أتقنتها.',
      icon: 'Flame',
    },
    {
      id: 'distant_review',
      title: 'المراجعة البعيدة (Distant)',
      pages: THABAT_PLAN.DISTANT_REVIEW_FRACTION,
      desc: '1/8 Juz of older memorization.',
      descAr: 'ثُمن جزء من محفوظك القديم.',
      icon: 'Calendar',
    }
  ];
};

export const getProgressPercentage = (current, total = 604) => {
  return Math.min(Math.round((current / total) * 100), 100);
};
