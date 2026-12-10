/**
 * DailyTaskGenerator.js
 * 📖 MISSION: GENERATE PERSONALIZED DAILY MISSIONS (Sheikh Alaa Hamed)
 */

import { REVISION_PLANS, planLabelOf } from './RevisionEngine';
import { trNow } from '../i18n/tr';
import { toLocalDayKey, dayKeyOfEntry } from './dateKey';
import { pagesLabel } from './arabicNumber';

export const detectMissedTasks = (progress) => {
  if (!progress || !progress.history) return false;
  
  const now = new Date();
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const yesterdayStr = toLocalDayKey(yesterday);

  // Check if yesterday is logged in history
  const history = progress.history || [];

  // A brand new account has nothing to miss. Without this the catch-up modal
  // greets someone on their very first load and tells them they missed a day
  // they never had.
  const loggedDays = history.filter((h) => (h.pages || 0) > 0);
  if (loggedDays.length === 0) return false;
  const yesterdayEntry = history.find((h) => dayKeyOfEntry(h) === yesterdayStr);

  // If no entry for yesterday, it's a potential miss
  if (!yesterdayEntry) return true;

  // If entry exists but doneToday (captured in history as pages or similar) was 0
  if (yesterdayEntry.pages === 0) return true;

  return false;
};

export const generateTodayMission = (user, progress) => {
  if (!user || !progress) return null;

  const mission = {
    part1: null, // Review
    part2: null, // New Hifz
    isCatchUp: false,
    pendingCatchUp: detectMissedTasks(progress) && !localStorage.getItem('thabat_catchup_ignored_today')
  };

  // If catch-up is active, we double the intensity or add a note
  const catchUpMultiplier = localStorage.getItem('thabat_catchup_active') === 'true' ? 2 : 1;
  mission.isCatchUp = catchUpMultiplier === 2;

  // Part 1: Review Logic
  const intensity = user.revisionIntensity || progress.revisionGoal || 'NONE';
  const plan = Object.values(REVISION_PLANS).find(p => p.id === intensity) || REVISION_PLANS.HIZB;
  
  if (intensity !== 'NONE') {
    const today = new Date();
    const dayOfYear = Math.floor((today - new Date(today.getFullYear(), 0, 0)) / (1000 * 60 * 60 * 24));
    
    // Use denormalized progress data or wizard status
    const totalPagesMemorized = progress.totalMemorized || (user.hifzStatus?.juzCount * 20) || 0;

    if (totalPagesMemorized > 0) {
      const dailyPages = plan.pages * catchUpMultiplier;
      const startPage = Math.floor(((dayOfYear * plan.pages) % totalPagesMemorized) + 1);
      const endPage = Math.min(startPage + Math.ceil(dailyPages) - 1, 604);
      
      mission.part1 = {
        title: mission.isCatchUp ? trNow('Intensive Review (Catch-up)', 'مراجعة مكثفة (تعويض)') : trNow('Daily Review (الورد القديم)', 'المراجعة اليومية (الورد القديم)'),
        description: trNow(`Pages ${startPage} to ${endPage}`, `الصفحات ${startPage} إلى ${endPage}`),
        tag: mission.isCatchUp ? trNow('Double Wird', 'ورد مضاعف') : planLabelOf(plan),
        completed: progress.revisionCompletedToday,
        type: 'REVIEW',
        id: 'review-task'
      };
    }
  }

  // Part 2: New Hifz Logic
  if (user.currentGoal === 'MEMORIZING_NEW') {
    const dailyPages = (user.dailyCapacity?.pages || 1) * catchUpMultiplier;
    const currentPage = progress.currentPage || 1;
    
    mission.part2 = {
      title: mission.isCatchUp ? trNow('Double Hifz (Catch-up)', 'حفظ مضاعف (تعويض)') : trNow('New Hifz', 'الحفظ الجديد (الورد الجديد)'),
      description: trNow(`Memorize ${dailyPages} page(s) starting from Page ${currentPage}`, `احفظ ${pagesLabel(dailyPages, { accusative: true })} بدءًا من الصفحة ${currentPage}`),
      tag: mission.isCatchUp ? trNow('Enhanced Goal', 'هدف مضاعف') : trNow(`${dailyPages} Page/Day`, `${pagesLabel(dailyPages)} يوميًا`),
      completed: progress.doneToday >= dailyPages,
      type: 'NEW',
      id: 'new-hifz-task'
    };
  } else {
    mission.part2 = {
      title: trNow('Deep Fix (تثبيت الورد)', 'التثبيت العميق (تثبيت الورد)'),
      description: trNow('Concentrate on your flagged weak areas today.', 'ركّز اليوم على المواضع الضعيفة المسجلة لديك.'),
      tag: trNow('Stability Focus', 'التركيز على التثبيت'),
      completed: progress.doneToday >= 1,
      type: 'STABILITY',
      id: 'stability-task'
    };
  }

  return mission;
};
