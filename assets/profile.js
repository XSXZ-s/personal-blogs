/**
 * 个人信息与作品集配置 —— 直接改这里即可，无需动页面逻辑。
 */
window.PROFILE = {
  name: 'XSXZ',
  handle: '@XSXZ-s',
  cover: 'assets/mountain.jpg',
  avatar: 'assets/avatar.jpg',
  bio: '主要记录平时学习和折腾技术时留下的笔记。',
  links: [
    { label: 'GitHub', url: 'https://github.com/XSXZ-s', icon: 'github' },
    { label: 'Email', url: 'mailto:3280909347@qq.com', icon: 'mail' }
  ],
  projects: [
    {
      name: '个人技术笔记站',
      tag: 'WEB',
      desc: '纯前端静态站点，扫描 notes 目录自动生成索引，支持 Markdown 渲染与全文搜索。',
      meta: 'HTML / CSS / JS',
      link: '#/'
    },
    {
      name: '算法竞赛模板库',
      tag: 'C++',
      desc: '整理常用数据结构与算法模板，覆盖图论、动态规划、数论等模块。',
      meta: 'C++17',
      link: '#/note/'
    },
    {
      name: '待添加项目',
      tag: 'SOON',
      desc: '在 assets/profile.js 中编辑 projects 数组，即可替换为你的项目与作品集。',
      meta: '—',
      link: '#/'
    }
  ]
};
