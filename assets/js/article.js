import {
  state,
  view,
  tocPanel,
  shellEl,
  $,
  esc,
  noteUrl,
  stripExt,
  formatDate,
  ICONS,
} from './core.js';
import { markActive } from './tree.js';

/* marked 默认把单个 ~ 也当作删除线标记，会导致 i~j 这类区间写法被误判。
   这里收紧为只认成对的 ~~。 */
marked.use({
  tokenizer: {
    del(src) {
      const match = /^~~(?=[^\s~])((?:\\.|[^\\])*?[^\s~])~~(?=[^~]|$)/.exec(src);
      if (!match) return;
      return {
        type: 'del',
        raw: match[0],
        text: match[1],
        tokens: this.lexer.inlineTokens(match[1]),
      };
    },
  },
});

let tocScrollHandler = null;

/* ============================================================
   Article
   ============================================================ */
export async function openNote(path) {
  const meta = state.files.find((f) => f.path === path);
  view.innerHTML = '<div class="loading">加载笔记…</div>';

  let raw = '';
  try {
    const res = await fetch(noteUrl(path), { cache: 'no-store' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    raw = await res.text();
  } catch (err) {
    view.innerHTML =
      '<div class="empty">无法读取该笔记（' + esc(err.message) + '）<br><br>' +
      '<a href="#/" style="color:var(--cyan)">返回首页</a></div>';
    return;
  }

  const title = (meta && meta.title) || stripExt(path.split('/').pop());
  const body = renderMarkdown(raw, path, title);
  const plain = raw
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/[#>*_`~\-|]/g, ' ')
    .replace(/\s+/g, '');
  const minutes = Math.max(1, Math.round(plain.length / 400));

  const crumbs = path.split('/');
  const crumbHtml = crumbs
    .map((seg, i) => {
      const isLast = i === crumbs.length - 1;
      return isLast
        ? '<span>' + esc(stripExt(seg)) + '</span>'
        : '<span>' + esc(seg) + '</span><span class="sep">/</span>';
    })
    .join('');

  view.innerHTML =
    '<div class="read-panel">' +
    '<header class="article-head">' +
    '<div class="breadcrumb"><a href="#/">NOTE INDEX</a><span class="sep">/</span>' + crumbHtml + '</div>' +
    '<h1>' + esc(title) + '</h1>' +
    '<div class="article-meta">' +
    (meta ? '<span class="chip">' + ICONS.cal + formatDate(meta.mtime) + '</span>' : '') +
    '<span class="chip">' + ICONS.clock + '约 ' + minutes + ' 分钟</span>' +
    '<span class="chip">' + ICONS.text + plain.length + ' 字</span>' +
    '</div>' +
    '</header>' +
    '<article class="article-body md">' + body + '</article>' +
    '</div>' +
    '<div class="foot-note"><span>最后更新 ' + (meta ? formatDate(meta.mtime) : '—') + '</span>' +
    '<a href="#/" style="color:var(--muted);text-decoration:none">← 返回首页</a></div>';

  postProcess(path);
  markActive(path);
  buildToc(path);
  document.title = title + ' · ' + ((window.PROFILE && window.PROFILE.name) || 'Notes');
  window.scrollTo({ top: 0 });
}

/** 右侧面板：有 h2/h3 显示大纲，否则显示文章信息 + 同目录笔记 */
export function buildToc(path) {
  const body = view.querySelector('.article-body');
  if (!body) return;

  const nodes = Array.from(body.querySelectorAll('h1, h2, h3'));
  if (!nodes.length) return;

  const items = nodes.map((h, i) => {
    if (!h.id) h.id = 'toc-' + i;
    return { id: h.id, text: h.textContent.trim(), level: h.tagName === 'H3' ? 3 : 2 };
  });
  tocPanel.innerHTML =
    '<div class="toc-title">ON THIS PAGE</div><ul class="toc-list">' +
    items
      .map(
        (it) =>
          '<li><a href="#" data-target="' + esc(it.id) + '"' +
          (it.level === 3 ? ' class="h3"' : '') + '>' + esc(it.text) + '</a></li>'
      )
      .join('') +
    '</ul>';

  const links = Array.from(tocPanel.querySelectorAll('a'));
  links.forEach((a) => {
    a.addEventListener('click', (e) => {
      e.preventDefault();
      const target = document.getElementById(a.dataset.target);
      if (!target) return;
      window.scrollTo({
        top: target.getBoundingClientRect().top + window.scrollY - 92,
        behavior: 'smooth',
      });
    });
  });

  shellEl.classList.add('has-toc');

  const targets = items.map((it) => document.getElementById(it.id)).filter(Boolean);
  let ticking = false;

  tocScrollHandler = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      let active = 0;
      targets.forEach((el, i) => {
        if (el.getBoundingClientRect().top <= 140) active = i;
      });
      links.forEach((a, i) => a.classList.toggle('active', i === active));
    });
  };

  window.addEventListener('scroll', tocScrollHandler, { passive: true });
  tocScrollHandler();
}

/** 路由切换时移除上一页的大纲滚动监听（原 render 中的清理逻辑） */
export function clearTocScroll() {
  if (tocScrollHandler) {
    window.removeEventListener('scroll', tocScrollHandler);
    tocScrollHandler = null;
  }
}

export function renderMarkdown(raw, path, title) {
  const wrap = document.createElement('div');
  wrap.innerHTML = marked.parse(raw);

  const first = wrap.firstElementChild;
  if (first && first.tagName === 'H1' && first.textContent.trim() === title.trim()) {
    first.remove();
  }

  const dir = path.includes('/') ? path.slice(0, path.lastIndexOf('/')) : '';
  wrap.querySelectorAll('img').forEach((img) => {
    const src = img.getAttribute('src') || '';
    if (/^(https?:|data:|blob:|\/)/i.test(src)) return;

    /* marked 已经对 src 做过一次 encodeURI，这里先还原，再统一按段编码，
       否则 %E7 会被再编码成 %25E7，图片就会 404 */
    let rel = src;
    try {
      rel = decodeURI(src);
    } catch {
      /* 非法转义则按原样处理 */
    }

    const segs = (dir ? dir.split('/') : []).concat(rel.split('/'));
    const out = [];
    segs.forEach((seg) => {
      if (!seg || seg === '.') return;
      if (seg === '..') {
        out.pop();
        return;
      }
      out.push(seg);
    });

    img.setAttribute('src', noteUrl(out.join('/')));
    img.setAttribute('loading', 'lazy');
  });

  wrap.querySelectorAll('a[href]').forEach((a) => {
    const href = a.getAttribute('href');
    if (/^https?:/i.test(href)) {
      a.setAttribute('target', '_blank');
      a.setAttribute('rel', 'noopener noreferrer');
    }
  });

  return wrap.innerHTML;
}

export function postProcess(path) {
  const body = $('.article-body');
  if (!body) return;

  body.querySelectorAll('pre').forEach((pre) => {
    const code = pre.querySelector('code');
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'copy-btn';
    btn.textContent = 'COPY';
    btn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(code ? code.innerText : pre.innerText);
        btn.textContent = 'COPIED';
        btn.classList.add('done');
      } catch {
        btn.textContent = 'FAILED';
      }
      setTimeout(() => {
        btn.textContent = 'COPY';
        btn.classList.remove('done');
      }, 1400);
    });
    pre.appendChild(btn);
  });

  if (window.hljs) {
    body.querySelectorAll('pre code').forEach((el) => {
      try {
        hljs.highlightElement(el);
      } catch {
        /* 未识别的语言忽略即可 */
      }
    });
  }
}
