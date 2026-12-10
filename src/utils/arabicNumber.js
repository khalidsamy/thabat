/**
 * Arabic counted nouns for pages.
 *
 * Arabic changes the noun with the count: one page is صفحة واحدة, two are
 * صفحتان, three to ten take the plural صفحات, and eleven and up go back to the
 * singular صفحة. Writing "10 صفحة" reads as a mistake to an Arabic speaker.
 */
export const pagesLabel = (count, { accusative = false } = {}) => {
  const n = Number(count) || 0;
  if (n === 1) return 'صفحة واحدة';
  if (n === 2) return accusative ? 'صفحتين' : 'صفحتان';
  if (n >= 3 && n <= 10) return `${n} صفحات`;
  return `${n} صفحة`;
};

export default pagesLabel;
