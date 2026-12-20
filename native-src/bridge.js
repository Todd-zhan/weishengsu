/* 维他星 · 原生能力桥（由 esbuild 打包到 assets/js/native-bridge.js）
 * 仅在 Capacitor 原生壳内生效；在普通网页 / GitHub Pages / 离线文件中是空操作。
 * 负责：导出文件写入并调用系统分享、原生打印、本地复查通知、tel: 拨号、状态栏与启动画面。
 */
import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { LocalNotifications } from '@capacitor/local-notifications';
import { AppLauncher } from '@capacitor/app-launcher';
import { Toast } from '@capacitor/toast';
import { StatusBar, Style } from '@capacitor/status-bar';
import { SplashScreen } from '@capacitor/splash-screen';
import { Printer } from '@capgo/capacitor-printer';

const isNative = () => Capacitor.isNativePlatform();
const platform = Capacitor.getPlatform();

async function showNativeToast(text, duration = 'long') {
  try { await Toast.show({ text: String(text).slice(0, 320), duration, position: 'bottom' }); } catch { /* web or unavailable */ }
}

function safeFileName(name) {
  const cleaned = String(name || '维他星导出.txt').replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_').replace(/^\.+/, '').slice(0, 110);
  return cleaned || '维他星导出.txt';
}

function notificationId(reminder) {
  const digits = String(reminder && reminder.id || '').replace(/\D/g, '');
  const n = Number(digits.slice(-9)) % 2147483646;
  return n > 0 ? n : 1;
}

function reminderWhen(reminder) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(reminder && reminder.date || ''));
  if (!m) return null;
  const t = /^(\d{1,2}):(\d{2})/.exec(String(reminder && reminder.time || '')) || [null, '9', '0'];
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(t[1]), Number(t[2]), 0, 0);
}

async function ensureNotificationPermission(ask) {
  let state = await LocalNotifications.checkPermissions();
  if (state.display !== 'granted' && ask) {
    state = await LocalNotifications.requestPermissions();
  }
  return state.display === 'granted';
}

async function cancelNotification(reminder) {
  if (!isNative() || !reminder) return;
  const id = notificationId(reminder);
  try { await LocalNotifications.cancel({ notifications: [{ id }] }); } catch { /* ignore */ }
  try { await LocalNotifications.removeDeliveredNotifications({ notifications: [{ id }] }); } catch { /* ignore */ }
}

async function scheduleOne(reminder, askPermission) {
  if (!reminder || reminder.completed) return { ok: false, reason: 'completed' };
  const when = reminderWhen(reminder);
  if (!when || when.getTime() <= Date.now() + 1000) return { ok: false, reason: 'past' };
  const granted = await ensureNotificationPermission(askPermission);
  if (!granted) {
    if (askPermission) await showNativeToast('系统通知权限未开启：打开 App 时仍会在顶部提示复查。');
    return { ok: false, reason: 'permission' };
  }
  const id = notificationId(reminder);
  try { await LocalNotifications.cancel({ notifications: [{ id }] }); } catch { /* stale id is fine */ }
  const title = String(reminder.title || '复查提醒').trim() || '复查提醒';
  const body = `${title}${reminder.note ? '\n' + reminder.note : ''}\n复查时间与项目请以医生建议为准。`;
  await LocalNotifications.schedule({
    notifications: [{
      id,
      title: '维他星 · 复查提醒',
      body: body.slice(0, 900),
      schedule: { at: when, allowWhileIdle: false },
      // 使用非精确闹钟即可，避免 Android 12+ 的“精确闹钟”特殊权限与商店审核问题。
      isExactNotification: false,
      extra: { reminderId: reminder.id, date: reminder.date },
    }],
  });
  return { ok: true, when };
}

async function scheduleReminder(reminder) {
  if (!isNative()) return;
  try {
    const res = await scheduleOne(reminder, true);
    if (res.ok) await showNativeToast('复查提醒已设置：到点时系统会本地通知你。');
  } catch (err) {
    await showNativeToast('系统提醒设置失败；打开 App 时仍会在顶部提示复查。');
  }
}

async function onReminderToggled(reminder) {
  if (!isNative() || !reminder) return;
  if (reminder.completed) { await cancelNotification(reminder); return; }
  await scheduleReminder(reminder);
}

async function cancelReminder(reminder) {
  if (!isNative() || !reminder) return;
  await cancelNotification(reminder);
}

async function cancelAllReminders() {
  if (!isNative()) return;
  try {
    const pending = await LocalNotifications.getPending();
    if (pending && Array.isArray(pending.notifications) && pending.notifications.length) {
      await LocalNotifications.cancel({ notifications: pending.notifications.map((n) => ({ id: n.id })) });
    }
  } catch { /* ignore */ }
  try { await LocalNotifications.removeAllDeliveredNotifications(); } catch { /* ignore */ }
}

// App 启动时：仅当用户此前已授予通知权限时，才重排未来的未完成提醒（不清空已有权限状态）。
async function syncReminders(reminders) {
  if (!isNative() || !Array.isArray(reminders) || !reminders.length) return;
  try {
    const granted = await ensureNotificationPermission(false);
    if (!granted) return;
    await cancelAllReminders();
    for (const reminder of reminders) {
      if (!reminder || reminder.completed) continue;
      try { await scheduleOne(reminder, false); } catch { /* one bad reminder should not stop the rest */ }
    }
  } catch { /* ignore */ }
}

