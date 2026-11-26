#!/usr/bin/env node
/**
 * 极简运行时服务（只用 Node 内置模块）：
 *   - 托管 index.html / assets / notes 等静态文件
 *   - /notes-index.json 每次请求时实时扫描 notes 目录，服务器上文件夹有任何变化，刷新页面即可生效
 *
 * 用法：
 *   node scripts/server.js
 *   PORT=8080 node scripts/server.js
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const { buildPayload, ROOT } = require('./build-index');

const PORT = Number(process.env.PORT) || 5173;
const HOST = process.env.HOST || '0.0.0.0';
const CACHE_MS = 1500;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8'
};

let cache = { at: 0, payload: null };

/** 短缓存：避免一次页面加载重复扫描，又能保证文件夹变动后很快反映出来 */
function currentIndex() {
  const now = Date.now();
  if (!cache.payload || now - cache.at > CACHE_MS) {
    const payload = buildPayload();
    payload.live = true;
    cache = { at: now, payload };
  }
  return cache.payload;
}

function sendJson(res, code, data) {
  res.writeHead(code, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(JSON.stringify(data));
}

const server = http.createServer((req, res) => {
  let urlPath;
  try {
    urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
  } catch {
    res.writeHead(400).end('Bad Request');
    return;
  }

  if (urlPath === '/notes-index.json') {
    try {
      sendJson(res, 200, currentIndex());
    } catch (err) {
      sendJson(res, 500, { error: err.message });
    }
    return;
  }

  if (urlPath.endsWith('/')) urlPath += 'index.html';
  const filePath = path.join(ROOT, path.normalize(urlPath).replace(/^(\.\.[/\\])+/, ''));

  if (!filePath.startsWith(ROOT)) {
    res.writeHead(403).end('Forbidden');
    return;
  }

  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('404 Not Found');
      return;
    }
    res.writeHead(200, {
      'Content-Type': MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream',
      'Cache-Control': 'no-cache'
    });
    res.end(data);
  });
});

server.listen(PORT, HOST, () => {
  const count = currentIndex().total;
  console.log(`[ok] 服务已启动：http://localhost:${PORT}`);
  console.log(`[ok] 索引为实时扫描，当前 ${count} 篇文档；新增/修改 notes 后刷新页面即可`);
});
