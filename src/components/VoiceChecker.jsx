import React, { useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Mic, MicOff, RefreshCw, AlertCircle, BookOpen } from 'lucide-react';
import { useTr } from '../i18n/tr';

/**
 * Stealth-Mode Recitation HUD.
 * Implements 'Pure Black' UI logic to ensure Quranic text is hidden until vocalized.
 * Logic is driven by 'revealedWords' calculated from the matching status array.
 */
const VoiceChecker = ({ 
  isActive, 
  isProcessing, 
  phase, 
  words = [], 
  onStart, 
  onStop, 
  onReset,
  surahName = '',
  ayahNumber = 1
}) => {
  const tr = useTr();
  // Only reveal words that have been explicitly confirmed or error-flagged by the engine.
  // This satisfies the anti-cheating requirement for memorization testing.
  const revealedWords = useMemo(() => 
    words.filter(w => w.status !== 'pending'), 
    [words]
  );

  const isIdle = phase === 'idle';

  return (
    <div dir="ltr" className="surface-dark relative w-full min-h-[320px] max-h-[calc(100dvh-19rem)] bg-black rounded-2xl overflow-hidden flex flex-col items-center justify-between p-5 sm:min-h-[500px] sm:max-h-none sm:p-12 border border-[color:var(--theme-border)] shadow-2xl">
      
      {/* --- CONTENT AREA --- */}
      <AnimatePresence mode="wait">
        {isIdle ? (
          <motion.div 
            key="idle"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="flex-1 flex flex-col items-center justify-center text-center space-y-8"
          >
            <div className="space-y-2">
              <h3 className="text-emerald-500/80 font-black tracking-[0.3em] uppercase text-xs">{tr('Ready for Recitation', 'جاهز للتسميع')}</h3>
              <h2 className="text-3xl font-quran text-white">{surahName}</h2>
              <p className="text-slate-500 text-sm font-medium">{tr('Ayah', 'الآية')} {ayahNumber}</p>
            </div>

            <div className="relative">
              <div className="absolute inset-0 bg-emerald-500/20 blur-3xl rounded-full" />
              <div className="relative w-24 h-24 rounded-3xl border-2 border-[color:var(--theme-border)] flex items-center justify-center bg-white/5">
                <BookOpen className="h-10 w-10 text-emerald-500/50" />
              </div>
            </div>

            <p className="max-w-xs text-slate-400 text-sm leading-relaxed font-medium">
              {tr('Recite from memory. The text will reveal itself as you speak correctly.', 'سمّع من حفظك. سيظهر النص تدريجياً كلما تسمّعت بشكل صحيح.')}
            </p>
          </motion.div>
        ) : (
          <motion.div 
            key="active"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex-1 w-full flex flex-col items-center justify-center gap-6 sm:gap-12"
          >
            {/* Real-time word injection flow */}
            <div 
              className="flex flex-wrap justify-center items-center gap-x-4 gap-y-3 max-w-2xl min-h-[96px] max-h-[20dvh] overflow-y-auto sm:gap-y-6 sm:min-h-[120px] sm:max-h-none"
              dir="rtl"
            >
              {revealedWords.length > 0 ? (
                revealedWords.map((word, idx) => (
                  <motion.span
                    key={`${word.text}-${idx}`}
                    initial={{ opacity: 0, scale: 0.8, y: 10 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    className={`font-quran text-3xl sm:text-4xl leading-relaxed transition-colors duration-300 ${
                      word.status === 'correct'
                        ? 'text-white'
                        : word.status === 'unsure'
                          ? 'text-amber-400/90 underline decoration-dotted decoration-amber-500/50 underline-offset-8'
                          : 'text-rose-500 drop-shadow-[0_0_10px_rgba(244,63,94,0.4)]'
                    }`}
                  >
                    {word.text}
                  </motion.span>
                ))
              ) : (
                <motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: [0.2, 0.5, 0.2] }}
                  transition={{ duration: 2, repeat: Infinity }}
                  className="flex flex-col items-center gap-4"
                >
                  <div className="w-3 h-3 rounded-full bg-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.8)]" />
                  <p className="text-slate-600 text-[10px] items-center font-black uppercase tracking-[0.3em]">{tr('Listening for your voice...', 'جارٍ الاستماع لصوتك...')}</p>
                </motion.div>
              )}
            </div>

            {/* Words we could not verify: shown, never counted as a mistake */}
            {words.some(w => w.status === 'unsure') && (
              <motion.div
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex items-center gap-2 px-4 py-2 rounded-full bg-amber-500/10 border border-amber-500/20"
              >
                <AlertCircle className="h-4 w-4 text-amber-400" />
                <span className="text-[10px] font-black text-amber-400 uppercase tracking-widest">{tr('Could not verify a word', 'لم نتحقق من كلمة')}</span>
              </motion.div>
            )}

            {/* Visual error feedback */}
            {words.some(w => w.status === 'wrong') && (
              <motion.div 
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex items-center gap-2 px-4 py-2 rounded-full bg-rose-500/10 border border-rose-500/20"
              >
                <AlertCircle className="h-4 w-4 text-rose-500" />
                <span className="text-[10px] font-black text-rose-500 uppercase tracking-widest">{tr('Mistake Detected', 'تم رصد خطأ')}</span>
              </motion.div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* --- CONTROLS --- */}
      <div className="w-full flex flex-col items-center gap-4 mt-4 sm:gap-6 sm:mt-8">
        <div className="flex items-center gap-6">
          {isActive && (
             <button
              onClick={onReset}
              className="p-4 rounded-2xl bg-white/5 text-slate-500 hover:text-white transition-all active:scale-90"
              title={tr('Reset', 'إعادة')}
             >
               <RefreshCw className="h-5 w-5" />
             </button>
          )}

          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={isActive ? onStop : onStart}
            disabled={isProcessing}
            className={`relative w-20 h-20 sm:w-24 sm:h-24 rounded-full flex flex-col items-center justify-center transition-all duration-500 shadow-2xl ${
              isActive 
                ? 'bg-rose-500 shadow-rose-500/40' 
                : 'bg-emerald-600 shadow-emerald-600/30'
            } ${isProcessing ? 'opacity-50 grayscale cursor-wait' : ''}`}
          >
            {isProcessing ? (
              <RefreshCw className="h-8 w-8 animate-spin text-white" />
            ) : isActive ? (
              <>
                <MicOff className="h-8 w-8 text-white" />
                <span className="text-[8px] font-bold uppercase tracking-widest mt-1 text-white/80">{tr('Stop', 'إيقاف')}</span>
              </>
            ) : (
              <>
                <Mic className="h-8 w-8 text-white" />
                <span className="text-[8px] font-bold uppercase tracking-widest mt-1 text-white/80">{tr('Start', 'ابدأ')}</span>
              </>
            )}
          </motion.button>

          {isActive && <div className="w-12" />} 
        </div>

        <p className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-700">
          {isActive ? tr('Live Recognition Active', 'التعرّف المباشر مفعّل') : tr('Pure Memorization Mode', 'وضع الحفظ الصافي')}
        </p>
      </div>
    </div>
  );
};

export default VoiceChecker;
