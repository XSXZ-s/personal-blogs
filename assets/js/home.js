import { state, view, ICONS, esc, formatDate } from './core.js';
import { markActive } from './tree.js';

/* ============================================================
   Home
   ============================================================ */
export function renderHome() {
  const p = window.PROFILE || {};
  const recent = state.files
    .filter((f) => !/^readme\.md$/i.test(f.name))
    .slice()
    .sort((a, b) => new Date(b.mtime) - new Date(a.mtime))
    .slice(0, 6);

  const social = (p.links || [])
    .map((l) => {
      const isMail = /^mailto:/i.test(l.url || '');
      const addr = isMail ? l.url.replace(/^mailto:/i, '').split('?')[0] : '';

      if (isMail) {
        return (
          '<button class="pc-link pc-mail" type="button" data-email="' + esc(addr) + '">' +
          (ICONS[l.icon] || '') + '<span>' + esc(l.label) + '</span>' +
          '<span class="pc-mail-tip">复制邮箱：' + esc(addr) + '</span>' +
          '</button>'
        );
      }

      return (
        '<a class="pc-link" href="' + esc(l.url) + '" target="_blank" rel="noopener">' +
        (ICONS[l.icon] || '') + '<span>' + esc(l.label) + '</span></a>'
      );
    })
    .join('');

  const recentHtml = recent
    .map(
      (f, i) =>
        '<a class="recent-item" href="#/note/' + encodeURI(f.path) + '">' +
        '<span class="idx">' + String(i + 1).padStart(2, '0') + '</span>' +
        '<span class="r-main">' +
        '<span class="r-title">' + esc(f.title) + '</span>' +
        '<span class="r-path">' + esc(f.path) + '</span>' +
        '</span>' +
        '<span class="r-date">' + formatDate(f.mtime) + '</span>' +
        '</a>'
    )
    .join('');

  view.innerHTML =
    '<section class="hero">' +
    '<div class="hero-inner">' +
    '<div class="hero-copy">' +
    '<h1><span class="grad">' + esc(p.name || 'XSXZ') + '</span>的知识库</h1>' +
    '<p class="bio">' + esc(p.bio || '') + '</p>' +
    '<div class="hero-actions">' +
    '<a class="btn" href="#/skills">浏览笔记' + ICONS.arrow + '</a>' +
    '<a class="btn" href="#/projects">查看项目' + ICONS.arrow + '</a>' +
    '<a class="btn" href="#/solutions">查看题解' + ICONS.arrow + '</a>' +
    '</div>' +
    '</div>' +
    '<ul class="hero-list">' +
    '<li>' +
    '<div class="hl-head"><span class="hl-idx">01</span><span class="hl-dot">·</span><span class="hl-title">项目</span></div>' +
    '<p class="hl-desc">放一些自己做的项目，包含想法、功能设计，以及开发过程中的尝试与调整。也会整理项目介绍、使用方式和源码链接。</p>' +
    '</li>' +
    '<li>' +
    '<div class="hl-head"><span class="hl-idx">02</span><span class="hl-dot">·</span><span class="hl-title">题解</span></div>' +
    '<p class="hl-desc">记录平时算法训练和比赛中遇到的题目，整理解题思路、关键转化和一些容易忽略的细节。</p>' +
    '</li>' +
    '<li>' +
    '<div class="hl-head"><span class="hl-idx">03</span><span class="hl-dot">·</span><span class="hl-title">技术笔记</span></div>' +
    '<p class="hl-desc">记录开发和学习过程中遇到的新知识、有意思的技术，以及踩过的坑。内容将涉及 AI 应用、后端开发、架构设计和各种开发工具。</p>' +
    '</li>' +
    '</ul>' +
    '<figure class="hero-visual profile-card">' +
    '<img class="avatar" src="' + esc(p.avatar || p.cover || 'assets/avatar.jpg') + '" alt="avatar" loading="lazy">' +
    '<figcaption class="pc-body">' +
    '<div class="pc-name">' + esc(p.name || 'XSXZ') + '</div>' +
    '<div class="pc-links">' + social + '</div>' +
    '</figcaption>' +
    '</figure>' +
    '</div>' +
    '</section>' +

    '<div class="section-head"><h2>最近更新</h2><a class="hint" href="#/solutions">全部题解 →</a></div>' +
    '<div class="recent-list">' + recentHtml + '</div>' +
    '<footer class="home-icp">' +
    '<a href="https://beian.miit.gov.cn/" target="_blank" rel="noopener noreferrer">豫ICP备2026066820号</a>' +
    '</footer>';

  markActive(null);
  document.title = (p.name || 'Notes') + ' · 技术笔记';
  window.scrollTo({ top: 0 });
}
