// 维他星 · 生成 Capacitor Web 目录（www）
// 1) 用 esbuild 把 native-src/bridge.js + 官方 Capacitor 插件打包为 assets/js/native-bridge.js
// 2) 只复制运行网站需要的 index.html / assets / LICENSE 到 www/，不带 docs、tests、preview
import { build } from 'esbuild';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WWW = path.join(ROOT, 'www');

async function main() {
  console.log('[app:build] 打包原生能力桥…');
  await build({
    entryPoints: [path.join(ROOT, 'native-src', 'bridge.js')],
    outfile: path.join(ROOT, 'assets', 'js', 'native-bridge.js'),
    bundle: true,
    format: 'iife',
    platform: 'browser',
    target: ['es2020'],
    minify: true,
    legalComments: 'none',
    charset: 'utf8',
    logLevel: 'warning',
  });

  console.log('[app:build] 生成干净的 www 目录…');
  await fs.rm(WWW, { recursive: true, force: true });
  await fs.mkdir(WWW, { recursive: true });
  await fs.copyFile(path.join(ROOT, 'index.html'), path.join(WWW, 'index.html'));
  await fs.cp(path.join(ROOT, 'assets'), path.join(WWW, 'assets'), { recursive: true });
  await fs.copyFile(path.join(ROOT, 'LICENSE'), path.join(WWW, 'LICENSE'));

  let files = 0;
  let bytes = 0;
  async function walk(dir) {
    for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) await walk(full);
      else { files += 1; bytes += (await fs.stat(full)).size; }
    }
  }
  await walk(WWW);
  console.log(`[app:build] 完成：www/ 共 ${files} 个文件，${(bytes / 1024 / 1024).toFixed(2)} MB`);
  console.log(`[app:build] 入口：${path.join(WWW, 'index.html')}`);
}

main().catch((err) => { console.error('[app:build] 失败：', err); process.exit(1); });
