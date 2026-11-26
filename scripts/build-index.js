#!/usr/bin/env node
/**
 * 扫描 notes 目录，产出目录树数据（目录树 + 文章标题/摘要）。
 *
 * 两种使用方式：
 *   1) 作为模块被 scripts/server.js 引用，运行时实时扫描（推荐）
 *   2) 直接执行，把结果固化成 notes-index.json（用于纯静态托管，如 GitHub Pages）
 *
 * 用法：
 *   node scripts/build-index.js           生成 notes-index.json
 *   node scripts/build-index.js --watch   监听 notes 变化并自动重建
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const NOTES_DIR = path.join(ROOT, 'notes');
const OUT_FILE = path.join(ROOT, 'notes-index.json');
const IGNORED = new Set(['.keep', '.git', '.DS_Store', 'node_modules']);
const MD_EXT = new Set(['.md', '.markdown']);

function readMeta(filePath) {
  const raw = fs.readFileSync(filePath, 'utf8');
  let title = '';
  let summary = '';
  const fm = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  let body = raw;
  if (fm) {
    const t = fm[1].match(/^title\s*:\s*(.+)$/m);
    const d = fm[1].match(/^(?:description|summary)\s*:\s*(.+)$/m);
    if (t) title = t[1].trim().replace(/^["']|["']$/g, '');
    if (d) summary = d[1].trim().replace(/^["']|["']$/g, '');
    body = raw.slice(fm[0].length);
  }
  if (!title) {
    const h = body.match(/^\s*#\s+(.+)$/m);
    if (h) title = h[1].trim();
  }
  if (!summary) {
    summary = body
      .replace(/```[\s\S]*?```/g, ' ')
      .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
      .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
      .replace(/^#{1,6}\s+/gm, '')
      .replace(/[>*_`~|]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 110);
  }
  return { title, summary };
}

function walk(dir, relBase) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const dirs = [];
  const files = [];
  for (const entry of entries) {
    if (IGNORED.has(entry.name) || entry.name.startsWith('.')) continue;
    const abs = path.join(dir, entry.name);
    const rel = relBase ? `${relBase}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      const node = walk(abs, rel);
      if (node.children.length) dirs.push(node);
    } else if (MD_EXT.has(path.extname(entry.name).toLowerCase())) {
      const { title, summary } = readMeta(abs);
      const stat = fs.statSync(abs);
      files.push({
        type: 'file',
        name: entry.name,
        title: title || entry.name.replace(/\.(md|markdown)$/i, ''),
        path: rel,
        size: stat.size,
        mtime: stat.mtime.toISOString(),
        summary,
      });
    }
  }
  const collator = new Intl.Collator('zh-Hans-CN', { numeric: true, sensitivity: 'base' });
  dirs.sort((a, b) => collator.compare(a.name, b.name));
  files.sort((a, b) => collator.compare(a.name, b.name));
  return {
    type: 'dir',
    name: relBase ? path.basename(relBase) : 'notes',
    path: relBase || '',
    children: [...dirs, ...files],
  };
}

function countFiles(node) {
  if (node.type === 'file') return 1;
  return node.children.reduce((sum, c) => sum + countFiles(c), 0);
}

function collectFiles(node, out) {
  if (node.type === 'file') {
    out.push(node);
    return out;
  }
  node.children.forEach((child) => collectFiles(child, out));
  return out;
}

/** 实时扫描 notes 下的每个板块目录，返回完整索引对象（不写盘） */
function buildPayload() {
  const sections = [];

  if (fs.existsSync(NOTES_DIR)) {
    const entries = fs
      .readdirSync(NOTES_DIR, { withFileTypes: true })
      .filter((e) => e.isDirectory() && !IGNORED.has(e.name) && !e.name.startsWith('.'))
      .sort((a, b) => {
        const order = ['projects', 'solutions', 'skills'];
        const ia = order.indexOf(a.name);
        const ib = order.indexOf(b.name);
        if (ia !== -1 || ib !== -1) return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
        return a.name.localeCompare(b.name, 'zh-Hans-CN', { numeric: true });
      });

    for (const entry of entries) {
      const tree = walk(path.join(NOTES_DIR, entry.name), entry.name);
      const files = collectFiles(tree, []);
      if (!files.length) continue;

      const readme =
        files.find((f) => f.path.toLowerCase() === `${entry.name}/readme.md`.toLowerCase()) ||
        files.find((f) => /^readme\.md$/i.test(f.name));

      sections.push({
        key: entry.name,
        name: entry.name,
        path: entry.name,
        count: files.length,
        readme: readme ? readme.path : null,
        tree,
      });
    }
  }

  return {
    generatedAt: new Date().toISOString(),
    total: sections.reduce((sum, s) => sum + s.count, 0),
    sections,
  };
}

/** 扫描并写入 notes-index.json（纯静态部署时用） */
function writeIndex() {
  const payload = buildPayload();
  fs.writeFileSync(OUT_FILE, JSON.stringify(payload, null, 2), 'utf8');
  const time = new Date().toLocaleTimeString('zh-CN');
  console.log(`[ok] ${time} 索引已更新：${payload.total} 篇笔记 -> notes-index.json`);
  return payload;
}

module.exports = { buildPayload, writeIndex, ROOT, NOTES_DIR, OUT_FILE };

if (require.main === module) {
  const args = process.argv.slice(2);
  writeIndex();

  if (args.includes('--watch')) {
    let timer = null;
    fs.watch(NOTES_DIR, { recursive: true }, () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        try {
          writeIndex();
        } catch (e) {
          console.error('[x] 重建失败：', e.message);
        }
      }, 300);
    });
    console.log('[ok] 正在监听 notes 目录变化…');
  }
}
