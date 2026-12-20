// 维他星 E2E 辅助：用本机 Edge Headless + 原生 CDP（零 npm 依赖）
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';

export async function launch({ width = 1440, height = 1000, mobile = false, url = 'http://127.0.0.1:4173/' } = {}) {
  const port = 9400 + Math.floor(Math.random() * 400);
  const profile = path.join(os.tmpdir(), `vitamin-star-edge-${Date.now()}-${Math.floor(Math.random() * 1000)}`);
  const child = spawn(EDGE, [
    '--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', '--no-default-browser-check',
    '--disable-features=msEdgeFirstRunExperience', '--disable-background-networking',
    '--remote-allow-origins=*', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, 'about:blank',
  ], { stdio: 'ignore' });
  await sleep(1400);
  const version = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json();
  const wsUrl = version.webSocketDebuggerUrl.replace(/\/devtools\/browser\/.*$/, `/devtools/page/${(await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((t) => t.type === 'page').id}`);
  const ws = new WebSocket(wsUrl);
  await new Promise((resolve, reject) => { ws.addEventListener('open', resolve, { once: true }); ws.addEventListener('error', reject, { once: true }); });
  let id = 0;
  const pending = new Map();
  const listeners = new Map();
  const errors = [];
  ws.addEventListener('message', (event) => {
    const data = JSON.parse(event.data);
    if (data.id && pending.has(data.id)) {
      const { resolve, reject, method } = pending.get(data.id);
      pending.delete(data.id);
      if (data.error) reject(new Error(`${method}: ${data.error.message} (${data.error.code})`));
      else resolve(data.result);
      return;
    }
    for (const fn of listeners.get(data.method) || []) fn(data.params);
    if (data.method === 'Runtime.exceptionThrown') {
      const d = data.params.exceptionDetails;
      errors.push(`JS exception: ${d.text} ${d.exception?.description || ''} @${d.url || ''}:${d.lineNumber || ''}`);
    }
    if (data.method === 'Log.entryAdded' && data.params.entry.level === 'error') {
      errors.push(`Log error: ${data.params.entry.text} (${data.params.entry.url || ''})`);
    }
    if (data.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(data.params.type)) {
      errors.push(`Console ${data.params.type}: ${data.params.args.map((a) => a.value ?? a.description ?? '').join(' ')}`);
    }
  });
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const msgId = ++id;
    pending.set(msgId, { resolve, reject, method });
    ws.send(JSON.stringify({ id: msgId, method, params }));
  });
  const on = (method, fn) => { if (!listeners.has(method)) listeners.set(method, []); listeners.get(method).push(fn); };
  await send('Page.enable'); await send('Runtime.enable'); await send('Log.enable'); await send('Network.enable');
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: mobile ? 2 : 1, mobile });
  if (mobile) await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  const evaluate = async (expression) => {
    const result = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true, userGesture: true });
    if (result.exceptionDetails) throw new Error(`Runtime.evaluate failed: ${result.exceptionDetails.text} ${result.exceptionDetails.exception?.description || ''}`);
    return result.result?.value;
  };
  const waitReady = async () => {
    for (let i = 0; i < 40; i++) {
      const ready = await evaluate('document.readyState');
      if (ready === 'complete') return;
      await sleep(100);
    }
  };
  const navigate = async (to, waitMs = 750) => {
    const loaded = new Promise((resolve) => on('Page.loadEventFired', resolve));
    await send('Page.navigate', { url: to });
    await Promise.race([loaded, sleep(4000)]);
    await waitReady(); await sleep(waitMs);
  };
  const shot = async (file, { fullPage = false } = {}) => {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    // captureBeyondViewport + 不指定 clip 时，Chromium 会按当前 DPR 输出完整长图。
    const params = { format: 'png', captureBeyondViewport: fullPage, fromSurface: true };
    let result;
    try { result = await send('Page.captureScreenshot', params); }
    catch (err) { throw new Error(`shot(${path.basename(file)}, fullPage=${fullPage}): ${err.message}`); }
    fs.writeFileSync(file, Buffer.from(result.data, 'base64'));
    return file;
  };
  const setViewport = async (w, h, isMobile = false) => {
    await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: isMobile ? 2 : 1, mobile: isMobile });
    if (isMobile) await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    await sleep(250);
  };
  const reload = async (waitMs = 700) => {
    const loaded = new Promise((resolve) => on('Page.loadEventFired', resolve));
    await send('Page.reload', { ignoreCache: true });
    await Promise.race([loaded, sleep(4000)]); await waitReady(); await sleep(waitMs);
  };
  const close = async () => {
    try { ws.close(); } catch { /* ignore */ }
    try { child.kill(); } catch { /* ignore */ }
    await sleep(250);
    try { execFileSync('taskkill', ['/PID', String(child.pid), '/T', '/F'], { stdio: 'ignore' }); } catch { /* ignore */ }
  };
  await navigate(url);
  return { send, on, evaluate, navigate, shot, setViewport, reload, close, errors, sleep };
}

export function check(cond, message, failures) {
  if (cond) console.log(`  ✓ ${message}`);
  else { console.log(`  ✗ ${message}`); failures.push(message); }
  return !!cond;
}
