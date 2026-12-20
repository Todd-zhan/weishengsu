# 维他星 · 测试报告

测试日期：2026-12-20（Asia/Shanghai）  
环境：Windows / Node.js v26.13.0 / Microsoft Edge（Headless，Chromium CDP；测试驱动脚本零第三方依赖）/ JDK 21 / Gradle 9.8.2 / Android SDK 37.0  
测试对象：`D:\vitamin-star` v1.0.0 静态原型 + Capacitor 9 原生 App

## 一、结果总览

| 测试套件 | 断言通过 | 失败 | 覆盖重点 |
| --- | ---: | ---: | --- |
| `tests/engine.test.cjs` | 24 | 0 | 数据完整性与 ID 引用、13 个年龄组参考值、UL 安全阈值、紧急/尽快/评估/低风险分流、后台规则隔离、饮食估算、周模式、日期 |
| `tests/e2e.mjs` | 133 | 0 | 桌面 1440×1000 真实 DOM 全流程：首页/图鉴/搜索、自测（同意、校验、评估结果、红色警报跳过、尽快就医）、饮食一天/一周/示例/购物、检查与摘要、日记/提醒/收藏/隐私、文章/反馈/政策、后台 CRUD 与撤回/纠错 |
| `tests/mobile.mjs` | 27 | 0 | 390×844 手机视口：底部 Dock、汉堡菜单、自测完成、结果、图鉴/详情、同意弹窗、食物选择、饮食一天/一周、检查、日记、小报、后台；验证 `clientWidth` 不被撑宽且无法横向滚动 |
| `tests/file-mode.mjs` | 12 | 0 | 直接 `file://` 离线打开 index.html：hash 路由、样式/图片/字体本地加载、自测、详情、收藏、嵌套 hash 与查询串 |
| `tests/security.mjs` | 7 | 0 | 恶意 HTML/事件处理器不执行、标题/正文/反馈按文本显示、`javascript:` 来源链接被替换、各主要页面仅请求本站（无第三方 HTTP 请求） |
| `tests/pages-sim.mjs` | 16 | 0 | GitHub Pages 项目子路径 `/vitamin-star/` 的纯静态托管模拟：相对 base、自动 hash 路由、刷新、资源不越出子路径、无 404 |
| `tests/native.test.cjs` | 14 | 0 | Capacitor 配置、8 个原生插件、esbuild 能力桥、APK 产物、Android 权限/备份、iOS 文件共享与 SPM 清单、原创图标/启动图的静态检查 |
| **合计** | **233** | **0** | 网页端 6 套件 219 项 + 原生打包静态 14 项；另做了各页面交互控件的无障碍名称自动检查：14 个页面/状态无未命名可见控件 |

> 浏览器测试结果均无 console error、未捕获异常或资源 404。日志摘要位于 `tests/_last-*.log`。

## 二、浏览器端已验证的关键安全行为

1. **未勾选同意不能开始**：`/assessment` 的「同意并开始」按钮在未勾选时 `disabled`。
2. **校验提示**：未填年龄/性别时停留在第 2 步并显示 `.form-error` 校验信息。
3. **建议评估**：选择乏力/手脚麻木/牙龈出血 + 蔬果少 + 全精白主食 + 很少日晒 + 32 岁女性，得到「建议评估」，显示维生素 B12、维生素 C、叶酸、维生素 D 四个方向，无“你缺某某维生素”、无补剂剂量。
4. **立即就医**：选择“胸痛/呼吸困难”紧急信号后，按钮变为「查看紧急处理建议」；下一步直接生成紧急结果，**跳过第 2–4 步**；结果标题为「请立即就医」，不显示任何维生素方向，包含 `tel:120` 链接、立即求助与不要等待的文案；评估记录里 `age=null`，未被误记为 0 岁；保存到本机历史。
5. **建议尽快就医**：70 岁男性、很少日晒、未选紧急信号但勾选“近 1–3 个月明显变瘦”，得到「建议尽快就医」并带 24 小时时间窗与加重即急诊提示，仍显示科普方向。
6. **撤回同意**：/history?tab=privacy → 撤回并删除 → 同意、评估、饮食、日记、提醒、收藏、反馈都被清除；admin 内容保留。
7. **删除全部**：错误确认词不会删除；输入“删除”确认后清空 localStorage 并恢复初始演示内容。

