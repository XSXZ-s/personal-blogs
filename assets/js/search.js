import { state, view, searchInput, esc, highlight } from './core.js';
import { markActive } from './tree.js';
import { render } from './router.js';

/* ============================================================
   Search
   ============================================================ */
export function renderSearch(q) {
  const lower = q.toLowerCase();
  const hits = state.files.filter((f) => {
    const hay = (f.title + ' ' + f.path + ' ' + (f.summary || '')).toLowerCase();
    return hay.indexOf(lower) !== -1;
  });

  const rows = hits
    .map(
      (f) =>
        '<a class="recent-item" href="#/note/' + encodeURI(f.path) + '">' +
        '<span class="r-main">' +
        '<span class="r-title">' + highlight(f.title, q) + '</span>' +
        '<span class="r-path">' + highlight(f.path, q) + '</span>' +
        '<span class="r-path">' + highlight((f.summary || '').slice(0, 80), q) + '</span>' +
        '</span>' +
        '</a>'
    )
    .join('');

  view.innerHTML =
    '<div class="result-head">搜索 “<b>' + esc(q) + '</b>” — 命中 ' + hits.length + ' 篇</div>' +
    (hits.length ? '<div class="recent-list">' + rows + '</div>' : '<div class="empty">没有匹配的笔记</div>');

  view.querySelectorAll('.recent-item').forEach((a) => {
    a.addEventListener('click', (e) => {
      searchInput.value = '';
      state.query = '';
      if (location.hash === a.getAttribute('href')) {
        e.preventDefault();
        render();
      }
    });
  });

  markActive(null);
}
