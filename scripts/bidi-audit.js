// Bidi audit for English copy rendered inside Arabic-first screens.
// Paste into the devtools console on a route, or run through a browser driver
// (execute-js --script-file scripts/bidi-audit.js).
// Returns { misplaced: [...], english: [...] }: misplaced lists nodes whose
// trailing punctuation renders to the left of their first character because the
// element does not declare dir="ltr". Fix by declaring direction on the element
// that holds the copy; never by inserting bidi marks into the strings.
(() => {
  const LATIN = /[A-Za-z]/;
  const out = { misplaced: [], english: [] };
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let n;
  while ((n = walker.nextNode())) {
    const raw = n.textContent;
    const t = raw.trim();
    if (!t || !LATIN.test(t) || !/[A-Za-z]{2}/.test(t)) continue;
    const el = n.parentElement;
    if (!el || el.closest('script,style,noscript,svg,title')) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.display === 'none' || cs.opacity === '0') continue;
    const box = el.getBoundingClientRect();
    if (!box.width || !box.height) continue;
    const start = raw.indexOf(t);
    const r = document.createRange();
    r.setStart(n, start); r.setEnd(n, start + 1);
    const first = r.getBoundingClientRect();
    r.setStart(n, start + t.length - 1); r.setEnd(n, start + t.length);
    const last = r.getBoundingClientRect();
    const ltrAncestor = !!el.closest('[dir="ltr"]');
    const entry = { text: t.slice(0, 100), dir: cs.direction, ltrAncestor, tag: el.tagName };
    out.english.push(entry);
    if (!ltrAncestor && cs.direction !== 'ltr' && /[.!?,;:]$/.test(t) && last.left < first.left - 1) {
      out.misplaced.push(entry);
    }
  }
  return out;
})()
