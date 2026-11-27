import {
  state,
  $,
  view,
  esc,
  flatten,
  countDirs,
  formatDate,
  sidebar,
  scrim,
  searchInput,
  closeDrawer,
} from './core.js';
import { render } from './router.js';
import { toggleAllTree } from './tree.js';
import { renderSearch } from './search.js';

/* ============================================================
   Boot
   ============================================================ */
async function boot() {
  applyProfile();
  wireUI();

  if (location.protocol === 'file:') {
    $('#indexMeta').textContent = '未连接服务';
    $('#updatedAt').textContent = '请先启动本地服务';
    renderFileProtocolNotice();
    return;
  }

  try {
    const res = await fetch('notes-index.json', { cache: 'no-store' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    state.index = await res.json();
  } catch (err) {
    view.innerHTML =
      '<div class="empty">索引加载失败：' +
      esc(err.message) +
      '<br><br>实时模式请运行 node scripts/server.js；静态托管请先运行 node scripts/build-index.js。</div>';
    return;
  }

  state.sections = state.index.sections || [];
  state.files = state.sections.reduce(
    (arr, s) => arr.concat(flatten(s.tree).map((f) => Object.assign({}, f, { section: s.key }))),
    []
  );
  state.dirCount = state.sections.reduce((n, s) => n + countDirs(s.tree), 0);
  $('#indexMeta').textContent = state.files.length + ' docs · ' + state.sections.length + ' sections';
  $('#updatedAt').textContent = state.index.live
    ? '实时扫描 · ' + state.files.length + ' 篇'
    : '索引于 ' + formatDate(state.index.generatedAt, true) + ' 更新';

  render();
}

function applyProfile() {
  const p = window.PROFILE || {};
  $('#brandName').textContent = (p.name || 'NOTES').toUpperCase();
  document.title = (p.name || 'Notes') + ' · 技术笔记';
  if (p.cover) {
    const bg = document.querySelector('.bg-grid');
    if (bg) bg.style.backgroundImage = 'url("' + p.cover + '")';
  }
}

function renderFileProtocolNotice() {
  view.innerHTML =
    '<div class="notice">' +
    '<span class="eyebrow">FILE PROTOCOL</span>' +
    '<h2>请通过本地服务打开页面</h2>' +
    '<p>你现在是直接双击打开了 index.html（file:// 协议）。浏览器出于安全限制，禁止这种协议下读取本地的索引和 Markdown 文件，所以页面无法加载内容。</p>' +
    '<p>在项目根目录执行：</p>' +
    '<pre><code>node scripts/server.js</code></pre>' +
    '<p>然后访问 <a href="http://localhost:5173">http://localhost:5173</a> 即可。服务器上部署同理，用这个命令常驻启动，不要直接开文件。</p>' +
    '</div>';
}

/* ============================================================
   UI wiring
   ============================================================ */
function wireUI() {
  window.addEventListener('hashchange', () => {
    state.query = '';
    searchInput.value = '';
    closeDrawer();
    render();
  });

  searchInput.addEventListener('input', (e) => {
    const q = e.target.value.trim();
    state.query = q;
    if (!q) {
      render();
    } else {
      renderSearch(q);
    }
  });

  searchInput.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      searchInput.value = '';
      state.query = '';
      searchInput.blur();
      render();
    }
  });

  document.addEventListener('keydown', (e) => {
    const tag = (e.target.tagName || '').toLowerCase();
    if (e.key === '/' && tag !== 'input' && tag !== 'textarea') {
      e.preventDefault();
      searchInput.focus();
    }
  });

  $('#collapseAll').addEventListener('click', (e) => {
    const btn = e.currentTarget;
    const collapse = btn.dataset.mode !== 'collapse';
    toggleAllTree(collapse);
    btn.dataset.mode = collapse ? 'collapse' : 'expand';
    btn.textContent = collapse ? '展开全部' : '收起全部';
  });

  $('#menuBtn').addEventListener('click', () => {
    sidebar.classList.add('open');
    scrim.hidden = false;
  });

  $('#themeBtn').addEventListener('click', () => {
    const light = document.documentElement.classList.toggle('light');
    localStorage.setItem('theme', light ? 'light' : 'dark');
  });

  scrim.addEventListener('click', closeDrawer);

  document.addEventListener('click', async (e) => {
    const btn = e.target.closest('.pc-mail');
    if (!btn) return;
    const email = btn.dataset.email || '';
    if (!(await copyText(email))) return;

    const tip = btn.querySelector('.pc-mail-tip');
    const text = tip ? tip.textContent : '';
    if (tip) tip.textContent = '已复制到剪贴板';
    btn.classList.add('done');
    setTimeout(() => {
      if (tip) tip.textContent = text;
      btn.classList.remove('done');
    }, 1400);
  });
}

async function copyText(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch (err) {
    /* 回退到 execCommand */
  }
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.top = '-1000px';
  document.body.appendChild(ta);
  ta.select();
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch (err) {
    ok = false;
  }
  ta.remove();
  return ok;
}

/* ============================================================
   Init
   ============================================================ */
if (window.marked) {
  marked.use({ gfm: true, breaks: true });
}

boot();
