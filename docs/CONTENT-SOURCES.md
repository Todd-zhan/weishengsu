# 内容依据与核对说明

> 资料检索与页面内容更新：2026-12-20  
> 当前审核状态：**公开权威资料整理 · 待临床复核**  
> 说明：本站为科普原型，不是诊疗指南；上线前须由注册营养师/临床医生逐条复核，并以官方最新发布为准。

## 一、参考值（RNI / AI / UL）口径

页面中 11 种维生素 × 13 个年龄组（0–0.5 岁、0.5–1 岁、1–3 岁、4–6 岁、7–8 岁、9–11 岁、12–14 岁、15–17 岁、18–29 岁、30–49 岁、50–64 岁、65–74 岁、75 岁及以上）的膳食参考摄入量与可耐受最高摄入量，主要来源为：

1. **中国营养学会.《中国居民膳食营养素参考摄入量（2023版）》. 北京：人民卫生出版社，2023.**
2. **国家卫生健康委. WS/T 578.4《中国居民膳食营养素参考摄入量 第4部分：脂溶性维生素》（2025 年征求意见稿）**，表 1。  
   - 公开链接（卫生健康标准网，检索时可能受网络影响）：https://wsbz.nhc.gov.cn/wsbzw/upload/news/1758702698438.pdf
   - 调研底稿：`docs/_source-fat.pdf` 与提取文本 `docs/_source-fat.txt`。
3. **国家卫生健康委. WS/T 578.5《中国居民膳食营养素参考摄入量 第5部分：水溶性维生素》（2025 年征求意见稿）**，表 1。  
   - 公开转载（食品伙伴网）：https://news.foodmate.net/file/upload/202509/28/16-55-46-14-564860.pdf  
   - 调研底稿：`docs/_source-water.pdf` 与提取文本 `docs/_source-water.txt`。

### 核对方式

- 用 PDF 表格解析库读取两份 2025 年公开征求意见稿的表 1，将每个年龄组、性别的 EAR/RNI/AI/UL 逐项映射到 `assets/js/data.js` 的 `REF`。
- 成人关键数值另与公开官方/医院科普交叉核对：
  - 上海市卫生健康委员会：《正确认识“维生素A”》（2025-07-10）给出 2023 版成年男性 770 μg RAE/天、女性 660 μg RAE/天；https://wsjkw.sh.gov.cn/spwsyyy/20250710/75f564be4dd144659cc4ae1948da411f.html
  - 中国营养学会《中国居民膳食指南（2022）》及平衡膳食宝塔：http://dg.cnsoc.org/article/04/x8zaxCk7QQ2wXw9UnNXJ_A.html
- **标准状态提示**：WS/T 578.4/578.5 的 2025 年文本为修订征求意见稿；页面将其作为 2023 版 DRIs 表值的交叉核对依据，并不宣称其已替代正式发布标准。如果官方最终发布数值不同，以官方发布为准，并通过后台/代码更新。

### 成人（18–49 岁健康人群）主要数值速览

| 维生素 | 男 | 女 | 单位/天 | 类型 | 成人 UL/天 |
| --- | ---: | ---: | --- | --- | --- |
| 维生素 A | 770 | 660 | μg RAE | RNI | 3000 μg RAE |
| 维生素 D | 10 | 10 | μg（400 IU） | RNI | 50 μg（2000 IU）；65 岁及以上 RNI 15 μg（600 IU） |
| 维生素 E | 14 | 14 | mg α-TE | AI | 700 mg α-TE |
| 维生素 K | 80 | 80 | μg | AI | 未制定 |
| 维生素 B1 | 1.4 | 1.2 | mg | RNI | 未制定 |
| 维生素 B2 | 1.4 | 1.2 | mg | RNI | 未制定 |
| 维生素 B6 | 1.4 | 1.4 | mg | RNI | 60 mg（50 岁及以上 55 mg） |
| 维生素 B12 | 2.4 | 2.4 | μg | RNI | 未制定 |
| 维生素 C | 100 | 100 | mg | RNI | 2000 mg |
| 叶酸 | 400 | 400 | μg DFE | RNI | 1000 μg DFE（合成叶酸） |
| 烟酸 | 15 | 12 | mg NE | RNI | 35 mg NE |

**重要边界：**

- RNI（推荐摄入量）与 AI（适宜摄入量）是健康人群的膳食参考值，不是给个人的补剂处方。
- UL 是可耐受最高摄入量，不是“建议吃到这么多”；未制定 UL 不代表超大剂量安全。
- 烟酸 UL 主要针对补充剂来源的烟酸；烟酰胺有单独 UL（成人 310 mg/天，来自 2025 征求意见稿表 1），页面没有推荐使用高剂量烟酰胺。
- 孕期、哺乳期、婴幼儿和疾病状态不能直接套用成人表；页面以“由医生/营养师个体化评估”为原则，并在维生素详情和自测中反复提示。

## 二、症状、缺乏表现与过量信息

用于科普编写与交叉核对的权威资料（页面按维生素分别引用）：

