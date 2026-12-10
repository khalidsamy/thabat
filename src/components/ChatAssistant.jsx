import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Bot, Loader2, Send, X } from 'lucide-react';
import api from '../services/api';
import { useTr } from '../i18n/tr';

/**
 * Thabat assistant (the coach panel).
 * Opened from the phone tab bar's "More" sheet or the desktop sidebar; it renders
 * as a bottom sheet on a phone and a side panel on desktop.
 */
const ChatAssistant = () => {
  const tr = useTr();
  // --- STATE ---
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: 'model',
      parts: [{ text: "السلام عليكم يا حامل القرآن، أنا مساعدك الذكي في ثبات. كيف أساعدك في وردك اليوم؟" }]
    }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [mounted, setMounted] = useState(false);
  const messagesEndRef = useRef(null);

  // --- EFFECTS ---
  useEffect(() => {
    setMounted(true);
  }, []);

  // The assistant is opened from the tab bar and from the dashboard card, so it
  // listens for one event instead of every caller reaching into its state.
  useEffect(() => {
    const open = () => setIsOpen(true);
    window.addEventListener('thabat:assistant-open', open);
    return () => window.removeEventListener('thabat:assistant-open', open);
  }, []);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isOpen]);

  // --- HANDLERS ---
  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMessage = { role: 'user', parts: [{ text: input }] };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      const res = await api.post('/ai/chat', {
        message: input,
        history: messages.map(m => ({ 
           role: m.role, 
           parts: m.parts 
        }))
      });

      if (res.data.success) {
        setMessages(prev => [...prev, { role: 'model', parts: [{ text: res.data.reply }] }]);
      }
    } catch (err) {
      console.error("Chat Error:", err);
      setMessages(prev => [...prev, { 
        role: 'model', 
        parts: [{ text: "عذراً، واجهت مشكلة في الاتصال. يرجى المحاولة لاحقاً." }] 
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  // Opened from the phone tab bar's "More" sheet or the desktop sidebar.
  // No floating launcher: the assistant is a panel, not another button on the page.
  useEffect(() => {
    const open = () => setIsOpen(true);
    window.addEventListener('thabat:open-assistant', open);
    return () => window.removeEventListener('thabat:open-assistant', open);
  }, []);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (event) => {
      if (event.key === 'Escape') setIsOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen]);

  if (!mounted) return null;

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.button
            type="button"
            aria-label={tr('Close assistant', 'إغلاق المساعد')}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsOpen(false)}
            className="fixed inset-0 z-[calc(var(--z-assistant)-1)]"
            style={{ background: 'var(--theme-backdrop)' }}
          />
          <motion.div
            role="dialog"
            aria-label={tr('Thabat assistant', 'مساعد ثبات')}
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 24 }}
            transition={{ type: 'spring', stiffness: 320, damping: 32 }}
            className="fixed inset-x-0 bottom-0 z-[var(--z-assistant)] flex h-[78dvh] flex-col overflow-hidden rounded-t-2xl border-t border-[color:var(--theme-border)] bg-[color:var(--theme-surface-raised)] md:inset-x-auto md:bottom-4 md:end-4 md:h-[34rem] md:w-[24rem] md:rounded-2xl md:border"
            dir={tr('ltr', 'rtl') === 'rtl' ? 'rtl' : 'ltr'}
          >
            <div className="flex items-center justify-between border-b border-[color:var(--theme-border)] px-4 py-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[color:var(--theme-accent-soft)]">
                  <Bot className="h-4 w-4 text-[color:var(--theme-accent)]" />
                </span>
                <div>
                  <p className="text-sm font-bold text-foreground">{tr('Thabat assistant', 'مساعد ثبات')}</p>
                  <p className="text-2xs text-[color:var(--theme-text-muted)]">{tr('Online', 'متصل الآن')}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label={tr('Close', 'إغلاق')}
                className="flex h-11 w-11 items-center justify-center rounded-xl text-[color:var(--theme-text-muted)] hover:bg-[color:var(--theme-surface-muted)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
              {messages.map((m, idx) => (
                <div key={idx} className={`flex ${m.role === 'user' ? 'justify-start' : 'justify-end'}`}>
                  <div className={`max-w-[85%] rounded-xl px-3 py-2 text-sm leading-relaxed ${
                    m.role === 'user'
                      ? 'bg-[color:var(--theme-accent)] text-[color:var(--theme-background)]'
                      : 'bg-[color:var(--theme-surface-muted)] text-foreground'
                  }`}>
                    {m.parts[0].text}
                  </div>
                </div>
              ))}
              {isLoading && (
                <div className="flex justify-end">
                  <div className="flex items-center gap-2 rounded-xl bg-[color:var(--theme-surface-muted)] px-3 py-2 text-xs text-[color:var(--theme-text-muted)]">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    {tr('Thinking...', 'جاري التفكير...')}
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            <form onSubmit={handleSendMessage} className="border-t border-[color:var(--theme-border)] p-3">
              <div className="flex items-center gap-2 rounded-xl border border-[color:var(--theme-border-strong)] bg-[color:var(--theme-surface-input)] px-3">
                <input
                  type="text"
                  aria-label={tr('Ask the assistant', 'اسأل المساعد')}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={tr('Ask about your portion, an ayah or your plan...', 'اسأل عن وردك أو آية أو خطتك...')}
                  className="min-w-0 flex-1 bg-transparent py-3 text-sm text-foreground outline-none placeholder:text-[color:var(--theme-text-muted)]"
                />
                <button
                  type="submit"
                  disabled={!input.trim() || isLoading}
                  aria-label={tr('Send', 'إرسال')}
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-[color:var(--theme-accent)] disabled:opacity-40"
                >
                  <Send className="h-4 w-4 -scale-x-100" />
                </button>
              </div>
            </form>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

export default ChatAssistant;
