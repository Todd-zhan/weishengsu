# 维他星 · Capacitor 原生 App 打包说明

更新：2026-12-20  
路线：**Capacitor 9 原生壳（Android + iOS）**，复用现有网站全部页面与本地逻辑，不改写业务。

## 一、已经交付的内容

| 项目 | 结果 |
| --- | --- |
| 应用名称 | 维他星 |
| App ID / Android applicationId | `com.toddzhan.weishengsu` |
| 版本 | versionName `1.0`（APK 文件名标注 1.0.0），versionCode `1` |
| Android 最低版本 | Android 8.0（API 26） |
| Android 编译/目标 | compileSdk 37 / targetSdk 37（Capacitor 9 模板） |
| 已构建 APK | `D:\vitamin-star\artifacts\vitamin-star-1.0.0-debug.apk` |
| APK 大小 / 校验 | 6.88 MB；SHA-256 `e4b4301cee0d5345f71a7d72635cc00cc95d53ee69f3529945658ae5bc1446d5`（每次构建会变化） |
| APK 签名 | Android Debug 密钥，APK Signature Scheme v2 验证通过；**仅用于测试安装，不可直接上架** |
| iOS 工程 | `ios/App/` 已生成（iOS 16.0+、SPM 8 个插件）；需要 macOS + Xcode 27+ 才能构建签名 |
| GitHub 仓库 | Capacitor 源码与原生工程可提交；`artifacts/`、`node_modules/`、`www/`、原生构建目录已由 `.gitignore` 排除 |

> Android APK 是本机产物，在 `artifacts/`（不进入 Git）。换机器或删除后，按本文“重新构建”重新生成。

## 二、Android 安装方法

### 手机安装

1. 把 `artifacts\vitamin-star-1.0.0-debug.apk` 发到 Android 手机（数据线、微信文件传输助手等均可）。
2. 在手机上点开 APK；如提示“不允许安装未知应用”，按系统提示在设置中允许当前文件管理器/浏览器安装未知应用。
3. 安装后打开「维他星」，首页应出现奶油色背景和小维插画。
4. 首次添加复查提醒时，系统会询问通知权限；同意见。未授权时，仍会在打开 App 时显示到期提醒。

### 通过 adb 安装（需要手机会开启 USB 调试）

```powershell
& 'D:\android-build-tools\android-sdk\platform-tools\adb.exe' devices
& 'D:\android-build-tools\android-sdk\platform-tools\adb.exe' install -r 'D:\vitamin-star\artifacts\vitamin-star-1.0.0-debug.apk'
```

### 安装前要知道

- 这是 **debug 构建**，签名是调试证书；以后换成正式签名的版本前需要先卸载。
- 数据只存在这台手机上的 App WebView `localStorage` 中，换机不会同步；卸载 App / 清除应用数据会清空记录（管理员演示内容也会重置）。
- App 不需要账号、不联网也能使用核心内容；页面里的外部来源链接只有主动点击才会打开浏览器。
- 管理后台仍是本地演示：没有真实登录和权限系统，不是正式多用户后台。

## 三、原生能力适配（App 内与网页版的差别）

| 场景 | 网页版 | App 内（Capacitor 原生桥） |
| --- | --- | --- |
| 导出摘要 TXT、数据 JSON、购物清单、`.ics` | 浏览器下载 | 写入应用 Documents（iOS 可在“文件”App 看到），并弹出系统分享面板；不可用时退回 Cache 再分享。文件位于 `维他星/` 子目录，或在分享面板中保存到其他位置 |
| 打印就诊摘要 | 浏览器打印对话框 | Android Print Framework / iOS AirPrint 原生打印面板，打印内容为清理后的摘要 |
| 其他页面打印（维他品详情、文章） | 浏览器打印 | 系统打印当前 WebView（打印队列名称使用页面标题） |
| 复查提醒 | 仅打开页面时显示到期横幅，可手动导入 `.ics` | 到设定日期/时间由系统本地通知弹出；点击通知跳回「我的记录 → 复查提醒」；添加时请求通知权限；标记完成/删除提醒/清除健康数据会同时取消对应通知 |
| 紧急电话链接 `tel:120` | 浏览器/系统处理 | 捕获点击后调用系统拨号界面（AppLauncher）；打不开时提示立即手动拨打 120 |
| 状态栏、启动画面、图标 | 浏览器标签页图标 | 奶油色状态栏、原创小维 App 图标、Android/iOS 启动画面 |
| 路由 | 本地服务器清爽路径 / 静态托管 hash | App 内自动使用 hash 路由，离线可用，无需 `server.mjs` |

**没有改变的安全边界：**没有新增账号、没有上传健康数据到服务器、没有 AI 诊断、没有补剂推荐或剂量、没有社区。仍为科普原型，临床审核待完成。

### 本地通知的权限与限制