## 三、浏览器端已验证的功能行为

### 内容与图鉴

- 11 张图鉴卡片、4 种脂溶性筛选、搜索“叶酸”命中 1 条、无结果空状态。
- 维D详情含 25(OH)D 检查说明、2000 IU 过量提示、13 行年龄组参考值、更新时间与「内容依据与审核说明」。
- 维D收藏写入本机“我的记录 → 收藏”；离线模式同样可收藏。
- 营养小报 6 篇；正文小标题/列表/提醒框渲染；安全提示；审核状态与来源。

### 饮食

- 未同意用户点击「添加食物」先出现同意弹窗；勾选后继续打开食物选择器（E2E 同意后直接打开；Mobile 专门清除同意后验证）。
- 搜索“鸡蛋”精准命中；连续添加 2 份，弹窗计数与餐盘条目更新；关闭弹窗后 2 条记录；
- 已有记录时使用示例餐盘先确认，确认后替换为 8 样示例食物；
- 估算显示 11 种维生素覆盖 + 7 个食物类别检查；
- 切换一周模式显示 7 天条、上一周/下一周、周二加橙子；切回单日模式正常；
- 购物清单勾选写入独立偏好键，刷新后保持；下载 TXT 文件内容包含分组与条目；
- 后台新增/删除食物可即时反映到选择弹窗（用测试食物验证后已删除，最终演示库仍为 35 种）。

### 检查、记录与摘要

- 检查页涵盖血常规、铁蛋白、维B12、叶酸、25(OH)D、血清视黄醇；挂号建议含全科/内科、儿科、营养科等。
- 就诊摘要基于最近评估生成；问题清单 ≥ 5 项；勾选状态保存在本机。
- 导出摘要 TXT 含“维他星 · 就诊沟通摘要（非诊断）”、关注方向、免责声明，不含“你缺”或补剂剂量；实际下载文件已读取校验。
- 问题清单 TXT 可下载；打印摘要时创建独立打印副本，打印后清理；使用 mock `window.print` 验证调用。
- 历史评估 3 条（评估、紧急、尽快）正确显示；饮食 tab 显示记录；日记保存 25 分钟日晒与症状；提醒添加、.ics 下载（DTSTART 20261228T093000）、收藏、隐私导出 JSON（含评估、日记、同意记录）均通过。
- 关于/免责声明/隐私政策页面可加载，隐私政策包含本地存储、导出、删除、儿童/监护人、原型的 localStorage 未加密等说明。

### 管理后台

- 进入演示后台（sessionStorage 记住本次标签页已进入）；11 条维生素列表；编辑维D文案保存后前台立刻更新；
- 撤回维D → 列表减为 10 且直接访问详情显示“暂时撤回”；重新发布后恢复；
- 编辑文章标题 → 前台更新；发布更正说明 → 文章顶部显示更正框；撤回文章 → 列表减为 5；重新发布成功；
- 新建测试文章保存为草稿 → 不在前台出现；
- 新增测试食物 → 前台食物选择器可见；删除后数据库恢复；
- 编辑自测题目提示 → 新自测读取更新；停用题目 → 旧题不再出现，再启用恢复；
- 编辑、停用、重新启用科普规则均写入本机；反馈状态改为“处理中”并保存回复；
- 恢复初始演示内容后文章 6、维生素 11、食物 35 恢复，而健康记录与反馈保留；
- `/about#sources` 能自动滚动至来源区块。

## 四、移动端 390×844 验证

- 首页：底部 5 项 Dock 显示、桌面导航隐藏、页头 CTA 隐藏避免拥挤、无横向滚动。
- 汉堡菜单打开并可跳转 `/assessment`；同意→开始→勾选信号→填年龄 8/女→饮食线索/日晒→提交→结果，完整 4 步均在手机上完成，年龄 8 正确写入结果。
- 手机端维生素图鉴/维D详情/滚动到参考值表；无横向布局撑宽。
- 手机端未同意 → 添加食物 → 同意弹窗 → 食物搜索器 → 添加鸡蛋 → 单日估算 → 一周模式 → 餐单，无横向滚动。
- 手机端检查与就医、日晒与症状、小报、后台入口/概览/维生素列表；后台侧边导航改为横向滚动后页面的 `clientWidth` 恢复 390，不再被 740px 表格撑宽。
- 说明：最初版本的手机端后台页曾因 `.admin-nav` 不换行导致布局视口被撑到 571px；已通过 `.admin-sidebar/admin-nav { min-width:0; max-width:100%; overflow:hidden/auto }` 修复并回归。

