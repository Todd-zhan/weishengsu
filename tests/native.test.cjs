/* 维他星 · Capacitor 原生打包静态检查（不依赖设备/模拟器） */
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const exists = (rel) => fs.existsSync(path.join(ROOT, rel));
let passed = 0, failed = 0;
function check(name, ok, detail = '') {
  if (ok) { passed += 1; console.log(`✓ ${name}`); }
  else { failed += 1; console.log(`✗ ${name}${detail ? ' — ' + detail : ''}`); }
}

const pkg = JSON.parse(read('package.json'));
const cfg = JSON.parse(read('capacitor.config.json'));
const index = read('index.html');
const bridge = read('assets/js/native-bridge.js');
const source = read('native-src/bridge.js');
const manifest = read('android/app/src/main/AndroidManifest.xml');
const variables = read('android/variables.gradle');
const info = read('ios/App/App/Info.plist');
const packageSwift = read('ios/App/CapApp-SPM/Package.swift');
const strings = read('android/app/src/main/res/values/strings.xml');

check('Capacitor 配置 appId / 名称 / webDir 正确', cfg.appId === 'com.toddzhan.weishengsu' && cfg.appName === '维他星' && cfg.webDir === 'www');
check('Capacitor 9 核心与 Android/iOS 包已锁定', pkg.dependencies['@capacitor/core'] === '9.2.0' && pkg.dependencies['@capacitor/android'] === '9.2.0' && pkg.dependencies['@capacitor/ios'] === '9.2.0');
check('原生能力桥脚本已由 esbuild 生成并接入 index.html', exists('assets/js/native-bridge.js') && bridge.length > 10000 && index.indexOf('assets/js/native-bridge.js') > 0 && index.indexOf('assets/js/native-bridge.js') < index.indexOf('assets/js/app-core.js'));
check('桥接暴露 saveAndShare / scheduleReminder / printSummary / ready', ['saveAndShare', 'scheduleReminder', 'onReminderToggled', 'syncReminders', 'printSummary', 'printCurrentPage', 'ready'].every((k) => bridge.includes(k)));
check('桥接注册通知点击跳转与本地通知权限', source.includes('localNotificationActionPerformed') && source.includes('vita:open-reminders') && source.includes('requestPermissions'));
check('通知采用非精确调度（不申请精确闹钟权限）', source.includes('isExactNotification: false') && manifest.includes('android.permission.SCHEDULE_EXACT_ALARM') && manifest.includes('tools:node="remove"'));
check('Android 关闭自动备份并包含通知小图标配置', manifest.includes('android:allowBackup="false"') && cfg.plugins.LocalNotifications.smallIcon === 'ic_stat_vitamin_star' && ['mdpi', 'hdpi', 'xhdpi', 'xxhdpi', 'xxxhdpi'].every((d) => exists(`android/app/src/main/res/drawable-${d}/ic_stat_vitamin_star.png`)));
check('Android 包名/名称/SDK 版本符合 Capacitor 9 模板', strings.includes('com.toddzhan.weishengsu') && strings.includes('维他星') && /minSdkVersion\s*=\s*26/.test(variables) && /compileSdkVersion\s*=\s*37/.test(variables) && /targetSdkVersion\s*=\s*37/.test(variables));
check('Android 启动图与图标为生成的原创资源', exists('android/app/src/main/res/drawable-port-xxxhdpi/splash.png') && fs.statSync(path.join(ROOT, 'android/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png')).size > 5000);
check('iOS SPM 清单包含 8 个插件（含打印）', ['CapacitorShare', 'CapacitorFilesystem', 'CapacitorLocalNotifications', 'CapacitorAppLauncher', 'CapacitorToast', 'CapacitorStatusBar', 'CapacitorSplashScreen', 'CapgoCapacitorPrinter'].every((k) => packageSwift.includes(k)));
check('iOS 文件共享、显示名与加密声明已配置', info.includes('<string>维他星</string>') && info.includes('UIFileSharingEnabled') && info.includes('LSSupportsOpeningDocumentsInPlace') && info.includes('ITSAppUsesNonExemptEncryption'));
check('iOS 图标与启动图为新生成的原创资源', fs.statSync(path.join(ROOT, 'ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png')).size > 20000 && exists('ios/App/App/Assets.xcassets/Splash.imageset/Default@3x~universal~anyany.png'));
check('www 构建目录包含桥接与页面且不包含文档/测试/预览/调研底稿', exists('www/index.html') && exists('www/assets/js/native-bridge.js') && !exists('www/docs') && !exists('www/tests') && !exists('www/preview') && !exists('www/docs/_source-fat.pdf'));
if (exists('artifacts/vitamin-star-1.0.0-debug.apk')) {
  check('Android debug APK 已存在（可安装）', fs.statSync(path.join(ROOT, 'artifacts/vitamin-star-1.0.0-debug.apk')).size > 1024 * 1024);
} else {
  console.log('ℹ artifacts/ 下的 APK 是本机构建产物（已被 .gitignore 排除）；运行构建后本项会检查其存在。');
}

console.log(`\n原生打包静态检查：通过 ${passed} 项，失败 ${failed} 项`);
if (failed) process.exit(1);
