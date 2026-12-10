import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Bot, Loader2, Send, X, Sparkles, History, Plus, ChevronLeft } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import api from '../services/api';
import { useTr } from '../i18n/tr';

/**
 * Thabat assistant.
 *
 * Two shapes, one conversation:
 *  - inline (the dashboard): its own section on the page, open and readable
 *    without a tap, with nothing that looks like the page's other controls.
 *  - sheet (the tab bar): the same conversation in a bottom sheet on a phone
 *    and a side panel on desktop.
 *
 * It listens for `thabat:assistant-open` so any entry point can open it and
 * hand it a question without reaching into its state.
 */
const ChatAssistant = ({ inline = false, progress = {}, user = {} }) => {
  const tr = useTr();
  const { i18n } = useTranslation();
  // Thabat writes numerals in Latin digits in both languages, so the date uses
  // a Latin-numbering locale rather than the browser's Arabic-Indic default.
  const dateLocale = (i18n.language || 'ar').startsWith('ar') ? 'ar-EG-u-nu-latn' : 'en-GB';
  const [isOpen, setIsOpen] = useState(false);
  const greeting = tr(
    'Peace be upon you. I am your assistant in Thabat. Ask me about your portion, why you are on a surah, or how to split today between new memorisation and review.',
    'السلام عليكم. أنا مساعدك في ثبات. اسألني عن وردك، أو ليه إنت في سورة معينة، أو إزاي تقسم النهاردة بين الحفظ والمراجعة.'
  );
  const [messages, setMessages] = useState([{ role: 'model', parts: [{ text: greeting }] }]);
  const [input, setInput] = useState('');
  // History: the conversation on screen, the list, and whether the list is showing.
  const [conversationId, setConversationId] = useState(null);
  const [conversations, setConversations] = useState([]);
  const [showHistory, setShowHistory] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [mounted, setMounted] = useState(false);
  const messagesEndRef = useRef(null);
  // A question handed over by an entry point, sent as soon as the panel opens.
  const pendingQuestionRef = useRef(null);

  const surah = progress?.currentSurahName || user?.currentTargetSurah || '';
  const pagesPerDay = user?.dailyTarget || progress?.dailyTarget || '';
  const streak = progress?.streak || 0;
  const mastery = progress?.masteryPercent || 0;
  // The facts travel with the question so an answer is about this person's
  // portion. The assistant never guesses at progress it was not given.
  const accountContext = [
    surah ? `السورة الحالية: ${surah}` : null,
    mastery ? `نسبة الإتقان: ${mastery}%` : null,
    pagesPerDay ? `الورد اليومي: ${pagesPerDay} صفحة` : null,
    streak ? `سلسلة الأيام: ${streak}` : null,
  ]
    .filter(Boolean)
    .join(' · ');

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (inline || isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [messages, isOpen, inline]);

  useEffect(() => {
    const open = (event) => {
      if (!inline) setIsOpen(true);
      const question = event?.detail?.question;
      if (question) pendingQuestionRef.current = { question, context: event?.detail?.context };
    };
    window.addEventListener('thabat:assistant-open', open);
    return () => window.removeEventListener('thabat:assistant-open', open);
  }, [inline]);

  useEffect(() => {
    if (!isOpen || isLoading) return undefined;
    const onKey = (event) => {
      if (event.key === 'Escape') setIsOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen]);

  const sendText = async (text, context) => {
    const clean = (text || '').trim();
    if (!clean || isLoading) return;
    // The account snapshot travels beside the question, not inside it: what the
    // user asked is what gets stored, titled and shown back to them.
    const facts = context || accountContext;

    setMessages((prev) => [...prev, { role: 'user', parts: [{ text: clean }] }]);
    setInput('');
    setIsLoading(true);

    try {
      const res = await api.post('/ai/chat', {
        message: clean,
        context: facts || undefined,
        conversationId,
        history: messages.map((m) => ({ role: m.role, parts: m.parts })),
      });
      if (res.data.success) {
        if (res.data.conversationId) setConversationId(res.data.conversationId);
        setMessages((prev) => [...prev, { role: 'model', parts: [{ text: res.data.reply }] }]);
      }
    } catch (err) {
      console.error('Chat Error:', err);
      setMessages((prev) => [
        ...prev,
        {
          role: 'model',
          parts: [
            {
              text: tr(
                'I could not reach the server just now. Try again in a moment.',
                'مش قادر أوصل للسيرفر دلوقتي. جرّب تاني بعد لحظة.'
              ),
            },
          ],
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSendMessage = (event) => {
    event.preventDefault();
    sendText(input);
  };

  useEffect(() => {
    if (!isOpen || isLoading) return;
    const pending = pendingQuestionRef.current;
    if (!pending) return;
    pendingQuestionRef.current = null;
    sendText(pending.question, pending.context);
    // sendText is recreated per render by design; the ref guard keeps this to one send.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, isLoading]);

  const openHistory = async () => {
    setShowHistory(true);
    setHistoryLoading(true);
    try {
      const res = await api.get('/ai/chat/conversations');
      setConversations(res.data?.conversations || []);
    } catch (err) {
      console.error('History Error:', err);
      setConversations([]);
    } finally {
      setHistoryLoading(false);
    }
  };

  const openConversation = async (id) => {
    setHistoryLoading(true);
    try {
      const res = await api.get(`/ai/chat/conversations/${id}`);
      const loaded = res.data?.conversation?.messages || [];
      setConversationId(id);
      setMessages(
        loaded.length
          ? loaded.map((m) => ({ role: m.role, parts: [{ text: m.text }] }))
          : [{ role: 'model', parts: [{ text: greeting }] }]
      );
      setShowHistory(false);
    } catch (err) {
      console.error('Open conversation failed:', err);
    } finally {
      setHistoryLoading(false);
    }
  };

  const startNewConversation = () => {
    setConversationId(null);
    setMessages([{ role: 'model', parts: [{ text: greeting }] }]);
    setShowHistory(false);
  };

  if (!mounted) return null;

  const body = (
    <>
      <div className="flex items-center justify-between border-b border-[color:var(--theme-border)] px-4 py-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[color:var(--theme-accent-soft)]">
            <Bot className="h-4 w-4 text-[color:var(--theme-accent)]" />
          </span>
          <div>
            <p className="text-sm font-bold text-foreground">{tr('Thabat assistant', 'مساعد ثبات')}</p>
            <p className="text-2xs text-[color:var(--theme-text-muted)]">
              {tr('Knows your portion and your plan', 'عارف وردك وخطتك')}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={showHistory ? () => setShowHistory(false) : openHistory}
            aria-label={tr('Past conversations', 'المحادثات السابقة')}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-[color:var(--theme-text-muted)] hover:bg-[color:var(--theme-surface-muted)]"
          >
            {showHistory ? <ChevronLeft className="h-4 w-4 rtl:rotate-180" /> : <History className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={startNewConversation}
            aria-label={tr('New conversation', 'محادثة جديدة')}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-[color:var(--theme-text-muted)] hover:bg-[color:var(--theme-surface-muted)]"
          >
            <Plus className="h-4 w-4" />
          </button>
          {!inline && (
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label={tr('Close', 'إغلاق')}
              className="flex h-11 w-11 items-center justify-center rounded-xl text-[color:var(--theme-text-muted)] hover:bg-[color:var(--theme-surface-muted)]"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>
      </div>

      {showHistory ? (
        <div className={`overflow-y-auto px-2 py-2 ${inline ? 'max-h-[22rem]' : 'flex-1'}`}>
          {historyLoading && (
            <div className="flex items-center gap-2 px-2 py-3 text-xs text-[color:var(--theme-text-muted)]">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              {tr('Loading...', 'جاري التحميل...')}
            </div>
          )}
          {!historyLoading && conversations.length === 0 && (
            <p className="px-2 py-6 text-center text-xs text-[color:var(--theme-text-muted)]">
              {tr('No past conversations yet.', 'مفيش محادثات قديمة لسه.')}
            </p>
          )}
          {!historyLoading &&
            conversations.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => openConversation(c.id)}
                className="flex w-full flex-col items-start gap-0.5 rounded-xl px-3 py-2.5 text-start hover:bg-[color:var(--theme-surface-muted)]"
              >
                <span className="w-full truncate text-sm font-semibold text-foreground">{c.title}</span>
                <span className="w-full truncate text-2xs leading-[1.85] text-[color:var(--theme-text-muted)]">{c.preview}</span>
                <span className="text-2xs leading-[1.85] text-[color:var(--theme-text-muted)]">
                  {c.lastMessageAt ? new Date(c.lastMessageAt).toLocaleDateString(dateLocale, { day: 'numeric', month: 'short' }) : ''}
                  {' · '}
                  {c.messageCount} {tr('turns', 'رسالة')}
                </span>
              </button>
            ))}
        </div>
      ) : (
      <div className={`space-y-4 overflow-y-auto px-4 py-4 ${inline ? 'max-h-[22rem]' : 'flex-1'}`}>
        {messages.map((m, idx) => (
          <div key={idx} className={`flex ${m.role === 'user' ? 'justify-start' : 'justify-end'}`}>
            <div
              className={`max-w-[85%] rounded-xl px-3 py-2 text-sm leading-relaxed ${
                m.role === 'user'
                  ? 'bg-[color:var(--theme-accent-fill)] text-white'
                  : 'bg-[color:var(--theme-surface-muted)] text-foreground'
              }`}
            >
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
      )}

      {inline && messages.length <= 1 && (
        <div className="flex flex-wrap gap-2 px-4 pb-3">
          {[
            { label: tr('Why this surah?', 'ليه السورة دي؟'), question: tr('Why am I on this surah now, and is it the right next step for me?', 'ليه أنا في السورة دي دلوقتي، وهل دي الخطوة الصح ليّا؟') },
            { label: tr('Plan my day', 'رتّب لي يومي'), question: tr('Look at my portion and tell me how to split today between new memorisation and review.', 'بص على وردي وقوللي أقسم النهاردة إزاي بين الحفظ الجديد والمراجعة.') },
          ].map((starter) => (
            <button
              key={starter.label}
              type="button"
              onClick={() => sendText(starter.question)}
              className="flex items-center gap-1.5 rounded-xl border border-[color:var(--theme-border)] px-3 py-1.5 text-xs font-semibold text-[color:var(--theme-accent)]"
            >
              <Sparkles className="h-3 w-3" />
              {starter.label}
            </button>
          ))}
        </div>
      )}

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
    </>
  );

  if (inline) {
    return (
      <section
        aria-label={tr('Assistant', 'المساعد')}
        dir={tr('ltr', 'rtl') === 'rtl' ? 'rtl' : 'ltr'}
        className="flex flex-col overflow-hidden rounded-2xl border border-[color:var(--theme-border)] bg-[color:var(--theme-surface-raised)]"
      >
        {body}
      </section>
    );
  }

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
            {body}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

export default ChatAssistant;
