/* ============================================================
   State & helpers
   ============================================================ */

export const state = {
  index: null,
  files: [],
  dirCount: 0,
  query: ''
};

export const $ = (sel, root = document) => root.querySelector(sel);
export const view = $('#view');
export const treeEl = $('#tree');
export const shellEl = document.querySelector('.shell');
export const tocPanel = $('#tocPanel');
export const sidebar = $('#sidebar');
export const scrim = $('#scrim');
export const searchInput = $('#searchInput');

export const ICONS = {
  caret: '<svg class="caret" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>',
  folder: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7.5A1.5 1.5 0 0 1 4.5 6h4l1.6 2h7.4A1.5 1.5 0 0 1 19 9.5v7A1.5 1.5 0 0 1 17.5 18h-13A1.5 1.5 0 0 1 3 16.5z"/></svg>',
  doc: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3.5h6.5L18 8v12.5H7z"/><path d="M13.5 3.5V8H18"/></svg>',
  clock: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>',
  cal: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5.5" width="17" height="15" rx="2"/><path d="M8 3.5v4M16 3.5v4M3.5 10.5h17"/></svg>',
  text: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h11M4 18h7"/></svg>',
  arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M12.5 6l6 6-6 6"/></svg>',
  github: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 19c-4 1.2-4-2.2-5.5-2.8m11 5v-3.3c0-.9.1-1.3-.4-1.9 2.4-.3 4.4-1.2 4.4-5a3.9 3.9 0 0 0-1.1-2.7 3.6 3.6 0 0 0-.1-2.7s-.9-.3-3 1.1a10.3 10.3 0 0 0-5.4 0C5.8 3.3 4.9 3.6 4.9 3.6a3.6 3.6 0 0 0-.1 2.7A3.9 3.9 0 0 0 3.7 9c0 3.8 2 4.7 4.4 5-.4.5-.4 1-.4 1.9V20"/></svg>',
  mail: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5.5" width="18" height="13" rx="2"/><path d="M3.5 7l8.5 6 8.5-6"/></svg>'
};

export function esc(str) {
  return String(str == null ? '' : str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function encodePath(p) {
  return p
    .split('/')
    .filter((s) => s && s !== '.')
    .map((s) => (s === '..' ? '..' : encodeURIComponent(s)))
    .join('/');
}

export function noteUrl(p) {
  return 'notes/' + encodePath(p);
}

export function stripExt(name) {
  return name.replace(/\.(md|markdown)$/i, '');
}

export function countFiles(node) {
  return node.type === 'file' ? 1 : node.children.reduce((n, c) => n + countFiles(c), 0);
}

export function countDirs(node) {
  if (node.type === 'file') return 0;
  return node.children.reduce((n, c) => n + countDirs(c), node.path ? 1 : 0);
}

export function flatten(node) {
  if (node.type === 'file') return [node];
  return node.children.reduce((arr, c) => arr.concat(flatten(c)), []);
}

export function formatDate(iso, withTime) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  const pad = (n) => String(n).padStart(2, '0');
  const base = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  return withTime ? `${base} ${pad(d.getHours())}:${pad(d.getMinutes())}` : base;
}

export function highlight(text, q) {
  const safe = esc(text);
  if (!q) return safe;
  const re = new RegExp('(' + q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'ig');
  return safe.replace(re, '<mark>$1</mark>');
}

/* ============================================================
   Sections
   ============================================================ */
export const SECTION_LABELS = { projects: '项目', solutions: '题解', skills: '技术笔记' };

export function sectionOf(path) {
  const key = String(path || '').split('/')[0];
  return state.sections.some((s) => s.key === key) ? key : null;
}

/* ============================================================
   Drawer
   ============================================================ */
export function closeDrawer() {
  sidebar.classList.remove('open');
  scrim.hidden = true;
}
