# 本地字体说明

本目录只包含页面实际使用的字体子集，运行时不会请求 Google Fonts 或其他 CDN。

| 字体 | 用途 | 上游 | 许可 |
| --- | --- | --- | --- |
| ZCOOL KuaiLe（站酷快乐体）Regular | 中文大标题、卡片标题、品牌字 | [Google Fonts · ZCOOL KuaiLe](https://fonts.google.com/specimen/ZCOOL+KuaiLe) | [SIL Open Font License 1.1](https://openfontlicense.org/) |
| Fredoka（主要 400–700）Latin / Latin-ext | 数字、英文代号、统计值 | [Google Fonts · Fredoka](https://fonts.google.com/specimen/Fredoka) | [SIL Open Font License 1.1](https://openfontlicense.org/) |

- `fonts.css`：由 Google Fonts CSS 本地化而来的 `@font-face` 声明（含 unicode-range 中文子集）。
- `zcool/zcool-*.woff2`：站酷快乐体中文子集（页面按需加载）。
- `fredoka/fredoka-latin*.woff2`：Fredoka 拉丁字符子集。
字体文件未作字形修改；仅按 Google Fonts 的子集切分保存。若需在其他项目复用，请遵循 SIL OFL 1.1 的署名与再分发要求。
