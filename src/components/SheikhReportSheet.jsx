import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Copy, MessageCircle, Share2, X } from 'lucide-react';
import { whatsappShareLink } from '../utils/sheikhReport';
import { useTr } from '../i18n/tr';

/**
 * The report, ready to forward. One tap to WhatsApp, one to copy, one to the
 * phone's own share sheet. The text itself is built in utils/sheikhReport so
 * the wording lives in one place.
 */
const SheikhReportSheet = ({ open, onClose, text }) => {
  const tr = useTr();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => { if (event.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const close = () => {
    setCopied(false);
    onClose();
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  const share = async () => {
    if (navigator.share) {
      await navigator.share({ text }).catch(() => {});
      return;
    }
    await copy();
  };

  const sheet = (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[calc(var(--z-tabbar)+2)] flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-6"
          onClick={close}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={tr('Report for your sheikh', 'تقرير لشيخك')}
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 40, opacity: 0 }}
            onClick={(event) => event.stopPropagation()}
            className="flex max-h-[92vh] w-full max-w-md flex-col rounded-t-3xl border border-[color:var(--theme-border)] bg-[color:var(--theme-surface)] p-5 sm:rounded-3xl"
          >
            <div className="mb-4 flex shrink-0 items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-black text-foreground">{tr('Report for your sheikh', 'تقرير لشيخك')}</h2>
                <p className="mt-1 text-xs font-medium text-[color:var(--theme-text-muted)]">
                  {tr('Short enough for WhatsApp. Read it before you send it.', 'قصير عشان يناسب واتساب. اقرأه قبل ما تبعته.')}
                </p>
              </div>
              <button
                type="button"
                onClick={close}
                aria-label={tr('Close', 'إغلاق')}
                className="rounded-xl border border-[color:var(--theme-border)] p-2 text-[color:var(--theme-text-muted)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div
              dir="rtl"
              className="min-h-0 flex-1 overflow-y-auto whitespace-pre-line rounded-2xl border border-[color:var(--theme-border)] bg-[color:var(--theme-surface-muted)] p-4 text-sm leading-loose text-foreground"
            >
              {text}
            </div>

            <div className="mt-4 grid shrink-0 grid-cols-2 gap-2">
              <a
                href={whatsappShareLink(text)}
                target="_blank"
                rel="noopener noreferrer"
                className="col-span-2 flex items-center justify-center gap-2 rounded-2xl bg-[color:var(--theme-accent-fill)] px-4 py-3 text-sm font-black text-white"
              >
                <MessageCircle className="h-4 w-4" />
                {tr('Send on WhatsApp', 'أرسله على واتساب')}
              </a>
              <button
                type="button"
                onClick={copy}
                className="flex items-center justify-center gap-2 rounded-2xl border border-[color:var(--theme-border)] px-4 py-3 text-sm font-bold text-foreground"
              >
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                {copied ? tr('Copied', 'تم النسخ') : tr('Copy', 'نسخ')}
              </button>
              <button
                type="button"
                onClick={share}
                className="flex items-center justify-center gap-2 rounded-2xl border border-[color:var(--theme-border)] px-4 py-3 text-sm font-bold text-foreground"
              >
                <Share2 className="h-4 w-4" />
                {tr('Share', 'مشاركة')}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  // The sheet is a portal so a transformed page underneath (framer-motion
  // leaves a transform on its wrappers) cannot trap it below the tab bar.
  if (typeof document === 'undefined') return null;
  return createPortal(sheet, document.body);
};

export default SheikhReportSheet;
