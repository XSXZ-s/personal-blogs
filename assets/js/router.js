import { shellEl, tocPanel, sectionOf } from './core.js';
import { renderSidebar } from './tree.js';
import { renderHome } from './home.js';
import { renderSection } from './section.js';
import { openNote, clearTocScroll } from './article.js';

/* ============================================================
   Router
   ============================================================ */
export function render() {
  const hash = location.hash || '#/';

  document.body.classList.remove('home-mode');
  shellEl.classList.remove('has-toc');
  tocPanel.innerHTML = '';
  clearTocScroll();

  const m = hash.match(/^#\/note\/(.+)$/);
  if (m) {
    const path = decodeURI(m[1]);
    const key = sectionOf(path);
    setNav(key || 'home');
    renderSidebar(key);
    openNote(path);
    return;
  }

  const s = hash.match(/^#\/(projects|solutions|skills)$/);
  if (s) {
    setNav(s[1]);
    renderSidebar(s[1]);
    renderSection(s[1]);
    return;
  }

  document.body.classList.add('home-mode');
  setNav('home');
  renderHome();
}

export function setNav(route) {
  document.querySelectorAll('#nav a').forEach((a) => {
    a.classList.toggle('active', a.dataset.nav === route);
  });
}