| 主题 | 资料 |
| --- | --- |
| 维生素 A / 夜盲 / 干眼 / 过量 | WHO Vitamin A deficiency: https://www.who.int/data/nutrition/nlis/info/vitamin-a-deficiency ；NIH ODS Vitamin A and Carotenoids: https://ods.od.nih.gov/factsheets/VitaminA-Consumer/ |
| 维生素 D / 骨骼 / 佝偻病 / 高钙血症 | NIH ODS Vitamin D: https://ods.od.nih.gov/factsheets/VitaminD-Consumer/ ；NHS Vitamin D: https://www.nhs.uk/conditions/vitamins-and-minerals/vitamin-d/ |
| 维生素 E / 出血风险 | NIH ODS Vitamin E: https://ods.od.nih.gov/factsheets/VitaminE-Consumer/ |
| 维生素 K / 新生儿出血 / 华法林 | NIH ODS Vitamin K: https://ods.od.nih.gov/factsheets/VitaminK-Consumer/ |
| 维生素 B1 / 脚气病 / Wernicke 脑病 | NIH ODS Thiamin: https://ods.od.nih.gov/factsheets/Thiamin-Consumer/ |
| 维生素 B2 / 口角炎 / 舌炎 | NIH ODS Riboflavin: https://ods.od.nih.gov/factsheets/Riboflavin-Consumer/ |
| 维生素 B6 / 周围神经病变（缺乏与过量） | NIH ODS Vitamin B6: https://ods.od.nih.gov/factsheets/VitaminB6-Consumer/ ；MedlinePlus: https://medlineplus.gov/ency/article/002402.htm |
| 维生素 B12 / 巨幼细胞性贫血 / 神经症状 | NIH ODS Vitamin B12: https://ods.od.nih.gov/factsheets/VitaminB12-Consumer/ ；NHS: https://www.nhs.uk/conditions/vitamin-b12-or-folate-deficiency-anaemia/ |
| 叶酸 / 神经管缺陷 / 合成叶酸 UL / B12 掩盖 | NIH ODS Folate: https://ods.od.nih.gov/factsheets/Folate-Consumer/ ；NHS 同上 |
| 维生素 C / 坏血病 / 牙龈 / 草酸盐 | NIH ODS Vitamin C: https://ods.od.nih.gov/factsheets/VitaminC-Consumer/ ；NHS Scurvy: https://www.nhs.uk/conditions/scurvy/ |
| 烟酸 / 糙皮病 / 潮红 / 肝毒性 | NIH ODS Niacin: https://ods.od.nih.gov/factsheets/Niacin-Consumer/ |
| 膳食结构与食物类别目标 | 中国营养学会《中国居民膳食指南（2022）》：http://dg.cnsoc.org/article/04/x8zaxCk7QQ2wXw9UnNXJ_A.html |
| 儿童喂养与挑食 | 中国营养学会膳食指南相关儿童喂养资料、中国疾控中心营养与健康所公开科普；美国儿科学会/UNICEF 等“Responsible feeding”原则为通用喂养知识背景，本原型未直接复制其文字 |

**说明：**

- 许多症状（乏力、口腔溃疡、脱发、麻木等）不特异；页面在症状旁、自测结果与摘要中始终加入“其他可能原因”，避免把症状直接等同于维生素缺乏。
- 对于牙龈出血更常见于牙周问题、维生素 B12 缺乏可无贫血而表现神经症状、长期大剂量维生素 B6 可致周围神经病变、大剂量叶酸可掩盖 B12 缺乏、维生素 A 孕期过量致畸风险等重点，均做了明确突出。
- “检查介绍”强调不是体检套餐推荐，是否需要检查由医生决定；不提供自购检测或自行用药建议。

## 三、食物份量与饮食估算

- 食物数据库 35 种：谷薯 6、蔬菜 7、水果 7、蛋奶 4、鱼禽肉 6、豆类坚果 5。
- 每份估算值参考《中国食物成分表（标准版）》和 USDA FoodData Central 的常见值并进行教学化取整；具体到品种、产地、季节、烹调与份量都会有差异。
- 每份克数、“奶类当量”“大豆当量”“全谷物生重当量”等均为便于理解的粗略估算；页面在食物选择弹窗、饮食页、摘要与文章里均明确“示意性估算，不是检测结果”。
- 食物类别目标依据《中国居民膳食指南（2022）》的一般健康成人/家庭建议：蔬菜 300–500 g/天、水果 200–350 g/天、奶 300–500 mL/天、全谷物和杂豆 50–150 g/天、鸡蛋约 1 个/天、鱼虾每周 2 次或 300–500 g/周、大豆坚果 25–35 g/天。
- 4 岁以下不做维生素百分比粗估；一周记录少于 4 天时，只提示记录不足，不轻易判定食物类别缺乏。
- 一周餐单为一般健康家庭的教学示例，不是治疗性食谱；对过敏、婴幼儿、孕期/哺乳期、慢性病或长期用药者，页面在餐单下方和饮食页均有“替换与安全小贴士”，提醒先咨询专业人员。

## 四、参考值表复核清单

上线前负责复核的专业人员应重点检查：

1. `assets/js/data.js` 中 `REF` 的 11 个对象 × 13 个年龄组，是否与最终正式标准一致；
2. 每种维生素 AI 的起始组（`aiUntil`）是否正确，例如 1–3 岁及以上的铁、锌等不在本站范围；
3. 特殊人群（孕期、哺乳、婴幼儿、老年人）的文案是否保持“医生/营养师个体化评估”的表述；
4. 过量风险部分的单位换算（维生素 D：10 μg = 400 IU；50 μg = 2000 IU）与各年龄 UL；
5. 文章与维生素详情页的更新日期、来源链接和“审核状态”；
6. 所有自测结果是否持续避免“确诊式”用语与补剂剂量推荐；
7. 任何指南或标准更新后，先通过后台撤回旧文章，更新内容后再发布并写入更正说明。

## 五、免责声明要点

本站全部内容仅用于一般健康科普，不构成医疗诊断、治疗建议、处方或产品推荐；紧急情况请立即拨打 120 或前往急诊。完整文本见 `/disclaimer` 与 `/privacy`。
