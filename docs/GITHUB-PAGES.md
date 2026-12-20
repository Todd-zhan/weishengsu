# 上传到 GitHub 与 GitHub Pages 部署清单

这个项目已经适配 GitHub Pages 的**项目子路径**：例如 `https://你的用户名.github.io/vitamin-star/` 也能直接运行。

## 一、要上传哪些文件

### GitHub Pages 运行必需（含 `.nojekyll` 共 113 个文件）

```text
index.html
.nojekyll
assets/css/styles.css
assets/fonts/fonts.css
assets/fonts/README.md
assets/fonts/zcool/zcool-000.woff2 … zcool-092.woff2  （93 个字体子集）
assets/fonts/fredoka/fredoka-latin.woff2
assets/fonts/fredoka/fredoka-latin-ext.woff2
assets/img/hero.svg
assets/img/logo.svg
assets/js/data.js
assets/js/engine.js
assets/js/store.js
assets/js/ui.js
assets/js/native-bridge.js
assets/js/app-core.js
assets/js/pages-public.js
assets/js/pages-assessment.js
assets/js/pages-diet.js
assets/js/pages-records.js
assets/js/pages-admin.js
```

> 最小可运行版本就是 `index.html` + `assets/` 整个目录 + `.nojekyll`。  
> 无需把 `server.mjs` 放到 Pages 上运行：GitHub Pages 只提供静态托管，页面会自动切换为 hash 路由（如 `#/vitamins/d`）。

### 建议一起上传（仓库更完整）

```text
.gitignore
README.md
package.json
package-lock.json
server.mjs
start.bat
capacitor.config.json
native-src/bridge.js
resources/logo.svg
scripts/build-web.mjs
scripts/make-notification-icon.py
android/
ios/
docs/GITHUB-PAGES.md
docs/APP-BUILD.md
docs/CONTENT-SOURCES.md
docs/TEST-REPORT.md
tests/cdp-client.mjs
tests/engine.test.cjs
tests/e2e.mjs
tests/mobile.mjs
tests/file-mode.mjs
tests/security.mjs
tests/pages-sim.mjs
tests/native.test.cjs
tests/smoke.mjs
```

- `server.mjs` 和 `start.bat` 只用于本地清爽路径预览或本地开发，GitHub Pages 不使用它们。
- `tests/` 是自动化测试，不影响网站运行；仓库里保留它们便于以后回归。
- `android/`、`ios/`、`native-src/`、`resources/`、`scripts/` 用于 Capacitor 原生 App 构建，不影响 GitHub Pages；`artifacts/` 里的 APK 是本地构建产物，已被 `.gitignore` 排除，不想上传可不传。

### 可选：展示截图

`preview/` 里的 49 张 PNG（桌面与手机截图）可以一起上传，也可以不传，不影响网站。  
如果希望仓库轻一些，可以只上传其中两三张作为展示图，或在本地保留、仓库不提交。

## 二、不要上传到公开仓库的文件

`.gitignore` 已经排除了以下内容：

```text
preview/downloads/           # 测试下载的临时评估摘要/购物清单
tests/_last-*.log            # 测试运行日志
docs/_source-fat.pdf/.txt    # 下载的标准征求意见稿文本，仅本地核对用
docs/_source-water.pdf/.txt  # 同上；公开仓库引用链接即可
node_modules/ .env *.log 等依赖、密钥与杂物
www/                         # Capacitor App 的生成网页目录
artifacts/                   # 本地构建的 APK/AAB
android/app/build/ android/build/ android/.gradle/ android/local.properties
android/app/src/main/assets/public/ ios/App/App/public/  # cap sync 生成
ios/App/CapApp-SPM/symlinks/ # macOS 同步时生成的 SPM 符号链接
```

原因：标准原文可能涉及再分发版权，公开仓库保留来源链接与核对说明更稳妥；测试下载与日志属于临时产物。  
**健康数据不在任何要上传的文件里**：评估、饮食、日记等只存在访问者浏览器的 `localStorage`，原型没有后端数据库。

## 三、最简单上传步骤

1. 在 GitHub 新建一个空仓库，例如 `vitamin-star`（不要勾选自动生成 README，以免首次推送冲突）。
2. 如果仓库还是空的，在 PowerShell 中执行（把用户名替换成你的 GitHub 用户名）：

```powershell
cd D:\vitamin-star
git init
git add .
git commit -m "feat: 维他星维生素科普静态网站第一版"
git branch -M main
git remote add origin https://github.com/<你的用户名>/vitamin-star.git
git push -u origin main
```

3. 打开仓库的 **Settings → Pages**。
4. **Build and deployment → Source** 选择 **Deploy from a branch**；**Branch** 选 `main`，目录选 `/ (root)`，保存。
5. 等 1–3 分钟，访问：

```text
https://<你的用户名>.github.io/vitamin-star/
```

如果仓库名取为 `<你的用户名>.github.io`，访问地址就是 `https://<你的用户名>.github.io/`，同一套文件同样可用。

如果仓库已经像当前项目一样推送过，只需要日常更新：

```powershell
cd D:\vitamin-star
git add .
git commit -m "feat: 增加 Capacitor 原生 App"
git push
```

## 四、Pages 上的地址长什么样

GitHub Pages 是纯静态托管，不会像 `server.mjs` 那样注入 History 路由标记，所以站点自动使用 hash 路由：

| 页面 | GitHub Pages 地址 |
| --- | --- |
| 首页 | `/vitamin-star/` |
| 维生素图鉴 | `/vitamin-star/#/vitamins` |
| 维生素 D 详情 | `/vitamin-star/#/vitamins/d` |
| 风险自测 | `/vitamin-star/#/assessment` |
| 饮食探险 | `/vitamin-star/#/diet` |
| 检查与就医 | `/vitamin-star/#/checks` |
| 我的记录 | `/vitamin-star/#/history` |
| 管理后台（本地演示） | `/vitamin-star/#/admin` |

站内链接会自动生成这些 `#/...` 地址，直接点击即可；刷新页面也不会 404。  
**不要在 Pages 上手写 `/vitamin-star/vitamins/d` 这种没带 `#` 的地址**：静态托管没有 SPA 回退，会得到 404；本地 `node server.mjs` 才使用清爽路径。

## 五、Pages 上的数据与后台提醒

- 每个访问者的数据只保存在**其当前浏览器**的 `localStorage`，不会上传到 GitHub，也不会在不同设备/访问者之间共享。
- 不同网址（`http://127.0.0.1:4173`、`file://`、`https://…github.io`）的 `localStorage` 各自独立。
- `/admin` 仍然是本地演示后台：不登录、无真实权限控制、改动只影响当前浏览器；正式上线需接入后端数据库、登录、RBAC 与审计。
- 原型没有配置自定义域名也无需额外配置；如以后绑定自定义域名，只要仍以静态方式部署，hash 路由仍可使用。

## 六、如何确认部署成功

1. 打开首页，背景是奶油色、能看到小维插画和“营养小宇宙，一起探索吧！”；
2. 点「开始风险评估」，地址应变成 `…/vitamin-star/#/assessment`；
3. 点「维生素图鉴 → 维生素D」，应显示 13 行年龄组参考值；
4. 在浏览器 DevTools → Network 刷新：所有资源请求都在 `/vitamin-star/` 子路径下，没有 `/assets/...` 404；
5. 可选：本地运行 `node tests\pages-sim.mjs`，该测试正是模拟 `/vitamin-star/` 子路径静态托管。
