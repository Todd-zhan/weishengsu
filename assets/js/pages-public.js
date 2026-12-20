/* 维他星 · 公开内容页：首页、维生素图鉴、营养小报、关于与政策、反馈 */
(function (root) {
  'use strict';
  const VS = root.VS, D = VS.D, E = VS.E, store = VS.store, U = VS.U;
  const { esc, attr, icon: ic, vitAvatar } = U;
  const S = VS.S, ui = VS.ui, P = VS.pages, A = VS.actions, F = VS.forms;
  const safeColor = (c, f = '#FF8B5C') => /^#[0-9a-fA-F]{6}$/.test(String(c || '')) ? c : f;
  VS.safeColor = safeColor;

  function publishedVitamins() {
    return S().content.vitamins.filter((v) => v.status !== 'withdrawn' && v.status !== 'draft');
  }
  function getVitamin(id) { return S().content.vitamins.find((v) => v.id === id) || null; }
  function getArticle(id) { return S().content.articles.find((a) => a.id === id) || null; }
  function publishedArticles() { return S().content.articles.filter((a) => (a.status || 'published') === 'published'); }
  VS.getVitamin = getVitamin; VS.getArticle = getArticle; VS.publishedVitamins = publishedVitamins; VS.publishedArticles = publishedArticles;

  function primaryRef(v) {
    const ref = D.REF[v.id];
    if (!ref) return { valueText: '—', type: '', unit: '', short: '—', ulText: '—', adultNote: '' };
    const i = 8; // 18–29 岁；18–49 岁数值相同
    const type = i < (ref.aiUntil || 0) ? 'AI' : 'RNI';
    const m = ref.male[i], f = ref.female[i], ul = ref.ul[i];
    let short, valueText;
    if (v.id === 'd') {
      short = '10 μg（400 IU）';
      valueText = '10 μg（400 IU）';
    } else if (m === f) {
      short = `${m} ${ref.unit}`;
      valueText = `${m} ${ref.unit}`;
    } else {
      short = `男 ${m} · 女 ${f} ${ref.unit}`;
      valueText = `男 ${m} / 女 ${f} ${ref.unit}`;
    }
    let ulText = '未制定 UL';
    if (ul !== null && ul !== undefined) {
      if (v.id === 'a') ulText = '3000 μg RAE';
      else if (v.id === 'd') ulText = '50 μg（2000 IU）';
      else if (v.id === 'b6') ulText = '60 mg（50 岁及以上 55 mg）';
      else if (v.id === 'niacin') ulText = '35 mg NE';
      else ulText = `${ul} ${ref.ulUnit || ref.unit}`;
    }
    const adultNote = v.id === 'd' ? '65 岁及以上 15 μg（600 IU）' : (m === f ? `18–49 岁 · ${type}` : `18–49 岁 · ${type}（男 / 女）`);
    return { valueText, short, type, unit: ref.unit, ulText, adultNote };
  }
  VS.primaryRef = primaryRef;

  function refTable(v) {
    const ref = D.REF[v.id];
    if (!ref) return '';
    const rows = D.REF_GROUPS.map((g, i) => {
      const type = i < (ref.aiUntil || 0) ? 'AI' : 'RNI';
      const m = ref.male[i], f = ref.female[i];
      const ul = ref.ul[i];
      const badge = `<span class="ref-badge ref-badge--${type.toLowerCase()}">${type}</span>`;
      const ulText = ul === null || ul === undefined ? '<span class="muted">未制定</span>' : `${ul} ${esc(ref.ulUnit || ref.unit)}`;
      return `<tr><th scope="row">${esc(g.label)}</th><td>${m} ${badge}</td><td>${f} ${badge}</td><td>${ulText}</td></tr>`;
    }).join('');
    return `<div class="ref-table-wrap"><table class="ref-table">
      <caption class="sr-only">${esc(v.name)}各年龄组的每日参考摄入量与可耐受最高摄入量</caption>
      <thead><tr><th scope="col">人群</th><th scope="col">男</th><th scope="col">女</th><th scope="col">可耐受最高摄入量（UL）</th></tr></thead>
      <tbody>${rows}</tbody></table></div>
      <p class="ref-footnote">单位：${esc(ref.unit)}/天（UL 同单位）。<strong>RNI</strong> 推荐摄入量，<strong>AI</strong> 适宜摄入量；未制定 UL 不代表大剂量安全。${v.id === 'd' ? '换算：10 μg = 400 IU，15 μg = 600 IU，50 μg = 2000 IU。' : ''}孕期、哺乳期、婴幼儿及疾病状态需个体化评估，不直接套用本表。</p>`;
  }
  VS.refTable = refTable;

  // ================= 首页 =================
  P.home = () => {
    const vits = publishedVitamins();
    const homeIds = ['a', 'd', 'b12', 'c', 'folate', 'b2'];
    const featured = homeIds.map(getVitamin).filter((v) => v && v.status !== 'withdrawn').slice(0, 6);
    const allPublished = new Set(vits.map((v) => v.id));
    const entries = D.HOME_DEFICIENCY_ENTRIES.filter((e) => allPublished.has(e.vitamin));
    const entrySymptoms = ['vision', 'cracks', 'numbness', 'bleeding_gums', 'bone_pain', null, 'fatigue', 'poor_appetite'];
    const symptomCards = entries.map((e, idx) => {
      const v = getVitamin(e.vitamin);
      const sym = entrySymptoms[D.HOME_DEFICIENCY_ENTRIES.indexOf(e)];
      const path = sym ? `/assessment?symptom=${sym}` : `/vitamins/${v.id}`;
      return `<a class="signal-card" href="${attr(VS.url(path))}" data-link data-path="${attr(path)}" style="--accent:${safeColor(v.color)};--soft:${safeColor(v.soft, '#FFF3E7')}">
        <span class="signal-card__emoji">${esc(e.emoji)}</span>
        <span class="signal-card__body"><strong>${esc(e.label)}</strong><small><span class="mini-dot"></span>可能相关：${esc(v.name)}</small><em>${esc(e.note)}</em></span>
        <span class="signal-card__arrow">${ic('arrowUpRight', 18)}</span>
      </a>`;
    }).join('');
    const familyCards = featured.map((v) => `<a class="family-card" href="${attr(VS.url('/vitamins/' + v.id))}" data-link data-path="/vitamins/${attr(v.id)}" style="--accent:${safeColor(v.color)};--soft:${safeColor(v.soft, '#FFF3E7')}">
      <div class="family-card__art">${vitAvatar(v, 'lg')}<span class="family-card__spark">✦</span></div>
      <div class="family-card__text"><span class="family-card__code">${esc(v.category === 'fat' ? '脂溶性' : '水溶性')}</span><h3>${esc(v.name)}</h3><p>${esc(v.tagline)}</p></div>
      <span class="family-card__go">${ic('arrowRight', 17)}</span>
    </a>`).join('');
    const foodTargets = D.DIET_TARGETS.slice(0, 6).map((t) => `<li><span class="food-target__emoji">${esc(t.emoji)}</span><span><strong>${esc(t.label)}</strong><small>${esc(t.tip)}</small></span></li>`).join('');
    const faqs = D.FAQS.map((f, i) => `<details class="faq-item" ${i === 0 ? 'open' : ''}><summary><span class="faq-q">Q</span><span>${esc(f.q)}</span>${ic('chevronDown', 20)}</summary><div class="faq-a"><p>${esc(f.a)}</p></div></details>`).join('');
    const html = `<div class="page home-page">
      <section class="hero">
        <div class="container hero__grid">
          <div class="hero__copy">
            <span class="kicker"><span class="kicker__dot"></span>给小朋友和全家的营养科普小宇宙</span>
            <h1>营养小宇宙，<br><span class="marker marker--sun">一起探索</span>吧！</h1>
            <p class="hero__lead">维生素像身体里的“小小维修队”，帮我们看东西、长骨头、变有力气。跟着小维，用有趣又靠谱的方式认识它们——不吓自己，也不乱补。</p>
            <div class="hero__actions">
              ${VS.link('/assessment', `开始风险评估 ${ic('arrowRight', 18)}`, 'btn btn--primary btn--lg')}
              ${VS.link('/vitamins', `逛逛维生素图鉴 ${ic('book', 18)}`, 'btn btn--soft btn--lg')}
            </div>
            <div class="trust-row" aria-label="我们的原则">
              <span>${ic('shield', 16)} 不诊断</span><span>${ic('shield', 16)} 不卖药</span><span>${ic('shield', 16)} 不推荐补剂</span>
            </div>
            <p class="hero__footnote">${ic('info', 14)} 内容仅供科普，不能替代专业诊疗；结果不等于确诊。</p>
          </div>
          <div class="hero__art">
            <span class="hero-blob hero-blob--one"></span><span class="hero-blob hero-blob--two"></span>
            <span class="float-deco float-deco--one">✦</span><span class="float-deco float-deco--two">✧</span><span class="float-deco float-deco--three">✦</span>
            <img class="hero__img" src="assets/img/hero.svg" width="640" height="600" alt="橙色小精灵小维拿着放大镜，和太阳、绿叶、胡萝卜、橙子、水滴伙伴们在一起。">
            <div class="hero-tip"><span class="hero-tip__icon">${ic('sprout', 20)}</span><span><small>今日小发现</small><strong>每天蔬菜不少于 300 g</strong></span></div>
          </div>
        </div>
        <div class="container hero__stats">
          <div class="stat-pill"><strong>${vits.length}</strong><span>种维生素图鉴</span></div>
          <div class="stat-pill"><strong>4</strong><span>步完成风险自测</span></div>
          <div class="stat-pill"><strong>7</strong><span>天示例餐单 + 购物清单</span></div>
          <div class="stat-pill stat-pill--wide"><span>${ic('shield', 18)} 你的健康记录只保存在这台设备上</span></div>
        </div>
      </section>

      <section class="section section--signals">
        <div class="container">
          <div class="section-head">
            <div><span class="eyebrow eyebrow--orange">身体的悄悄话</span><h2>这些“小信号”，你注意到了吗？</h2></div>
            <p>点一个最像你的信号，可以直接带着它开始自测。它们只是科普入口，<strong>不代表你缺哪种维生素</strong>。</p>
          </div>
          <div class="signal-grid">${symptomCards}</div>
          <div class="callout callout--warm callout--inline">${ic('info', 18)}<p>症状可能来自很多原因：睡眠、压力、口腔问题、贫血、甲状腺……甚至只是最近太累了。先别给自己贴标签。</p></div>
        </div>
      </section>

      <section class="section section--family">
        <div class="container">
          <div class="family-wrap">
            <div class="section-head section-head--light">
              <div><span class="eyebrow eyebrow--green">维生素家族集合啦</span><h2>11 位性格不同的<br>营养小队员</h2></div>
              <div class="family-head__side"><p>有的住在胡萝卜里，有的喜欢三文鱼和阳光，还有的藏在绿叶菜中。认识它们，才知道怎么请它们来帮忙。</p>${VS.link('/vitamins', `查看全部 ${vits.length} 位成员 ${ic('arrowRight', 16)}`, 'btn btn--white')}</div>
            </div>
            <div class="family-grid">${familyCards}</div>
            <div class="family-foot">${ic('sparkles', 17)} 每个小伙伴的详情页，都有作用、缺乏信号、高风险人群、天然食物来源、参考摄入量和过量提醒。</div>
          </div>
        </div>
      </section>

      <section class="section">
        <div class="container">
          <div class="section-head">
            <div><span class="eyebrow eyebrow--blue">认识自己的营养线索</span><h2>三步，找到值得聊一聊的方向</h2></div>
            <p>不用抽血、不用注册。像做一份小调查，把最近的身体信号和生活习惯整理出来。</p>
          </div>
          <div class="steps-row">
            <article class="how-card how-card--one"><span class="how-card__num">01</span><span class="how-card__emoji">🩹</span><h3>选一选小信号</h3><p>疲劳、口腔溃疡、手脚麻木、视力变化、脱发、牙龈出血……先勾选最近真的有的。</p></article>
            <article class="how-card how-card--two"><span class="how-card__num">02</span><span class="how-card__emoji">🧩</span><h3>补上生活拼图</h3><p>年龄、饮食模式、日晒、孕哺状态、基础疾病和长期用药，都是医生也会问的线索。</p></article>
            <article class="how-card how-card--three"><span class="how-card__num">03</span><span class="how-card__emoji">🧭</span><h3>拿到行动方向</h3><p>看看“建议评估”还是“建议尽快就医”，再带着就诊问题清单去找全科、儿科或营养科。</p></article>
          </div>
          <div class="steps-cta">
            <div class="steps-cta__text"><span class="safety-stamp">${ic('shield', 16)} 结果 ≠ 确诊</span><p>全程约 2 分钟 · 信息自愿填写 · 只保存在本机 · 可随时导出或删除</p></div>
            ${VS.link('/assessment', `开始风险评估 ${ic('arrowRight', 18)}`, 'btn btn--primary btn--lg')}
          </div>
        </div>
      </section>

      <section class="section section--diet">
        <div class="container diet-teaser">
          <div class="diet-teaser__art">
            <div class="plate">
              <span class="plate__food plate__food--1">🥦</span><span class="plate__food plate__food--2">🍅</span><span class="plate__food plate__food--3">🥚</span><span class="plate__food plate__food--4">🌽</span><span class="plate__food plate__food--5">🐟</span><span class="plate__food plate__food--6">🍊</span>
              <span class="plate__label">今天也要<br>好好吃饭</span>
            </div>
            <span class="diet-sticker diet-sticker--one">均衡搭配</span><span class="diet-sticker diet-sticker--two">不挑食小队</span>
          </div>
          <div class="diet-teaser__copy">
            <span class="eyebrow eyebrow--orange">今天的小餐盘</span>
            <h2>不用算得那么辛苦，<br>先把食物种类凑齐吧</h2>
            <p>记录一天或一周吃过的食物，我们会粗略估算 11 种维生素的摄入覆盖，标出可能没吃够的食物类别，再送你一份一周餐单和购物清单。</p>
            <ul class="food-target-list">${foodTargets}</ul>
            <div class="diet-teaser__actions">${VS.link('/diet', `去搭配今天的餐盘 ${ic('arrowRight', 18)}`, 'btn btn--primary')}${VS.link('/diet#weekly-plan', '先看看一周餐单', 'btn btn--ghost')}</div>
          </div>
        </div>
      </section>

      <section class="section section--safety">
        <div class="container">
          <div class="section-head">
            <div><span class="eyebrow eyebrow--red">安全守护站</span><h2>有两件事，比“补一补”更重要</h2></div>
            <p>靠谱的健康信息，应该先告诉你什么时候要就医，而不是把什么都解释成“缺维生素”。</p>
          </div>
          <div class="safety-grid">
            <article class="safety-card safety-card--red">
              <div class="safety-card__top"><span class="safety-card__icon">${ic('alertTriangle', 26)}</span><span class="safety-card__tag">立即急诊</span></div>
              <h3>这些不是“等等看”的信号</h3>
              <ul class="mini-flag-list"><li>胸痛、呼吸困难</li><li>晕厥、意识模糊或叫不醒</li><li>严重或止不住的出血</li><li>突然视力下降、肢体无力、言语不清</li></ul>
              <div class="safety-card__actions"><a class="btn btn--danger" href="tel:120">${ic('phone', 16)} 拨打 120</a><button type="button" class="btn btn--ghost" data-action="open-emergency">查看全部紧急信号</button></div>
            </article>
            <article class="safety-card safety-card--green">
              <div class="safety-card__top"><span class="safety-card__icon">${ic('users', 26)}</span><span class="safety-card__tag">先问医生或营养师</span></div>
              <h3>这些小伙伴，不照搬成人建议</h3>
              <div class="special-chips"><span>🤰 孕妇 / 哺乳期</span><span>👶 婴幼儿</span><span>🧓 老年人</span><span>🍷 长期大量饮酒</span><span>🫄 胃肠疾病</span><span>💊 长期服药</span><span>🌱 严格素食</span></div>
              <p class="safety-card__note">他们的营养需要、吸收或用药情况更复杂。补充剂用不用、用多少，应由医生或营养师个体化评估。</p>
              ${VS.link('/checks', `看看该挂哪个科 ${ic('arrowRight', 16)}`, 'btn btn--soft')}
            </article>
          </div>
        </div>
      </section>

      <section class="section">
        <div class="container faq-wrap">
          <div class="faq-side"><span class="eyebrow eyebrow--purple">家长和好奇宝宝常问</span><h2>你可能也在想……</h2><p>还有别的问题？欢迎在页脚找到“意见反馈与内容纠错”。</p><div class="faq-side__doodle" aria-hidden="true">💬</div></div>
          <div class="faq-list">${faqs}</div>
        </div>
      </section>

      <section class="section section--last">
        <div class="container">
          <div class="cta-banner">
            <span class="cta-banner__star cta-banner__star--1">✦</span><span class="cta-banner__star cta-banner__star--2">✧</span>
            <div><span class="eyebrow eyebrow--ink">小小探险，现在出发</span><h2>准备好认识身体的小信号了吗？</h2><p>给自己或家人 2 分钟，带走一份更清楚的就医沟通方向。</p></div>
            ${VS.link('/assessment', `开始风险评估 ${ic('arrowRight', 18)}`, 'btn btn--ink btn--lg')}
          </div>
        </div>
      </section>
    </div>`;
    return { title: '首页', html };
  };

  // ================= 维生素列表 =================
  const VITAMIN_FILTERS = [
    { id: 'all', label: '全部', emoji: '✨' }, { id: 'fat', label: '脂溶性', emoji: '🥑' }, { id: 'water', label: '水溶性', emoji: '💧' },
    { id: 'b', label: 'B 族', emoji: '🌾' }, { id: 'focus', label: '常见关注', emoji: '🔎' },
  ];
  const FOCUS_IDS = ['a', 'd', 'b12', 'c', 'folate', 'b2'];
  const B_IDS = ['b1', 'b2', 'b6', 'b12', 'folate', 'niacin'];
  function vitaminTags(v) {
    const t = [v.category];
    if (B_IDS.includes(v.id)) t.push('b');
    if (FOCUS_IDS.includes(v.id)) t.push('focus');
    return t.join(' ');
  }
  function vitaminSearchText(v) {
    return [v.name, v.code, v.alias, v.tagline, ...(v.signs || []).map((s) => s.label), ...(v.foods || []).map((f) => f.name)].join(' ').toLowerCase();
  }
  function matchVitamin(v, filter, query) {
    const tags = vitaminTags(v).split(' ');
    const passFilter = filter === 'all' || tags.includes(filter);
    const q = String(query || '').trim().toLowerCase();
    const passQuery = !q || vitaminSearchText(v).includes(q);
    return passFilter && passQuery;
  }
  function vitaminCard(v) {
    const pr = primaryRef(v);
    return `<article class="vit-card" data-vtags="${attr(vitaminTags(v))}" data-vsearch="${attr(vitaminSearchText(v))}" style="--accent:${safeColor(v.color)};--soft:${safeColor(v.soft, '#FFF3E7')}">
      <div class="vit-card__top"><div class="vit-card__avatar">${vitAvatar(v, 'lg')}</div><span class="pill pill--${v.category === 'fat' ? 'fat' : 'water'}">${esc(v.category === 'fat' ? '脂溶性' : '水溶性')}</span></div>
      <div class="vit-card__body">
        <span class="vit-card__alias">${esc(v.alias)}</span>
        <h3>${esc(v.name)}</h3>
        <p class="vit-card__tagline">${esc(v.tagline)}</p>
        <div class="vit-card__signals">${(v.signs || []).slice(0, 2).map((s) => `<span>${esc(s.label)}</span>`).join('')}</div>
      </div>
      <div class="vit-card__foot">
        <div class="vit-card__ref"><small>成人每日参考 · ${esc(pr.type)}</small><strong>${esc(pr.short)}</strong></div>
        ${VS.link('/vitamins/' + v.id, `查看图鉴 ${ic('arrowRight', 16)}`, 'vit-card__link')}
      </div>
    </article>`;
  }
  P.vitamins = () => {
    const vits = publishedVitamins();
    const filter = ui.vitaminFilter || 'all';
    const q = ui.vitaminQuery || '';
    const shown = vits.filter((v) => matchVitamin(v, filter, q)).length;
    const cards = vits.map((v) => {
      const html = vitaminCard(v);
      return matchVitamin(v, filter, q) ? html : html.replace('<article class="vit-card"', '<article class="vit-card is-hidden"');
    }).join('');
    const filters = VITAMIN_FILTERS.map((f) => `<button type="button" class="filter-chip ${filter === f.id ? 'is-active' : ''}" data-action="vitamin-filter" data-filter="${f.id}" aria-pressed="${filter === f.id}">${f.emoji} ${f.label}</button>`).join('');
    const html = `<div class="page vitamins-page">
      <section class="page-hero page-hero--vitamins">
        <div class="container page-hero__inner">
          <div class="page-hero__copy">
            <span class="kicker"><span class="kicker__dot"></span>维生素家族大图鉴</span>
            <h1>11 位小队员，<br>各有各的<strong>超能力</strong></h1>
            <p>谁帮你夜里看清路？谁和钙是好朋友？谁又在默默保护牙龈？点开图鉴，认识它们的作用、食物来源和“吃太多”的小脾气。</p>
            <div class="page-hero__mini"><span>${ic('check', 15)} 11 种维生素</span><span>${ic('check', 15)} 日常参考摄入量</span><span>${ic('check', 15)} 天然食物来源</span></div>
          </div>
          <div class="avatar-cluster" aria-hidden="true">
            ${['d', 'c', 'b12', 'a', 'folate'].map((id) => { const v = getVitamin(id); return v ? `<span class="avatar-cluster__item avatar-cluster__item--${id}">${vitAvatar(v, id === 'a' ? 'xl' : 'lg')}</span>` : ''; }).join('')}
            <span class="avatar-cluster__label">一起认识它们吧！</span>
          </div>
        </div>
      </section>
      <section class="section section--tight">
        <div class="container">
          <div class="filter-bar">
            <div class="filter-chips" role="group" aria-label="筛选维生素类别">${filters}</div>
            <label class="search-box"><span class="sr-only">搜索维生素</span>${ic('search', 19)}<input id="vitamin-search" type="search" value="${attr(q)}" placeholder="搜一搜：维生素 D、叶酸、牙龈…" autocomplete="off"></label>
          </div>
          <div class="list-meta"><p id="vitamin-count">显示 <strong>${shown}</strong> / ${vits.length} 位成员</p><p class="list-meta__hint">${ic('info', 14)} 点开卡片，可以看到完整的参考值与过量提醒。</p></div>
          <div class="vit-grid" id="vitamin-grid">${cards}</div>
          <div class="empty-state empty-state--small" id="vitamin-empty" ${shown ? 'hidden' : ''}><div class="empty-state__art">🔭</div><h3>没有找到这位小队员</h3><p>换个关键词，或者点“全部”看看吧。</p><button type="button" class="btn btn--soft btn--small" data-action="vitamin-filter" data-filter="all">查看全部</button></div>
          <div class="callout callout--warm callout--inline">${ic('shield', 20)}<p><strong>先记住：</strong>图鉴是科普，不是“缺什么补什么”的清单。是否需要检查或补充，要由医生或营养师结合你的情况决定。</p></div>
        </div>
      </section>
    </div>`;
    return { title: '维生素图鉴', html };
  };
  A['vitamin-filter'] = (el) => { ui.vitaminFilter = el.dataset.filter || 'all'; VS.refreshCurrent(); };
  VS.filterVitaminCards = () => {
    const input = document.getElementById('vitamin-search');
    ui.vitaminQuery = input ? input.value : (ui.vitaminQuery || '');
    const filter = ui.vitaminFilter || 'all';
    const q = ui.vitaminQuery.trim().toLowerCase();
    const cards = Array.from(document.querySelectorAll('#vitamin-grid .vit-card'));
    let shown = 0;
    for (const card of cards) {
      const tags = (card.dataset.vtags || '').split(' ');
      const pass = (filter === 'all' || tags.includes(filter)) && (!q || (card.dataset.vsearch || '').includes(q));
      card.classList.toggle('is-hidden', !pass);
      if (pass) shown += 1;
    }
    const count = document.getElementById('vitamin-count');
    if (count) count.innerHTML = `显示 <strong>${shown}</strong> / ${cards.length} 位成员`;
    const empty = document.getElementById('vitamin-empty');
    if (empty) empty.hidden = shown !== 0;
  };

  // ================= 维生素详情 =================
  function withdrawnPage(title, message) {
    return `<div class="page"><section class="section"><div class="container"><div class="empty-state empty-state--large"><div class="empty-state__art">🫧</div><span class="eyebrow eyebrow--orange">内容状态</span><h1>${esc(title)}</h1><p>${esc(message)}</p><div class="empty-state__actions">${VS.link('/vitamins', '返回维生素图鉴', 'btn btn--primary')}${VS.link('/', '回到首页', 'btn btn--ghost')}</div></div></div></section></div>`;
  }
  P.vitaminDetail = ({ id }) => {
    const v = getVitamin(id);
    if (!v) return { title: '没找到这份图鉴', html: withdrawnPage('没找到这份图鉴', '它可能不存在，或者已经被管理员撤回了。去看看其他维生素成员吧。') };
    if (v.status === 'withdrawn' || v.status === 'draft') return { title: v.name + '（已撤回）', html: withdrawnPage('这份图鉴暂时撤回了', '管理员正在核对或更新其中的内容。为了不给你过时的健康信息，它现在不公开展示，稍后再来看看吧。') };
    const pr = primaryRef(v);
    const fav = store.isFavorite('vitamin', v.id);
    const otherVits = publishedVitamins();
    const idx = otherVits.findIndex((x) => x.id === v.id);
    const prev = otherVits[(idx - 1 + otherVits.length) % otherVits.length];
    const next = otherVits[(idx + 1) % otherVits.length];
    const src = (v.sources || []).map((sid) => typeof sid === 'string' ? D.SOURCES[sid] : sid).filter(Boolean);
    const sections = [
      { id: 'functions', label: '主要作用', icon: 'sparkles' }, { id: 'signs', label: '缺乏信号', icon: 'eye' },
      { id: 'risk', label: '高风险人群', icon: 'users' }, { id: 'foods', label: '食物来源', icon: 'apple' },
      { id: 'reference', label: '参考摄入量', icon: 'list' }, { id: 'excess', label: '过量风险', icon: 'alertTriangle' },
      { id: 'checks', label: '相关检查', icon: 'stethoscope' },
    ];
    const nav = sections.map((s) => `<button type="button" class="anchor-pill" data-scroll="v-${s.id}">${ic(s.icon, 15)}${s.label}</button>`).join('');
    const excessClass = v.excess.level === 'high' ? 'danger' : v.excess.level === 'moderate' ? 'warn' : 'safe';
    const signs = (v.signs || []).map((s, i) => `<article class="sign-card"><span class="sign-card__num">${String(i + 1).padStart(2, '0')}</span><h3>${esc(s.label)}</h3><p>${esc(s.desc)}</p></article>`).join('');
    const risks = (v.highRisk || []).map((s, i) => `<li><span class="num-dot">${i + 1}</span><span>${esc(s)}</span></li>`).join('');
    const foods = (v.foods || []).map((f) => `<article class="food-card"><span class="food-card__emoji">${esc(f.emoji || '🍽️')}</span><div><h3>${esc(f.name)}</h3><p>${esc(f.tip)}</p></div></article>`).join('');
    const excessPts = (v.excess.points || []).map((p) => `<li>${esc(p)}</li>`).join('');
    const checks = (v.checks || []).map((c) => `<article class="check-mini"><span class="check-mini__mark">${ic('stethoscope', 20)}</span><div><h3>${esc(c.name)}</h3><p>${esc(c.desc)}</p></div></article>`).join('');
    const otherVitsHtml = otherVits.filter((x) => x.id !== v.id).slice(0, 4).map((x) => `<button type="button" class="mini-vit-link" data-action="goto-vitamin" data-id="${attr(x.id)}">${vitAvatar(x, 'sm')}<span><strong>${esc(x.name)}</strong><small>${esc(x.tagline)}</small></span>${ic('chevronRight', 16)}</button>`).join('');
    const html = `<div class="page vitamin-detail-page" style="--accent:${safeColor(v.color)};--soft:${safeColor(v.soft, '#FFF3E7')}">
      <div class="container breadcrumb"><a href="${attr(VS.url('/'))}" data-link data-path="/">首页</a>${ic('chevronRight', 14)}<a href="${attr(VS.url('/vitamins'))}" data-link data-path="/vitamins">维生素图鉴</a>${ic('chevronRight', 14)}<span aria-current="page">${esc(v.name)}</span></div>
      <section class="vit-hero">
        <div class="container vit-hero__inner">
          <div class="vit-hero__art">
            <span class="vit-hero__ring"></span><span class="vit-hero__spark vit-hero__spark--1">✦</span><span class="vit-hero__spark vit-hero__spark--2">✧</span>
            ${vitAvatar(v, 'hero')}
            <div class="vit-hero__sticker">${esc(v.emoji)} ${esc(v.tagline)}</div>
          </div>
          <div class="vit-hero__copy">
            <div class="vit-hero__tags"><span class="pill pill--${v.category === 'fat' ? 'fat' : 'water'}">${esc(v.groupLabel || (v.category === 'fat' ? '脂溶性维生素' : '水溶性维生素'))}</span><span class="pill pill--plain">${ic('clock', 13)} 约 3 分钟阅读</span></div>
            <h1>${esc(v.name)}</h1>
            <p class="vit-hero__alias">${esc(v.alias)}</p>
            <p class="vit-hero__tagline">${esc(v.tagline)}</p>
            <div class="vit-hero__facts">
              <div class="fact-box"><small>成人每日参考 · ${esc(pr.type)}</small><strong>${esc(pr.valueText)}</strong><span>${esc(pr.adultNote)}</span></div>
              <div class="fact-box fact-box--ul"><small>可耐受最高摄入量 · UL</small><strong>${esc(pr.ulText)}</strong><span>不是建议摄入量；儿童按年龄更低</span></div>
            </div>
            <div class="vit-hero__actions">
              ${VS.link('/assessment', `带着疑问去自测 ${ic('arrowRight', 16)}`, 'btn btn--primary')}
              <button type="button" class="btn btn--soft ${fav ? 'is-fav' : ''}" data-action="toggle-bookmark" data-type="vitamin" data-id="${attr(v.id)}">${ic(fav ? 'bookmarkFilled' : 'bookmark', 17)} ${fav ? '已收藏' : '收藏图鉴'}</button>
              <button type="button" class="btn btn--ghost btn--icon" data-action="print" aria-label="打印这份图鉴" title="打印">${ic('printer', 18)}</button>
            </div>
            <p class="content-meta">${ic('calendar', 14)} 更新于 ${esc(v.updatedAt || D.META.updatedAt)} · 编辑：维他星科普组（原型） · 审核来源见页末</p>
          </div>
        </div>
      </section>
      <div class="container vit-detail__layout">
        <div class="vit-detail__main">
          <nav class="anchor-nav" aria-label="本页章节">${nav}</nav>
          <section class="content-card" id="v-functions">
            <div class="content-card__head"><span class="content-card__icon">${ic('sparkles', 23)}</span><div><span class="eyebrow eyebrow--orange">它在身体里忙什么</span><h2>主要作用</h2></div></div>
            <ul class="bulb-list">${(v.functions || []).map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
            <div class="tiny-note">${ic('info', 15)} 营养素的作用是“维持正常生理功能”，不是“吃了就能治病”。</div>
          </section>
          <section class="content-card" id="v-signs">
            <div class="content-card__head"><span class="content-card__icon content-card__icon--blue">${ic('eye', 23)}</span><div><span class="eyebrow eyebrow--blue">身体可能发出的信号</span><h2>如果缺乏，可能有哪些表现？</h2></div></div>
            <div class="callout callout--warm">${ic('info', 18)}<p><strong>有这些表现 ≠ 缺 ${esc(v.name)}。</strong>下面列出的信号大多不特异，很多其他原因也会引起。反过来说，轻度缺乏也可能没有明显症状。</p></div>
            <div class="sign-grid">${signs}</div>
          </section>
          <section class="content-card" id="v-risk">
            <div class="content-card__head"><span class="content-card__icon content-card__icon--green">${ic('users', 23)}</span><div><span class="eyebrow eyebrow--green">谁更需要留意</span><h2>高风险人群</h2></div></div>
            <ol class="risk-list">${risks}</ol>
            <div class="callout callout--green">${ic('stethoscope', 18)}<p>${esc(v.special || '特殊人群是否需要补充或检测，请由医生或营养师评估。')}</p></div>
          </section>
          <section class="content-card" id="v-foods">
            <div class="content-card__head"><span class="content-card__icon content-card__icon--orange">${ic('apple', 23)}</span><div><span class="eyebrow eyebrow--orange">从餐桌上认识它</span><h2>天然食物来源</h2></div></div>
            <div class="food-grid">${foods}</div>
            <div class="tiny-note">${ic('leaf', 15)} 食物多样、均衡搭配比盯着某一种“超级食物”更重要。天然食物优先，不自行用补剂替代正常饮食。</div>
          </section>
          <section class="content-card" id="v-reference">
            <div class="content-card__head"><span class="content-card__icon content-card__icon--purple">${ic('list', 23)}</span><div><span class="eyebrow eyebrow--purple">多大了？吃多少？</span><h2>每日参考摄入量</h2></div></div>
            <p class="section-lead">参考摄入量按年龄、性别和生理状态不同。下表是健康人群的膳食参考值；<strong>不是每个人都需要的补剂剂量</strong>。</p>
            ${refTable(v)}
            <div class="callout callout--warm">${ic('heart', 18)}<p>${esc(v.note || '均衡饮食通常可以满足需要。特殊人群请在医生或营养师指导下评估。')}</p></div>
          </section>
          <section class="content-card excess-card excess-card--${excessClass}" id="v-excess">
            <div class="content-card__head"><span class="content-card__icon content-card__icon--${excessClass === 'safe' ? 'green' : 'red'}">${ic('alertTriangle', 23)}</span><div><span class="eyebrow eyebrow--red">补得越多≠越好</span><h2>过量风险：${esc(v.excess.title)}</h2></div></div>
            <ul class="warn-list">${excessPts}</ul>
            <div class="excess-note">${ic('shield', 18)}<p>${esc(v.excess.note)}</p></div>
          </section>
          <section class="content-card" id="v-checks">
            <div class="content-card__head"><span class="content-card__icon content-card__icon--blue">${ic('stethoscope', 23)}</span><div><span class="eyebrow eyebrow--blue">需要检查吗？</span><h2>相关检查介绍</h2></div></div>
            <p class="section-lead">不是每个人都需要检测。医生会结合你的症状、饮食、疾病和用药，决定查什么、什么时候复查。</p>
            <div class="check-mini-list">${checks}</div>
            <div class="card-links">${VS.link('/checks', `查看常见检查与就医指引 ${ic('arrowRight', 15)}`, 'text-link text-link--strong')}</div>
          </section>
          <section class="content-card content-card--sources" id="v-sources">
            <div class="content-card__head"><span class="content-card__icon">${ic('book', 23)}</span><div><span class="eyebrow">内容依据与审核说明</span><h2>本篇参考来源</h2></div></div>
            <ul class="source-list">${U.sourceLinks(src)}</ul>
            <div class="source-review">
              <div><span>资料检索 / 更新</span><strong>${esc(v.updatedAt || D.META.updatedAt)}</strong></div>
              <div><span>审核状态</span><strong>${esc(D.META.reviewStatus)}</strong></div>
              <div><span>参考值口径</span><strong>中国营养学会 DRIs 2023</strong></div>
            </div>
            <p class="fine-print">本页由“维他星”科普编辑依据公开权威资料整理，不是执业医师针对你个人给出的诊疗意见。上线前应由注册营养师/相关专科医生复核；如发现错误，欢迎通过“意见反馈与内容纠错”指出。</p>
          </section>
        </div>
        <aside class="vit-detail__aside">
          <div class="aside-card aside-card--safety">
            <span class="eyebrow eyebrow--red">安全速览</span>
            <h2>先记住这 3 件事</h2>
            <div class="aside-fact"><span class="aside-fact__icon">${ic('shield', 19)}</span><p><strong>自测不是诊断</strong><small>症状不特异，确诊需要医生评估。</small></p></div>
            <div class="aside-fact"><span class="aside-fact__icon">${ic('alertTriangle', 19)}</span><p><strong>别自行长期大剂量</strong><small>尤其是维A、维D、维E、维K等脂溶性维生素。</small></p></div>
            <div class="aside-fact"><span class="aside-fact__icon">${ic('phone', 19)}</span><p><strong>紧急情况别等</strong><small>胸痛、呼吸困难、晕厥、严重出血、突然视力下降、肢体无力或言语不清，立即就医。</small></p></div>
            <div class="aside-actions">${VS.link('/checks', `检查与就医指引 ${ic('arrowRight', 15)}`, 'btn btn--soft btn--wide')}</div>
          </div>
          <div class="aside-card aside-card--plan">
            <span class="eyebrow eyebrow--green">一起吃点好的</span>
            <h2>把它请上餐桌</h2>
            <p>不知道今天吃什么？看看一周餐单，顺便生成购物清单。</p>
            ${VS.link('/diet', `去饮食探险 ${ic('arrowRight', 16)}`, 'text-link text-link--strong')}
          </div>
          <div class="aside-card">
            <span class="eyebrow">继续逛逛</span>
            <h2>其他小队员</h2>
            <div class="mini-vit-list">${otherVitsHtml}</div>
          </div>
        </aside>
      </div>
      <div class="container vit-pager">
        ${prev ? `<button type="button" class="pager-card pager-card--prev" data-action="goto-vitamin" data-id="${attr(prev.id)}">${vitAvatar(prev, 'sm')}<span><small>${ic('arrowLeft', 13)} 上一个</small><strong>${esc(prev.name)}</strong></span></button>` : '<span></span>'}
        ${next ? `<button type="button" class="pager-card pager-card--next" data-action="goto-vitamin" data-id="${attr(next.id)}"><span><small>下一个 ${ic('arrowRight', 13)}</small><strong>${esc(next.name)}</strong></span>${vitAvatar(next, 'sm')}</button>` : '<span></span>'}
      </div>
    </div>`;
    return { title: v.name, html };
  };
  A['goto-vitamin'] = (el) => VS.go('/vitamins/' + el.dataset.id);

  // ================= 收藏 =================
  A['toggle-bookmark'] = (el) => {
    const type = el.dataset.type, id = el.dataset.id;
    const added = store.toggleFavorite(type, id);
    VS.toast(added ? '已收藏，可在“我的记录 → 收藏”里找到。' : '已取消收藏。');
    VS.refreshCurrent();
  };

  // ================= 营养小报 =================
  P.articles = () => {
    const all = publishedArticles();
    const cats = ['全部', ...Array.from(new Set(all.map((a) => a.category).filter(Boolean)))];
    const active = ui.articleCategory && cats.includes(ui.articleCategory) ? ui.articleCategory : '全部';
    const shown = active === '全部' ? all : all.filter((a) => a.category === active);
    const filters = cats.map((c) => `<button type="button" class="filter-chip ${active === c ? 'is-active' : ''}" data-action="article-category" data-cat="${attr(c)}" aria-pressed="${active === c}">${esc(c)}</button>`).join('');
    const cards = shown.map((a, i) => {
      const fav = store.isFavorite('article', a.id);
      const featured = active === '全部' && i === 0;
      return `<article class="article-card ${featured ? 'article-card--featured' : ''}" style="--accent:${safeColor(a.color, '#FFE7D9')};--soft:${safeColor(a.soft, '#FFF4EC')}">
        <div class="article-card__art"><span class="article-card__emoji">${esc(a.emoji || '📖')}</span><span class="article-card__rings"></span>${featured ? '<span class="article-card__stamp">本期推荐</span>' : ''}</div>
        <div class="article-card__body">
          <div class="article-card__meta"><span class="pill pill--plain">${esc(a.category || '营养科普')}</span><span>${ic('clock', 13)} ${esc(a.readMinutes || 4)} 分钟</span></div>
          <h2><a href="${attr(VS.url('/articles/' + a.id))}" data-link data-path="/articles/${attr(a.id)}">${esc(a.title)}</a></h2>
          <p>${esc(a.summary)}</p>
          <div class="article-card__foot"><span>${ic('calendar', 14)} ${esc(a.updatedAt || D.META.updatedAt)}</span><div class="article-card__actions"><button type="button" class="icon-btn ${fav ? 'is-fav' : ''}" data-action="toggle-bookmark" data-type="article" data-id="${attr(a.id)}" aria-label="${fav ? '取消收藏' : '收藏文章'}" title="${fav ? '取消收藏' : '收藏文章'}">${ic(fav ? 'bookmarkFilled' : 'bookmark', 18)}</button>${VS.link('/articles/' + a.id, `读一读 ${ic('arrowRight', 15)}`, 'text-link text-link--strong')}</div></div>
        </div>
      </article>`;
    }).join('');
    const html = `<div class="page articles-page">
      <section class="page-hero page-hero--articles">
        <div class="container page-hero__inner">
          <div class="page-hero__copy"><span class="kicker"><span class="kicker__dot"></span>营养小报 · 把靠谱知识讲明白</span><h1>不制造焦虑，<br>只讲<strong>用得上的</strong>营养知识</h1><p>每一篇都由公开权威资料整理：告诉你身体信号为什么不能“对号入座”，补剂什么时候可能帮倒忙，以及怎么把营养落到一日三餐。</p><div class="page-hero__mini"><span>${ic('check', 15)} 标注更新时间和来源</span><span>${ic('check', 15)} 不卖产品、不带货</span><span>${ic('check', 15)} 欢迎纠错</span></div></div>
          <div class="news-art" aria-hidden="true"><span class="news-art__sheet news-art__sheet--back"></span><span class="news-art__sheet news-art__sheet--front"><span class="news-art__tape"></span><span class="news-art__title">营养<br>小报</span><span class="news-art__lines"></span><span class="news-art__emoji">🥕</span></span><span class="news-art__star">✦</span></div>
        </div>
      </section>
      <section class="section section--tight"><div class="container"><div class="filter-bar filter-bar--articles"><div class="filter-chips">${filters}</div><p class="list-meta__hint">${ic('info', 14)} 文章只作科普，不替代医生面诊。</p></div>
        ${shown.length ? `<div class="articles-grid">${cards}</div>` : `<div class="empty-state"><div class="empty-state__art">📝</div><h3>这个分类下还没有文章</h3><p>换个分类看看吧。</p></div>`}
        <div class="callout callout--green callout--inline">${ic('message', 20)}<p>发现文章里有不准确或过时的内容？请到“意见反馈与内容纠错”告诉我们，管理员会在后台核对并发布更正说明。</p></div>
      </div></section>
    </div>`;
    return { title: '营养小报', html };
  };
  A['article-category'] = (el) => { ui.articleCategory = el.dataset.cat || '全部'; VS.refreshCurrent(); };

  P.articleDetail = ({ id }) => {
    const a = getArticle(id);
    if (!a) return { title: '没找到这篇文章', html: withdrawnPage('没找到这篇小报', '它可能不存在，或者已经被管理员移除了。去营养小报看看其他文章吧。') };
    if ((a.status || 'published') !== 'published') {
      const msg = a.status === 'draft' ? '这篇小报还在编辑中，等管理员确认内容准确后才会公开。' : '管理员正在核对或更新这篇文章，它暂时不公开展示，稍后再来看看吧。';
      return { title: (a.status === 'draft' ? '草稿' : '已撤回') + ' · ' + a.title, html: withdrawnPage('这篇小报暂时不公开', msg) };
    }
    const fav = store.isFavorite('article', a.id);
    const src = (a.sources || []).map((sid) => typeof sid === 'string' ? D.SOURCES[sid] : sid).filter(Boolean);
    const related = publishedArticles().filter((x) => x.id !== a.id).slice(0, 3);
    const bodyHtml = U.renderArticleBody(a.body || '');
    const correction = a.correctionNote ? `<div class="correction-box"><span class="correction-box__icon">${ic('flag', 20)}</span><div><strong>更正说明 · ${esc(a.correctionAt || a.updatedAt || '')}</strong><p>${U.nl2br(a.correctionNote)}</p></div></div>` : '';
    const html = `<div class="page article-detail-page" style="--accent:${safeColor(a.color, '#FFE7D9')};--soft:${safeColor(a.soft, '#FFF4EC')}">
      <div class="container breadcrumb"><a href="${attr(VS.url('/'))}" data-link data-path="/">首页</a>${ic('chevronRight', 14)}<a href="${attr(VS.url('/articles'))}" data-link data-path="/articles">营养小报</a>${ic('chevronRight', 14)}<span aria-current="page">${esc(a.category || '文章')}</span></div>
      <article class="article-wrap">
        <header class="article-head">
          <div class="article-head__meta"><span class="pill pill--plain">${esc(a.category || '营养科普')}</span><span>${ic('clock', 14)} 约 ${esc(a.readMinutes || 4)} 分钟</span><span>${ic('calendar', 14)} 更新于 ${esc(a.updatedAt || D.META.updatedAt)}</span></div>
          <h1>${esc(a.title)}</h1>
          <p class="article-head__summary">${esc(a.summary)}</p>
          <div class="article-head__actions"><button type="button" class="btn btn--soft ${fav ? 'is-fav' : ''}" data-action="toggle-bookmark" data-type="article" data-id="${attr(a.id)}">${ic(fav ? 'bookmarkFilled' : 'bookmark', 17)} ${fav ? '已收藏' : '收藏文章'}</button><button type="button" class="btn btn--ghost" data-action="print">${ic('printer', 17)} 打印</button></div>
        </header>
        <div class="article-cover" aria-hidden="true"><span class="article-cover__emoji">${esc(a.emoji || '📖')}</span><span class="article-cover__dots"></span><span class="article-cover__word">${esc(a.category || '营养小报')}</span></div>
        ${correction}
        <div class="article-layout">
          <div class="article-content">${bodyHtml}
            <div class="callout callout--warm article-disclaimer">${ic('shield', 19)}<p><strong>温馨提醒：</strong>本文仅供健康科普，不能替代专业诊疗。涉及孩子、孕哺期、慢性病或长期用药的情况，请让医生或营养师做个体化评估；紧急情况请立即拨打 120 或前往急诊。</p></div>
          </div>
          <aside class="article-aside">
            <div class="aside-card aside-card--safety"><span class="eyebrow eyebrow--red">安全第一</span><h2>不要只凭一篇文章自我诊断</h2><p>把文章当作和医生沟通的起点，而不是处方。</p>${VS.link('/assessment', `去做风险自测 ${ic('arrowRight', 15)}`, 'btn btn--primary btn--wide')}</div>
            <div class="aside-card"><span class="eyebrow">文章信息</span><div class="article-info-list"><p><span>编辑</span><strong>维他星科普组（原型）</strong></p><p><span>资料更新</span><strong>${esc(a.updatedAt || D.META.updatedAt)}</strong></p><p><span>审核状态</span><strong>${esc(D.META.reviewStatus)}</strong></p></div><ul class="source-list source-list--small">${U.sourceLinks(src)}</ul></div>
          </aside>
        </div>
      </article>
      <section class="section section--related"><div class="container"><div class="section-head"><div><span class="eyebrow eyebrow--orange">继续读一读</span><h2>更多营养小报</h2></div>${VS.link('/articles', `查看全部 ${ic('arrowRight', 15)}`, 'text-link text-link--strong')}</div><div class="related-grid">${related.map((r) => `<a class="related-card" href="${attr(VS.url('/articles/' + r.id))}" data-link data-path="/articles/${attr(r.id)}" style="--accent:${safeColor(r.color, '#FFE7D9')};--soft:${safeColor(r.soft, '#FFF4EC')}"><span class="related-card__emoji">${esc(r.emoji || '📖')}</span><div><small>${esc(r.category || '营养科普')} · ${esc(r.readMinutes || 4)} 分钟</small><h3>${esc(r.title)}</h3></div>${ic('arrowRight', 17)}</a>`).join('')}</div></div></section>
    </div>`;
    return { title: a.title, html };
  };

  // ================= 关于 / 免责 / 隐私 =================
  P.about = () => {
    const srcKeys = ['dri', 'wsFat', 'wsWater', 'guide', 'whoA', 'nihA', 'nihD', 'nhsD', 'nihE', 'nihK', 'nihB1', 'nihB2', 'nihB6', 'nihB12', 'nhsB12', 'nihFolate', 'nihNiacin', 'nihC', 'nhsScurvy', 'usda'];
    const html = `<div class="page about-page">
      <section class="page-hero page-hero--about"><div class="container page-hero__inner"><div class="page-hero__copy"><span class="kicker"><span class="kicker__dot"></span>关于维他星</span><h1>让营养科普，<br>像小朋友的<strong>好奇心</strong>一样可爱</h1><p>维他星是一个面向小朋友和全家人的营养科普网站原型。我们想用温暖的语言、可爱的角色和清楚的安全边界，把“缺维生素”这件容易让人焦虑的事，讲得准确、好懂、可行动。</p><div class="page-hero__mini"><span>${ic('check', 15)} 第一版静态原型</span><span>${ic('check', 15)} 无广告、无带货</span><span>${ic('check', 15)} 隐私默认</span></div></div><div class="about-art" aria-hidden="true"><div class="about-art__card about-art__card--1">🥕<span>认识它</span></div><div class="about-art__card about-art__card--2">🥬<span>吃好饭</span></div><div class="about-art__card about-art__card--3">☀️<span>适量晒</span></div><div class="about-art__card about-art__card--4">🩺<span>问医生</span></div></div></div></section>
      <section class="section"><div class="container about-grid">
        <div class="prose-card"><span class="eyebrow eyebrow--orange">我们在做什么</span><h2>把“我是不是缺维生素”<br>变成更靠谱的问题</h2><p>很多人第一次关心维生素，是因为身体出现了某个小信号：口腔溃疡、掉发、牙龈出血、总是累。网上的答案常常一上来就说“你缺某某，快补”，但这既不准确，也可能让人忽略真正的原因。</p><p>维他星想把顺序倒过来：先认识维生素是什么、从哪里来、吃多少合适、过量有什么风险；再帮你整理症状、饮食、日晒、年龄、孕哺状态、疾病和用药线索；最后告诉你什么时候可以观察、什么时候该预约门诊、什么时候必须立即就医。</p><div class="about-quote">“不自诊，不卖药，不制造焦虑；只做认真、可爱的健康科普。”</div></div>
        <div class="about-not"><span class="eyebrow eyebrow--red">我们不做的事</span><h2>四条明确的边界</h2><div class="not-list"><div>${ic('close', 18)}<span><strong>不做 AI 诊断</strong><small>没有“上传症状自动确诊”，所有结果都是固定规则匹配的科普方向。</small></span></div><div>${ic('close', 18)}<span><strong>不推荐补剂</strong><small>不出现补剂品牌、购买链接、服用剂量建议，更不鼓励长期大剂量自服。</small></span></div><div>${ic('close', 18)}<span><strong>不卖药、不导流问诊</strong><small>没有药品商城、付费问诊导流或保健品广告。</small></span></div><div>${ic('close', 18)}<span><strong>不做社区聊天</strong><small>不提供用户间私信、评论或病友群，减少错误信息传播与隐私风险。</small></span></div></div></div>
      </div></section>
      <section class="section section--scope"><div class="container"><div class="section-head"><div><span class="eyebrow eyebrow--green">第一版有什么</span><h2>这是可以点、可以用的原型，不只是设计稿</h2></div><p>使用原生 HTML、CSS 和 JavaScript，不依赖外部框架或 CDN；断网也能打开浏览。</p></div><div class="scope-grid">
        ${[
          ['🏠', '首页', '网站定位、常见信号入口、安全提示与开始自测按钮。'],
          ['📚', '维生素图鉴', '11 种维生素，含作用、可能缺乏表现、高风险人群、食物来源、参考摄入量、过量风险与检查介绍。'],
          ['🧭', '风险自测', '4 步问卷，覆盖身体信号、年龄/性别/孕哺、饮食、日晒、基础疾病和长期用药；输出“立即就医 / 尽快就医 / 建议评估 / 暂未发现明显信号”。'],
          ['🍽️', '饮食探险', '记录一天或一周，粗估 11 种维生素摄入，标出可能不足的食物类别，附一周餐单与购物清单。'],
          ['🏥', '检查与就医', '常见检查解释、挂号科室建议、个性化就诊问题清单，以及可打印或导出的摘要。'],
          ['📓', '我的记录', '保存评估历史、饮食记录、日晒/症状日记、复查提醒、收藏，支持导出与删除本机数据。'],
          ['🛠️', '管理后台', '在浏览器本机演示维护维生素资料、文章、食物库、自测题目、风险规则和反馈/纠错。'],
          ['📝', '营养小报', '6 篇科普文章，标注更新时间与参考来源，支持收藏与后台纠错。'],
        ].map(([emoji, title, desc]) => `<article class="scope-card"><span class="scope-card__emoji">${emoji}</span><h3>${title}</h3><p>${desc}</p></article>`).join('')}
      </div></div></section>
      <section class="section"><div class="container about-grid about-grid--principles"><div><span class="eyebrow eyebrow--blue">编辑原则</span><h2>内容是怎么整理出来的？</h2><ol class="principle-list"><li><strong>先看权威来源，再写成小朋友也能懂的话。</strong>参考值以中国营养学会 DRIs（2023）为主要口径，并与公开的国家卫生行业标准修订征求意见稿表格交叉核对；疾病与症状信息参考 WHO、NIH ODS、NHS 等机构。</li><li><strong>分清“参考摄入量”和“补剂剂量”。</strong>RNI/AI 是健康人群的膳食参考值，UL 是安全上限参考，都不是给个人的处方。</li><li><strong>把不确定性说出来。</strong>“可能相关”不等于“缺”；“建议评估”不等于“有病”；检查不是越多越好。</li><li><strong>持续纠错。</strong>文章和维生素页标注更新日期、参考来源与审核状态；管理员发布更正时会显示更正说明，严重过时内容可以先撤回。</li></ol><div class="callout callout--warm">${ic('info', 19)}<p><strong>审核状态说明：</strong>当前是原型版本，内容依据公开权威资料整理，但尚未经过执业医师/注册营养师逐条临床审核。正式上线前必须完成专业复核并公示审核专家信息。</p></div></div><div class="about-roadmap"><span class="eyebrow eyebrow--purple">从原型到正式版</span><h2>下一步可以怎么升级</h2><div class="roadmap-item"><span>01</span><div><strong>专业审核与内容治理</strong><small>建立编辑、临床/营养审核、版本记录和纠错流程；每条参考值可追溯到标准原文。</small></div></div><div class="roadmap-item"><span>02</span><div><strong>真正的账户与后端</strong><small>Vue/React + Node.js/PHP/Python + MySQL/PostgreSQL，服务端保存和同步；加登录、角色权限、HTTPS 与加密。</small></div></div><div class="roadmap-item"><span>03</span><div><strong>年龄化与可访问性</strong><small>低龄儿童独立内容、家长模式、语音朗读、更大字号与无障碍审计；多语言支持。</small></div></div><div class="roadmap-item"><span>04</span><div><strong>合作与伦理</strong><small>与儿科、营养科、学校/社区合作；明确不接医疗广告、不卖补剂，开展隐私影响评估。</small></div></div></div></div></section>
      <section class="section section--sources" id="sources"><div class="container"><div class="section-head"><div><span class="eyebrow eyebrow--orange">参考文献与延伸阅读</span><h2>内容依据</h2></div><p>外部链接会在新窗口打开。标准状态和数值如与官方最新发布不一致，以官方发布为准。</p></div><div class="source-grid">${srcKeys.map((k) => `<a class="source-card" href="${attr(D.SOURCES[k].url)}" target="_blank" rel="noopener noreferrer"><span>${ic('external', 17)}</span><p>${esc(D.SOURCES[k].label)}</p></a>`).join('')}</div><div class="callout callout--green">${ic('leaf', 19)}<p>食物份量的“每份维生素含量”为示意性估算，参考《中国食物成分表》和 USDA FoodData Central 的常见值并取整，用于帮助理解膳食结构，不是实验室检测结果。</p></div></div></section>
    </div>`;
    return { title: '关于维他星', html };
  };

  P.disclaimer = () => {
    const html = `<div class="page policy-page"><section class="page-hero page-hero--policy"><div class="container"><span class="kicker"><span class="kicker__dot"></span>免责声明</span><h1>请先读一读：<br>科普不能替代诊疗</h1><p>最后更新：${esc(D.META.updatedAt)}</p></div></section>
      <section class="section"><div class="container policy-layout"><div class="policy-toc"><strong>本页内容</strong><button type="button" class="text-link" data-scroll="d-1">1. 信息用途</button><button type="button" class="text-link" data-scroll="d-2">2. 紧急情况</button><button type="button" class="text-link" data-scroll="d-3">3. 自测与饮食估算</button><button type="button" class="text-link" data-scroll="d-4">4. 特殊人群</button><button type="button" class="text-link" data-scroll="d-5">5. 内容更新与纠错</button></div>
      <div class="prose-card policy-content">
        <div class="callout callout--danger">${ic('alertTriangle', 20)}<p><strong>紧急情况：</strong>如出现胸痛、呼吸困难、晕厥、严重出血、突然视力下降、肢体无力、言语不清、意识异常等情况，请立即拨打 120 或前往最近急诊。不要等待网站自测结果，也不要先自行服用维生素。</p></div>
        <h2 id="d-1">1. 信息用途</h2><p>“维他星 · 小小营养探险队”是一个面向公众的健康科普静态原型。站内全部内容仅用于一般健康教育和就诊沟通准备，不构成医疗诊断、治疗建议、处方或对特定产品、机构、医生的推荐。任何健康问题都应咨询具备资质的医生、注册营养师或其他专业人员；不要因为阅读本站内容而延迟、停止或改变医生给出的诊疗方案。</p>
        <h2 id="d-2">2. 紧急情况</h2><p>本站不能用于处理急症，也没有急救调度功能。页面展示的“立即拨打 120”是普通电话链接。如果无法拨打 120，请让身边的人协助前往最近急诊。</p>
        <h2 id="d-3">3. 自测与饮食估算的局限</h2><ul><li>自测结果由固定规则匹配生成，只提示“值得和医生或营养师聊一聊的科普方向”，<strong>不等于确诊，也没有概率含义</strong>。许多疾病和生理状态都可能引起类似症状。</li><li>自测结果不提供补剂名称、剂量、疗程或品牌，不鼓励自行长期服用高剂量补剂。是否缺乏、是否需要检测或补充，必须由专业人员结合病史、体格检查和必要的实验室检查判断。</li><li>饮食评估是对你记录的食物份数和示意性成分的粗略估算，不是膳食调查、实验室检测或个体化营养处方；漏记、份量估计偏差、食物品种和烹调方式都会影响结果。</li><li>一周餐单是一般健康家庭的示例，不针对食物过敏、慢性病、孕哺期、婴幼儿或特殊医学状况做治疗性调整；请根据自身情况咨询专业人员。</li></ul>
        <h2 id="d-4">4. 特殊人群</h2><p>孕妇、备孕及哺乳期女性、婴幼儿和儿童、老年人、长期大量饮酒者、胃肠疾病或吸收不良患者、慢性肝肾疾病患者、长期服药者、严格素食者，应在医生或营养师指导下评估营养状况和补充剂使用，不要直接照搬成人或一般人群建议。</p>
        <h2 id="d-5">5. 内容更新、审核与纠错</h2><p>内容尽量依据中国营养学会 DRIs（2023）、《中国居民膳食指南（2022）》、国家卫生健康委相关标准及 WHO、NIH ODS、NHS 等公开资料，并标注更新时间和参考来源。当前原型尚未经过执业医师/注册营养师逐条临床审核，正式上线前需完成专业复核。若您发现错误或过时信息，请通过“意见反馈与内容纠错”提交；管理员可以发布更正说明或撤回内容，但本站不保证内容在任何时刻都完整、准确或最新。</p>
        <h2>6. 外部链接与知识产权</h2><p>外部链接仅作来源指引，其内容由原网站负责。第三方商标、图片和资料的权利归原权利人所有。本站原型仅用于项目演示。</p>
        <div class="policy-footer-note">如本声明与法律法规或正式上线后的用户协议不一致，以届时正式发布的文本为准。</div>
      </div></div></section></div>`;
    return { title: '免责声明', html };
  };

  P.privacy = () => {
    const html = `<div class="page policy-page"><section class="page-hero page-hero--policy"><div class="container"><span class="kicker"><span class="kicker__dot"></span>隐私政策</span><h1>你的健康信息，<br>应该由你做主</h1><p>最后更新：${esc(D.META.updatedAt)} · 适用于本站静态原型</p></div></section>
      <section class="section"><div class="container policy-layout"><div class="policy-toc"><strong>本页内容</strong><button type="button" class="text-link" data-scroll="p-1">1. 谁在收集信息</button><button type="button" class="text-link" data-scroll="p-2">2. 收集什么、为什么</button><button type="button" class="text-link" data-scroll="p-3">3. 存在哪里、保存多久</button><button type="button" class="text-link" data-scroll="p-4">4. 你的权利</button><button type="button" class="text-link" data-scroll="p-5">5. 儿童与监护人</button><button type="button" class="text-link" data-scroll="p-6">6. 安全与局限</button></div>
      <div class="prose-card policy-content">
        <div class="callout callout--green">${ic('shield', 20)}<p><strong>一句话版本：</strong>这是本地运行的静态原型。你的评估、饮食、日晒、提醒和收藏只保存在你当前浏览器的 localStorage 中，不上传到服务器，也没有统计或广告追踪。你可以随时导出或删除。</p></div>
        <h2 id="p-1">1. 谁在处理你的信息</h2><p>本站是“维他星”项目的静态原型，不设账户系统、不接入后端接口、不进行网络数据传输。所有页面脚本、字体和数据文件都加载自本站目录，没有第三方脚本、埋点或在线客服。</p>
        <h2 id="p-2">2. 收集哪些信息、用来做什么</h2><ul><li><strong>风险自测：</strong>年龄、性别（仅用于参考摄入量，可选“不透露”）、孕哺/备孕状态、身体信号、饮食模式、日晒、基础疾病、长期用药及你主动填写的备注。这些信息用于生成非诊断性的科普方向和就诊问题清单，并在你同意后保存到本机历史。请不要填写姓名、身份证号、电话等可直接识别身份的信息。</li><li><strong>饮食日记：</strong>你选择的食物、日期和份数，用于粗略估算维生素摄入和食物类别缺口；年龄/性别只用于选择参考值。</li><li><strong>日晒与症状日记：</strong>日期、日晒时长、精力、症状勾选和备注，用于你回看变化。</li><li><strong>复查提醒、收藏：</strong>提醒标题、日期、备注；收藏的维生素或文章。</li><li><strong>意见反馈：</strong>反馈类型、主题、内容、可选联系方式（仅在你主动填写时）。原型中的反馈只保存在本机，供本机“演示后台”查看和下一位打开同一浏览器的人查看；请不要在反馈中填写他人的敏感信息。</li></ul>
        <h2 id="p-3">3. 存在哪里、保存多久、与谁共享</h2><p>上述内容写入当前浏览器的 localStorage（键名 <code>vitaminStar.v1</code>），以及两个小型偏好键（购物清单勾选、问题清单勾选）。它们不会发送到本站或任何第三方。数据会一直保存在这台设备和浏览器中，直到你在“我的记录 → 隐私与数据”中删除、清空浏览器站点数据，或使用无痕/隐私浏览模式关闭窗口。更换设备、浏览器或清除缓存后，记录不会自动同步。</p><p><strong>不共享、不出售、不用于广告或自动化决策。</strong>系统没有接入任何第三方分析、广告、社交插件或远程字体服务。</p>
        <h2 id="p-4">4. 你的权利与操作入口</h2><ul><li><strong>同意：</strong>首次保存健康信息前，会单独请你勾选同意；你可以拒绝，仍然可以浏览全部科普内容和使用不保存的计算。</li><li><strong>查阅与导出：</strong>进入“我的记录 → 隐私与数据”，可下载一份 JSON，包含同意记录、评估、饮食、日记、提醒、收藏和反馈。</li><li><strong>更正：</strong>你可以删除错误记录后重新填写；饮食与日记可以修改/删除；评估历史不能编辑，可删除后重新评估。</li><li><strong>删除与撤回同意：</strong>“撤回同意并删除健康数据”会清除同意记录、评估、饮食日记、日晒/症状日记、提醒、收藏和反馈，并停止后续保存；“删除全部本机数据”还会重置管理员在本机的演示修改。</li><li><strong>投诉：</strong>如未来正式上线，应提供运营主体和隐私联系人；本原型不设真实客服渠道。</li></ul>
        <h2 id="p-5">5. 儿童与监护人</h2><p>本站面向小朋友和家庭，但健康信息填写建议由家长或监护人陪同，或在成人帮助下完成。未满 14 周岁的儿童，应由监护人阅读本政策并代为作出同意。请使用“不透露”性别或仅填写评估所必需的信息，不要填写真实姓名、学校、住址等可识别身份的内容。</p>
        <h2 id="p-6">6. 安全措施与原型局限</h2><p>本站通过输入转义、不使用第三方脚本、仅本地存储等方式降低风险，但 localStorage 并<strong>未加密</strong>，同一设备上的其他用户或恶意软件可能读取；本原型也没有真正的登录、角色权限或服务端审计。请不要在共享设备上保存敏感健康信息。正式版应使用 HTTPS、服务端访问控制、加密、审计日志、数据保留期限、备份与恢复、隐私影响评估，并遵守《个人信息保护法》等适用法律。</p>
        <h2>7. 政策更新</h2><p>本政策最后更新于 ${esc(D.META.updatedAt)}。版本变化后，再次保存健康信息时会重新征得同意。</p>
        <div class="policy-footer-note">如对本政策有疑问，可通过“意见反馈与内容纠错”页面提交（原型阶段仅本机可见）。</div>
      </div></div></section></div>`;
    return { title: '隐私政策', html };
  };

  // ================= 意见反馈 =================
  const FEEDBACK_TYPES = ['使用建议', '内容纠错', '功能问题', '其他'];
  P.feedback = () => {
    const f = ui.feedback;
    const success = ui.feedbackLast && ui.feedbackSuccessToken === ui.routeToken;
    const body = success
      ? `<div class="feedback-success"><div class="feedback-success__art">💌</div><h2>谢谢你的认真！</h2><p>你的反馈已经保存在<strong>当前浏览器本机</strong>的演示后台里。正式版接入服务端后，管理员才能在不同设备上看到并回复。</p><div class="feedback-success__receipt"><span>类型</span><strong>${esc(ui.feedbackLast.type)}</strong><span>内容</span><p>${U.nl2br(ui.feedbackLast.message)}</p></div><div class="feedback-success__actions"><button type="button" class="btn btn--primary" data-action="feedback-new">再写一条</button>${VS.link('/admin', '去演示后台查看', 'btn btn--soft')}</div></div>`
      : `<form class="feedback-form" data-form="feedback-submit" novalidate>
          <div class="form-row"><label class="field-label" for="fb-type">反馈类型</label><select id="fb-type" class="input" data-bind="feedback.type">${FEEDBACK_TYPES.map((t) => `<option value="${attr(t)}" ${f.type === t ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></div>
          <div class="form-row"><label class="field-label" for="fb-topic">相关文章或页面 <span class="optional">选填</span></label><input id="fb-topic" class="input" type="text" maxlength="100" data-bind="feedback.topic" value="${attr(f.topic)}" placeholder="例如：维生素D文章、饮食评估页面"></div>
          <div class="form-row"><label class="field-label" for="fb-message">想告诉我们什么？ <span class="required">必填</span></label><textarea id="fb-message" class="input textarea" rows="6" maxlength="1500" data-bind="feedback.message" placeholder="请尽量具体：哪里不准确、哪句话让你困惑，或你希望有什么功能。">${esc(f.message)}</textarea><small class="field-hint">请不要填写自己或他人的姓名、电话、病历号等敏感信息。</small></div>
          <div class="form-row"><label class="field-label" for="fb-contact">联系方式 <span class="optional">选填</span></label><input id="fb-contact" class="input" type="text" maxlength="100" data-bind="feedback.contact" value="${attr(f.contact)}" placeholder="邮箱或手机号（原型阶段仅保存在本机）"></div>
          <div class="callout callout--warm">${ic('info', 18)}<p><strong>本地原型说明：</strong>这条反馈不会上传到互联网，只会保存在当前浏览器里。管理员演示后台也读取同一份本机数据，所以你可以马上在后台看到它。</p></div>
          <label class="check-line check-line--block"><input type="checkbox" data-bind="feedback.agree" ${f.agree ? 'checked' : ''}><span>我理解并同意将以上内容保存在本机，供管理员查看和处理。我也同意管理员在本机记录处理状态和回复。</span></label>
          <button type="submit" class="btn btn--primary btn--lg">${ic('send', 17)} 提交到本机后台</button>
        </form>`;
    const html = `<div class="page feedback-page"><section class="page-hero page-hero--policy"><div class="container"><span class="kicker"><span class="kicker__dot"></span>意见反馈与内容纠错</span><h1>发现错误？<br>请大胆告诉我们</h1><p>每一处纠错，都会让下一位读者看到更准确的信息。</p></div></section><section class="section"><div class="container feedback-layout"><div class="feedback-side"><div class="prose-card prose-card--compact"><span class="eyebrow eyebrow--orange">我们希望收到</span><h2>特别欢迎这些反馈</h2><ul class="bulb-list"><li>维生素资料里的数值、来源或表述有误</li><li>某篇文章与权威指南不一致，或已经过时</li><li>自测题目、风险规则或就医提示可能让人误解</li><li>页面对小朋友、老人或手机用户不够友好</li><li>你希望增加、删减或改清楚的任何内容</li></ul></div><div class="aside-card"><span class="eyebrow">处理流程</span><div class="flow-list"><span><b>1</b> 管理员查看</span><span><b>2</b> 核对权威来源</span><span><b>3</b> 修正并发布更正说明</span><span><b>4</b> 必要时先撤回内容</span></div></div></div><div class="prose-card">${body}</div></div></section></div>`;
    return { title: '意见反馈与内容纠错', html };
  };
  F['feedback-submit'] = () => {
    const f = ui.feedback;
    if (String(f.message || '').trim().length < 5) { VS.toast('请至少写 5 个字，让我们知道具体哪里需要改进。', 'warn'); return; }
    if (!f.agree) { VS.toast('请先勾选同意，再提交反馈。', 'warn'); return; }
    const item = store.addFeedback({ type: f.type, topic: f.topic, message: f.message, contact: f.contact });
    ui.feedbackLast = item;
    ui.feedbackSuccessToken = ui.routeToken;
    ui.feedback = { type: '使用建议', topic: '', message: '', contact: '', agree: false };
    VS.refreshCurrent();
    VS.toast('反馈已保存到本机演示后台。');
  };
  A['feedback-new'] = () => { ui.feedbackLast = null; ui.feedbackSuccessToken = null; VS.refreshCurrent(); };

  P.notFound = () => {
    const html = `<div class="page"><section class="section"><div class="container"><div class="empty-state empty-state--large"><div class="empty-state__art">🪐</div><span class="eyebrow eyebrow--orange">404 · 迷路的小星球</span><h1>这颗小星星还没被发现</h1><p>你访问的页面不存在，可能链接写错了，或者内容已经被移走。</p><div class="empty-state__actions">${VS.link('/', '回到首页', 'btn btn--primary')}${VS.link('/vitamins', '去逛维生素图鉴', 'btn btn--soft')}</div></div></div></section></div>`;
    return { title: '页面没找到', html };
  };
})(window);
