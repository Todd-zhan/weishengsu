/**
 * 维他星 · 静态原型本地服务器（零依赖）
 * 运行：node server.mjs  →  http://127.0.0.1:4173
 * 支持 History API 回退，让 /vitamins/a、/admin 等路径可刷新。
 */
import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { networkInterfaces } from 'node:os';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const HOST = process.env.HOST || '127.0.0.1';
const PORT = Number(process.env.PORT || process.env.VITAMIN_STAR_PORT || 4173);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.pdf': 'application/pdf',
};

function send(res, status, body, headers = {}) {
  res.writeHead(status, {
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'X-Frame-Options': 'SAMEORIGIN',
    ...headers,
  });
  res.end(body);
}

function safeResolve(pathname) {
  let decoded;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    return null;
  }
  const relative = decoded.replace(/^\/+/, '');
  const resolved = path.resolve(ROOT, relative || 'index.html');
  if (resolved !== ROOT && !resolved.startsWith(ROOT + path.sep)) return null;
  return resolved;
}

const server = http.createServer(async (req, res) => {
  try {
    if (!['GET', 'HEAD'].includes(req.method || 'GET')) {
      return send(res, 405, 'Method Not Allowed', { Allow: 'GET, HEAD' });
    }
    const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    if (url.pathname === '/api/health') {
      return send(res, 200, JSON.stringify({ ok: true, app: 'vitamin-star', static: true }), {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
      });
    }

    const resolved = safeResolve(url.pathname);
    if (!resolved) return send(res, 400, 'Bad request');

    let file = resolved;
    let fileStat;
    try {
      fileStat = await stat(file);
    } catch {
      fileStat = null;
    }

    if (fileStat && fileStat.isDirectory()) {
      file = path.join(file, 'index.html');
      try { fileStat = await stat(file); } catch { fileStat = null; }
    }

    // 不存在的静态资源返回 404；其余无扩展名路径交给前端路由（SPA fallback）。
    if (!fileStat || !fileStat.isFile()) {
      const ext = path.extname(url.pathname);
      if (ext && ext !== '.html') return send(res, 404, 'Not found');
      file = path.join(ROOT, 'index.html');
      fileStat = await stat(file);
    }

    const ext = path.extname(file).toLowerCase();
    const data = await readFile(file);
    const isHtml = ext === '.html';
    // 页面内使用相对资源路径以兼容 file:// 与 GitHub Pages 子路径；经本地服务器直接打开
    // /vitamins/d 等深层路径时，在 HTML 最前面注入静态 <base href="/"> 与路由模式标记，
    // 确保预加载扫描器也能正确解析 CSS/JS 路径，并启用 History 路由。
    const htmlData = isHtml
      ? Buffer.from(data.toString('utf8').replace('<head>', '<head>\n  <base href="/">\n  <meta name="vita-routing" content="history">'), 'utf8')
      : data;
    const isHashed = /\/assets\/fonts\//.test(url.pathname);
    const headers = {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Content-Length': htmlData.byteLength,
      'Cache-Control': isHashed ? 'public, max-age=604800' : 'no-cache',
    };
    if (req.method === 'HEAD') {
      res.writeHead(200, headers);
      return res.end();
    }
    return send(res, 200, htmlData, headers);
  } catch (error) {
    console.error('[server]', error);
    return send(res, 500, 'Internal Server Error');
  }
});

server.listen(PORT, HOST, () => {
  console.log(`\n  维他星 · 小小营养探险队 已启动`);
  console.log(`  本机访问：http://${HOST}:${PORT}`);
  if (HOST === '0.0.0.0') {
    for (const list of Object.values(networkInterfaces())) {
      for (const item of list || []) {
        if (item.family === 'IPv4' && !item.internal) console.log(`  局域网：http://${item.address}:${PORT}`);
      }
    }
  }
  console.log('  按 Ctrl+C 停止服务\n');
});
