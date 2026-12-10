import React from 'react';
import { Link } from 'react-router-dom';
import {
  Mic, Headphones, TrendingUp, GitMerge, Sparkles, Target, ArrowRight,
} from 'lucide-react';
import { useTr } from '../i18n/tr';

/**
 * About. Written from what the app actually does, screen by screen, so a
 * stranger understands it in a minute. No claims about results, no numbers we
 * cannot back.
 */
const About = () => {
  const tr = useTr();

  const features = [
    {
      icon: Target,
      title: tr('A daily mission', 'مهمة يومية'),
      body: tr(
        'Thabat splits your day into new memorisation and review, and keeps the two in proportion as your portion grows. You see the pages it is asking of you today and start from there.',
        'ثبات يقسّم يومك بين حفظ جديد ومراجعة، ويحافظ على النسبة بينهم كل ما وردك يكبر. بتشوف الصفحات المطلوبة منك النهاردة وتبدأ منها.'
      ),
    },
    {
      icon: Mic,
      title: tr('Recite and see your mistakes', 'سمّع وشوف أخطاءك'),
      body: tr(
        'Record your recitation. Thabat compares what you said with the ayah word by word and marks the words you missed or replaced, with a score for the session.',
        'سجّل تسميعك. ثبات بيقارن اللي قلته بالآية كلمة بكلمة ويعلّم الكلمات اللي فاتتك أو غلطت فيها، ومعاه درجة للجلسة.'
      ),
    },
    {
      icon: GitMerge,
      title: tr('Verses that look alike', 'المتشابهات'),
      body: tr(
        'Keep a record of the verses you confuse with each other, and review them together so the difference stays clear.',
        'سجّل الآيات اللي بتتلخبط فيها مع بعض، وراجعها مع بعض عشان الفرق يفضل واضح.'
      ),
    },
    {
      icon: Headphones,
      title: tr('Listen', 'الاستماع'),
      body: tr(
        'Listen to reciters by surah and ayah, and follow the text while you listen.',
        'استمع لقرّاء بالسورة والآية، وتابع النص وإنت بتسمع.'
      ),
    },
    {
      icon: TrendingUp,
      title: tr('Progress you can see', 'تقدمك واضح'),
      body: tr(
        'Your memorised portion, how solid it is, your streak and the days you practised, all in one place.',
        'اللي حفظته، ومدى ثباته، وسلسلة أيامك، والأيام اللي راجعت فيها، كله في مكان واحد.'
      ),
    },
    {
      icon: Sparkles,
      title: tr('An assistant that knows your portion', 'مساعد عارف وردك'),
      body: tr(
        'Ask why you are on a particular surah, how to split today, or to test you on what you have memorised. It answers from your own plan rather than in general.',
        'اسأله ليه إنت في سورة معينة، أو إزاي تقسم النهاردة، أو يختبرك في اللي حفظته. بيجاوب من خطتك إنت، مش كلام عام.'
      ),
    },
  ];

  return (
    <div className="min-h-dvh bg-background">
      <div className="mx-auto w-full max-w-2xl px-5 py-10">
        <header className="flex items-center gap-3">
          <img src="/ThabatLogo.png" alt="Thabat" className="h-12 w-12 rounded-xl object-contain" />
          <div>
            <h1 className="text-2xl font-black text-foreground">{tr('Thabat', 'ثبات')}</h1>
            <p className="text-xs font-bold text-[color:var(--theme-text-muted)]">
              {tr('A companion for memorising the Quran', 'رفيقك في حفظ القرآن')}
            </p>
          </div>
        </header>

        <p className="mt-6 text-base leading-relaxed text-[color:var(--theme-text-soft)]">
          {tr(
            'Thabat is a memorisation companion. It plans your day, listens to your recitation and shows you where it slipped, keeps track of the verses that confuse you, and holds the whole portion in one place so you always know what comes next.',
            'ثبات رفيق في الحفظ. بيرتّب يومك، ويسمع تسميعك ويوريك غلطت فين، ويسجّل الآيات اللي بتتلخبط فيها، ويحفظ لك وردك كله في مكان واحد عشان تعرف دايمًا الخطوة الجاية.'
          )}
        </p>

        <h2 className="mt-10 text-lg font-black text-foreground">{tr('What you can do here', 'تقدر تعمل إيه هنا')}</h2>
        <ul className="mt-4 space-y-3">
          {features.map(({ icon: Icon, title, body }) => (
            <li
              key={title}
              className="rounded-2xl border border-[color:var(--theme-border)] bg-[color:var(--theme-surface-raised)] p-4"
            >
              <div className="flex items-start gap-3">
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[color:var(--theme-accent-soft)]">
                  <Icon className="h-4 w-4 text-[color:var(--theme-accent)]" />
                </span>
                <div>
                  <p className="text-sm font-bold text-foreground">{title}</p>
                  <p className="mt-1 text-sm leading-relaxed text-[color:var(--theme-text-muted)]">{body}</p>
                </div>
              </div>
            </li>
          ))}
        </ul>

        <h2 className="mt-10 text-lg font-black text-foreground">{tr('How a day works', 'يومك في ثبات')}</h2>
        <ol className="mt-3 space-y-2 text-sm leading-relaxed text-[color:var(--theme-text-soft)]">
          <li>{tr('1. Open the dashboard and read today\'s mission.', '١. افتح الرئيسية واقرأ مهمة اليوم.')}</li>
          <li>{tr('2. Take the new pages, then the review it asks for.', '٢. خد الصفحات الجديدة، وبعدها المراجعة اللي بيطلبها.')}</li>
          <li>{tr('3. Recite it out loud and check the result word by word.', '٣. سمّع بصوتك وشوف النتيجة كلمة بكلمة.')}</li>
          <li>{tr('4. Log anything that confused you so it comes back in review.', '٤. سجّل أي حاجة لخبطتك عشان ترجع في المراجعة.')}</li>
        </ol>

        <p className="mt-10 text-xs leading-relaxed text-[color:var(--theme-text-muted)]">
          {tr(
            'Thabat does not promise a result and does not judge your memorisation. It keeps the plan, the record and the mistakes in order, and the memorising stays yours.',
            'ثبات مبيوعدش بنتيجة ومبيحكمش على حفظك. هو بيرتّب الخطة والسجل والأخطاء، والحفظ يفضل شغلك إنت.'
          )}
        </p>

        <Link
          to="/"
          className="mt-8 inline-flex items-center gap-2 text-sm font-bold text-[color:var(--theme-accent)]"
        >
          {tr('Back to the app', 'رجوع للتطبيق')}
          <ArrowRight className="h-4 w-4 rtl:rotate-180" />
        </Link>
      </div>
    </div>
  );
};

export default About;