- Android：仅请求 `POST_NOTIFICATIONS`；使用**非精确**本地闹钟（`isExactNotification:false`），不申请 Android 12+ 受限制的 `SCHEDULE_EXACT_ALARM`。系统可能为省电略微延后提醒。
- iOS：首次添加提醒时系统询问通知权限；本地通知不需要远程推送（APNs）或服务器。
- 通知时间由网页表单的“日期 + 可选时间”决定；没填时间按 09:00 处理；已过期或已完成的提醒不会再排程。
- 如果用户在系统设置里关闭通知权限，App 无法强制弹出；仍会在打开时显示页内到期提示。
- Android 8–10 上若公共 Documents 写入被系统拒绝，会自动改为写入 App Cache 后分享，不影响导出。

### 关键代码位置

| 文件 | 作用 |
| --- | --- |
| `native-src/bridge.js` | 原生能力桥源码：导出分享、打印、本地通知、拨号、状态栏、启动画面 |
| `assets/js/native-bridge.js` | 由 esbuild 生成的浏览器可加载脚本；**需提交**，网页端加载时自动空操作，原生 WebView 中启用 |
| `scripts/build-web.mjs` | 打包能力桥并生成干净的 `www/`（只含 index.html、assets、LICENSE） |
| `capacitor.config.json` | appId、名称、webDir、启动页/状态栏/通知小图标配置 |
| `resources/logo.svg` | 原创 App 图标与启动画面源文件 |
| `android/` | Android Studio / Gradle 原生工程（含 8 个 Capacitor 插件） |
| `ios/` | Xcode 工程 + SPM 清单（含 8 个 Capacitor 插件） |
| `artifacts/vitamin-star-1.0.0-debug.apk` | 本机构建的可安装 APK（已被 `.gitignore` 排除） |

## 四、重新构建 Android

前置：Node.js 24+（本机为 26.13.0）、JDK 21、Android SDK Platform 37.0、Build-Tools 37.0.0。  
本机工具不在仓库里，放在 `D:\android-build-tools\`：

```text
D:\android-build-tools\
├─ jdk21\jdk-21.0.13.1+2\                 # Microsoft OpenJDK 21
├─ android-sdk\                           # Android SDK（cmdline-tools、platform-tools、platforms\android-37.0、build-tools\37.0.0）
└─ gradle-home\                           # GRADLE_USER_HOME 缓存
```

### 第 1 步：生成 Web 资源并同步原生工程

```powershell
cd D:\vitamin-star
npm ci
npm run app:build       # 生成 assets/js/native-bridge.js 和干净的 www/
npx cap sync            # 把 www 与 8 个插件同步进 android/、ios/
```

> 改动了 `native-src/bridge.js`、`index.html`、`assets/` 后，都要重新执行 `npm run app:build && npx cap sync`。  
> `www/`、`android/app/src/main/assets/public/`、`ios/App/App/public/` 是生成物，已被忽略。

### 第 2 步：Gradle 构建（无需 Android Studio GUI）

```powershell
$env:JAVA_HOME = 'D:\android-build-tools\jdk21\jdk-21.0.13.1+2'
$env:ANDROID_HOME = 'D:\android-build-tools\android-sdk'
$env:ANDROID_SDK_ROOT = $env:ANDROID_HOME
$env:GRADLE_USER_HOME = 'D:\android-build-tools\gradle-home'
$env:Path = "$env:JAVA_HOME\bin;$env:ANDROID_HOME\platform-tools;$env:Path"

# 本机网络环境需要 Java 使用 Windows 根证书信任库；若没有 PKIX 报错可省略这一行
$env:GRADLE_OPTS = '-Djavax.net.ssl.trustStoreType=WINDOWS-ROOT -Djavax.net.ssl.trustStore=NONE'

cd android
.\gradlew.bat assembleDebug --console=plain --no-daemon
```

本机首次全量构建约 4 分钟（Gradle 9.8.2 / AGP 9.4.1），增量构建约 20 秒。  
成功输出：`android\app\build\outputs\apk\debug\app-debug.apk`  
复制到交付目录：

```powershell
Copy-Item .\app\build\outputs\apk\debug\app-debug.apk ..\artifacts\vitamin-star-1.0.0-debug.apk -Force
```

- 也可以安装 Android Studio（Capacitor 9 要求 2026.1.4+）后运行 `npm run app:open:android`，在图形界面构建。
- 需要 Android Studio 时，把 Gradle JDK 设为 21、SDK 指向上述 `android-sdk`。
- 若你机器上的 `JAVA_HOME` 是 JDK 17，Gradle 会失败；Capacitor 9 需要 JDK 21。

### 图标与通知小图标

```powershell
# 修改 resources/logo.svg 后重新生成 Android/iOS 图标和启动画面
npm run app:assets

