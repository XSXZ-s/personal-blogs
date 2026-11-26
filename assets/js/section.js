import { state, view, esc, noteUrl, SECTION_LABELS } from './core.js';
import { renderMarkdown, postProcess, buildToc } from './article.js';

/* ============================================================
   Projects / Notes archive
   ============================================================ */
function workRows(projects, limit) {
  return (projects || [])
    .slice(0, limit)
    .map(
      (item, i) =>
        '<a class="work-row" href="' + esc(item.link || '#/') + '">' +
        '<span class="w-idx">' + String(i + 1).padStart(2, '0') + '</span>' +
        '<span class="w-main">' +
        '<span class="w-name">' + esc(item.name) + '</span>' +
        '<span class="w-desc">' + esc(item.desc || '') + '</span>' +
        '</span>' +
        '<span class="w-tag">' + esc(item.tag || '') + '</span>' +
        '<span class="w-meta">' + esc(item.meta || '') + '</span>' +
        '</a>'
    )
    .join('');
}

export async function renderSection(key) {
  const sec = state.sections.find((s) => s.key === key);
  const label = SECTION_LABELS[key] || key;
  const siteName = (window.PROFILE && window.PROFILE.name) || 'Notes';

  const head =
    '<section class="page-head">' +
    '<span class="eyebrow">' + esc(key.toUpperCase()) + '</span>' +
    '<h1>' + esc(label) + '</h1>' +
    '<p>' + (sec ? sec.count + ' 篇文档，左侧为目录结构，可用顶部搜索快速定位。' : '暂无内容') + '</p>' +
    '</section>';

  document.title = label + ' · ' + siteName;

  if (!sec) {
    view.innerHTML = head;
    window.scrollTo({ top: 0 });
    return;
  }

  if (!sec.readme) {
    view.innerHTML =
      head +
      '<div class="empty">在 ' + esc(sec.path) + '/README.md 写入内容，它会作为本页的首页展示</div>';
    window.scrollTo({ top: 0 });
    return;
  }

  view.innerHTML = head + '<div class="loading">加载中…</div>';

  try {
    const res = await fetch(noteUrl(sec.readme), { cache: 'no-store' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const raw = await res.text();
    view.innerHTML =
      head +
      '<div class="read-panel"><article class="article-body md">' +
      renderMarkdown(raw, sec.readme, label) +
      '</article></div>';
    postProcess(sec.readme);
    buildToc(sec.readme);
  } catch (err) {
    view.innerHTML = head + '<div class="empty">README 读取失败：' + esc(err.message) + '</div>';
  }

  window.scrollTo({ top: 0 });
}