## 五、离线 `file://` 验证

- 直接打开 `file:///D:/vitamin-star/index.html`：CSS、logo、本地 Fredoka 字体和 JS 正常加载，无 404/console error。
- 点击「开始自测」进入 `#/assessment`；可勾选同意并进入第 1 步。
- 手动设置 `#/vitamins/d` 打开详情，13 行参考值正常；点击收藏写入 `localStorage`。
- `#/about#sources` 嵌套 hash 与 `#/history?tab=privacy` 查询串均正常打开。
- 资源未使用任何外网 CDN 或远程字体。

## 六、安全与无障碍检查

- 安全测试：
  - 后台内容被写入 `<img onerror>`、`<script>`、`<svg onload>` 后，前台标题/正文与后台反馈卡片均按纯文本显示；`window.__xss` 未被赋值，无脚本/图片节点注入。
  - `javascript:` 来源链接被转成 `#`，不生成可执行 href。
  - 遍历首页/图鉴/详情/自测/饮食/检查/记录/文章/关于/隐私时，所有 HTTP(S) 请求均指向 `http://127.0.0.1:4173`，无第三方来源；唯一非 HTTP 是浏览器自身为日期输入生成的 `data:image/svg+xml` 资源。
- 无障碍名称脚本检查（14 个页面/状态）：所有可见 button/a[href]/input/select/textarea 均有 `aria-label`、`title`、可见文字、`placeholder` 或关联 label 之一。
- 代码层：全部后台字段/反馈/备注先 `esc()`；文章正文使用先转义后加粗的极简排版器；颜色值用十六进制白名单（`safeHex`）；来源 URL 用 `safeHref` 仅允许 http/https。
- 可访问性基础：语义化 `header/main/footer/nav`、跳至主内容链接、焦点可见样式、弹窗 `role=dialog` + `aria-modal` + ESC 关闭 + Tab 焦点循环 + 关闭后恢复焦点、`prefers-reduced-motion` 减少动画、打印专用样式。

## 七、未覆盖/需人工复核的事项

- 未对真实屏幕阅读器（NVDA/VoiceOver）做人工走查，也未运行 axe-core 等第三方全量 WCAG 审计。
- 未评估真实用户的理解度、阅读年龄适配或健康素养；上线前应做儿童/家长可用性测试。
- 未做真实临床内容审核；参考值已与公开标准文本交叉核对，但**必须由专业人员正式复核**。
- 未验证 iOS Safari、Firefox 的细微 CSS 差异；原型在 Microsoft Edge / Chromium 上完整测试。建议正式版跑 BrowserStack/真实设备矩阵。
- 浏览器打印对话框在本机 headless 环境用 mock `window.print` 验证调用和专用打印 DOM；未连接实体打印机。

## 七（补充）、GitHub Pages 子路径部署验证

使用一个零依赖 Node 静态服务器把项目挂载在 `/vitamin-star/`（模拟 `https://<user>.github.io/vitamin-star/`），不注入任何路由 meta 或 `<base>`：

- 页面自动检测为静态托管模式：`VS.HASH_MODE=true`、相对 base 为 `http://127.0.0.1:4187/vitamin-star/`，没有把资源错误解析到域名根 `/assets`。
- 子路径下 CSS、logo、字体正常；首页正常渲染；点击「开始风险评估」进入 `/vitamin-star/#/assessment`；可完成同意并进入自测第 1 步。
- 直接打开/刷新 `/vitamin-star/#/vitamins/d` 正常显示 13 行参考值，收藏保存到本机；`#/diet`、`#/checks`、`#/history`、`#/articles`、`#/about` 均正常渲染；`#/about#sources` 可滚动到来源。
- 期间所有请求均带 `/vitamin-star/` 前缀，无越界资源请求、无 404、无 console error。截图：`preview/81-github-pages-subpath.png`。
- 本地服务器模式（`server.mjs` 注入 `vita-routing=history` 与 `<base href="/">`）的桌面/移动端/离线测试在改动后仍全部通过。

