/* 维他星 · 初始内容数据（原型版）
 * 参考值按《中国居民膳食营养素参考摄入量（2023版）》整理，并与 2025 年公开的
 * WS/T 578.4 / 578.5 修订征求意见稿表 1 交叉核对。上线前应由注册营养师/临床医生复核。
 * 所有内容可在“本地演示后台”中修改；修改只保存在当前浏览器，不会上传。
 */
(function (root) {
  'use strict';

  const META = {
    name: '维他星',
    sub: '小小营养探险队',
    version: '1.0.0',
    updatedAt: '2026-12-20',
    reviewStatus: '公开权威资料整理 · 待临床复核',
    emergencyNumber: '120',
    safetyLine: '内容仅供科普，不能替代专业诊疗。',
    reviewBasis: '中国营养学会 DRIs（2023）、中国居民膳食指南（2022）、国家卫生健康委 WS/T 578、WHO、NIH ODS、NHS 等公开资料。',
  };

  const SOURCES = {
    dri: {
      label: '中国营养学会.《中国居民膳食营养素参考摄入量（2023版）》. 人民卫生出版社, 2023.',
      url: 'https://www.cnsoc.org/',
    },
    guide: {
      label: '中国营养学会.《中国居民膳食指南（2022）》及平衡膳食宝塔.',
      url: 'http://dg.cnsoc.org/article/04/x8zaxCk7QQ2wXw9UnNXJ_A.html',
    },
    wsFat: {
      label: '国家卫生健康委. WS/T 578.4《中国居民膳食营养素参考摄入量 第4部分：脂溶性维生素》（2025征求意见稿）.',
      url: 'https://wsbz.nhc.gov.cn/wsbzw/upload/news/1758702698438.pdf',
    },
    wsWater: {
      label: '国家卫生健康委. WS/T 578.5《中国居民膳食营养素参考摄入量 第5部分：水溶性维生素》（2025征求意见稿，公开转载）.',
      url: 'https://news.foodmate.net/file/upload/202509/28/16-55-46-14-564860.pdf',
    },
    whoA: {
      label: 'WHO. Vitamin A deficiency（营养景观信息系统）.',
      url: 'https://www.who.int/data/nutrition/nlis/info/vitamin-a-deficiency',
    },
    nihA: { label: 'NIH ODS. Vitamin A and Carotenoids — Consumer Fact Sheet.', url: 'https://ods.od.nih.gov/factsheets/VitaminA-Consumer/' },
    nihD: { label: 'NIH ODS. Vitamin D — Consumer Fact Sheet.', url: 'https://ods.od.nih.gov/factsheets/VitaminD-Consumer/' },
    nhsD: { label: 'NHS. Vitamin D — Vitamins and minerals.', url: 'https://www.nhs.uk/conditions/vitamins-and-minerals/vitamin-d/' },
    nihE: { label: 'NIH ODS. Vitamin E — Consumer Fact Sheet.', url: 'https://ods.od.nih.gov/factsheets/VitaminE-Consumer/' },
    nihK: { label: 'NIH ODS. Vitamin K — Consumer Fact Sheet.', url: 'https://ods.od.nih.gov/factsheets/VitaminK-Consumer/' },
    nihB1: { label: 'NIH ODS. Thiamin — Consumer Fact Sheet.', url: 'https://ods.od.nih.gov/factsheets/Thiamin-Consumer/' },
    nihB2: { label: 'NIH ODS. Riboflavin — Consumer Fact Sheet.', url: 'https://ods.od.nih.gov/factsheets/Riboflavin-Consumer/' },
    nihB6: { label: 'NIH ODS. Vitamin B6 — Consumer Fact Sheet.', url: 'https://ods.od.nih.gov/factsheets/VitaminB6-Consumer/' },
    nihB12: { label: 'NIH ODS. Vitamin B12 — Consumer Fact Sheet.', url: 'https://ods.od.nih.gov/factsheets/VitaminB12-Consumer/' },
    nhsB12: { label: 'NHS. Vitamin B12 or folate deficiency anaemia.', url: 'https://www.nhs.uk/conditions/vitamin-b12-or-folate-deficiency-anaemia/' },
    nihFolate: { label: 'NIH ODS. Folate — Consumer Fact Sheet.', url: 'https://ods.od.nih.gov/factsheets/Folate-Consumer/' },
    nihNiacin: { label: 'NIH ODS. Niacin — Consumer Fact Sheet.', url: 'https://ods.od.nih.gov/factsheets/Niacin-Consumer/' },
    nihC: { label: 'NIH ODS. Vitamin C — Consumer Fact Sheet.', url: 'https://ods.od.nih.gov/factsheets/VitaminC-Consumer/' },
    nhsScurvy: { label: 'NHS. Scurvy.', url: 'https://www.nhs.uk/conditions/scurvy/' },
    cdc: { label: '中国疾病预防控制中心营养与健康所. 居民膳食与营养相关科普资料.', url: 'https://www.chinacdc.cn/' },
    usda: { label: 'USDA FoodData Central（食物成分数据库）.', url: 'https://fdc.nal.usda.gov/' },
  };

  // 13 个年龄/生理分组。数值用于参考表格与饮食粗略估算；孕期、哺乳期只做文字提醒，不在此表直接计算。
  const REF_GROUPS = [
    { id: 'g0', label: '0–0.5 岁', min: 0, max: 0 },
    { id: 'g1', label: '0.5–1 岁', min: 0, max: 0 },
    { id: 'g2', label: '1–3 岁', min: 1, max: 3 },
    { id: 'g3', label: '4–6 岁', min: 4, max: 6 },
    { id: 'g4', label: '7–8 岁', min: 7, max: 8 },
    { id: 'g5', label: '9–11 岁', min: 9, max: 11 },
    { id: 'g6', label: '12–14 岁', min: 12, max: 14 },
    { id: 'g7', label: '15–17 岁', min: 15, max: 17 },
    { id: 'g8', label: '18–29 岁', min: 18, max: 29 },
    { id: 'g9', label: '30–49 岁', min: 30, max: 49 },
    { id: 'g10', label: '50–64 岁', min: 50, max: 64 },
    { id: 'g11', label: '65–74 岁', min: 65, max: 74 },
    { id: 'g12', label: '75 岁及以上', min: 75, max: 150 },
  ];

  // 索引与 REF_GROUPS 一一对应。aiUntil 表示前多少组为 AI（适宜摄入量），其余为 RNI。
  const REF = {
    a: {
      unit: 'μg RAE', ulUnit: 'μg RAE', aiUntil: 2,
      male: [300, 350, 340, 390, 430, 560, 780, 810, 770, 770, 750, 730, 710],
      female: [300, 350, 330, 380, 390, 540, 730, 670, 660, 660, 660, 640, 600],
      ul: [600, 600, 700, 1000, 1300, 1800, 2400, 2800, 3000, 3000, 3000, 3000, 3000],
    },
    d: {
      unit: 'μg', ulUnit: 'μg', aiUntil: 0,
      male: [10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 15, 15],
      female: [10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 15, 15],
      ul: [20, 20, 20, 30, 45, 45, 50, 50, 50, 50, 50, 50, 50],
    },
    e: {
      unit: 'mg α-TE', ulUnit: 'mg α-TE', aiUntil: 13,
      male: [3, 4, 6, 7, 9, 11, 13, 14, 14, 14, 14, 14, 14],
      female: [3, 4, 6, 7, 9, 11, 13, 14, 14, 14, 14, 14, 14],
      ul: [null, null, 150, 200, 300, 400, 500, 600, 700, 700, 700, 700, 700],
    },
    k: {
      unit: 'μg', ulUnit: '—', aiUntil: 13,
      male: [2, 10, 30, 40, 50, 60, 70, 75, 80, 80, 80, 80, 80],
      female: [2, 10, 30, 40, 50, 60, 70, 75, 80, 80, 80, 80, 80],
      ul: [null, null, null, null, null, null, null, null, null, null, null, null, null],
    },
    b1: {
      unit: 'mg', ulUnit: '—', aiUntil: 2,
      male: [0.1, 0.3, 0.6, 0.9, 1.0, 1.1, 1.4, 1.6, 1.4, 1.4, 1.4, 1.4, 1.4],
      female: [0.1, 0.3, 0.6, 0.9, 0.9, 1.0, 1.2, 1.3, 1.2, 1.2, 1.2, 1.2, 1.2],
      ul: [null, null, null, null, null, null, null, null, null, null, null, null, null],
    },
    b2: {
      unit: 'mg', ulUnit: '—', aiUntil: 2,
      male: [0.4, 0.6, 0.7, 0.9, 1.0, 1.1, 1.4, 1.6, 1.4, 1.4, 1.4, 1.4, 1.4],
      female: [0.4, 0.6, 0.6, 0.8, 0.9, 1.0, 1.2, 1.2, 1.2, 1.2, 1.2, 1.2, 1.2],
      ul: [null, null, null, null, null, null, null, null, null, null, null, null, null],
    },
    b6: {
      unit: 'mg', ulUnit: 'mg', aiUntil: 2,
      male: [0.1, 0.3, 0.6, 0.7, 0.8, 1.0, 1.3, 1.4, 1.4, 1.4, 1.6, 1.6, 1.6],
      female: [0.1, 0.3, 0.6, 0.7, 0.8, 1.0, 1.3, 1.4, 1.4, 1.4, 1.6, 1.6, 1.6],
      ul: [null, null, 20, 25, 32, 40, 50, 55, 60, 60, 55, 55, 55],
    },
    b12: {
      unit: 'μg', ulUnit: '—', aiUntil: 2,
      male: [0.3, 0.6, 1.0, 1.2, 1.4, 1.8, 2.0, 2.5, 2.4, 2.4, 2.4, 2.4, 2.4],
      female: [0.3, 0.6, 1.0, 1.2, 1.4, 1.8, 2.0, 2.5, 2.4, 2.4, 2.4, 2.4, 2.4],
      ul: [null, null, null, null, null, null, null, null, null, null, null, null, null],
    },
    c: {
      unit: 'mg', ulUnit: 'mg', aiUntil: 2,
      male: [40, 40, 40, 50, 60, 75, 95, 100, 100, 100, 100, 100, 100],
      female: [40, 40, 40, 50, 60, 75, 95, 100, 100, 100, 100, 100, 100],
      ul: [null, null, 400, 600, 800, 1100, 1600, 1800, 2000, 2000, 2000, 2000, 2000],
    },
    folate: {
      unit: 'μg DFE', ulUnit: 'μg DFE', aiUntil: 2,
      male: [65, 100, 160, 190, 240, 290, 370, 400, 400, 400, 400, 400, 400],
      female: [65, 100, 160, 190, 240, 290, 370, 400, 400, 400, 400, 400, 400],
      ul: [null, null, 300, 400, 500, 650, 800, 900, 1000, 1000, 1000, 1000, 1000],
    },
    niacin: {
      unit: 'mg NE', ulUnit: 'mg NE', aiUntil: 2,
      male: [1, 2, 6, 7, 9, 10, 13, 15, 15, 15, 15, 15, 15],
      female: [1, 2, 5, 6, 8, 10, 12, 12, 12, 12, 12, 12, 12],
      ul: [null, null, 11, 15, 19, 23, 30, 33, 35, 35, 35, 35, 35],
    },
  };

  const VITAMINS = [];

  VITAMINS.push({
    id: 'a', code: 'A', name: '维生素 A', alias: '视黄醇 · β-胡萝卜素', category: 'fat', groupLabel: '脂溶性维生素',
    color: '#FF8B5C', soft: '#FFF0E5', emoji: '🥕', tagline: '暗光里的“小夜灯”',
    functions: [
      '参与视网膜中视紫红质的形成，帮助维持暗光下的视觉。',
      '维持皮肤、呼吸道和消化道等上皮组织的正常生长与修复。',
      '支持免疫功能，参与儿童生长发育。',
    ],
    signs: [
      { label: '暗适应变慢、夜间视物困难', desc: '从亮处进入暗处需要更久才能看清；夜盲是维A缺乏的典型表现之一，但近视、视网膜疾病等也会引起类似感受。' },
      { label: '眼睛干涩、结膜干燥', desc: '严重缺乏可发展为干眼症甚至角膜损伤；日常眼干更常见于干眼症、长时间看屏幕等其他原因。' },
      { label: '反复感染、生长受影响', desc: '多见于严重缺乏或合并其他营养问题的人群，不能凭一次感冒或生长慢就判断缺维A。' },
    ],
    highRisk: [
      '长期很少吃深色蔬菜、橙黄色蔬果和动物性食物',
      '慢性腹泻、乳糜泻、胰腺或肝胆疾病等影响脂肪吸收',
      '长期大量饮酒',
      '孕期、备孕期或哺乳期：需要量会变化，且高剂量预成型维A可能影响胎儿发育',
    ],
    foods: [
      { name: '胡萝卜、南瓜', emoji: '🥕', tip: '富含β-胡萝卜素；熟吃并与少量油脂同吃更利于吸收。' },
      { name: '菠菜、西兰花等深色蔬菜', emoji: '🥬', tip: '每天让深色蔬菜占蔬菜总量的一半左右。' },
      { name: '动物肝脏', emoji: '🍖', tip: '维A密度很高，偶尔小份即可；孕期不要为了“补眼”频繁大量吃。' },
      { name: '鸡蛋、全脂奶', emoji: '🥚', tip: '提供视黄醇，但单靠它们通常不是维A的主要来源。' },
    ],
    excess: {
      level: 'high', title: '脂溶性：补得太多会在体内蓄积',
      points: [
        '长期大剂量摄入“预成型维A”（视黄醇、视黄醇酯）可引起头痛、恶心、视力模糊、皮肤干燥、肝损伤，严重时可危及生命。',
        '成人可耐受最高摄入量（UL）为 3000 μg RAE/天，包括食物、饮品和补充剂的总和；孕期大剂量预成型维A可能增加胎儿发育异常风险。',
        '植物性β-胡萝卜素转化为维A受身体调节，通常不是过量风险重点；但也不建议自行大剂量服用β-胡萝卜素补充剂。',
      ],
      note: '动物肝脏不是“护眼零食”，别天天大量吃；也不要自行叠加多种含维A的补剂。',
    },
    checks: [
      { name: '血清视黄醇', desc: '只在医生怀疑缺乏或脂肪吸收不良时考虑，不作为所有人的常规筛查；结果需结合炎症、肝脏疾病等解读。' },
      { name: '饮食与病史评估', desc: '医生会一起看夜盲、眼干、膳食摄入、肝胆胃肠疾病和补充剂使用情况。' },
    ],
    special: '孕期、哺乳期及备孕女性不要自行服用维A或含维A的复合补剂，先让产科医生或营养师评估。',
    note: '深色蔬菜里的β-胡萝卜素可以在体内按需转化为维A，不是“吃肝越多越好”。',
    updatedAt: '2026-12-20',
    sources: ['dri', 'wsFat', 'guide', 'whoA', 'nihA'],
  });

  VITAMINS.push({
    id: 'd', code: 'D', name: '维生素 D', alias: '胆钙化醇（D3）· 麦角钙化醇（D2）', category: 'fat', groupLabel: '脂溶性维生素',
    color: '#F2B84B', soft: '#FFF6DA', emoji: '☀️', tagline: '钙的好搭档，阳光小助手',
    functions: [
      '促进肠道对钙、磷的吸收，维持血钙稳定。',
      '支持骨骼正常矿化和生长，帮助预防儿童佝偻病及成人骨软化症。',
      '参与肌肉功能与免疫调节。',
    ],
    signs: [
      { label: '骨痛、肌肉无力、走路易累', desc: '儿童和成人严重缺乏时可能出现；这些表现不特异，也可能来自生长痛、运动损伤、神经肌肉疾病等。' },
      { label: '婴幼儿佝偻病体征', desc: '如颅骨软化、囟门闭合延迟、方颅、肋串珠、O型腿或X型腿、运动发育延迟；发现这些表现应尽快看儿科医生。' },
      { label: '“爱出汗、容易感冒”不能用来判断', desc: '这些说法缺乏特异性。是否缺维D要看膳食、日晒、病史，必要时由医生安排 25(OH)D 检测。' },
    ],
    highRisk: [
      '日晒很少：长期室内活动、户外时间短，或衣物遮盖大部分皮肤',
      '纯母乳喂养婴儿未按儿科医生建议补充维D（母乳中维D含量低）；早产儿、低出生体重儿风险更高',
      '老年人、肥胖者、皮肤较深人群',
      '慢性肝肾疾病、胃肠吸收不良，或长期使用某些抗癫痫药、糖皮质激素等',
    ],
    foods: [
      { name: '三文鱼、沙丁鱼等高脂鱼', emoji: '🐟', tip: '天然食物中维D较好的来源；每周可安排 2 次鱼。' },
      { name: '蛋黄', emoji: '🥚', tip: '含少量维D；每天 1 个鸡蛋是方便的选择，不要丢弃蛋黄。' },
      { name: '强化奶或部分强化食品', emoji: '🥛', tip: '是否强化、强化多少要看营养标签，不同产品差异大。' },
      { name: '适度日晒', emoji: '☀️', tip: '皮肤接受紫外线B照射可合成维D；但防晒、季节、纬度、肤色和年龄都会影响合成，不能把“多晒”当作越多越好。' },
    ],
    excess: {
      level: 'high', title: '脂溶性：过量可致高钙血症',
      points: [
        '长期大剂量补充维D可导致恶心、呕吐、口渴、便秘、乏力、意识混乱、肾脏损害和高钙血症。',
        '18 岁以上成人 UL 为 50 μg/天（2000 IU/天）；儿童 UL 按年龄更低，例如 4–6 岁为 30 μg/天、7–8 岁为 45 μg/天。',
        '天然食物通常不会导致维D过量，风险主要来自高剂量补充剂或误服；不要把“晒太阳”与“吃补剂”混为一谈。',
      ],
      note: '维D不是“越多越补”。不要因为今天没晒太阳就自行加量，也不要同时吃多种含维D的补剂。',
    },
    checks: [
      { name: '25-羟维生素D [25(OH)D]', desc: '评估维D营养状况的常用指标；是否需要检测、用哪种阈值、何时复查，由医生结合症状、疾病和用药决定。' },
      { name: '血钙、肾功能等', desc: '当怀疑过量或出现高钙相关症状时，医生可能同时检查；不要自行根据一次结果调整补剂剂量。' },
    ],
    special: '婴幼儿、孕妇、老年人补充维D的剂量应由医生或营养师按年龄、体重、日晒和检测结果决定；不要自行给婴儿加量。',
    note: '普通健康成人每天参考摄入量为 10 μg（400 IU）；65 岁及以上为 15 μg（600 IU）。这是膳食参考值，不是给所有人的补剂处方。',
    updatedAt: '2026-12-20',
    sources: ['dri', 'wsFat', 'nihD', 'nhsD'],
  });

  VITAMINS.push({
    id: 'e', code: 'E', name: '维生素 E', alias: 'α-生育酚', category: 'fat', groupLabel: '脂溶性维生素',
    color: '#B79CEB', soft: '#F4EFFF', emoji: '🌻', tagline: '保护细胞膜的抗氧化小卫士',
    functions: [
      '作为抗氧化剂，保护细胞膜中的多不饱和脂肪酸免受氧化损伤。',
      '参与免疫功能调节。',
      '与维生素K等共同参与维持细胞正常功能。',
    ],
    signs: [
      { label: '周围神经麻木、刺痛', desc: '严重缺乏时可出现周围神经病变、肌肉无力、平衡变差等；通常见于长期脂肪吸收不良或特殊遗传病，不是常见原因。' },
      { label: '容易瘀伤、出血倾向', desc: '高剂量维E反而可能增加出血风险；出现不明原因出血应及时就医。' },
      { label: '皮肤干燥、脱发等非特异表现', desc: '这些症状有很多其他原因，不能凭它们判断维E缺乏。' },
    ],
    highRisk: [
      '囊性纤维化、胆汁淤积性肝病、短肠综合征等脂肪吸收不良疾病',
      '早产儿或极低出生体重儿（需儿科医生管理）',
      '长期自行服用高剂量维E补充剂的人（这不是“缺乏”，而是过量风险）',
    ],
    foods: [
      { name: '葵花籽油、玉米油等植物油', emoji: '🌻', tip: '是维E最丰富的来源之一；日常烹调油 25–30 g/天即可，不必额外喝油。' },
      { name: '杏仁、葵花籽、榛子', emoji: '🌰', tip: '一小把坚果即可提供较多维E；大豆及坚果类每天约 25–35 g。' },
      { name: '菠菜、西兰花等深色蔬菜', emoji: '🥬', tip: '同时提供叶酸、维K和膳食纤维。' },
      { name: '蛋黄、牛油果', emoji: '🥑', tip: '脂肪含量较高，适量即可。' },
    ],
    excess: {
      level: 'high', title: '脂溶性：高剂量补充的风险很明确',
      points: [
        '成人 UL 为 700 mg α-TE/天；儿童和青少年的 UL 随年龄降低，例如 4–6 岁 200 mg/天、7–8 岁 300 mg/天。',
        '长期大剂量补充可增加出血风险，尤其与华法林、抗血小板药同用时；也可能引起恶心、腹泻、乏力等。',
        '从天然食物获得维E通常不会过量，风险主要来自高剂量补充剂。',
      ],
      note: '不要为了“抗氧化、养颜”长期大剂量吃维E。正在用抗凝或抗血小板药物的人，先问医生或药师。',
    },
    checks: [
      { name: '血浆α-生育酚', desc: '不是常规体检项目；仅在医生怀疑吸收不良或特殊疾病时考虑，并需结合血脂水平解读。' },
    ],
    special: '服用华法林、抗血小板药或有出血倾向者，不要自行补充高剂量维E；手术前也应告诉医生你正在用的所有补充剂。',
    note: '日常均衡吃植物油、坚果和深色蔬菜，通常就能满足需要，不需要额外追求高剂量。',
    updatedAt: '2026-12-20',
    sources: ['dri', 'wsFat', 'nihE'],
  });

  VITAMINS.push({
    id: 'k', code: 'K', name: '维生素 K', alias: '叶绿醌（K1）· 甲萘醌类（K2）', category: 'fat', groupLabel: '脂溶性维生素',
    color: '#65B98A', soft: '#EBF8EF', emoji: '🥬', tagline: '凝血与骨骼的“隐形小帮手”',
    functions: [
      '参与肝脏合成多种凝血因子，帮助正常凝血。',
      '参与骨钙素等蛋白质的活化，支持骨骼健康。',
      'K2 也参与部分血管和骨骼相关蛋白的羧化，但日常需要量以 K1 为主。',
    ],
    signs: [
      { label: '容易瘀青、出血时间延长', desc: '严重缺乏时可出现皮肤瘀斑、鼻出血、牙龈出血等；这些也可能来自血小板、凝血因子或药物问题。' },
      { label: '新生儿出血风险', desc: '新生儿维K储备低，严重缺乏可发生颅内出血等危及生命的情况；出生后应遵医嘱接受维K预防。' },
      { label: '骨密度下降', desc: '长期缺乏可能影响骨骼，但不能凭骨密度一项判断维K缺乏。' },
    ],
    highRisk: [
      '新生儿（出生后需按医疗常规接受维K预防，不能靠自行喂药替代）',
      '胆汁淤积性肝病、囊性纤维化、慢性脂肪吸收不良者',
      '长期使用华法林等维生素K拮抗剂的人（需要稳定摄入并监测，不能自行增减）',
      '长期使用广谱抗生素、严重营养不良者（需医生评估）',
    ],
    foods: [
      { name: '菠菜、羽衣甘蓝、西兰花', emoji: '🥬', tip: '深绿色叶菜是维K1最丰富的来源；每天吃够蔬菜，深色占一半。' },
      { name: '大豆油、菜籽油、橄榄油', emoji: '🫒', tip: '烹调油也含维K；正常烹调用量即可。' },
      { name: '纳豆等发酵豆制品', emoji: '🫘', tip: '纳豆维K2含量较高；服用华法林者不要突然大量增加。' },
      { name: '少量肉、蛋、奶', emoji: '🥚', tip: '可提供部分维K2，但日常仍以绿叶蔬菜为主。' },
    ],
    excess: {
      level: 'moderate', title: '未制定 UL，不等于大剂量安全',
      points: [
        '天然食物来源的叶绿醌通常没有明显毒性，目前未制定健康人群的 UL。',
        '人工合成的维K（如甲萘醌）大剂量可引起溶血，尤其新生儿和葡萄糖-6-磷酸脱氢酶（G6PD）缺乏者风险更高，不应用于自行补充。',
        '高剂量维K会降低华法林的抗凝效果；服用华法林者应保持富含维K食物的摄入稳定，并在医生指导下监测 INR。',
      ],
      note: '出现不明原因出血不要自行吃维K“止血”，应尽快就医；牙龈出血更常见于牙周问题，也需要看牙医。',
    },
    checks: [
      { name: '凝血酶原时间（PT）/ INR', desc: '反映维K依赖凝血因子的功能，但不能单独诊断“缺维K”；医生会结合肝功能、用药和饮食判断。' },
      { name: '维生素K血浓度', desc: '主要用于科研或特殊情况，不是常规体检项目。' },
    ],
    special: '新生儿维K预防、华法林患者的饮食管理都必须由医生指导；不要给婴儿自行喂维K，也不要自行停用或调整华法林。',
    note: '“牙龈出血就是缺维K”是常见误解；牙周问题和刷牙方式更常见，严重或止不住的出血要立即就医。',
    updatedAt: '2026-12-20',
    sources: ['dri', 'wsFat', 'nihK'],
  });

  VITAMINS.push({
    id: 'b1', code: 'B1', name: '维生素 B1', alias: '硫胺素', category: 'water', groupLabel: '水溶性维生素 · B族',
    color: '#F4BE4F', soft: '#FFF6DC', emoji: '🌾', tagline: '把食物变成能量的小火花',
    functions: [
      '作为焦磷酸硫胺素等辅酶，参与碳水化合物和能量代谢。',
      '维持神经组织正常功能。',
      '参与心肌能量代谢，对心脏功能也很重要。',
    ],
    signs: [
      { label: '容易疲劳、没胃口、烦躁', desc: '早期表现不特异，睡眠不足、贫血、情绪问题等都可能引起。' },
      { label: '手脚麻木、刺痛、无力', desc: '严重缺乏可导致周围神经病变（干性脚气病）；糖尿病、神经受压等也是常见原因。' },
      { label: '心慌、气促、下肢水肿', desc: '严重缺乏可引起心血管症状（湿性脚气病），需要及时就医；长期大量饮酒者出现意识混乱、步态不稳、眼球运动异常时应急诊。' },
    ],
    highRisk: [
      '长期大量饮酒，尤其进食很少的人',
      '以精白米面为主食，很少吃全谷物、杂豆和瘦肉',
      '胃肠手术、慢性腹泻、长期呕吐或吸收不良',
      '严重营养不良后刚开始恢复进食者（再喂养风险，需医生管理）',
    ],
    foods: [
      { name: '燕麦、糙米、全麦', emoji: '🌾', tip: '全谷物和杂豆每天 50–150 g（生重），是维B1的好来源。' },
      { name: '瘦猪肉、鱼、禽肉', emoji: '🥩', tip: '瘦肉维B1较丰富；每天动物性食物平均 120–200 g。' },
      { name: '黄豆、扁豆等豆类', emoji: '🫘', tip: '与谷类搭配吃，还能互补蛋白质。' },
      { name: '鸡蛋、坚果', emoji: '🥚', tip: '每天 1 个蛋、一小把坚果，都是方便的选择。' },
    ],
    excess: {
      level: 'low', title: '口服通常毒性很低，但没有 UL 不代表可以乱吃',
      points: [
        '目前未制定口服维B1的 UL；食物和常规剂量补充通常不会引起明显不良反应。',
        '超大剂量静脉注射可能出现过敏样反应，必须在医疗机构使用。',
        '高剂量补剂不能替代对乏力、神经症状等原因的医学评估，也不应长期自行服用“提神”产品。',
      ],
      note: '维B1是水溶性的，但身体并不能无限量储存；每天从全谷物、豆类和瘦肉中获得更可靠。',
    },
    checks: [
      { name: '医生评估与膳食史', desc: '通常先看饮食、饮酒史、神经和心脏表现，而不是直接抽血查维B1。' },
      { name: '红细胞转酮醇酶活性、血/尿维B1', desc: '只在医生怀疑缺乏时选择，检测方法因医院而异，不是常规体检项目。' },
    ],
    special: '长期大量饮酒、胃肠手术后或持续呕吐者，应由医生评估；不要用“解酒维生素”替代戒酒和正规治疗。',
    note: '淘米次数过多、煮粥加碱、长期只吃精白米面，都会让维B1吃得更少。',
    updatedAt: '2026-12-20',
    sources: ['dri', 'wsWater', 'nihB1'],
  });

  VITAMINS.push({
    id: 'b2', code: 'B2', name: '维生素 B2', alias: '核黄素', category: 'water', groupLabel: '水溶性维生素 · B族',
    color: '#E8B64A', soft: '#FFF7DE', emoji: '🥛', tagline: '嘴角和皮肤的小修理工',
    functions: [
      '作为 FAD、FMN 等辅酶，参与能量代谢和细胞呼吸。',
      '参与谷胱甘肽的氧化还原循环，帮助抗氧化。',
      '支持皮肤、黏膜、眼睛和神经系统的正常功能。',
    ],
    signs: [
      { label: '口角开裂、红肿', desc: '张口时嘴角疼、裂口或发白，是维B2缺乏较典型的表现；感染、舔唇、湿疹等也会引起。' },
      { label: '嘴唇干裂发红、舌头发红疼痛', desc: '舌面可呈紫红色、肿胀，伴咽痛；口腔感染、缺铁等也可有相似表现。' },
      { label: '鼻翼两侧脱屑、脂溢性皮炎', desc: '皮肤出油、脱屑、发红，常被误认为是普通“上火”或皮肤问题。' },
      { label: '缺铁性贫血样表现', desc: '长期严重缺乏可能影响造血，出现乏力、面色苍白等，但不常见。' },
    ],
    highRisk: [
      '很少吃奶类、蛋类、瘦肉和鱼',
      '严格素食且未选择维B2强化食品',
      '慢性腹泻、吸收不良、胃肠手术后',
      '长期大量饮酒或进食很少的人',
    ],
    foods: [
      { name: '牛奶、酸奶', emoji: '🥛', tip: '奶类是维B2最方便的来源之一；每天相当于 300 mL 以上液态奶。' },
      { name: '鸡蛋、瘦肉、鱼', emoji: '🥚', tip: '每天 1 个鸡蛋，搭配适量鱼禽肉蛋。' },
      { name: '猪肝、鸡肝', emoji: '🍖', tip: '维B2丰富，但维A也很高，偶尔小份；孕期需先咨询医生。' },
      { name: '菠菜、西兰花、全谷物', emoji: '🥬', tip: '深色蔬菜和全谷物能贡献一部分维B2。' },
    ],
    excess: {
      level: 'low', title: '水溶性，多余部分随尿排出',
      points: [
        '目前未制定维B2的 UL；正常饮食和常规剂量补充通常没有明显毒性。',
        '服用较大剂量后尿液可能变成亮黄色，这是核黄素本身的颜色，一般无需惊慌；但不必因此追求高剂量。',
        '高剂量补充不能替代对反复口角炎、舌炎等病因的检查，例如口腔感染、缺铁或其他营养问题。',
      ],
      note: '牛奶放在透明瓶中久晒会损失维B2，尽量避光保存。',
    },
    checks: [
      { name: '一般不需要常规检测', desc: '医生通常先根据饮食和口腔、皮肤表现判断，同时排查其他原因。' },
      { name: '红细胞谷胱甘肽还原酶活性系数', desc: '用于科研或特殊情况的维B2功能评价，不是普通体检项目。' },
    ],
    special: '反复口腔溃疡或口角开裂不一定只是“缺维生素”；若超过 2–3 周不愈、反复发作或影响进食，建议看口腔科/全科医生。',
    note: '每天一杯奶、一个蛋，加上蔬菜和适量肉鱼，比只盯着某一种“去火维生素”更靠谱。',
    updatedAt: '2026-12-20',
    sources: ['dri', 'wsWater', 'nihB2'],
  });

  VITAMINS.push({
    id: 'b6', code: 'B6', name: '维生素 B6', alias: '吡哆醇 · 吡哆醛 · 吡哆胺', category: 'water', groupLabel: '水溶性维生素 · B族',
    color: '#4FB29C', soft: '#EAF8F4', emoji: '🍌', tagline: '神经信使的“小助手”',
    functions: [
      '作为辅酶参与氨基酸代谢和神经递质合成。',
      '参与糖原分解、血红蛋白合成和免疫功能。',
      '帮助维持正常的神经系统功能。',
    ],
    signs: [
      { label: '嘴角开裂、脂溢性皮炎', desc: '鼻翼、眉毛周围脱屑发红，口角炎；与其他B族缺乏的表现有重叠。' },
      { label: '手脚麻木、刺痛', desc: '长期严重缺乏可导致周围神经病变；但长期大剂量补充维B6本身也可能引起类似神经症状，需要医生辨别。' },
      { label: '情绪低落、易怒、注意力差', desc: '非特异表现，也可能与睡眠、心理、甲状腺或其他营养问题有关。' },
      { label: '贫血、婴儿抽搐', desc: '罕见严重缺乏时可出现小细胞性贫血或婴儿惊厥，须及时就医。' },
    ],
    highRisk: [
      '正在长期服用异烟肼等特定药物（需医生评估，不要自行加药）',
      '慢性腹泻、吸收不良、胃肠手术后',
      '长期大量饮酒或严重营养不良',
      '长期自行服用大剂量维B6补充剂的人（风险来自过量，而不是缺乏）',
    ],
    foods: [
      { name: '鸡胸肉、鱼、瘦猪肉', emoji: '🍗', tip: '是维B6的良好来源；每天适量鱼禽肉蛋。' },
      { name: '香蕉、土豆', emoji: '🍌', tip: '香蕉一根或土豆一个就能提供一部分维B6。' },
      { name: '鹰嘴豆、黄豆、扁豆', emoji: '🫘', tip: '豆类和全谷物搭配，既补B族也补膳食纤维。' },
      { name: '鸡蛋、牛奶、深色蔬菜', emoji: '🥬', tip: '每天轮换着吃，比单一食物更可靠。' },
    ],
    excess: {
      level: 'high', title: '水溶性也会过量：长期大剂量可伤神经',
      points: [
        '成人 UL 为 60 mg/天（18–49 岁）或 55 mg/天（50 岁及以上），包括补充剂和强化食品中的维B6。',
        '长期大剂量服用维B6可导致感觉性周围神经病变，表现为手脚麻木、刺痛、走路不稳，严重或长期时可能难以完全恢复。',
        '很多“能量”“抗疲劳”“缓解恶心”的复合补充剂都含维B6，同时吃多种产品容易叠加超量。',
      ],
      note: '不要用大剂量维B6自行处理孕吐、经前不适、腕管综合征或自闭症相关问题；先问医生或药师。',
    },
    checks: [
      { name: '血浆磷酸吡哆醛（PLP）', desc: '可反映维B6水平，但受近期补充剂、炎症和肝功能影响；需由医生结合用药和症状解读。' },
      { name: '用药核对', desc: '正在服用异烟肼、左旋多巴等药物者，应让医生或药师核对，不要自行增减维B6。' },
    ],
    special: '如果正在服用含维B6的补充剂并出现手脚麻木、刺痛，应告诉医生并带上产品包装；不要自行停用处方药。',
    note: '“水溶性”不等于“多吃没事”。维B6是少数长期大剂量口服也容易引起神经毒性的维生素。',
    updatedAt: '2026-12-20',
    sources: ['dri', 'wsWater', 'nihB6'],
  });

  VITAMINS.push({
    id: 'b12', code: 'B12', name: '维生素 B12', alias: '钴胺素', category: 'water', groupLabel: '水溶性维生素 · B族',
    color: '#5A9EDB', soft: '#EBF5FD', emoji: '🐟', tagline: '红细胞和神经的“小护盾”',
    functions: [
      '与叶酸共同参与红细胞生成所需的 DNA 合成。',
      '维持神经纤维髓鞘的正常功能。',
      '参与同型半胱氨酸代谢。',
    ],
    signs: [
      { label: '乏力、面色苍白、心慌', desc: '可表现为巨幼细胞性贫血；缺铁、其他贫血或睡眠不足也会有类似表现。' },
      { label: '舌头红痛、口腔溃疡', desc: '舌面光滑发红、疼痛，或反复口腔溃疡；不是维B12缺乏的特异表现。' },
      { label: '手脚麻木、刺痛、走路不稳', desc: '神经系统症状可在没有明显贫血时出现；越早发现和处理越能减少长期损伤。' },
      { label: '记忆力下降、情绪改变', desc: '可能表现为健忘、反应慢、易怒或情绪低落；需排除抑郁、甲状腺问题、痴呆等其他原因。' },
    ],
    highRisk: [
      '严格素食者，尤其是未规律摄入维B12强化食品或补充剂的人',
      '老年人、萎缩性胃炎、恶性贫血或胃切除/减重手术后',
      '回肠疾病或切除（如克罗恩病）、慢性胰腺疾病、吸收不良',
      '长期服用二甲双胍或抑酸药的人；长期大量饮酒者',
      '严格素食母亲的纯母乳喂养婴儿（需儿科医生关注）',
    ],
    foods: [
      { name: '鱼、虾、贝类', emoji: '🐟', tip: '是维B12的良好天然来源；每周安排 2 次鱼。' },
      { name: '瘦肉、禽肉、动物肝脏', emoji: '🍗', tip: '肝脏维B12高但维A也高，偶尔小份即可。' },
      { name: '鸡蛋、牛奶、酸奶', emoji: '🥛', tip: '蛋奶素食者通常可从蛋奶获得维B12，但摄入量需足够。' },
      { name: '维B12强化食品', emoji: '🥣', tip: '部分植物奶、早餐谷物会强化维B12，购买时看营养标签；海藻、发酵豆制品不能作为可靠来源。' },
    ],
    excess: {
      level: 'low', title: '天然食物风险低，但不必追求高剂量',
      points: [
        '目前未制定维B12的 UL；天然食物中的维B12通常没有明显毒性。',
        '口服大剂量补充剂一般耐受较好，但可能引起痤疮样皮疹、恶心、头痛等；长期超大剂量的影响资料有限。',
        '更重要的风险是漏诊：单靠大剂量叶酸可能改善贫血，却掩盖维B12缺乏的神经损害；不要自行用补剂“压住”症状。',
      ],
      note: '严格素食者需要在医生或营养师指导下选择可靠的维B12强化食品或补充方式；不能只靠“多吃菠菜、红枣”。',
    },
    checks: [
      { name: '血清维生素B12', desc: '常用的初筛指标；处于临界值或症状典型时，医生可能进一步查同型半胱氨酸、甲基丙二酸或血常规。' },
      { name: '血常规、叶酸', desc: '帮助判断贫血类型和是否同时存在叶酸缺乏；不要只查一项就自行下结论。' },
    ],
    special: '出现新发手脚麻木、走路不稳、明显健忘或性格改变时，应尽快就医，不要先自行买维B12吃；孕妇、哺乳期严格素食者尤其要提前与医生/营养师讨论。',
    note: '维B12几乎只存在于动物性食物和强化食品中；植物性食物本身不是可靠来源。',
    updatedAt: '2026-12-20',
    sources: ['dri', 'wsWater', 'nihB12', 'nhsB12'],
  });

  VITAMINS.push({
    id: 'c', code: 'C', name: '维生素 C', alias: '抗坏血酸', category: 'water', groupLabel: '水溶性维生素',
    color: '#FF9D4D', soft: '#FFF2E4', emoji: '🍊', tagline: '牙龈和伤口的“修补匠”',
    functions: [
      '参与胶原蛋白合成，帮助伤口愈合，维持牙龈、皮肤和血管的正常结构。',
      '作为抗氧化剂，帮助清除自由基。',
      '促进食物中非血红素铁的吸收，支持免疫功能。',
    ],
    signs: [
      { label: '牙龈肿胀、容易出血', desc: '严重缺乏（坏血病）时常见，但日常牙龈出血更常由牙菌斑、牙周病或刷牙方式引起。' },
      { label: '容易瘀青、皮肤出现小红点', desc: '毛囊周围出血、皮肤瘀斑，伴伤口愈合慢；需要与血小板或凝血问题区分。' },
      { label: '乏力、关节肌肉疼痛', desc: '坏血病早期可不特异；长期几乎不吃蔬果、饮食极度受限的人风险更高。' },
      { label: '缺铁性贫血更难纠正', desc: '维C不足会减少植物性铁的吸收，但贫血的根本原因需要医生查明。' },
    ],
    highRisk: [
      '长期很少吃新鲜蔬菜和水果，或饮食种类极度受限',
      '食物匮乏、进食障碍、长期大量饮酒',
      '吸收不良、透析患者',
      '吸烟者的维C需要量增加，应在医生或营养师指导下保证摄入',
    ],
    foods: [
      { name: '鲜枣、猕猴桃、柑橘', emoji: '🍊', tip: '维C含量高；每天水果 200–350 g，果汁不能代替完整水果。' },
      { name: '彩椒、西兰花、番茄', emoji: '🫑', tip: '蔬菜每天不少于 300 g，深色蔬菜占一半左右。' },
      { name: '草莓、番石榴', emoji: '🍓', tip: '洗净后直接吃，减少长时间浸泡和加热造成的损失。' },
      { name: '土豆、绿叶菜', emoji: '🥔', tip: '也可提供维C；急火快炒、现切现吃更友好。' },
    ],
    excess: {
      level: 'moderate', title: '水溶性，但超大剂量并非无害',
      points: [
        '成人 UL 为 2000 mg/天；一次摄入几克可能出现腹痛、腹泻、恶心等胃肠道不适。',
        '长期大剂量可增加尿中草酸盐排泄，提高泌尿系结石风险，尤其是有结石史的人。',
        '葡萄糖-6-磷酸脱氢酶（G6PD）缺乏者接受大剂量维C（尤其静脉用）可能发生溶血；血友病、铁负荷过高者也不宜自行大剂量补充。',
      ],
      note: '每天吃够蔬果通常就能满足需要；大剂量维C不能预防普通感冒，也不能替代牙周治疗。',
    },
    checks: [
      { name: '通常不需要化验', desc: '医生主要根据饮食史、牙龈/皮肤表现判断，同时排查牙周病、血小板减少、凝血疾病等。' },
      { name: '血浆抗坏血酸', desc: '只在怀疑严重缺乏或吸收不良时考虑，不是常规体检项目。' },
    ],
    special: '牙龈反复出血先看牙医；如果同时有皮肤瘀斑、鼻出血、月经量明显增多或黑便，应尽快就医。',
    note: '“牙龈出血就是缺维C”是流传很广的误解；先认真刷牙、用牙线，并看牙医，别只吃维C。',
    updatedAt: '2026-12-20',
    sources: ['dri', 'wsWater', 'nihC', 'nhsScurvy'],
  });

  VITAMINS.push({
    id: 'folate', code: 'B9', name: '叶酸', alias: '维生素 B9 · 叶酸盐 · 叶酸（合成形式）', category: 'water', groupLabel: '水溶性维生素 · B族',
    color: '#EB8EAF', soft: '#FDEEF4', emoji: '🥬', tagline: '细胞生长的“建筑师”',
    functions: [
      '参与 DNA 合成和细胞分裂，帮助红细胞生成。',
      '在备孕和孕早期对胎儿神经管正常发育非常重要。',
      '与维B12共同参与同型半胱氨酸代谢。',
    ],
    signs: [
      { label: '乏力、面色苍白、心慌', desc: '可导致巨幼细胞性贫血；缺铁性贫血更常见，需医生检查区分。' },
      { label: '舌头红痛、口腔溃疡', desc: '与维B12缺乏表现相似，单凭症状无法区分。' },
      { label: '孕期缺乏会增加神经管缺陷风险', desc: '神经管在孕早期就已闭合，很多人在发现怀孕时已错过最关键的预防时机；备孕前就应咨询医生。' },
    ],
    highRisk: [
      '很少吃深绿色叶菜、豆类，或蔬果摄入长期不足',
      '备孕、孕期和哺乳期（需要量增加，应由医生指导）',
      '长期大量饮酒、吸收不良（如乳糜泻）、胃肠手术后',
      '使用甲氨蝶呤、某些抗癫痫药等药物（需医生管理，不要自行加用叶酸）',
    ],
    foods: [
      { name: '菠菜、油菜、芦笋等绿叶菜', emoji: '🥬', tip: '每天蔬菜不少于 300 g，深色蔬菜占一半；急火快炒、减少久煮。' },
      { name: '鹰嘴豆、扁豆、黄豆', emoji: '🫘', tip: '杂豆和全谷物每天 50–150 g（生重），既补叶酸也补膳食纤维。' },
      { name: '橙子、猕猴桃、草莓', emoji: '🍊', tip: '水果每天 200–350 g。' },
      { name: '动物肝脏、强化谷物', emoji: '🍞', tip: '肝脏叶酸高但维A也高，孕期不要大量吃；选择强化谷物时看营养标签。' },
    ],
    excess: {
      level: 'moderate', title: '天然食物安全，合成叶酸要算总量',
      points: [
        '成人合成叶酸的 UL 为 1000 μg DFE/天（来自强化食品和补充剂）；天然食物中的叶酸没有观察到这类毒性。',
        '长期大剂量合成叶酸可能掩盖维B12缺乏引起的贫血，让神经损害在不知不觉中进展。',
        '甲氨蝶呤、某些抗癫痫药与叶酸存在相互作用，补充时机和剂量必须由医生决定，不能自行加量。',
      ],
      note: '“叶酸”不是越多越好。备孕和孕期应在医生指导下使用，尤其不要自行叠加多种孕期维生素。',
    },
    checks: [
      { name: '血常规 + 血清/红细胞叶酸', desc: '医生会根据贫血类型、饮食和用药选择；红细胞叶酸更能反映较长期水平。' },
      { name: '维生素B12', desc: '叶酸和维B12缺乏都可引起巨幼细胞性贫血，通常需要一起评估。' },
    ],
    special: '备孕、孕期、哺乳期，以及使用甲氨蝶呤或抗癫痫药的人，应由医生给出个体化叶酸方案；本页不提供补充剂量。',
    note: '膳食叶酸当量（DFE）已考虑合成叶酸吸收率更高：食物叶酸 1 μg 约等于 1 μg DFE，随餐合成叶酸 1 μg 约等于 1.7 μg DFE。',
    updatedAt: '2026-12-20',
    sources: ['dri', 'wsWater', 'nihFolate', 'nhsB12'],
  });

  VITAMINS.push({
    id: 'niacin', code: 'B3', name: '烟酸', alias: '维生素 B3 · 烟酸 · 烟酰胺', category: 'water', groupLabel: '水溶性维生素 · B族',
    color: '#67B8D9', soft: '#EAF7FB', emoji: '🍗', tagline: '皮肤、肠道和神经的“三合一”帮手',
    functions: [
      '构成 NAD、NADP 等辅酶，参与能量代谢和氧化还原反应。',
      '支持皮肤、消化道黏膜和神经系统正常功能。',
      '参与 DNA 修复等细胞过程。',
    ],
    signs: [
      { label: '日晒部位皮肤发红、脱屑、色素沉着', desc: '严重缺乏（糙皮病）时可在面部、颈部、手背等曝光部位出现对称性皮炎。' },
      { label: '腹泻、食欲差、舌炎', desc: '消化系统表现可与皮炎同时出现；很多胃肠疾病也会引起腹泻和食欲下降。' },
      { label: '烦躁、记忆力下降、意识混乱', desc: '严重缺乏可影响中枢神经；这些症状也可能来自感染、维B12缺乏、酒精相关脑病等，需及时就医。' },
    ],
    highRisk: [
      '以玉米为主食且缺乏其他多样化食物、蛋白质摄入很低的人群（玉米中的烟酸结合型不易吸收，碱处理可提高利用率）',
      '长期大量饮酒、进食很少',
      '慢性腹泻、吸收不良、胃肠手术后',
      '类癌综合征、Hartnup 病等罕见情况（需专科医生管理）',
    ],
    foods: [
      { name: '鸡肉、鱼、瘦猪肉', emoji: '🍗', tip: '烟酸和优质蛋白都丰富；每天适量鱼禽肉蛋。' },
      { name: '鸡蛋、牛奶', emoji: '🥛', tip: '虽然烟酸含量不算最高，但富含色氨酸，体内可转化为烟酸。' },
      { name: '全谷物、豆类', emoji: '🌾', tip: '玉米、全谷物和豆类搭配，避免长期单一主食。' },
      { name: '花生、坚果', emoji: '🥜', tip: '一小把即可，注意别用盐焗或糖衣坚果替代原味坚果。' },
    ],
    excess: {
      level: 'moderate', title: '“烟酸潮红”不是排毒，高剂量有肝毒性',
      points: [
        '成人 UL 为 35 mg NE/天，主要针对补充剂中的烟酸（烟酸当量）；天然食物中的烟酸通常不会导致这类问题。',
        '大剂量烟酸可引起面部潮红、瘙痒、恶心、头晕，长期大剂量可导致肝损伤、血糖和尿酸升高；缓释剂型肝毒性风险更高。',
        '烟酰胺的 UL 与烟酸不同，但大剂量同样可能引起不良反应；“烟酸潮红排毒”没有科学依据。',
      ],
      note: '不要自行用烟酸降血脂、改善皮肤或“排毒”；有血脂问题应接受正规评估和治疗。',
    },
    checks: [
      { name: '通常靠临床和膳食史判断', desc: '典型糙皮病表现（皮炎、腹泻、认知改变）需医生识别，同时排查其他B族缺乏和疾病。' },
      { name: '血/尿烟酸代谢物', desc: '主要用于专科或科研，不是常规体检项目。' },
    ],
    special: '有肝病、糖尿病、痛风、消化性溃疡或正在服用他汀等药物者，不要自行使用大剂量烟酸；所谓“烟酸疗法”必须在医生监测下进行。',
    note: '烟酸当量（NE）把色氨酸也计算在内：约 60 mg 色氨酸可相当于 1 mg 烟酸。',
    updatedAt: '2026-12-20',
    sources: ['dri', 'wsWater', 'nihNiacin'],
  });

  // 自测题目：身体信号。权重只用于排列“值得关注的科普方向”，不输出概率或诊断。
  const SYMPTOMS = [
    {
      id: 'fatigue', label: '总是累、没精神', icon: '😴',
      hint: '睡够了也提不起劲，已经持续一段时间。',
      vitamins: { b12: 2, folate: 2, c: 1, niacin: 1, b2: 1, d: 1 },
      otherCauses: '缺铁性贫血、睡眠不足、甲状腺问题、情绪困扰、感染后恢复期等。',
    },
    {
      id: 'mouth_ulcers', label: '口腔溃疡反复', icon: '😖',
      hint: '一年多次，或这次反复不好。',
      vitamins: { b2: 2, b6: 1.5, b12: 2.5, folate: 2, c: 1, niacin: 1 },
      otherCauses: '咬伤、口腔炎症、食物过敏、免疫或胃肠道疾病、精神压力等。',
    },
    {
      id: 'numbness', label: '手脚麻木、刺痛', icon: '🖐️',
      hint: '像“蚂蚁爬”或针扎，不是压麻了很快恢复的那种。',
      vitamins: { b12: 3, b6: 1.5, b1: 1.5 },
      otherCauses: '糖尿病周围神经病变、颈椎/腰椎问题、神经受压、甲状腺疾病等；长期大剂量维B6本身也可能引起麻木。',
    },
    {
      id: 'vision', label: '视力变化（非突然）', icon: '👀',
      hint: '比如暗处越来越看不清、眼睛干涩；突然视力下降请立即就医。',
      vitamins: { a: 3 },
      otherCauses: '近视/散光、干眼症、白内障、视网膜或视神经疾病等。',
    },
    {
      id: 'hair_loss', label: '掉发比平时多', icon: '🧑',
      hint: '洗头、梳头时明显增多，或发缝变宽。',
      vitamins: { b2: 0.8, b12: 0.8, folate: 0.8, niacin: 0.8 },
      otherCauses: '遗传、压力、产后、缺铁、甲状腺问题、斑秃等；维生素缺乏并不是最常见的原因。',
    },
    {
      id: 'bleeding_gums', label: '牙龈容易出血', icon: '🪥',
      hint: '刷牙或咬苹果时经常出血。',
      vitamins: { c: 2.5 },
      otherCauses: '牙菌斑、牙周病、刷牙用力、血小板或凝血问题等；严重或止不住的出血请立即就医。',
    },
    {
      id: 'cracks', label: '口角开裂、嘴唇干裂', icon: '👄',
      hint: '嘴角发红、裂口、张嘴疼。',
      vitamins: { b2: 3, b6: 1.5, b12: 1, niacin: 1 },
      otherCauses: '舔唇、天气干燥、湿疹、真菌或细菌感染等。',
    },
    {
      id: 'sore_tongue', label: '舌头红痛或发光滑', icon: '👅',
      hint: '舌头像“牛肉舌”一样红，或表面变得光滑、疼痛。',
      vitamins: { b2: 1.5, b6: 1, b12: 2.5, folate: 2, niacin: 1.5 },
      otherCauses: '口腔感染、缺铁性贫血、干燥综合征、某些药物等。',
    },
    {
      id: 'bone_pain', label: '骨头疼、肌肉没劲', icon: '🦴',
      hint: '不是运动后的酸痛，而是持续骨痛、走路没力气。',
      vitamins: { d: 3 },
      otherCauses: '生长痛、运动损伤、风湿免疫病、神经肌肉疾病等；孩子走路晚、腿弯或老人骨痛应就医。',
    },
    {
      id: 'poor_appetite', label: '食欲差、吃得很少', icon: '🍽️',
      hint: '近期胃口明显变差，或孩子长期吃得少、长得慢。',
      vitamins: { b1: 1.5, b12: 1, c: 1, niacin: 1, d: 1, a: 1 },
      otherCauses: '消化道疾病、感染、情绪、喂养方式、药物副作用等。',
    },
  ];

  const RED_FLAGS = [
    { id: 'chest', label: '胸痛、胸闷压得慌，或呼吸困难', hint: '不要等待自测结果，立即拨打 120 或前往急诊。' },
    { id: 'faint', label: '晕厥（昏倒）、快要晕倒，或意识模糊、叫不醒', hint: '让身边人陪同，立即急诊。' },
    { id: 'bleeding', label: '严重或止不住的出血，或呕血、大量黑便', hint: '压迫止血并立即拨打 120 或去急诊。' },
    { id: 'sudden_vision', label: '突然视力下降、视野缺损或突然看不清', hint: '立即去眼科急诊；不要自行滴眼药水或补充维生素。' },
    { id: 'stroke', label: '一侧肢体无力或麻木、口角歪斜、言语不清', hint: '可能是脑卒中，记录发作时间，立即拨打 120。' },
    { id: 'seizure', label: '抽搐、意识异常、叫不醒', hint: '保护头部、侧卧防误吸，立即拨打 120。' },
  ];

  const URGENT_FLAGS = [
    { id: 'weight_loss', label: '近 1–3 个月没有刻意减重却明显变瘦，或孩子体重/身高增长明显落后' },
    { id: 'persistent_gi', label: '反复呕吐、吞咽困难，或腹泻持续超过 1–2 周' },
    { id: 'worsening', label: '症状越来越重，已经影响吃饭、睡觉、上学或工作' },
    { id: 'infant_poor', label: '小婴儿吃奶明显变差、体重不增、尿量明显减少或精神差' },
    { id: 'nonhealing', label: '口腔溃疡超过 2–3 周不愈合，或不明原因的明显苍白、心慌' },
  ];

  const STAGE_OPTIONS = [
    { id: 'none', label: '目前没有备孕、怀孕或哺乳' },
    { id: 'preparing', label: '正在备孕' },
    { id: 'pregnant', label: '目前怀孕' },
    { id: 'breastfeeding', label: '正在哺乳' },
  ];

  const FACTOR_GROUPS = [
    {
      key: 'diet', label: '饮食模式', legend: '平时的饮食，更像哪一种？（可多选）', type: 'multi',
      hint: '没有符合的可以不选；偶尔吃一次不算“很少”。',
      options: [
        { id: 'low_veg_fruit', label: '蔬果明显不够', desc: '每天蔬菜少于 300 g，或水果少于 200 g' },
        { id: 'low_wholegrain', label: '几乎只吃精白米面', desc: '很少吃全谷物、杂豆或燕麦' },
        { id: 'low_dairy', label: '很少吃奶类', desc: '牛奶、酸奶、奶酪都吃得少' },
        { id: 'low_animal', label: '很少吃鱼、蛋、瘦肉', desc: '动物性食物吃得少，但不是严格素食' },
        { id: 'low_legume_nut', label: '很少吃豆制品或坚果', desc: '一周也吃不了几次' },
        { id: 'vegan', label: '严格素食', desc: '不吃所有动物性食物（肉、鱼、蛋、奶、蜂蜜）' },
        { id: 'picky_limited', label: '食物种类非常有限', desc: '严重挑食，或长期只吃少数几种食物' },
        { id: 'dieting', label: '正在节食 / 食量很小', desc: '主动限制进食，或近期吃得明显比平时少' },
        { id: 'frequent_takeout', label: '经常吃外卖或加工食品', desc: '新鲜蔬果、全谷物和豆类吃得少' },
      ],
    },
    {
      key: 'sun', label: '日晒情况', legend: '最近一个月，你晒到太阳的情况是？（单选）', type: 'single',
      hint: '指皮肤直接接触阳光，不是隔着玻璃晒。',
      options: [
        { id: 'adequate', label: '经常户外活动，手臂或小腿有日晒', desc: '多数日子户外活动，每次约 15 分钟以上' },
        { id: 'sometimes', label: '偶尔晒到太阳', desc: '每周只有 1–2 次，或每次时间很短' },
        { id: 'rare', label: '几乎不晒太阳', desc: '长期室内学习、工作或很少出门' },
        { id: 'covered', label: '防晒严密或衣物遮盖大部分皮肤', desc: '出门总涂高倍防晒、打伞或穿长袖长裤' },
        { id: 'unsure', label: '说不清 / 季节变化很大', desc: '比如冬天几乎不出门，夏天偶尔户外' },
      ],
    },
    {
      key: 'conditions', label: '基础疾病', legend: '有没有以下基础疾病或特殊情况？（可多选）', type: 'multi',
      hint: '不选＝没有。这里只用于提示就医时该告诉医生什么，不用于诊断。',
      options: [
        { id: 'gi_malabsorption', label: '慢性胃肠病或吸收不良', desc: '如乳糜泻、炎症性肠病、慢性腹泻、胰腺疾病' },
        { id: 'liver_disease', label: '慢性肝病或胆汁淤积', desc: '包括医生曾说过脂肪肝以外的慢性肝病' },
        { id: 'kidney_disease', label: '慢性肾病（包括透析）', desc: '维生素补充方案需肾内科医生个体化评估' },
        { id: 'gi_surgery', label: '做过胃肠手术或减重手术', desc: '如胃旁路、胃切除、肠切除等' },
        { id: 'alcohol_heavy', label: '长期大量饮酒', desc: '几乎每天喝，或一次喝很多' },
        { id: 'other_chronic', label: '其他需要长期管理的慢性病', desc: '如糖尿病、甲状腺疾病等' },
      ],
    },
    {
      key: 'meds', label: '长期用药', legend: '有没有长期服用以下药物？（可多选）', type: 'multi',
      hint: '关联不等于“都是药害的”。不要自行停药、减药或加用维生素，请让医生或药师核对。',
      options: [
        { id: 'metformin', label: '二甲双胍', desc: '长期用于血糖管理时，可能影响维B12水平' },
        { id: 'acid', label: '抑酸药（长期）', desc: '如奥美拉唑等 PPI，或法莫替丁等 H2 受体拮抗剂' },
        { id: 'antiepileptic', label: '抗癫痫药', desc: '如苯妥英、卡马西平、丙戊酸等' },
        { id: 'isoniazid', label: '异烟肼', desc: '抗结核药，可能影响维B6' },
        { id: 'methotrexate', label: '甲氨蝶呤', desc: '与叶酸代谢相关，补充时机和剂量必须由医生决定' },
        { id: 'warfarin', label: '华法林', desc: '与维生素K摄入关系密切，需要保持饮食稳定和监测' },
        { id: 'fat_malabsorption', label: '考来烯胺、奥利司他等', desc: '可能影响脂溶性维生素吸收' },
        { id: 'other_longterm', label: '其他长期处方药或非处方药', desc: '包括保健品、中成药和减肥产品，就诊时带上包装' },
      ],
    },
  ];

  // 科普方向权重规则。仅用于排序，不是诊断概率；管理员可在后台启停/调整，紧急规则不可关闭。
  const RISK_RULES = [
    { id: 'r_vegan', factor: 'diet', value: 'vegan', active: true, vitamins: { b12: 3, d: 1, b2: 0.8 }, reason: '严格素食且没有可靠维B12来源时，维B12是最需要和医生或营养师认真讨论的方向。' },
    { id: 'r_low_veg', factor: 'diet', value: 'low_veg_fruit', active: true, vitamins: { a: 1.5, c: 1.5, folate: 1.5 }, reason: '蔬果吃得少，维A、维C和叶酸的食物来源容易不足。' },
    { id: 'r_low_whole', factor: 'diet', value: 'low_wholegrain', active: true, vitamins: { b1: 2, b2: 1, niacin: 1, b6: 1, folate: 1 }, reason: '精白米面为主会减少维B1等B族维生素的来源。' },
    { id: 'r_low_dairy', factor: 'diet', value: 'low_dairy', active: true, vitamins: { d: 1.5, b2: 1, b12: 0.5, a: 0.5 }, reason: '奶类吃得少，维D、维B2和钙的食物来源会减少。' },
    { id: 'r_low_animal', factor: 'diet', value: 'low_animal', active: true, vitamins: { b12: 1.5, b2: 1, d: 1, a: 0.5 }, reason: '鱼、蛋、瘦肉吃得少，维B12、维B2等的膳食来源可能不够。' },
    { id: 'r_low_legume', factor: 'diet', value: 'low_legume_nut', active: true, vitamins: { e: 1.2, folate: 1, b1: 0.8 }, reason: '豆类和坚果吃得少，维E、叶酸和维B1的来源会少一块。' },
    { id: 'r_picky', factor: 'diet', value: 'picky_limited', active: true, vitamins: { a: 1, b1: 1, b2: 1, b6: 1, b12: 1.5, c: 1, d: 1, folate: 1 }, reason: '食物种类非常有限时，多种维生素都可能吃不够，需要医生或营养师做整体评估。' },
    { id: 'r_dieting', factor: 'diet', value: 'dieting', active: true, vitamins: { a: 1, b1: 1, b2: 1, b6: 1, c: 1, folate: 1, b12: 0.8 }, reason: '长期食量很小或正在节食，可能同时影响多种维生素和矿物质的摄入。' },
    { id: 'r_takeout', factor: 'diet', value: 'frequent_takeout', active: true, vitamins: { c: 1, folate: 1, b1: 0.8, d: 0.6 }, reason: '经常以外卖、加工食品为主，新鲜蔬果和全谷物往往偏少。' },
    { id: 'r_sun_sometimes', factor: 'sun', value: 'sometimes', active: true, vitamins: { d: 1.3 }, reason: '户外日晒偏少，维D是需要关注的方向之一。' },
    { id: 'r_sun_rare', factor: 'sun', value: 'rare', active: true, vitamins: { d: 3 }, reason: '几乎不晒太阳时，皮肤合成维D明显减少；饮食中的维D来源又有限。' },
    { id: 'r_sun_covered', factor: 'sun', value: 'covered', active: true, vitamins: { d: 3 }, reason: '严密防晒或大面积遮盖会减少皮肤合成维D，可以和医生讨论如何在防晒与维D之间平衡。' },
    { id: 'r_gi_mal', factor: 'conditions', value: 'gi_malabsorption', active: true, vitamins: { a: 1.5, d: 2, e: 1.5, k: 1.5, b12: 2, folate: 1, b1: 1, b6: 1, c: 1 }, reason: '慢性胃肠病或吸收不良会影响多种维生素的吸收，尤其是脂溶性维生素和维B12；需要消化科/营养科评估。' },
    { id: 'r_liver', factor: 'conditions', value: 'liver_disease', active: true, vitamins: { a: 1.5, d: 1.5, e: 1.2, k: 1.2, b12: 0.8, folate: 0.8 }, reason: '慢性肝病或胆汁淤积会影响脂溶性维生素的吸收、储存和活化，也可能影响维B12、叶酸；请由医生评估。' },
    { id: 'r_kidney', factor: 'conditions', value: 'kidney_disease', active: true, vitamins: { d: 1.3 }, reason: '慢性肾病患者维D活化受影响，但补剂选择和剂量必须由肾内科医生/营养师决定，不能自行补充。' },
    { id: 'r_gi_surgery', factor: 'conditions', value: 'gi_surgery', active: true, vitamins: { b12: 2.5, d: 1.5, a: 1, e: 1, k: 1, folate: 1 }, reason: '胃肠或减重手术后，维B12、维D、叶酸等的吸收可能改变，需要长期随访和个体化评估。' },
    { id: 'r_alcohol', factor: 'conditions', value: 'alcohol_heavy', active: true, vitamins: { b1: 2.5, b6: 1.2, b12: 1, folate: 1.5, c: 0.8, a: 1 }, reason: '长期大量饮酒常伴进食少和吸收差，维B1、叶酸、维B6等容易不足；如出现意识混乱、走路不稳，请立即就医。' },
    { id: 'r_metformin', factor: 'meds', value: 'metformin', active: true, vitamins: { b12: 2.2 }, reason: '长期使用二甲双胍的人，维B12水平可能偏低，可以和医生讨论是否需要检测。' },
    { id: 'r_acid', factor: 'meds', value: 'acid', active: true, vitamins: { b12: 1.5 }, reason: '长期抑酸可能减少食物中维B12的释放和吸收，尤其老年人；不要自行停药，和医生核对即可。' },
    { id: 'r_antiepileptic', factor: 'meds', value: 'antiepileptic', active: true, vitamins: { folate: 1.5, d: 1.2, k: 0.8, b6: 0.5 }, reason: '部分抗癫痫药与叶酸、维D和维K代谢有关；需由医生管理，不能自行加补或停药。' },
    { id: 'r_isoniazid', factor: 'meds', value: 'isoniazid', active: true, vitamins: { b6: 2.5 }, reason: '异烟肼可能影响维B6，医生通常会根据情况处理；不要自行购买大剂量维B6。' },
    { id: 'r_methotrexate', factor: 'meds', value: 'methotrexate', active: true, vitamins: { folate: 2 }, reason: '甲氨蝶呤与叶酸代谢密切相关，叶酸的使用时机和剂量必须由开药医生决定。' },
    { id: 'r_warfarin', factor: 'meds', value: 'warfarin', active: true, vitamins: { k: 0.8 }, reason: '华法林与维生素K相互作用；需要的是饮食稳定和规范监测，不是自行补维K或完全不吃绿叶菜。' },
    { id: 'r_fat_meds', factor: 'meds', value: 'fat_malabsorption', active: true, vitamins: { a: 1.2, d: 1.2, e: 1.2, k: 1.2 }, reason: '考来烯胺、奥利司他等可能影响脂溶性维生素吸收，长期用药者应让医生或药师评估。' },
    { id: 'r_stage_prep', factor: 'stage', value: 'preparing', active: true, vitamins: { folate: 2, b12: 0.5, d: 0.5 }, reason: '正在备孕：叶酸等营养准备应提前和医生讨论，具体补充方案由医生决定。' },
    { id: 'r_stage_preg', factor: 'stage', value: 'pregnant', active: true, vitamins: { folate: 2.5, b12: 1, d: 1, b6: 0.5, a: 0.3 }, reason: '孕期叶酸、维B12、维D等需要增加；所有补充剂都应经产科医生或营养师评估，尤其不要自行补充高剂量维A。' },
    { id: 'r_stage_bf', factor: 'stage', value: 'breastfeeding', active: true, vitamins: { folate: 1.5, b12: 1.5, d: 1, c: 0.8, a: 0.5 }, reason: '哺乳期对多种维生素的需要增加，应保证多样膳食，并在医生或营养师指导下选择是否补充。' },
  ];

  const FOOD_CATEGORIES = [
    { id: 'grain', label: '谷薯', emoji: '🌾' },
    { id: 'veg', label: '蔬菜', emoji: '🥬' },
    { id: 'fruit', label: '水果', emoji: '🍊' },
    { id: 'dairyEgg', label: '蛋奶', emoji: '🥚' },
    { id: 'meatFish', label: '鱼禽肉', emoji: '🐟' },
    { id: 'legumeNut', label: '豆类坚果', emoji: '🫘' },
  ];

  // 每“1 份”的维生素含量为示意性估算，参考《中国食物成分表》与 USDA FoodData Central 的常见值并做取整。
  // 仅用于帮助发现膳食结构缺口，不是实验室检测结果，也不是个体化营养处方。
  const FOODS = [
    // 谷薯
    { id: 'rice', name: '白米饭', emoji: '🍚', category: 'grain', servingLabel: '1 小碗（约150g熟）', grams: 150, groupAmounts: {}, vitamins: { b1: 0.03, b2: 0.03, b6: 0.05, niacin: 0.6, folate: 15, e: 0.1 }, active: true, note: '主食的一部分；和杂粮饭轮换更好。' },
    { id: 'mixed_rice', name: '杂粮饭', emoji: '🍚', category: 'grain', servingLabel: '1 小碗（约150g熟）', grams: 150, groupAmounts: { wholeGrain: 30 }, vitamins: { b1: 0.16, b2: 0.07, b6: 0.15, niacin: 2.4, folate: 25, e: 0.4 }, active: true, note: '全谷物按生重约 30g 估算。' },
    { id: 'oats', name: '燕麦片', emoji: '🌾', category: 'grain', servingLabel: '干燕麦 40g', grams: 40, groupAmounts: { wholeGrain: 40 }, vitamins: { b1: 0.24, b2: 0.05, b6: 0.05, niacin: 0.6, folate: 22, e: 0.5 }, active: true, note: '选原味、无添加糖的燕麦片。' },
    { id: 'whole_bread', name: '全麦面包', emoji: '🍞', category: 'grain', servingLabel: '1 片（约35g）', grams: 35, groupAmounts: { wholeGrain: 35 }, vitamins: { b1: 0.12, b2: 0.06, b6: 0.06, niacin: 1.3, folate: 18, e: 0.35 }, active: true, note: '看配料表，全麦粉排第一位更靠谱。' },
    { id: 'corn', name: '玉米', emoji: '🌽', category: 'grain', servingLabel: '1 根（约150g可食部）', grams: 150, groupAmounts: { wholeGrain: 50 }, vitamins: { b1: 0.18, b2: 0.08, b6: 0.15, niacin: 1.2, folate: 35, e: 0.3 }, active: true, note: '可替代一部分精白主食。' },
    { id: 'sweet_potato', name: '红薯', emoji: '🍠', category: 'grain', servingLabel: '1 个中等（约150g）', grams: 150, groupAmounts: {}, vitamins: { a: 700, b1: 0.12, b2: 0.06, b6: 0.3, c: 36, e: 0.7, niacin: 0.9, folate: 18, k: 3 }, active: true, note: '橙心红薯的β-胡萝卜素更丰富，是薯类不是“蔬菜替代品”。' },
    // 蔬菜
    { id: 'carrot', name: '胡萝卜', emoji: '🥕', category: 'veg', servingLabel: '1 根（约100g）', grams: 100, groupAmounts: { veg: 100 }, vitamins: { a: 700, b1: 0.04, b2: 0.03, b6: 0.14, c: 6, e: 0.5, k: 13, folate: 19, niacin: 0.6 }, active: true, note: 'β-胡萝卜素来源；熟吃 + 少量油更利于吸收。' },
    { id: 'spinach', name: '菠菜', emoji: '🥬', category: 'veg', servingLabel: '1 小碗熟（约100g）', grams: 100, groupAmounts: { veg: 100 }, vitamins: { a: 450, b1: 0.08, b2: 0.15, b6: 0.15, c: 15, e: 1.5, k: 400, folate: 100, niacin: 0.5 }, active: true, note: '深色叶菜；急火快炒、少久煮。' },
    { id: 'broccoli', name: '西兰花', emoji: '🥦', category: 'veg', servingLabel: '1 小碗熟（约100g）', grams: 100, groupAmounts: { veg: 100 }, vitamins: { a: 60, b1: 0.06, b2: 0.1, b6: 0.15, c: 50, e: 1.2, k: 100, folate: 70, niacin: 0.7 }, active: true, note: '维C和叶酸都不错，别煮得太久。' },
    { id: 'tomato', name: '番茄', emoji: '🍅', category: 'veg', servingLabel: '1 个中等（约150g）', grams: 150, groupAmounts: { veg: 150 }, vitamins: { a: 50, b1: 0.05, b2: 0.03, b6: 0.12, c: 20, e: 0.8, k: 10, folate: 25, niacin: 0.8 }, active: true, note: '生吃熟吃都可以。' },
    { id: 'pepper', name: '彩椒', emoji: '🫑', category: 'veg', servingLabel: '1 个（约100g）', grams: 100, groupAmounts: { veg: 100 }, vitamins: { a: 150, b1: 0.05, b2: 0.08, b6: 0.25, c: 120, e: 1.5, k: 5, folate: 45, niacin: 1.0 }, active: true, note: '维C含量很高，凉拌或快炒都好。' },
    { id: 'mushroom', name: '鲜香菇', emoji: '🍄', category: 'veg', servingLabel: '1 小碗（约100g）', grams: 100, groupAmounts: { veg: 100 }, vitamins: { b1: 0.1, b2: 0.25, b6: 0.15, c: 3, e: 0.2, folate: 25, niacin: 2.5, k: 3 }, active: true, note: '鲜香菇的维D含量通常不高，不能替代日晒或医生建议的补充。' },
    { id: 'pork_liver', name: '猪肝', emoji: '🍖', category: 'meatFish', servingLabel: '1 小份（约25g）', grams: 25, groupAmounts: {}, vitamins: { a: 1250, b1: 0.05, b2: 0.5, b6: 0.05, b12: 13, c: 5, e: 0.3, folate: 60, niacin: 3.5, k: 1 }, active: true, note: '维A和维B12密度高，偶尔小份即可；孕期不要频繁大量吃。' },
    // 水果
    { id: 'orange', name: '橙子', emoji: '🍊', category: 'fruit', servingLabel: '1 个（约200g可食部）', grams: 200, groupAmounts: { fruit: 200 }, vitamins: { a: 20, b1: 0.1, b2: 0.05, b6: 0.12, c: 106, e: 0.4, folate: 60, niacin: 0.6, k: 1 }, active: true, note: '吃完整水果，不用果汁代替。' },
    { id: 'kiwi', name: '猕猴桃', emoji: '🥝', category: 'fruit', servingLabel: '1 个（约100g）', grams: 100, groupAmounts: { fruit: 100 }, vitamins: { a: 10, b1: 0.03, b2: 0.03, b6: 0.1, c: 80, e: 0.8, k: 25, folate: 30, niacin: 0.4 }, active: true, note: '维C小能手，对半切开用勺子挖着吃。' },
    { id: 'strawberry', name: '草莓', emoji: '🍓', category: 'fruit', servingLabel: '8 颗（约150g）', grams: 150, groupAmounts: { fruit: 150 }, vitamins: { a: 5, b1: 0.04, b2: 0.05, b6: 0.08, c: 70, e: 0.5, k: 5, folate: 35, niacin: 0.6 }, active: true, note: '流水冲洗后再去蒂。' },
    { id: 'apple', name: '苹果', emoji: '🍎', category: 'fruit', servingLabel: '1 个（约180g可食部）', grams: 180, groupAmounts: { fruit: 180 }, vitamins: { b1: 0.03, b2: 0.03, b6: 0.07, c: 8, e: 0.3, k: 4, folate: 5, niacin: 0.2 }, active: true, note: '带皮吃记得洗净；维C不算高，别只吃苹果。' },
    { id: 'banana', name: '香蕉', emoji: '🍌', category: 'fruit', servingLabel: '1 根（约120g可食部）', grams: 120, groupAmounts: { fruit: 120 }, vitamins: { a: 10, b1: 0.04, b2: 0.08, b6: 0.4, c: 10, e: 0.2, k: 0.5, folate: 25, niacin: 0.8 }, active: true, note: '维B6和钾都不错。' },
    { id: 'mango', name: '芒果', emoji: '🥭', category: 'fruit', servingLabel: '半个（约150g可食部）', grams: 150, groupAmounts: { fruit: 150 }, vitamins: { a: 100, b1: 0.04, b2: 0.08, b6: 0.15, c: 50, e: 1.5, k: 4, folate: 60, niacin: 0.8 }, active: true, note: 'β-胡萝卜素不错；过敏体质先少量尝试。' },
    { id: 'jujube', name: '鲜枣', emoji: '🍒', category: 'fruit', servingLabel: '5 颗（约100g）', grams: 100, groupAmounts: { fruit: 100 }, vitamins: { a: 5, b1: 0.05, b2: 0.05, b6: 0.1, c: 240, e: 0.3, k: 5, folate: 30, niacin: 0.9 }, active: true, note: '维C很高，但干枣糖分浓缩，别当零食不停吃。' },
    // 蛋奶
    { id: 'egg', name: '鸡蛋', emoji: '🥚', category: 'dairyEgg', servingLabel: '1 个（约50g）', grams: 50, groupAmounts: { egg: 50 }, vitamins: { a: 80, b1: 0.03, b2: 0.18, b6: 0.05, b12: 0.45, d: 1.0, e: 0.5, k: 0.2, folate: 25, niacin: 0.1 }, active: true, note: '水煮、蒸蛋都可以，别丢弃蛋黄。' },
    { id: 'milk', name: '纯牛奶', emoji: '🥛', category: 'dairyEgg', servingLabel: '1 盒（250mL）', grams: 250, groupAmounts: { dairy: 250 }, vitamins: { a: 60, b1: 0.1, b2: 0.35, b6: 0.08, b12: 1.1, d: 0.5, e: 0.1, k: 0.5, folate: 12, niacin: 0.3 }, active: true, note: '乳糖不耐受可选无乳糖奶或酸奶；维D是否强化看标签。' },
    { id: 'yogurt', name: '无糖酸奶', emoji: '🥣', category: 'dairyEgg', servingLabel: '1 杯（约150g）', grams: 150, groupAmounts: { dairy: 150 }, vitamins: { a: 40, b1: 0.05, b2: 0.25, b6: 0.05, b12: 0.6, d: 0.3, e: 0.1, k: 0.2, folate: 10, niacin: 0.15 }, active: true, note: '看配料表，优先选无添加糖的酸奶。' },
    { id: 'cheese', name: '奶酪', emoji: '🧀', category: 'dairyEgg', servingLabel: '1 片（约20g）', grams: 20, groupAmounts: { dairy: 150 }, vitamins: { a: 50, b1: 0.01, b2: 0.08, b6: 0.02, b12: 0.3, d: 0.15, e: 0.1, k: 0.5, folate: 5, niacin: 0.1 }, active: true, note: '按约 150mL 液态奶当量估算；钠含量较高，少量即可。' },
    // 鱼禽肉
    { id: 'salmon', name: '三文鱼', emoji: '🐟', category: 'meatFish', servingLabel: '1 掌心（约100g）', grams: 100, groupAmounts: { fish: 100 }, vitamins: { a: 20, b1: 0.2, b2: 0.15, b6: 0.6, b12: 3.2, d: 10, e: 1.5, k: 0.5, folate: 10, niacin: 8 }, active: true, note: '天然维D较好的来源；每周可安排 2 次鱼。' },
    { id: 'hairtail', name: '带鱼', emoji: '🐠', category: 'meatFish', servingLabel: '1 段（约100g可食部）', grams: 100, groupAmounts: { fish: 100 }, vitamins: { a: 20, b1: 0.1, b2: 0.1, b6: 0.3, b12: 2.0, d: 5, e: 1.0, k: 0.2, folate: 8, niacin: 3 }, active: true, note: '清蒸或少油煎，避免反复高温油炸。' },
    { id: 'pork_lean', name: '瘦猪肉', emoji: '🥩', category: 'meatFish', servingLabel: '1 掌心（约75g）', grams: 75, groupAmounts: {}, vitamins: { a: 5, b1: 0.4, b2: 0.15, b6: 0.35, b12: 0.5, d: 0.3, e: 0.2, k: 1, folate: 5, niacin: 4 }, active: true, note: '瘦猪肉的维B1在肉类里较突出。' },
    { id: 'chicken', name: '鸡胸肉', emoji: '🍗', category: 'meatFish', servingLabel: '1 掌心（约100g）', grams: 100, groupAmounts: {}, vitamins: { a: 5, b1: 0.1, b2: 0.1, b6: 0.6, b12: 0.3, d: 0.1, e: 0.3, k: 0.5, folate: 5, niacin: 10 }, active: true, note: '低脂高蛋白，烟酸和维B6都不错。' },
    { id: 'chicken_liver', name: '鸡肝', emoji: '🍖', category: 'meatFish', servingLabel: '1 小份（约20g）', grams: 20, groupAmounts: {}, vitamins: { a: 660, b1: 0.05, b2: 0.35, b6: 0.05, b12: 3.5, c: 4, d: 0.2, e: 0.3, k: 1, folate: 110, niacin: 3 }, active: true, note: '维A很高，偶尔小份即可；孕期先问医生。' },
    { id: 'clam', name: '蛤蜊', emoji: '🦪', category: 'meatFish', servingLabel: '1 小碗（约100g可食部）', grams: 100, groupAmounts: { fish: 100 }, vitamins: { a: 15, b1: 0.03, b2: 0.2, b6: 0.1, b12: 20, c: 5, d: 0.5, e: 0.6, k: 0.5, folate: 10, niacin: 2 }, active: true, note: '维B12很丰富；必须彻底煮熟，贝类过敏者避开。' },
    // 豆类坚果
    { id: 'tofu', name: '北豆腐', emoji: '🍲', category: 'legumeNut', servingLabel: '半块（约100g）', grams: 100, groupAmounts: { soyNut: 20 }, vitamins: { b1: 0.1, b2: 0.05, b6: 0.08, c: 1, e: 0.5, k: 5, folate: 30, niacin: 0.3 }, active: true, note: '按约 20g 干大豆当量估算。' },
    { id: 'soy_milk', name: '无糖豆浆', emoji: '🥛', category: 'legumeNut', servingLabel: '1 杯（250mL）', grams: 250, groupAmounts: { soyNut: 12 }, vitamins: { b1: 0.08, b2: 0.05, b6: 0.05, e: 0.3, folate: 25, niacin: 0.3 }, active: true, note: '不能替代奶类补钙，除非标签标明钙强化。' },
    { id: 'soybeans', name: '熟黄豆', emoji: '🫘', category: 'legumeNut', servingLabel: '1 小把（约30g）', grams: 30, groupAmounts: { soyNut: 30 }, vitamins: { b1: 0.12, b2: 0.07, b6: 0.06, c: 1, e: 0.5, k: 12, folate: 60, niacin: 0.8 }, active: true, note: '可拌菜或煮粥，充分煮熟。' },
    { id: 'almonds', name: '原味杏仁', emoji: '🌰', category: 'legumeNut', servingLabel: '10 颗（约15g）', grams: 15, groupAmounts: { soyNut: 15 }, vitamins: { b1: 0.03, b2: 0.17, b6: 0.02, e: 3.8, folate: 8, niacin: 0.5 }, active: true, note: '选原味、无盐；3 岁以下避免整粒坚果呛噎。' },
    { id: 'peanuts', name: '原味花生', emoji: '🥜', category: 'legumeNut', servingLabel: '1 小把（约20g）', grams: 20, groupAmounts: { soyNut: 20 }, vitamins: { b1: 0.1, b2: 0.03, b6: 0.1, e: 1.6, k: 10, folate: 30, niacin: 2.5 }, active: true, note: '花生过敏者避开；注意霉变花生不能吃。' },
  ];

  const DIET_TARGETS = [
    { key: 'veg', label: '蔬菜', emoji: '🥬', sourceKey: 'vegetable', min: 300, max: 500, unit: 'g/天', tip: '每天不少于 300g，深色蔬菜最好占一半。' },
    { key: 'fruit', label: '水果', emoji: '🍊', sourceKey: 'fruit', min: 200, max: 350, unit: 'g/天', tip: '每天 200–350g，果汁不能代替鲜果。' },
    { key: 'dairy', label: '奶类', emoji: '🥛', sourceKey: 'dairy', min: 300, max: 500, unit: 'mL 当量/天', tip: '每天相当于 300–500mL 液态奶。' },
    { key: 'wholeGrain', label: '全谷物和杂豆', emoji: '🌾', sourceKey: 'wholeGrain', min: 50, max: 150, unit: 'g 生重当量/天', tip: '全谷物和杂豆每天 50–150g，占谷类的一部分。' },
    { key: 'egg', label: '蛋类', emoji: '🥚', sourceKey: 'egg', min: 50, max: null, unit: 'g/天', tip: '大约每天 1 个鸡蛋（每周 300–350g），不弃蛋黄。' },
    { key: 'fish', label: '鱼虾类', emoji: '🐟', sourceKey: 'fish', min: 300, max: 500, unit: 'g/周', tip: '每周最好吃鱼 2 次或 300–500g，可包含部分虾贝。', weekly: true },
    { key: 'soyNut', label: '大豆和坚果', emoji: '🫘', sourceKey: 'soyNut', min: 25, max: 35, unit: 'g 当量/天', tip: '每天 25–35g；大豆按干豆当量、坚果按可食部估算。' },
  ];

  const PLAN = [
    {
      id: 'mon', day: '周一', theme: '元气开场', emoji: '🌞', color: '#FFE8D8',
      meals: [
        { type: '早餐', emoji: '🥣', name: '牛奶燕麦香蕉杯 + 水煮蛋', items: '纯牛奶250mL · 燕麦片40g · 香蕉半根 · 鸡蛋1个' },
        { type: '午餐', emoji: '🍱', name: '彩椒鸡肉杂粮饭 + 清炒西兰花', items: '杂粮饭1小碗 · 鸡胸肉100g · 彩椒100g · 西兰花100g' },
        { type: '加餐', emoji: '🍊', name: '橙子 + 原味杏仁', items: '橙子1个 · 原味杏仁10颗（约15g）' },
        { type: '晚餐', emoji: '🐟', name: '番茄豆腐炖菜 + 清蒸带鱼 + 米饭', items: '带鱼100g · 北豆腐100g · 番茄150g · 菠菜100g · 白米饭1小碗' },
      ],
      focus: ['奶类', '全谷物', '深色蔬菜', '鱼'],
    },
    {
      id: 'tue', day: '周二', theme: '鱼肉日', emoji: '🐟', color: '#E9F6FA',
      meals: [
        { type: '早餐', emoji: '🥪', name: '全麦鸡蛋三明治 + 牛奶', items: '全麦面包2片 · 鸡蛋1个 · 番茄/生菜 · 纯牛奶250mL' },
        { type: '午餐', emoji: '🍛', name: '番茄牛肉烩饭 + 蒜蓉菠菜', items: '白米饭1小碗 · 瘦牛肉75g · 番茄150g · 菠菜100g' },
        { type: '加餐', emoji: '🥝', name: '猕猴桃 + 无糖酸奶', items: '猕猴桃1个 · 无糖酸奶150g' },
        { type: '晚餐', emoji: '🍠', name: '红薯小米粥 + 清蒸三文鱼 + 西兰花', items: '红薯150g · 小米30g · 三文鱼100g · 西兰花100g' },
      ],
      focus: ['水果', '奶类', '鱼', '全谷物'],
    },
    {
      id: 'wed', day: '周三', theme: '菌菇小派对', emoji: '🍄', color: '#FFF2D9',
      meals: [
        { type: '早餐', emoji: '🍓', name: '酸奶草莓燕麦碗 + 水煮蛋', items: '无糖酸奶150g · 草莓150g · 燕麦片40g · 鸡蛋1个' },
        { type: '午餐', emoji: '🍄', name: '香菇鸡胸焖饭 + 清炒油菜', items: '杂粮饭1小碗 · 鸡胸肉100g · 鲜香菇100g · 油菜150g' },
        { type: '加餐', emoji: '🍒', name: '鲜枣 + 原味花生', items: '鲜枣5颗（约100g） · 原味花生一小把（约20g）' },
        { type: '晚餐', emoji: '🌽', name: '玉米 + 蛤蜊蒸蛋 + 蒜蓉菠菜', items: '玉米1根 · 蛤蜊100g · 鸡蛋1个 · 菠菜100g' },
      ],
      focus: ['蔬菜', '豆类坚果', '鱼虾贝类', '水果'],
    },
    {
      id: 'thu', day: '周四', theme: '豆香能量站', emoji: '🫘', color: '#EEF8EC',
      meals: [
        { type: '早餐', emoji: '🥛', name: '无糖豆浆 + 全麦面包 + 鸡蛋 + 橙子', items: '无糖豆浆250mL · 全麦面包2片 · 鸡蛋1个 · 橙子1个' },
        { type: '午餐', emoji: '🍚', name: '彩椒瘦肉杂粮饭 + 番茄蛋花汤', items: '杂粮饭1小碗 · 瘦猪肉75g · 彩椒100g · 番茄150g · 鸡蛋半个' },
        { type: '加餐', emoji: '🥛', name: '纯牛奶', items: '纯牛奶250mL' },
        { type: '晚餐', emoji: '🍗', name: '南瓜小米粥 + 香菇蒸鸡 + 蒜蓉西兰花', items: '南瓜150g · 小米30g · 鸡腿肉100g · 鲜香菇50g · 西兰花100g' },
      ],
      focus: ['豆类', '全谷物', '蔬菜', '奶类'],
    },
    {
      id: 'fri', day: '周五', theme: '彩虹蔬果日', emoji: '🌈', color: '#FDEEF4',
      meals: [
        { type: '早餐', emoji: '🍠', name: '牛奶燕麦杯 + 红薯 + 水煮蛋', items: '纯牛奶250mL · 燕麦片40g · 红薯150g · 鸡蛋1个' },
        { type: '午餐', emoji: '🍅', name: '杂粮饭 + 番茄炖鸡腿 + 蒜蓉菠菜', items: '杂粮饭1小碗 · 鸡腿肉100g · 番茄150g · 菠菜100g' },
        { type: '加餐', emoji: '🍎', name: '苹果 + 原味杏仁', items: '苹果1个 · 原味杏仁10颗（约15g）' },
        { type: '晚餐', emoji: '🍲', name: '全麦馒头 + 香菇豆腐煲 + 清炒胡萝卜', items: '全麦馒头1个 · 北豆腐100g · 鲜香菇100g · 胡萝卜100g · 彩椒50g' },
      ],
      focus: ['全谷物', '深色蔬菜', '豆类坚果', '奶类'],
    },
    {
      id: 'sat', day: '周六', theme: '周末慢慢吃', emoji: '🥞', color: '#FFF6DA',
      meals: [
        { type: '早餐', emoji: '🥞', name: '香蕉燕麦松饼 + 牛奶 + 猕猴桃', items: '香蕉1根 · 燕麦片40g · 鸡蛋半个 · 纯牛奶250mL · 猕猴桃1个' },
        { type: '午餐', emoji: '🍤', name: '虾仁彩椒杂粮饭 + 清炒西兰花', items: '杂粮饭1小碗 · 虾仁75g · 彩椒100g · 西兰花100g' },
        { type: '加餐', emoji: '🍓', name: '草莓 + 无糖酸奶', items: '草莓150g · 无糖酸奶150g' },
        { type: '晚餐', emoji: '🐟', name: '清蒸鲈鱼 + 凉拌菠菜豆腐 + 玉米', items: '鲈鱼100g · 菠菜100g · 北豆腐100g · 玉米1根' },
      ],
      focus: ['鱼', '奶类', '水果', '蔬菜'],
    },
    {
      id: 'sun', day: '周日', theme: '全家暖锅日', emoji: '🍲', color: '#F0EEFF',
      meals: [
        { type: '早餐', emoji: '🧀', name: '全麦奶酪蛋卷 + 牛奶 + 橙子', items: '全麦面包2片 · 奶酪1片 · 鸡蛋1个 · 纯牛奶250mL · 橙子1个' },
        { type: '午餐', emoji: '🍛', name: '番茄牛腩杂粮饭 + 清炒西兰花 + 紫菜蛋花汤', items: '杂粮饭1小碗 · 牛腩75g · 番茄150g · 西兰花100g · 鸡蛋半个 · 紫菜少量' },
        { type: '加餐', emoji: '🫘', name: '熟黄豆 + 苹果', items: '熟黄豆30g · 苹果1个' },
        { type: '晚餐', emoji: '🍲', name: '番茄豆腐煲 + 玉米 + 清炒芥蓝', items: '北豆腐100g · 番茄150g · 玉米1根 · 芥蓝150g · 瘦猪肉50g' },
      ],
      focus: ['蔬菜', '豆类', '奶类', '全谷物'],
    },
  ];

  const SHOPPING = [
    {
      group: '谷薯与主食', emoji: '🌾', items: [
        { id: 's_rice', name: '大米', amount: '约 1.5 kg' },
        { id: 's_mixed', name: '杂粮米（糙米、黑米、燕麦米等）', amount: '约 1 kg', note: '可按喜好混合' },
        { id: 's_oats', name: '原味燕麦片', amount: '1 袋（约 500 g）' },
        { id: 's_millet', name: '小米', amount: '约 250 g' },
        { id: 's_bread', name: '全麦面包', amount: '1 袋（约 8–10 片）' },
        { id: 's_mantou', name: '全麦馒头', amount: '4–6 个' },
        { id: 's_corn', name: '鲜玉米', amount: '4–5 根' },
        { id: 's_sweetpotato', name: '红薯', amount: '4–5 个（约 1 kg）' },
        { id: 's_pumpkin', name: '南瓜', amount: '1 个（约 1 kg）' },
      ],
    },
    {
      group: '蔬菜', emoji: '🥬', items: [
        { id: 's_broccoli', name: '西兰花', amount: '3–4 颗', note: '分两次买更新鲜' },
        { id: 's_greens', name: '深绿叶菜（菠菜、油菜、芥蓝）', amount: '2–3 把', note: '按 2–3 天量分次买' },
        { id: 's_tomato', name: '番茄', amount: '8–10 个' },
        { id: 's_pepper', name: '彩椒', amount: '4–5 个' },
        { id: 's_carrot', name: '胡萝卜', amount: '4–5 根' },
        { id: 's_mushroom', name: '鲜香菇', amount: '约 500 g' },
        { id: 's_lettuce', name: '生菜', amount: '1 颗' },
        { id: 's_aroma', name: '葱、姜、蒜', amount: '按家里存量补' },
      ],
    },
    {
      group: '水果', emoji: '🍊', items: [
        { id: 's_orange', name: '橙子', amount: '5–6 个' },
        { id: 's_kiwi', name: '猕猴桃', amount: '5–6 个' },
        { id: 's_strawberry', name: '草莓', amount: '约 300 g', note: '分次买，不耐放' },
        { id: 's_banana', name: '香蕉', amount: '5–6 根' },
        { id: 's_apple', name: '苹果', amount: '3–4 个' },
        { id: 's_jujube', name: '鲜枣（应季可选）', amount: '约 300 g' },
      ],
    },
    {
      group: '鱼禽肉蛋', emoji: '🐟', items: [
        { id: 's_egg', name: '鸡蛋', amount: '20–24 个' },
        { id: 's_chicken', name: '鸡胸肉', amount: '约 500 g', note: '可分装冷冻' },
        { id: 's_pork', name: '瘦猪肉', amount: '约 300 g' },
        { id: 's_beef', name: '瘦牛肉 / 牛腩', amount: '约 300 g' },
        { id: 's_chicken_thigh', name: '鸡腿肉', amount: '约 300 g' },
        { id: 's_salmon', name: '三文鱼', amount: '约 200 g', note: '可分装冷冻，按需取用' },
        { id: 's_hairtail', name: '带鱼', amount: '约 300 g' },
        { id: 's_perch', name: '鲈鱼', amount: '1 条（约 500 g）' },
        { id: 's_clam', name: '蛤蜊', amount: '约 300–500 g', note: '买吐净沙的，彻底煮熟' },
        { id: 's_shrimp', name: '虾仁', amount: '约 150 g' },
      ],
    },
    {
      group: '奶类、豆类和坚果', emoji: '🥛', items: [
        { id: 's_milk', name: '纯牛奶', amount: '约 2 L', note: '按 2–3 人份估算，可按人数加量' },
        { id: 's_yogurt', name: '无糖酸奶', amount: '4–6 杯（150 g/杯）' },
        { id: 's_cheese', name: '奶酪片', amount: '1 小包' },
        { id: 's_soybean', name: '干黄豆', amount: '约 500 g', note: '做豆浆、煮黄豆' },
        { id: 's_tofu', name: '北豆腐', amount: '4–5 盒（约 1.5 kg）', note: '分次买' },
        { id: 's_almond', name: '原味杏仁', amount: '约 150 g' },
        { id: 's_peanut', name: '原味花生', amount: '约 150 g' },
      ],
    },
    {
      group: '调味与厨房补充', emoji: '🧂', items: [
        { id: 's_oil', name: '食用油（菜籽油、橄榄油等）', amount: '按存量补', note: '每天 25–30 g 即可' },
        { id: 's_salt', name: '盐、酱油、醋', amount: '按需', note: '盐每天不超过 5 g' },
        { id: 's_seaweed', name: '紫菜小包', amount: '1 袋' },
        { id: 's_starch', name: '淀粉、胡椒等', amount: '按需' },
        { id: 's_lemon', name: '柠檬（可选）', amount: '半个', note: '去腥、调味' },
      ],
    },
  ];

  const PLAN_TIPS = [
    '这份一周餐单面向一般健康家庭，份量按 2–3 人估算；孩子、老人食量不同，按“小份多样、不强迫吃完”调整。',
    '牛奶不耐受：可换无乳糖奶或无糖酸奶；牛奶过敏：不要直接换豆浆，先咨询医生或营养师如何保证钙和蛋白质。',
    '鸡蛋过敏：用豆腐、鱼、禽肉等轮换，并请医生/营养师评估；3 岁以下避免整粒坚果，可磨成粉少量加入辅食。',
    '鱼虾贝类过敏：换成鸡蛋、瘦肉、豆制品，但仍需和医生/营养师讨论整体膳食；贝类一定要彻底煮熟。',
    '正在备孕、怀孕、哺乳，或有慢性病、长期用药、婴幼儿喂养问题：先让医生/营养师评估，不要直接照搬餐单或自行加补剂。',
    '食材可以同类互换：菠菜可换油菜/芥蓝，橙子可换猕猴桃/草莓，三文鱼可换鲈鱼/带鱼，不必追求昂贵食材。',
  ];

  const ARTICLES = [
    {
      id: 'symptoms', title: '牙龈出血、手上倒刺……是缺维生素吗？', category: '看懂身体信号', emoji: '🔎',
      summary: '身体的很多小信号都容易被归咎于“缺维生素”，但它们往往并不特异。先学会分辨，能少走很多弯路。',
      color: '#FFE7D9', soft: '#FFF4EC', readMinutes: 4, status: 'published', updatedAt: '2026-12-20',
      sources: ['dri', 'guide', 'nihC', 'nhsB12'], correctionNote: '', correctionAt: '',
      body: [
        '“最近牙龈老出血，是不是缺维C？”“手上长倒刺，是不是缺维B？”……这些疑问很常见。维生素确实参与身体各种功能，但**大多数常见小症状并不是维生素缺乏的特异信号**。',
        '## 为什么不能靠症状“对号入座”？',
        '一种症状可能对应很多原因。比如牙龈出血，最常见的原因其实是牙菌斑和牙周问题；手脚麻木可能与糖尿病、神经受压、甲状腺疾病有关。反过来，有些人已经明显缺乏，早期却只有乏力这种“说不清”的表现。',
        '## 三个更靠谱的观察角度',
        '- **看持续时间和严重程度**：偶尔一次和持续数周、逐渐加重，意义完全不同。\n- **看整体饮食模式**：不是某一天没吃蔬菜，而是连续几周、几个月的饮食结构。\n- **看高风险背景**：严格素食、胃肠手术、长期大量饮酒、长期用某些药物等，比单个症状更有提示价值。',
        '## 先别急着买补剂',
        '自行长期大剂量服用维生素并非“反正多余会排掉”。维A、维D、维E等脂溶性维生素会在体内蓄积；维B6长期大剂量可损伤周围神经；大剂量叶酸还可能掩盖维B12缺乏。',
        '> 如果出现胸痛、呼吸困难、晕厥、严重出血、突然视力下降、肢体无力或言语不清、意识异常，请立即拨打 120 或前往急诊，不要等待自测结果。',
        '## 可以怎么做？',
        '1. 用 3 天饮食记录看看蔬果、全谷、奶类、鱼蛋豆够不够。\n2. 在“风险自测”里整理症状、饮食、日晒和用药，生成一份非诊断性的关注方向。\n3. 把结果带到全科、儿科、营养科或相应专科，和医生一起决定要不要检查。',
      ].join('\n\n'),
    },
    {
      id: 'vitamin-d', title: '维生素D：晒太阳和吃饭，哪个更靠谱？', category: '常见营养素', emoji: '☀️',
      summary: '它常被称为“阳光维生素”：皮肤晒太阳能合成，但天然食物来源有限。怎么理解参考摄入量和过量风险？',
      color: '#FFF0C2', soft: '#FFF8E3', readMinutes: 5, status: 'published', updatedAt: '2026-12-20',
      sources: ['dri', 'wsFat', 'nihD', 'nhsD'], correctionNote: '', correctionAt: '',
      body: [
        '维生素D最特别的地方是：它既可以从食物里来，也可以由皮肤在阳光紫外线B（UVB）照射下合成。也正因为如此，它常被称为“阳光维生素”。',
        '## 它主要管什么？',
        '维生素D帮助肠道吸收钙和磷，维持血钙稳定，支持骨骼正常矿化。严重缺乏时，婴幼儿可能发生佝偻病，成人可能出现骨软化症；老年人缺乏还与跌倒和骨折风险增加有关。',
        '## 吃和晒，各自能提供多少？',
        '- **天然食物**：高脂鱼（如三文鱼、沙丁鱼）、蛋黄、动物肝脏含维D；部分奶、植物奶和早餐谷物会强化维D，具体看营养标签。\n- **日晒**：皮肤接受UVB照射后可以合成维D。但纬度、季节、云层、空气污染、衣服遮盖、防晒霜、肤色和年龄都会影响合成量。\n- **日常参考**：普通健康成人每天 10 μg（400 IU）；65 岁及以上每天 15 μg（600 IU）。这是膳食参考摄入量，不是让所有人都去吃补剂的处方。',
        '## “多晒晒”也有边界',
        '在户外活动时做好时间管理，避免晒伤和长时间暴晒；婴幼儿应避免阳光直射，更不能使用晒黑床。冬天或长期室内活动时，不能只靠“周末补晒”。',
        '> 是否需要 25-羟维生素D检测、是否需要补充以及补多少，应由医生或营养师结合年龄、症状、日晒、疾病和用药决定。健康人不需要频繁检测。',
        '## 过量是什么样？',
        '维D是脂溶性的。长期大剂量补充可导致高钙血症，出现恶心、呕吐、口渴、便秘、乏力、意识混乱和肾脏损害。成人可耐受最高摄入量是 50 μg/天（2000 IU/天），儿童按年龄更低。',
        '- 不要把“今天没晒太阳”当作自行加量的理由。\n- 不要同时吃多种含维D的复合补剂。\n- 纯母乳喂养婴儿的维D补充，请按儿科医生建议进行。',
        '## 一句话记住',
        '均衡饮食 + 适度户外活动是基础；检测和补充，交给专业评估，而不是凭感觉“多补一点”。',
      ].join('\n\n'),
    },
    {
      id: 'vitamin-a-safety', title: '维生素A不是越多越好：肝脏和孕期要格外留意', category: '安全用药', emoji: '🥕',
      summary: '维生素A对视力、皮肤和免疫都重要，但“预成型维A”补多了会蓄积，孕期尤其不能自行加量。',
      color: '#FFE3CF', soft: '#FFF2E7', readMinutes: 5, status: 'published', updatedAt: '2026-12-20',
      sources: ['dri', 'wsFat', 'whoA', 'nihA'], correctionNote: '', correctionAt: '',
      body: [
        '说到维生素A，很多人先想到“护眼”“夜盲”。这没错，但维A也是最需要留意过量风险的维生素之一。',
        '## 两种来源，风险不一样',
        '- **预成型维A**：视黄醇、视黄醇酯，主要来自动物肝脏、蛋黄、奶和某些补充剂。摄入过多会在肝脏蓄积。\n- **维A原类胡萝卜素**：如β-胡萝卜素，来自胡萝卜、南瓜、红薯、深色蔬菜。身体会按需要转化，通常不是过量风险的重点。',
        '## 缺乏和过量都可能“伤眼”',
        '缺乏时，最早可能出现暗适应变慢、夜间视物困难，严重时出现干眼症、角膜损伤。过量时则可能出现头痛、视力模糊、恶心、皮肤干燥、肝损伤等。也就是说，“眼睛不舒服就补维A”并不安全，先弄清原因更重要。',
        '## 这些情况尤其要小心',
        '- **备孕、怀孕、哺乳期**：大剂量预成型维A在孕期可能增加胎儿发育异常风险。需要补充时，必须由产科医生或营养师评估，不要自行服用维A或含维A的复合补剂。\n- **动物肝脏**：维A密度很高，偶尔小份即可，不要天天大量吃。\n- **长期服用多种补剂的人**：注意标签上的“视黄醇”“视黄醇棕榈酸酯”“醋酸视黄酯”，避免叠加。',
        '成人可耐受最高摄入量（UL）为 3000 μg RAE/天，指食物、饮品和补充剂的总和。这个数值不是“建议吃到这么多”，而是健康人群长期每日摄入的安全上限参考。',
        '> β-胡萝卜素补充剂也不是“天然就随便吃”。有吸烟史的人尤其不应自行大剂量补充β-胡萝卜素。',
        '## 日常怎么吃更稳妥？',
        '每天吃够深色蔬菜，适量搭配橙黄色蔬果、蛋奶和鱼禽肉；动物肝脏偶尔小份。孩子若出现夜间看不清、眼干、反复眼红眼痛，或生长明显落后，请先看眼科或儿科，而不是自行买“护眼维生素”。',
      ].join('\n\n'),
    },
    {
      id: 'picky-eaters', title: '孩子挑食，先别急着“补”：从一周餐桌开始', category: '儿童喂养', emoji: '🍽️',
      summary: '不爱吃青菜、只挑几样食物，是很多家庭的日常。与其追着喂或先买补剂，不如先调整喂养方式和餐桌环境。',
      color: '#E7F5E7', soft: '#F2FAF2', readMinutes: 6, status: 'published', updatedAt: '2026-12-20',
      sources: ['guide', 'dri', 'cdc'], correctionNote: '', correctionAt: '',
      body: [
        '“孩子不爱吃菜，会不会缺维生素？”“要不要先补点复合维生素？”面对挑食，焦虑很正常。大多数时候，问题不是缺一味“开胃药”，而是需要更有耐心、更有结构的喂养。',
        '## 先分清：挑食 vs 需要就医',
        '多数孩子会经历阶段性的挑食或“食物恐惧”，随着反复接触会慢慢接受新食物。但如果有以下情况，建议尽快看儿科或营养科：',
        '- 体重不增、下降，或身高增长明显落后；\n- 长期只吃极少数食物，影响正常吃饭和社交；\n- 吞咽困难、反复呕吐、腹痛、腹泻或便血；\n- 明显乏力、面色苍白、注意力差。',
        '## 比“补”更重要的几件事',
        '- **家长决定吃什么、什么时候吃，孩子决定吃多少**。不追喂、不强迫“光盘”，也不要用零食或玩具交换。\n- **反复、无压力地接触新食物**。同一种蔬菜可以换颜色、形状、做法，和小伙伴或家人一起吃，常常比单独被盯着吃更有效。\n- **小份呈现，搭配熟悉食物**。先放一小口在盘子里，不要求吃完；允许孩子摸、闻、尝一点点。\n- **家长做好示范**。全家尽量吃相似的饭菜，少在孩子面前评价“这个不好吃”。\n- **控制果汁、含糖饮料和零食**。饭前 1 小时尽量不吃零食；白水是最好的饮料。\n- **固定用餐时间，减少屏幕干扰**。一顿饭 20–30 分钟，结束后平和收走，不额外用零食补偿。',
        '## 一周餐桌怎么安排？',
        '可以和孩子一起看“饮食探险”里的一周餐单：每天有蔬菜、水果、奶类、全谷、蛋和豆类，每周安排 2 次左右鱼虾。让孩子参与买菜、洗菜、摆盘，往往比讲道理更管用。',
        '> 不要自行长期给孩子吃高剂量维生素或“开胃保健品”。孩子的补充方案应由儿科医生或注册营养师根据年龄、体重、饮食和生长情况决定。',
        '## 给家长的定心丸',
        '孩子的食量会波动，一顿吃得少并不代表营养不良。看一周甚至一个月的平均，比盯着一顿饭更重要。如果担心生长或营养，请带上生长记录和 3 天饮食记录去咨询，而不是只问“吃什么补”。',
      ].join('\n\n'),
    },
    {
      id: 'b12-vegan', title: '严格素食，为什么要特别关注维生素B12？', category: '特殊人群', emoji: '🌱',
      summary: '维B12几乎只来自动物性食物和强化食品。严格素食并不必然缺，但需要认真、可靠地安排来源。',
      color: '#E4F1FD', soft: '#F1F8FE', readMinutes: 5, status: 'published', updatedAt: '2026-12-20',
      sources: ['dri', 'wsWater', 'nihB12', 'nhsB12'], correctionNote: '', correctionAt: '',
      body: [
        '维生素B12是一个很特别的B族维生素：天然食物中，它几乎只由微生物合成，并主要存在于动物性食物里。植物本身不会制造有活性的维B12。',
        '## 它有什么用？',
        '维B12参与红细胞生成和神经纤维髓鞘的维护。缺乏时可出现乏力、面色苍白等贫血表现，也可能有舌头红痛、口腔溃疡、手脚麻木、走路不稳、记忆力下降等神经系统表现。**神经症状可能在贫血不明显时就出现**，所以不能“等贫血了再说”。',
        '## 严格素食者的风险在哪？',
        '如果严格素食且没有规律摄入维B12强化食品或补充剂，长期下来维B12摄入很可能不足。风险更高的还包括：曾做胃肠/减重手术、回肠疾病、长期服用二甲双胍或抑酸药、以及严格素食母亲的纯母乳喂养婴儿。',
        '## 哪些是可靠来源？',
        '- **强化食品**：部分植物奶、早餐谷物、营养酵母会强化维B12，购买时看营养标签和具体含量。\n- **补充剂**：在医生或营养师指导下选择，不要自行叠加多种产品。\n- **不能当作可靠来源的**：海藻、螺旋藻、发酵豆制品（如腐乳、豆豉）、红枣、菠菜。它们要么不含维B12，要么含的是没有活性的类似物。',
        '> 备孕、孕期和哺乳期的严格素食者，应尽早与产科医生或营养师讨论维B12等营养安排；不要等到有症状才处理。',
        '## 发现手脚麻木怎么办？',
        '新出现的手脚麻木、走路不稳、明显健忘或性格改变，都应尽快就医。医生可能会查血常规、血清维B12；结果处于临界值时，可能还需要同型半胱氨酸、甲基丙二酸等检查。不要自行先吃大剂量维B12“试试看”。',
        '## 记住这三句话',
        '1. 素食可以吃得很健康，但维B12需要被认真规划。\n2. 看标签，选择明确强化维B12的食品；海藻和发酵豆制品不能替代。\n3. 检测、补充和复查，让医生或注册营养师一起参与。',
      ].join('\n\n'),
    },
    {
      id: 'lab-d', title: '看懂25-羟维生素D化验单：不是越高越好', category: '检查解读', emoji: '🧪',
      summary: '拿到报告看到箭头，先别自己加量或停药。25(OH)D 怎么理解、哪些人需要查、复查注意什么？',
      color: '#ECE8FA', soft: '#F6F3FD', readMinutes: 5, status: 'published', updatedAt: '2026-12-20',
      sources: ['dri', 'wsFat', 'nihD', 'nhsD'], correctionNote: '', correctionAt: '',
      body: [
        '25-羟维生素D，常写作 25(OH)D，是医生评估维D营养状况最常用的血液指标。它反映的是“身体里有多少维D原料”，而不是某个器官立刻的功能好坏。',
        '## 哪些人需要考虑检测？',
        '不是每个人都需要查。医生通常会关注这些情况：日晒很少、纯母乳喂养婴儿、老年人、有骨质疏松或反复跌倒、慢性肾病或肝病、胃肠吸收不良、做过减重手术、长期使用某些药物，或已经出现骨痛、肌无力等表现的人。',
        '## 报告单怎么看？',
        '不同实验室、不同指南的参考区间和单位不完全相同，通常使用 nmol/L 或 ng/mL（1 ng/mL ≈ 2.5 nmol/L）。一般而言，明显偏低提示缺乏风险，明显偏高则要警惕过量或检测干扰。**不要拿一张化验单自行诊断，也不要只凭一个箭头决定补多少。**',
        '- 血清 25(OH)D 受近期补充剂、季节、日晒和炎症等影响，需要结合个人情况解读。\n- 骨健康还与钙摄入、运动、激素、肾功能等有关，不能只盯着维D一项。\n- 医生会根据你的风险决定是否复查，健康人不需要频繁检测。',
        '## 三个常见误区',
        '**误区一：数值越高越好。** 不是。维D是脂溶性的，长期大剂量可导致高钙血症和肾损害。成人可耐受最高摄入量为 50 μg/天（2000 IU/天）。',
        '**误区二：缺了就自己吃大剂量。** 严重缺乏的治疗方案需要医生根据年龄、体重、病因和合并用药制定；自行大剂量可能延误病因处理或导致过量。',
        '**误区三：复查前自行加量。** 复查是为了评估原有方案是否合适，自行加量会让结果难以判断。是否调整、何时复查，听医生的。',
        '> 如果正在服用含维D的补剂或复合维生素，看医生时带上包装或拍照，帮助医生计算总剂量。不要同时叠加多种产品。',
      ].join('\n\n'),
    },
  ];

  const FAQS = [
    {
      q: '这个自测能告诉我“缺哪种维生素”吗？',
      a: '不能。它只根据你填写的症状、饮食、日晒、年龄和用药，整理出值得和医生或营养师讨论的方向。很多症状并不特异，确诊需要专业评估，必要时还要结合检查。',
    },
    {
      q: '测出来“建议评估”，我需要马上买补剂吗？',
      a: '不需要，也不建议。本站不推荐任何补剂品牌、剂量或购买链接。先带着结果去全科、儿科或营养科评估；如果已经在吃补剂，带上包装让医生核对总剂量。',
    },
    {
      q: '孩子可以自己用这个网站吗？',
      a: '建议由家长或监护人陪同。未满 18 岁或无法理解页面的孩子，请在成人帮助下填写。涉及孩子的生长、喂养和用药，最终应由儿科医生或营养师评估。',
    },
    {
      q: '我的健康信息会被上传吗？',
      a: '这是本地静态原型：评估、饮食日记、提醒和收藏只保存在你当前浏览器的 localStorage 中，不会发送到服务器，也没有账号系统。你可以在“我的记录 → 隐私与数据”导出或删除全部本机数据。',
    },
  ];

  const CHECKS = [
    {
      id: 'cbc', name: '血常规', emoji: '🩸', sample: '静脉血',
      what: '看红细胞、血红蛋白、白细胞、血小板等。可发现贫血及其大致类型，例如小细胞性或大细胞性贫血。',
      note: '血常规不能直接诊断某一种维生素缺乏，但能提示“有没有贫血、要不要继续查”。',
    },
    {
      id: 'ferritin', name: '铁蛋白', emoji: '🧲', sample: '静脉血',
      what: '反映体内储存铁的水平；偏低常提示缺铁，是贫血鉴别中很常见的一项。',
      note: '铁蛋白不是维生素。感染、炎症、肝病等也会让它升高，需结合血常规等一起看。',
    },
    {
      id: 'b12', name: '维生素 B12', emoji: '🧬', sample: '静脉血',
      what: '血清维B12是常用的初筛指标。医生可能同时查血常规、叶酸，必要时查同型半胱氨酸或甲基丙二酸。',
      note: '结果处于“临界值”时不一定正常，也不一定就是缺乏；请让医生结合症状、饮食和用药判断。',
    },
    {
      id: 'folate', name: '叶酸', emoji: '🌿', sample: '静脉血',
      what: '可查血清叶酸和/或红细胞叶酸，后者更能反映较长期的叶酸水平；通常需要和维B12一起评估。',
      note: '近期吃很多绿叶菜或补充剂会影响结果；不要自行停用医生开的药来“测准”。',
    },
    {
      id: 'd25', name: '25-羟维生素D', emoji: '☀️', sample: '静脉血',
      what: '评估维D营养状况的常用指标，写作 25(OH)D。常用于有缺乏风险或相关症状的人，不是所有人的常规筛查。',
      note: '不同实验室参考区间略有差异；结果偏高时警惕过量，偏低时是否需要治疗及剂量由医生决定。',
    },
    {
      id: 'retinol', name: '血清视黄醇（维A）', emoji: '🥕', sample: '静脉血',
      what: '只在医生怀疑维A缺乏、脂肪吸收不良或相关症状时考虑；不是常规体检项目。',
      note: '炎症、感染和肝脏疾病会影响结果；不要因为眼干就自行要求检测或补充高剂量维A。',
    },
  ];

  const HOSPITAL_GUIDE = [
    { situation: '说不清哪里不舒服，想先做整体评估', department: '全科医学科 / 普通内科', icon: '🩺', note: '适合作为第一站；医生会根据情况转诊。' },
    { situation: '孩子（未满 18 岁）挑食、生长慢、反复不适', department: '儿科 / 儿童营养门诊', icon: '🧒', note: '带上生长曲线、喂养记录和正在吃的补充剂。' },
    { situation: '饮食结构长期不合理，想改善饮食', department: '临床营养科 / 营养门诊', icon: '🥗', note: '可带 3 天饮食记录；营养师可做膳食评估。' },
    { situation: '备孕、怀孕或哺乳期', department: '妇产科 / 产科营养门诊', icon: '🤰', note: '孕期不要自行使用含高剂量维A的补剂。' },
    { situation: '牙龈反复出血、口腔溃疡不愈', department: '口腔科（必要时全科/血液科）', icon: '🦷', note: '牙龈出血先排查牙周问题；溃疡超过 2–3 周不愈应就医。' },
    { situation: '手脚麻木、走路不稳、明显健忘', department: '神经内科（或全科首诊）', icon: '🧠', note: '新发或加重的神经症状不要只靠补维生素。' },
    { situation: '长期腹泻、胃肠手术、吸收不良', department: '消化内科 / 临床营养科', icon: '🫄', note: '带上手术记录、用药清单和体重变化。' },
    { situation: '慢性肾病、透析或长期用多种药', department: '肾内科 / 相应专科 + 营养科', icon: '💊', note: '补充剂剂量必须由医生/营养师个体化决定。' },
  ];

  const HOME_FOCUS = ['a', 'd', 'b12', 'c', 'folate', 'b2', 'd'];
  const HOME_DEFICIENCY_ENTRIES = [
    { vitamin: 'a', label: '暗处看不清、眼睛干', emoji: '🌙', note: '也可能与近视、干眼症等有关' },
    { vitamin: 'b2', label: '口角反复开裂、舌头痛', emoji: '👄', note: '不一定是“上火”，别只补一种' },
    { vitamin: 'b12', label: '手脚发麻、乏力健忘', emoji: '🖐️', note: '神经症状应尽早就医评估' },
    { vitamin: 'c', label: '牙龈容易出血', emoji: '🪥', note: '牙周问题更常见，别忘看牙医' },
    { vitamin: 'd', label: '骨疼、肌肉没劲', emoji: '🦴', note: '孩子腿弯、走路晚要尽快看儿科' },
    { vitamin: 'folate', label: '备孕、孕期营养准备', emoji: '🌱', note: '请让医生给出个体化方案' },
    { vitamin: 'b1', label: '总是累、胃口差', emoji: '🌾', note: '长期大量饮酒者更要留意' },
    { vitamin: 'a', label: '孩子生长慢、反复感染', emoji: '🌱', note: '原因很多，先做整体评估' },
  ];

  root.VITA_DATA = {
    META, SOURCES, REF_GROUPS, REF, VITAMINS, SYMPTOMS, RED_FLAGS, URGENT_FLAGS, STAGE_OPTIONS,
    FACTOR_GROUPS, RISK_RULES, FOOD_CATEGORIES, FOODS, DIET_TARGETS, PLAN, SHOPPING, PLAN_TIPS,
    ARTICLES, FAQS, CHECKS, HOSPITAL_GUIDE, HOME_FOCUS, HOME_DEFICIENCY_ENTRIES,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.VITA_DATA;
})(typeof window !== 'undefined' ? window : globalThis);
