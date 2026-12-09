import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Sparkles, CheckCircle2, XCircle } from 'lucide-react';
import BasePortal from './BasePortal';

const ExamHistoryModal = ({ isOpen, onClose, examHistory = [], examStats = {}, isArabic = true }) => {
  const attempts = [...(examHistory || [])].reverse();
  const passed = examStats?.passed || 0;
  const failed = examStats?.failed || 0;
  const total = passed + failed;
  const rate = total > 0 ? Math.round((passed / total) * 100) : 0;

  const copy = isArabic
    ? {
        title: 'سجل الاختبارات',
        subtitle: 'كل اختبار أدّيته، الأحدث أولًا',
        empty: 'لم تؤدِّ أي اختبار بعد. ابدأ من صفحة التقدم.',
        passed: 'ناجح',
        failed: 'يحتاج مراجعة',
        total: 'الاختبارات',
        rate: 'نسبة النجاح',
        juz: 'جزء',
        close: 'إغلاق',
      }
    : {
        title: 'Exam history',
        subtitle: 'Every test you have taken, newest first',
        empty: 'No tests yet. Start one from the Progress page.',
        passed: 'Passed',
        failed: 'Needs review',
        total: 'Tests',
        rate: 'Success rate',
        juz: 'Juz',
        close: 'Close',
      };

  const formatDate = (value) => {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    return date.toLocaleDateString(isArabic ? 'ar-EG' : 'en-GB', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  return (
    <BasePortal targetId="modal-portal">
      <AnimatePresence>
        {isOpen && (
          <div className="fixed inset-0 flex items-center justify-center p-4" style={{ zIndex: 'var(--z-modal)' }}>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onClose}
              className="absolute inset-0 bg-black/70 backdrop-blur-md"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 16 }}
              dir={isArabic ? 'rtl' : 'ltr'}
              className="relative w-full max-w-lg rounded-2xl border border-[color:var(--theme-border)] bg-[color:var(--theme-surface-muted)] p-6 sm:p-8 shadow-2xl"
            >
              <button
                type="button"
                onClick={onClose}
                aria-label={copy.close}
                className="absolute end-4 top-4 rounded-full p-2 text-slate-400 transition hover:bg-white/5 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>

              <div className="mb-6 flex items-center gap-3">
                <div className="rounded-2xl bg-sky-900/40 p-3">
                  <Sparkles className="h-6 w-6 text-sky-400" />
                </div>
                <div>
                  <h2 className="text-lg font-black tracking-tight text-white">{copy.title}</h2>
                  <p className="text-[11px] font-bold text-slate-500">{copy.subtitle}</p>
                </div>
              </div>

              <div className="mb-6 grid grid-cols-3 gap-3">
                <div className="rounded-2xl border border-[color:var(--theme-border)] bg-white/[0.03] p-4 text-center">
                  <p className="text-2xl font-black text-white">{total}</p>
                  <p className="mt-1 text-[10px] font-black uppercase tracking-widest text-slate-500">{copy.total}</p>
                </div>
                <div className="rounded-2xl border border-[color:var(--theme-border)] bg-white/[0.03] p-4 text-center">
                  <p className="text-2xl font-black text-emerald-400">{passed}</p>
                  <p className="mt-1 text-[10px] font-black uppercase tracking-widest text-slate-500">{copy.passed}</p>
                </div>
                <div className="rounded-2xl border border-[color:var(--theme-border)] bg-white/[0.03] p-4 text-center">
                  <p className="text-2xl font-black text-amber-400">{rate}%</p>
                  <p className="mt-1 text-[10px] font-black uppercase tracking-widest text-slate-500">{copy.rate}</p>
                </div>
              </div>

              {attempts.length === 0 ? (
                <p className="py-8 text-center text-sm font-bold text-slate-500">{copy.empty}</p>
              ) : (
                <ul className="max-h-[45vh] space-y-2 overflow-y-auto pe-1">
                  {attempts.map((exam, index) => (
                    <li
                      key={`${exam?.date || 'exam'}-${index}`}
                      className="flex items-center justify-between rounded-xl border border-[color:var(--theme-border)] bg-white/[0.02] p-4"
                    >
                      <div className="flex items-center gap-3">
                        {exam?.status === 'PASSED' ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                        ) : (
                          <XCircle className="h-4 w-4 text-rose-400" />
                        )}
                        <div>
                          <p className="text-sm font-bold text-white">{exam?.surah || '—'}</p>
                          <p className="text-[10px] font-black uppercase tracking-widest text-slate-500">
                            {copy.juz} {exam?.juz ?? '—'}
                          </p>
                        </div>
                      </div>
                      <div className="text-end">
                        <p className={`text-[11px] font-black ${exam?.status === 'PASSED' ? 'text-emerald-400' : 'text-rose-400'}`}>
                          {exam?.status === 'PASSED' ? copy.passed : copy.failed}
                        </p>
                        <p className="text-[10px] font-bold text-slate-500">{formatDate(exam?.date)}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </BasePortal>
  );
};

export default ExamHistoryModal;