## 七（补充二）、Capacitor 原生 App 构建验证

**自动化静态检查（14 项，`tests/native.test.cjs` 全过）**

- 配置：appId `com.toddzhan.weishengsu`、名称「维他星」、webDir `www`；Capacitor 核心/Android/iOS 锁定 9.2.0。
- 能力桥：esbuild 产物存在并接入 `index.html`；暴露 `saveAndShare`、`scheduleReminder`、`onReminderToggled`、`syncReminders`、`printSummary`、`printCurrentPage`、`ready`；注册 `localNotificationActionPerformed` 跳转事件。
- 权限：通知使用 `isExactNotification:false`，Android 清单 `tools:node="remove"` 移除 `SCHEDULE_EXACT_ALARM`；`allowBackup=false`；`POST_NOTIFICATIONS` 来自插件清单合并；通知小图标存在 5 个密度。
- 原生工程：Android `minSdk 26 / compileSdk 37 / targetSdk 37`；iOS `Package.swift` 含 8 个插件（含 Capgo 打印）；Info.plist 配置文件共享、显示名与加密声明；原创图标和启动图存在。
- 构建清洁度：`www/` 不含 docs/tests/preview/标准底稿；`.gitignore` 排除 `www/`、原生构建目录、`node_modules`、`artifacts` 与 iOS symlinks。

**Android 构建（真实执行）**

- `gradlew.bat assembleDebug` 成功（首次 4m02s，288 个任务；增量 21s），产物 `artifacts/vitamin-star-1.0.0-debug.apk`，6.88 MB。
- `apksigner verify --print-certs`：`Verifies`；APK Signature Scheme v2 = true（debug 证书，不能上架）。
- APK badging：package `com.toddzhan.weishengsu`、application-label `维他星`、targetSdk 37；权限为 INTERNET、RECEIVE_BOOT_COMPLETED、WAKE_LOCK、POST_NOTIFICATIONS 及 AndroidX 动态接收器权限；无 SCHEDULE_EXACT_ALARM。
- APK 内部确认含 `assets/public/index.html`、`assets/js/native-bridge.js`、`app-core.js`、字体子集、logo、5 个通知图标密度。
- 构建环境异常记录：JDK 17 不满足 Capacitor 9（需要 JDK 21）；首次 Gradle 下载因 Java 不信任代理根证书报 `PKIX path building failed`，用 `-Djavax.net.ssl.trustStoreType=WINDOWS-ROOT -Djavax.net.ssl.trustStore=NONE` 后成功。

**iOS 工程**

- 在 Windows 上 `npx cap add ios` 与 `npx cap sync ios` 已生成 `ios/App/`、`ios/App/CapApp-SPM/Package.swift`（8 个插件），图标、启动画面、Info.plist 已配置；Capacitor 9 模板为 iOS 16.0+、Xcode 27+。
- 未在 Mac 上编译/签名/运行；Windows 的目录联接不提交，Mac 首次构建需 `npm ci && npm run app:sync`。

**尚未覆盖**

- 本机没有 Android 真机/模拟器与 Mac/iPhone，**没有实际安装运行 APK**；原生分享面板、打印面板、本地通知显示与点击、`tel:120` 拨号、状态栏/启动画面均需真机人工验收。
- 未做 Android lint、release 签名、AAB/IPA、商店审核；网页版 233 项测试不等于原生插件运行时测试。

## 八、复现命令

```powershell
cd D:\vitamin-star
node server.mjs                      # 终端 1，保持运行
node tests\engine.test.cjs           # 终端 2
node tests\e2e.mjs
node tests\mobile.mjs
node tests\file-mode.mjs
node tests\security.mjs
node tests\pages-sim.mjs
node tests\native.test.cjs
```

每个浏览器测试使用独立的临时 Edge profile，不读取或修改正常桌面浏览器中的用户数据。
