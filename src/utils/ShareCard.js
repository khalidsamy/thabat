import html2canvas from 'html2canvas';

/**
 * Renders a square progress card to a PNG and hands it to the platform share
 * sheet, falling back to a download where sharing files is not supported.
 * Returns 'shared', 'downloaded' or 'cancelled'.
 */
const buildCard = ({ name, pages, juz, streak, dateLabel, isArabic }) => {
  const labels = isArabic
    ? { pages: 'صفحة محفوظة', juz: 'جزء', streak: 'يوم متتابع', footer: 'رحلتي مع القرآن على ثبات' }
    : { pages: 'Pages memorized', juz: 'Juz', streak: 'Day streak', footer: 'My Quran journey on Thabat' };

  return `
    <div style="width:1080px;height:1080px;padding:72px;box-sizing:border-box;display:flex;flex-direction:column;justify-content:space-between;background:linear-gradient(160deg,#020617 0%,#052e2b 60%,#064e3b 100%);color:#f8fafc;">
      <div style="display:flex;align-items:center;justify-content:space-between;">
        <div>
          <div style="font-size:44px;font-weight:900;letter-spacing:-1px;color:#fff;">ثبات</div>
          <div style="font-size:16px;font-weight:800;letter-spacing:6px;color:#34d399;margin-top:6px;">THABAT</div>
        </div>
        <div style="width:72px;height:72px;border-radius:24px;background:rgba(16,185,129,0.15);border:2px solid rgba(16,185,129,0.35);display:flex;align-items:center;justify-content:center;font-size:34px;">📖</div>
      </div>

      <div>
        <div style="font-size:34px;font-weight:900;color:#fff;margin-bottom:8px;">${name}</div>
        <div style="font-size:18px;font-weight:700;color:#64748b;">${dateLabel}</div>
      </div>

      <div style="display:flex;gap:24px;">
        <div style="flex:1;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);border-radius:32px;padding:32px;">
          <div style="font-size:64px;font-weight:900;color:#34d399;line-height:1;">${pages}</div>
          <div style="font-size:16px;font-weight:800;color:#94a3b8;margin-top:12px;">${labels.pages}</div>
        </div>
        <div style="flex:1;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);border-radius:32px;padding:32px;">
          <div style="font-size:64px;font-weight:900;color:#fbbf24;line-height:1;">${juz}</div>
          <div style="font-size:16px;font-weight:800;color:#94a3b8;margin-top:12px;">${labels.juz}</div>
        </div>
        <div style="flex:1;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);border-radius:32px;padding:32px;">
          <div style="font-size:64px;font-weight:900;color:#38bdf8;line-height:1;">${streak}</div>
          <div style="font-size:16px;font-weight:800;color:#94a3b8;margin-top:12px;">${labels.streak}</div>
        </div>
      </div>

      <div style="font-size:18px;font-weight:800;color:#10b981;letter-spacing:1px;">${labels.footer}</div>
    </div>
  `;
};

export const generateShareCard = async ({ user, progress, isArabic = true, locale = 'ar-EG' }) => {
  const pages = progress?.totalMemorized || 0;
  const container = document.createElement('div');
  container.setAttribute('dir', isArabic ? 'rtl' : 'ltr');
  container.style.cssText =
    'position:fixed;left:-9999px;top:0;width:1080px;height:1080px;overflow:hidden;font-family:Inter,system-ui,sans-serif;';
  container.innerHTML = buildCard({
    name: user?.name || (isArabic ? 'عبد من عباد الله' : 'A servant of Allah'),
    pages,
    juz: Math.floor(pages / 20),
    streak: progress?.streak || 0,
    dateLabel: new Date().toLocaleDateString(locale, { year: 'numeric', month: 'long', day: 'numeric' }),
    isArabic,
  });

  document.body.appendChild(container);

  try {
    const canvas = await html2canvas(container, {
      backgroundColor: '#020617',
      scale: 1,
      logging: false,
      useCORS: true,
      width: 1080,
      height: 1080,
    });

    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
    if (!blob) throw new Error('The card could not be rendered.');

    const fileName = `thabat-${new Date().toISOString().slice(0, 10)}.png`;
    const file = new File([blob], fileName, { type: 'image/png' });

    if (navigator.share && navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({
          files: [file],
          title: isArabic ? 'تقدمي في ثبات' : 'My Thabat progress',
          text: isArabic ? 'رحلتي مع حفظ القرآن الكريم' : 'My Quran memorisation journey',
        });
        return 'shared';
      } catch (error) {
        if (error?.name === 'AbortError') return 'cancelled';
        // Any other share failure falls through to the download below.
      }
    }

    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    return 'downloaded';
  } finally {
    container.remove();
  }
};