# 重新生成 Android 通知白色小图标（需要 Python + Pillow）
python scripts\make-notification-icon.py
```

`resources/` 是 Capacitor Assets 的输入目录；没有使用网页的 `assets/` 目录，避免把源图 COPY 进网站。

## 五、iOS 构建步骤（必须在 Mac 上完成）

Windows 上已生成并验证了 iOS 工程结构、Info.plist、图标、启动画面和 SPM 插件清单；但编译、签名、上架只能在 macOS + Xcode 上做。

在 Mac 上：

```bash
cd /path/to/weishengsu
npm ci
npm run app:sync          # 必须执行：在 macOS 上重新生成 Capacitor 核心 SPM 符号链接和 Package.swift
npx cap open ios          # 或用 Xcode 打开 ios/App/App.xcodeproj
```

1. 设置 iOS 部署目标 16.0（模板已设置）；需要 Xcode 27+（Capacitor 9 要求）。
2. 在 Xcode 的 Signing & Capabilities 选择你的 Apple Developer Team；把 Bundle Identifier 改为自己拥有的唯一 ID（当前为 `com.toddzhan.weishengsu`）。
3. 先用 Simulator 测试：同意、添加提醒、导出分享、打印面板、`tel:` 打不开时的提示（模拟器无电话功能，请用真机测拨号）。
4. 真机通过后 Product → Archive → Distribute App；上架需要 Apple Developer 账号和 App Store Connect 资料。

**关于 `ios/App/CapApp-SPM/symlinks/`：**它已加入 `.gitignore`；Windows 上的目录联接不会被提交。Mac 上执行 `npm run app:sync` 会重新创建符号链接并生成正确的 `Package.swift`。

> 在 Windows 直接运行 `npx cap sync ios` 可能报 `EPERM: operation not permitted, symlink`（受 Windows 开发者模式/权限限制）。iOS 以 Mac 为准；不要在 Windows 上反复重试。

## 六、正式上架前还要做的事

1. **Release 签名**：当前 APK 只是 debug 签名。生成并离线备份自己的 keystore，不要提交到 Git；在 `android/app/build.gradle` 配置 release signing，再运行 `.\gradlew.bat bundleRelease` 生成 AAB。签名丢失后无法向已安装用户发布更新。
2. **真机测试清单**：Android 真机 + iPhone 真机至少各一台，覆盖：首次启动、离线启动、同意、自测、紧急提示、添加/完成/删除提醒、系统权限拒绝后的提示、导出分享、打印面板、`tel:120` 拨号、升级覆盖安装。
3. **商店资料**：隐私政策公开 URL、数据安全/隐私标签、应用截图、图标、年龄分级、客服联系方式。Google Play 与 App Store 都要求披露数据收集；本 App 默认不收集或上传健康数据，商店问卷应如实填写。
4. **健康类内容审核**：继续明确“科普、不诊断、不推荐补剂剂量/品牌”；上线前由医生/营养师逐条审核内容与结果文案。不得把结果包装为诊断或治疗承诺。
5. **版本号与更新**：每次上架递增 `versionCode` / `versionName`（Android）与 `CURRENT_PROJECT_VERSION` / `MARKETING_VERSION`（iOS）。
6. **如果要做账号/云同步/远程推送**：需要服务端、认证、加密、隐私合规与推送资质；当前原型不支持，不应在商店描述中暗示。

## 七、本次验证到什么程度

已在本机完成：

- Capacitor 9.2.0 + 8 个官方/社区原生插件安装、`npx cap sync` Android 成功；iOS 同步在 Windows 用目录联接兜底成功生成 SPM 清单。
- **Android Gradle 构建成功**（288 个任务，`BUILD SUCCESSFUL`）；APK 6.88 MB，`apksigner verify` 通过（v2 签名）。
- APK 内含 `assets/public/index.html`、`native-bridge.js`、全部 web JS、字体、图标；合并后的 Android 清单包含 `POST_NOTIFICATIONS`，不含 `SCHEDULE_EXACT_ALARM`，`allowBackup=false`。
- 网页端全部回归通过：**6 个套件 / 219 项**（原生桥在普通浏览器中为空操作）；另加原生打包静态检查 **14 项**，共 **233 项**。
- `preview/` 中保留了网页预览截图；App 图标源文件见 `resources/logo.svg`，生成后的图标在 `android/.../mipmap-*` 与 `ios/.../AppIcon.appiconset/`。

**还未完成（需要真机/模拟器）：**

- 没有 Android 真机或模拟器，也没有 Mac/iPhone，因此**没有实际安装 APK 并点击验证**系统拨号、系统分享面板、原生打印面板、通知弹出/点击、状态栏和启动画面的真机表现。
- 没有做 Android lint / Play/App Store 审核；`@capacitor/assets` 安装时报告 4 个 moderate npm audit 项（构建期依赖），正式发布前应检查。
- 未生成 release 签名包 / AAB / IPA，也未上架。

设备上的第一轮人工快速验证建议按以下顺序：安装 → 打开首页 → 进入自测 → 识别紧急提示 → 同意后记录一条饮食 → 添加下个月复查提醒并允许通知 → 导出摘要 TXT 看系统分享面板 → 打印摘要 → 点 `tel:120` 检查拨号界面（仅测试，不要真的随意拨打）→ 清除数据后确认通知被取消。
