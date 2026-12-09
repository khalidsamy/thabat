import { toLocalDayKey, dayKeyOfEntry } from './dateKey';

/**
 * RevisionEngine.js
 * 📖 MISSION: IMPLEMENT SHEIKH ALAA HAMED'S REVISION METHODOLOGY
 * 
 * This engine handles the dynamic calculation of revision tasks, 
 * the linking protocol (Al-Rabt), and the "3-Error Wall" logic.
 */

import api from '../services/api';
import { trNow } from '../i18n/tr';
import { fetchAyah } from '../services/quranApi';

export const REVISION_PLANS = {
  JUZ_1: { id: '1_JUZ', label: '1 Juz / Day', labelAr: 'جزء واحد يوميًا', pages: 20 },
  JUZ_2: { id: '2_JUZ', label: '2 Juz / Day', labelAr: 'جزءان يوميًا', pages: 40 },
  HIZB:  { id: 'HIZB', label: '1 Hizb / Day', labelAr: 'حزب واحد يوميًا', pages: 10 },
  RUB_EL_HIZB: { id: 'RUB_EL_HIZB', label: '1 Rub\' / Day', labelAr: 'ربع حزب يوميًا', pages: 2.5 },
};

export const planLabelOf = (plan) => (plan ? trNow(plan.label, plan.labelAr || plan.label) : '');

/**
 * Calculates the current revision queue based on user progress and plan.
 * Logic: Sheikh Alaa recommends a rolling cycle through what has been memorized.
 */
export const getDailyQueue = async (progress) => {
  if (!progress || progress.revisionGoal === 'NONE') return null;

  const plan = Object.values(REVISION_PLANS).find(p => p.id === progress.revisionGoal) || REVISION_PLANS.HIZB;
  
  const today = new Date();
  const dayOfYear = Math.floor((today - new Date(today.getFullYear(), 0, 0)) / (1000 * 60 * 60 * 24));
  
  const totalPagesMemorized = progress.totalMemorized || 0;
  if (totalPagesMemorized === 0) return null;

  const startPage = ((dayOfYear * plan.pages) % totalPagesMemorized) + 1;
  const endPage = Math.min(startPage + plan.pages - 1, 604);

  return {
    startPage,
    endPage,
    totalPages: Math.ceil(plan.pages),
    planLabel: planLabelOf(plan)
  };
};

/**
 * Linking Protocol (الربط):
 * Pedagogy: Before memorizing new verses, review the last 5 verses.
 */
export const getLinkingVerses = async (surahNumber, currentAyahNumber) => {
  const startAyah = Math.max(1, currentAyahNumber - 5);
  const verses = [];

  if (currentAyahNumber > 1) {
    for (let i = startAyah; i < currentAyahNumber; i++) {
      try {
        const v = await fetchAyah(surahNumber, i);
        verses.push(v);
      } catch (err) {
        console.error("Linking fetch error:", err);
      }
    }
  }
  return verses;
};

/**
 * 3-Error Wall Logic:
 * Flags a surah as "Weak" if errors persist.
 */
export const trackError = async (surahNumber, surahName) => {
  try {
    const res = await api.post('/progress/report-error', { surahNumber, surahName });
    return res.data;
  } catch (err) {
    console.error("Error reporting failure:", err);
    return null;
  }
};

/**
 * Mastery Heatmap Logic:
 * Converts user history into a nested grid (52 weeks x 7 days) of mastery levels.
 */
export const getHeatmapData = (progress) => {
  const history = progress?.history || [];
  
  const weeks = [];
  const now = new Date();
  const startDate = new Date(now);
  startDate.setDate(now.getDate() - (51 * 7 + now.getDay()));
  startDate.setHours(0, 0, 0, 0);

  for (let w = 0; w < 52; w++) {
    const week = [];
    for (let d = 0; d < 7; d++) {
      const currentDate = new Date(startDate);
      currentDate.setDate(startDate.getDate() + (w * 7 + d));
      
      const dateStr = toLocalDayKey(currentDate);
      const entry = history.find((h) => dayKeyOfEntry(h) === dateStr);

      let score = entry ? Math.min(entry.pages / 20, 1) : 0;
      if (score > 0 && score < 1) score += 0.2;

      week.push({
        date: dateStr,
        score: Math.min(score, 1)
      });
    }
    weeks.push(week);
  }

  return weeks;
};

/**
 * Gatekeeper Logic:
 * Checks if the user should be allowed to access 'Recite' (New Memorization).
 */
export const isReciteLocked = (progress) => {
  if (!progress) return false;
  return progress.revisionGoal !== 'NONE' && !progress.revisionCompletedToday;
};

/**
 * Mastery Heatmap Logic (Juz-based):
 * Converts user Hifz status, weak areas, and mastery scores into a 30-block array.
 */
export const getJuzMasteryData = (user, progress) => {
  if (!user || !progress) return Array.from({ length: 30 }, (_, i) => ({ juzNum: i+1, level: 0 }));

  const juzCount = user?.hifzStatus?.juzCount || 0;
  const weakSurahs = progress?.weakSurahs || [];
  const masteryHistory = user?.masteryHistory || [];

  // Simplified Surah-to-Juz approximate mapping for logic flow
  // (In production, this would use a precise Ayah-level mapping table)
  const getJuzForSurah = (surahName) => {
    const names = ['Al-Fatihah', 'Al-Baqarah', 'Al-Imran', 'An-Nisa', 'Al-Maidah', 'Al-Anam', 'Al-Araf', 'Al-Anfal', 'At-Tawbah', 'Yunus'];
    const index = names.indexOf(surahName);
    if (index === 0 || index === 1) return 1;
    if (index === 2) return 3;
    if (index === 3) return 5;
    return Math.floor(Math.random() * 25) + 5; 
  };

  return Array.from({ length: 30 }, (_, i) => {
    const juzNum = i + 1;
    let level = 0;
    let status = trNow('Not started', 'لم يبدأ');

    // Phase 1: Basic Hifz Status
    if (juzNum <= juzCount) {
      level = 2;
      status = trNow('Good Stability', 'ثبات جيد');
    }

    // Phase 2: Weak Area Detection (Lower priority than mastery, higher than Hifz)
    const isWeak = weakSurahs.some(s => getJuzForSurah(s.surahName) === juzNum);
    if (isWeak) {
      level = 1;
      status = trNow('Needs Stabilization', 'يحتاج إلى تثبيت');
    }

    // Phase 3: Qualitative Mastery (From Voice Recitation)
    const juzScores = masteryHistory.filter(h => getJuzForSurah(h.surah) === juzNum);
    if (juzScores.length > 0) {
      const avgScore = juzScores.reduce((a, b) => a + b.score, 0) / juzScores.length;
      if (avgScore >= 95) {
        level = 4;
        status = trNow('Mastered (Excellent)', 'متقن (ممتاز)');
      } else if (avgScore >= 85) {
        level = 3;
        status = trNow('Strong Stability', 'ثبات قوي');
      }
    }

    return { 
      juzNum, 
      level, 
      status,
      reviewCount: juzScores.length
    };
  });
};

/**
 * RevisionEngine.js: Standardizing on named exports for production stability.
 */

