/**
 * The message a student forwards to his sheikh.
 *
 * The sheikh wants the maqra: what was new, what was review, and where to
 * listen for trouble. He does not want a percentage, a streak or the raw
 * transcript, and the speech engine's own words are noise, so only the
 * verified word is ever quoted. Everything is kept short enough to survive
 * WhatsApp, and the last line says plainly that this is an automated check.
 */

const AR_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

const AR_MONTHS = [
  'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
  'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر',
];

export const arDigits = (value) =>
  String(value ?? '').replace(/[0-9]/g, (digit) => AR_DIGITS[Number(digit)]);

/** The surah name comes back with full diacritics; the message reads cleaner without them. */
const bareArabic = (value) =>
  String(value || '').replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g, '').trim();

export const arabicDate = (date = new Date()) =>
  `${arDigits(date.getDate())} ${AR_MONTHS[date.getMonth()]} ${arDigits(date.getFullYear())}`;

const MAX_STUMBLES = 5;
const MAX_UNSURE = 4;

const stumbleLine = (item) => {
  const ayah = item?.ayah ? `آية ${arDigits(item.ayah)}: ` : '';
  return `${ayah}${item?.text || ''}`.trim();
};

export const buildSheikhReport = ({
  surahName = '',
  from = 1,
  to = 1,
  tier = 'sabaq',
  missed = [],
  unsure = [],
  totalWords = 0,
  date = new Date(),
} = {}) => {
  const isNew = tier === 'sabaq';
  const range = Number(from) === Number(to)
    ? `الآية ${arDigits(from)}`
    : `الآيات ${arDigits(from)}–${arDigits(to)}`;

  const lines = [
    'السلام عليكم ورحمة الله يا شيخ',
    '',
    `تسميع اليوم — ${arabicDate(date)}`,
    '',
    `${isNew ? '*الجديد*' : '*المراجعة*'}: سورة ${bareArabic(surahName)}، ${range}`,
    '',
  ];

  if (missed.length) {
    lines.push(`*تعثّر في ${arDigits(missed.length)} من ${arDigits(totalWords)} كلمة:*`);
    lines.push(missed.slice(0, MAX_STUMBLES).map(stumbleLine).join(' · '));
  }

  if (unsure.length) {
    lines.push(`*لم يتأكد:* ${unsure.slice(0, MAX_UNSURE).map(stumbleLine).join(' · ')}`);
  }

  if (!missed.length && !unsure.length) {
    lines.push('*التسميع سليم، والحمد لله*');
  }

  lines.push('');
  lines.push('(فحص آلي من ثبات، ولا يغني عن سماعك)');

  return lines.join('\n');
};

export const whatsappShareLink = (text) =>
  `https://wa.me/?text=${encodeURIComponent(text)}`;
