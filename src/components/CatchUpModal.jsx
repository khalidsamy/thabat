import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertCircle, Zap, Calendar, ArrowRight } from 'lucide-react';
import BasePortal from './BasePortal';
import { useTr } from '../i18n/tr';

const CatchUpModal = ({ isOpen, onCatchUp, onReschedule, onIgnore }) => {
  const tr = useTr();
  return (
    <BasePortal targetId="modal-portal">
      <AnimatePresence>
        {isOpen && (
          <div 
            className="fixed inset-0 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
            style={{ zIndex: 'var(--z-modal)' }}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="glass-card max-w-lg w-full rounded-2xl p-8 sm:p-10 relative overflow-hidden shadow-2xl shadow-black/50"
            >
              {/* Decorative glow */}
              <div className="absolute top-0 right-0 w-64 h-64 bg-amber-500/10 blur-[80px] rounded-full -mr-32 -mt-32" />
              
              <div className="relative space-y-8">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 bg-amber-500/20 rounded-3xl flex items-center justify-center border border-amber-500/20 text-amber-500">
                    <AlertCircle className="h-8 w-8" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-black text-foreground tracking-tight">{tr('Missed a day?', 'فاتك يوم؟')}</h2>
                    <p className="text-sm font-bold text-[color:var(--theme-text-muted)] uppercase tracking-widest">{tr('Consistency is key', 'الاستمرار هو الأساس')}</p>
                  </div>
                </div>

                <p className="text-foreground leading-relaxed font-medium">
                  {tr("We noticed you couldn't complete your hifz mission yesterday. Don't worry, life happens! How would you like to handle your progress?", 'لاحظنا أنك لم تُكمل مهمة الحفظ أمس. لا تقلق، هذا يحدث. كيف تحب أن نتعامل مع تقدمك؟')}
                </p>

                <div className="space-y-4">
                  <button
                    onClick={onCatchUp}
                    className="w-full group p-6 rounded-3xl bg-emerald-500/10 border-2 border-emerald-500/30 hover:bg-emerald-500/20 transition-all text-start flex items-center justify-between active:scale-[0.98]"
                  >
                    <div className="flex items-center gap-5">
                      <div className="w-12 h-12 bg-[color:var(--theme-accent-fill)] text-white rounded-2xl flex items-center justify-center shadow-lg shadow-emerald-500/20">
                        <Zap className="h-6 w-6" />
                      </div>
                      <div>
                        <p className="font-black text-foreground">{tr('Start Catch-up', 'ابدأ التعويض')}</p>
                        <p className="text-[10px] font-bold text-[color:var(--theme-text-muted)] uppercase tracking-tight">{tr("Double today's goal & repair your streak.", 'ضاعف هدف اليوم وأصلح سلسلتك.')}</p>
                      </div>
                    </div>
                    <ArrowRight className="h-5 w-5 rtl:-scale-x-100 text-emerald-500 group-hover:translate-x-1 transition-transform" />
                  </button>

                  <button
                    onClick={onReschedule}
                    className="w-full group p-6 rounded-3xl bg-[color:var(--theme-surface-muted)] border-2 border-[color:var(--theme-border)] hover:bg-[color:var(--theme-surface)] transition-all text-start flex items-center justify-between active:scale-[0.98]"
                  >
                    <div className="flex items-center gap-5">
                      <div className="w-12 h-12 bg-[color:var(--theme-surface)] text-foreground rounded-2xl flex items-center justify-center">
                        <Calendar className="h-6 w-6" />
                      </div>
                      <div>
                        <p className="font-black text-foreground">{tr('Reschedule Plan', 'أعد جدولة الخطة')}</p>
                        <p className="text-[10px] font-bold text-[color:var(--theme-text-muted)] uppercase tracking-tight">{tr('Shift the schedule forward (Streak resets).', 'تأخير الجدول للأمام (تبدأ السلسلة من جديد).')}</p>
                      </div>
                    </div>
                    <ArrowRight className="h-5 w-5 rtl:-scale-x-100 text-slate-500 group-hover:translate-x-1 transition-transform" />
                  </button>
                </div>

                <button
                  onClick={onIgnore}
                  className="w-full py-4 text-[10px] font-black uppercase tracking-[0.3em] text-[color:var(--theme-text-muted)] hover:text-foreground transition-colors"
                >
                  {tr('Maybe later', 'لاحقًا')}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </BasePortal>
  );
};

export default CatchUpModal;