// 导出：先写入应用的 Documents（iOS 开启文件共享后可在“文件”App 中看到），失败则退回 Cache，再调用系统分享面板。
async function saveAndShare(filename, content) {
  if (!isNative()) return;
  const safeName = safeFileName(filename);
  try {
    let directory = Directory.Documents;
    let path = `维他星/${safeName}`;
    let uri = '';
    try {
      await Filesystem.writeFile({ path, data: String(content), directory, encoding: Encoding.UTF8, recursive: true });
      uri = (await Filesystem.getUri({ path, directory })).uri;
    } catch (docErr) {
      directory = Directory.Cache;
      path = `${Date.now()}-${safeName}`;
      await Filesystem.writeFile({ path, data: String(content), directory, encoding: Encoding.UTF8 });
      uri = (await Filesystem.getUri({ path, directory })).uri;
    }
    await Share.share({ title: safeName, url: uri, dialogTitle: '保存或分享：' + safeName });
    await showNativeToast('文件已生成：' + safeName);
  } catch (err) {
    const msg = String(err && err.message || err || '');
    if (/cancel/i.test(msg)) return; // 用户主动关闭分享面板不算失败
    await showNativeToast('导出失败：请稍后重试，或先截屏保存摘要。');
  }
}

const SUMMARY_PRINT_CSS = `
  @page { margin: 12mm; }
  * { box-sizing: border-box; }
  body { margin: 0; padding: 3mm; color: #20392F; font-family: "Microsoft YaHei", "PingFang SC", "Noto Sans SC", sans-serif; font-size: 10.5pt; line-height: 1.7; }
  h2 { margin: 2px 0 10px; font-size: 20pt; font-weight: 700; line-height: 1.3; }
  h3 { margin: 4px 0 4px; font-size: 13.5pt; line-height: 1.4; }
  .eyebrow { display: block; margin-bottom: 3px; color: #8A6A4F; font-size: 8.5pt; font-weight: 700; letter-spacing: .08em; }
  .visit-summary__top { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; padding-bottom: 9px; margin-bottom: 10px; border-bottom: 1px solid #D8CDB9; }
  .visit-summary__top p { margin: 2px 0 0; color: #6F7D75; font-size: 8.5pt; }
  .result-badge { display: inline-block; margin-left: 4px; padding: 1px 7px; border: 1px solid #CDBDAB; border-radius: 10px; font-size: 8pt; font-weight: 600; vertical-align: 2px; }
  .visit-summary__grid { display: grid; grid-template-columns: 1fr 1fr; gap: 7px; }
  .visit-summary__grid > div { padding: 7px 9px; border: 1px solid #D8CDB9; border-radius: 7px; background: #FBF7EF; break-inside: avoid; }
  .visit-summary__grid small { display: block; margin-bottom: 2px; color: #7B8981; font-size: 8pt; }
  .visit-summary__grid p { margin: 0; font-size: 9.5pt; line-height: 1.65; }
  .visit-summary__wide { grid-column: 1 / -1; }
  .visit-summary__actions, .question-actions, .visit-summary__top .btn { display: none !important; }
  a { color: inherit; text-decoration: none; }
`;

function buildSummaryPrintHtml(elementHtml) {
  return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>维他星 · 就诊沟通摘要</title><style>${SUMMARY_PRINT_CSS}</style></head><body><div class="visit-summary">${elementHtml}</div></body></html>`;
}

async function printSummary(elementHtml) {
  if (!isNative()) return false;
  try {
    await Printer.printHtml({ name: '维他星 · 就诊沟通摘要', html: buildSummaryPrintHtml(elementHtml) });
    return true;
  } catch (err) {
    await showNativeToast('无法打开系统打印面板，请改用“导出摘要”保存或分享文件。');
    return false;
  }
}

async function printCurrentPage(name) {
  if (!isNative()) return false;
  try {
    await Printer.printWebView({ name: String(name || document.title || '维他星').slice(0, 50) });
    return true;
  } catch (err) {
    await showNativeToast('无法打开系统打印面板，请改用导出/保存功能。');
    return false;
  }
}

async function ready() {
  if (!isNative()) return;
  try { await StatusBar.setStyle({ style: Style.Light }); } catch { /* ignore */ }
  if (platform === 'android') {
    try { await StatusBar.setBackgroundColor({ color: '#FFF8EA' }); } catch { /* Android 15+ edge-to-edge may ignore */ }
    try { await StatusBar.setOverlaysWebView({ overlay: false }); } catch { /* ignore */ }
  }
  try { await SplashScreen.hide({ fadeOutDuration: 160 }); } catch { /* ignore */ }
}

if (isNative()) {
  document.documentElement.classList.add('native-app');
  document.documentElement.dataset.nativePlatform = platform;

  // 紧急电话：用系统 AppLauncher 打开拨号界面，避免 WebView 直接拦截 tel:。
  document.addEventListener('click', (event) => {
    const target = event.target;
    const link = target && target.closest ? target.closest('a[href^="tel:"]') : null;
    if (!link) return;
    event.preventDefault();
    event.stopPropagation();
    const url = link.getAttribute('href');
    AppLauncher.openUrl({ url }).catch(async () => {
      await showNativeToast('无法自动打开拨号盘，请立即手动拨打 120 或前往急诊。');
      try { window.location.href = url; } catch { /* ignore */ }
    });
  }, true);

  // 点击本地通知 → 打开 App 并跳到“我的记录 → 复查提醒”。
  try {
    LocalNotifications.addListener('localNotificationActionPerformed', () => {
      window.dispatchEvent(new CustomEvent('vita:open-reminders'));
    });
  } catch { /* ignore */ }
}

window.VitaNative = {
  isNative,
  platform: () => platform,
  ready,
  saveAndShare,
  scheduleReminder,
  onReminderToggled,
  cancelReminder,
  cancelAllReminders,
  syncReminders,
  printSummary,
  printCurrentPage,
  buildSummaryPrintHtml,
};
