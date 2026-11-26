import { state, treeEl, ICONS, esc, stripExt, countFiles, SECTION_LABELS, closeDrawer } from './core.js';

/* ============================================================
   Sidebar tree
   ============================================================ */

/** key 为空时展示全部板块的树（首页），否则只展示该板块 */
export function renderSidebar(key) {
  treeEl.innerHTML = '';
  const list = key ? state.sections.filter((s) => s.key === key) : state.sections;

  if (!list.length) {
    treeEl.innerHTML = '<div class="empty" style="padding:24px 8px">暂无内容</div>';
    return;
  }

  list.forEach((sec) => {
    if (!key) {
      const head = document.createElement('div');
      head.className = 'sb-section';
      head.textContent = (SECTION_LABELS[sec.key] || sec.name) + ' · ' + sec.count;
      treeEl.appendChild(head);
    }
    treeEl.appendChild(treeList(sec.tree, 0));
  });
}

export function treeList(node, depth) {
  const ul = document.createElement('ul');
  ul.className = 'tree-group' + (depth > 0 ? ' nested' : '');

  node.children.forEach((child) => {
    const li = document.createElement('li');
    li.className = 'tree-item';
    li.dataset.path = child.path;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'tree-row';

    if (child.type === 'dir') {
      li.classList.add('is-dir');
      if (depth === 0) li.classList.add('open');
      btn.innerHTML =
        ICONS.caret +
        ICONS.folder +
        '<span class="label">' + esc(child.name) + '</span>' +
        '<span class="count">' + countFiles(child) + '</span>';
      btn.addEventListener('click', () => li.classList.toggle('open'));
      li.appendChild(btn);
      li.appendChild(treeList(child, depth + 1));
    } else {
      li.classList.add('is-file');
      btn.title = child.title;
      btn.innerHTML = ICONS.doc + '<span class="label">' + esc(stripExt(child.name)) + '</span>';
      btn.addEventListener('click', () => {
        closeDrawer();
        location.hash = '#/note/' + encodeURI(child.path);
      });
      li.appendChild(btn);
    }

    ul.appendChild(li);
  });

  return ul;
}

export function markActive(path) {
  treeEl.querySelectorAll('.tree-item.is-file.active').forEach((el) => el.classList.remove('active'));
  if (!path) return;

  let target = null;
  treeEl.querySelectorAll('.tree-item.is-file').forEach((el) => {
    if (el.dataset.path === path) target = el;
  });
  if (!target) return;

  target.classList.add('active');
  let parent = target.parentElement.closest('.tree-item.is-dir');
  while (parent) {
    parent.classList.add('open');
    parent = parent.parentElement.closest('.tree-item.is-dir');
  }
}

export function toggleAllTree(collapse) {
  treeEl.querySelectorAll('.tree-item.is-dir').forEach((el) => el.classList.toggle('open', !collapse));
}
