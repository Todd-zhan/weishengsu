/* 维他星 · 饮食探险：一天/一周饮食记录、粗略估算、一周餐单与购物清单 */
(function (root) {
  'use strict';
  const VS = root.VS, D = VS.D, E = VS.E, store = VS.store, U = VS.U;
  const { esc, attr, icon: ic, vitAvatar } = U;
  const S = VS.S, ui = VS.ui, P = VS.pages, A = VS.actions;
  const { safeColor } = VS;
  const DAY_NAMES = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
  const QUICK_IDS = ['egg', 'milk', 'mixed_rice', 'carrot', 'orange'];
  const DEMO_IDS = ['mixed_rice', 'egg', 'milk', 'carrot', 'orange', 'pork_lean', 'tofu', 'almonds'];
  const today = E.todayISO();

  function isDateISO(s) { return /^\d{4}-\d{2}-\d{2}$/.test(String(s || '')) && E.parseISO(s) !== null; }
  function weekWeekday(iso) { const d = E.parseISO(iso); return d ? DAY_NAMES[(d.getDay() + 6) % 7] : ''; }
  function fmtAmount(n, unit) {
    const num = Number(n) || 0;
    if (String(unit || '').includes('μg RAE') && num >= 100) return String(Math.round(num));
    if (num >= 100) return String(Math.round(num));
    if (num >= 10) return String(Math.round(num * 10) / 10).replace(/\.0$/, '');
    if (num >= 1) return String(Math.round(num * 100) / 100).replace(/0+$/, '').replace(/\.$/, '');
    return String(Math.round(num * 1000) / 1000).replace(/0+$/, '').replace(/\.$/, '');
  }
  function fmtPct(p) { return p === null || p === undefined ? '—' : `${Math.round(p)}%`; }
  function summaryFor(profile) {
    const d = ui.diet;
    if (d.mode === 'week') return E.evaluateWeekDiet(S().dietLogs, d.weekAnchor, profile.age, profile.sex);
    return E.evaluateDayDiet(S().dietLogs, d.activeDate, profile.age, profile.sex);
  }
  function logCount(iso) { return store.getDietEntries(iso).length; }

  function heroHtml() {
    return `<section class="diet-hero">
      <div class="container diet-hero__inner">
        <div class="diet-hero__copy"><span class="kicker"><span class="kicker__dot"></span>饮食探险 · 会吃，比多吃更重要</span><h1>今天，餐盘里<br><strong>有什么好吃的？</strong></h1><p>记下一天或一周吃过的食物，我们会粗略估算 11 种维生素的摄入覆盖，标出可能没吃够的食物类别，再送你一份一周餐单和购物清单。</p><div class="trust-row"><span>${ic('check', 15)} 不用称重到克</span><span>${ic('check', 15)} 只算个大概</span><span>${ic('check', 15)} 不推荐补剂</span></div></div>
        <div class="diet-hero__art" aria-hidden="true"><div class="bento bento--1">🥬<small>蔬菜</small></div><div class="bento bento--2">🍊<small>水果</small></div><div class="bento bento--3">🥛<small>奶类</small></div><div class="bento bento--4">🌾<small>全谷</small></div><div class="bento bento--5">🐟<small>鱼虾</small></div><span class="diet-hero__star">✦</span><span class="diet-hero__note">把颜色吃齐，<br>营养常常就藏在里面！</span></div>
      </div>
    </section>`;
  }

  function modeRowHtml() {
    const mode = ui.diet.mode;
    return `<div class="diet-toolbar">
      <div class="segmented" role="tablist" aria-label="记录周期">
        <button type="button" role="tab" aria-selected="${mode === 'day'}" class="${mode === 'day' ? 'is-active' : ''}" data-action="diet-mode" data-mode="day">${ic('sun', 16)} 记一天</button>
        <button type="button" role="tab" aria-selected="${mode === 'week'}" class="${mode === 'week' ? 'is-active' : ''}" data-action="diet-mode" data-mode="week">${ic('calendar', 16)} 记一周</button>
      </div>
      <div class="diet-toolbar__right"><span class="privacy-chip">${ic('lock', 14)} 只保存在本机</span><button type="button" class="btn btn--ghost btn--small" data-action="diet-demo">${ic('sparkles', 15)} 放入示例餐盘</button></div>
    </div>`;
  }

  function dateBarHtml() {
    const d = ui.diet;
    if (d.mode === 'day') {
      return `<div class="date-nav">
        <button type="button" class="icon-btn date-nav__btn" data-action="diet-day-prev" aria-label="前一天">${ic('arrowLeft', 19)}</button>
        <label class="date-nav__picker">${ic('calendar', 17)}<input type="date" value="${attr(d.activeDate)}" data-bind="diet.activeDate" aria-label="选择要记录的日期"></label>
        <button type="button" class="icon-btn date-nav__btn" data-action="diet-day-next" aria-label="后一天">${ic('arrowRight', 19)}</button>
        <span class="date-nav__caption">${esc(E.formatCN(d.activeDate, true))}${d.activeDate === today ? ' · 今天' : ''}</span>
      </div>`;
    }
    const dates = E.weekDates(d.weekAnchor);
    return `<div class="week-nav">
      <div class="week-nav__top">
        <button type="button" class="btn btn--ghost btn--small" data-action="diet-week-prev">${ic('arrowLeft', 15)} 上一周</button>
        <strong>${esc(E.formatCN(dates[0]))} – ${esc(E.formatCN(dates[6]))}</strong>
        <button type="button" class="btn btn--ghost btn--small" data-action="diet-week-next">下一周 ${ic('arrowRight', 15)}</button>
      </div>
      <div class="week-days" role="tablist" aria-label="选择一周中的某一天">
        ${dates.map((iso, i) => `<button type="button" role="tab" aria-selected="${iso === d.activeDate}" class="week-day ${iso === d.activeDate ? 'is-active' : ''} ${logCount(iso) ? 'has-log' : ''} ${iso === today ? 'is-today' : ''}" data-action="diet-pick-day" data-date="${iso}">
          <small>${DAY_NAMES[i]}</small><strong>${E.parseISO(iso).getDate()}</strong><span>${logCount(iso) ? logCount(iso) + ' 样' : '—'}</span>
        </button>`).join('')}
      </div>
      <p class="week-nav__hint">${ic('info', 14)} 点某一天，就可以给那天加食物。一周估算会把有记录的日子做日均，没记录的日子不当作“零摄入”。</p>
    </div>`;
  }

  function foodLogHtml() {
    const date = ui.diet.activeDate;
    const entries = store.getDietEntries(date);
    const foodMap = new Map(S().content.foods.filter((f) => f.active !== false).map((f) => [f.id, f]));
    const quick = QUICK_IDS.map((id) => foodMap.get(id)).filter(Boolean);
    const items = entries.map((e) => `<li class="food-log-item" data-uid="${attr(e.uid)}"><span class="food-log-item__emoji">${esc(e.emoji || '🍽️')}</span><div class="food-log-item__text"><strong>${esc(e.name)}</strong><small>${esc(e.servingLabel || '1 份')}</small></div><button type="button" class="icon-btn food-log-item__remove" data-action="diet-remove-food" data-date="${attr(date)}" data-uid="${attr(e.uid)}" aria-label="移除 ${attr(e.name)}" title="移除">${ic('trash', 17)}</button></li>`).join('');
    return `<section class="diet-logger-card" aria-labelledby="today-plate-title">
      <div class="logger-head">
        <div><span class="eyebrow eyebrow--orange">${ui.diet.mode === 'week' ? '正在记录这一天' : '我的餐盘'}</span><h2 id="today-plate-title">${esc(E.formatCN(date, true))} 吃了什么？</h2><p>${entries.length ? `已记录 ${entries.length} 样食物` : '空空的餐盘，等你来装满～'}</p></div>
        <button type="button" class="btn btn--primary" data-action="open-food-picker">${ic('plus', 18)} 添加食物</button>
      </div>
      ${entries.length ? `<ul class="food-log-list">${items}</ul>
        <div class="quick-add"><span>快速添加：</span>${quick.map((f) => `<button type="button" class="quick-chip" data-action="diet-quick-add" data-food-id="${attr(f.id)}">${esc(f.emoji)} ${esc(f.name)} <b>＋</b></button>`).join('')}</div>
        <div class="logger-foot"><button type="button" class="text-link text-link--danger" data-action="diet-clear-day" data-date="${attr(date)}">${ic('trash', 14)} 清空这一天</button><span>没记录全也没关系，估算会偏低，不会“扣分”。</span></div>`
        : `<div class="plate-empty"><div class="plate-empty__art" aria-hidden="true"><span>🍽️</span><i>🥕</i><i>🥚</i><i>🥦</i></div><h3>先放第一样食物进来吧</h3><p>不用精确到克，按“1 碗、1 个、1 杯”这样的日常份量估算就好。</p><div class="plate-empty__actions"><button type="button" class="btn btn--primary" data-action="open-food-picker">${ic('plus', 17)} 添加第一样食物</button><button type="button" class="btn btn--soft" data-action="diet-demo">用示例餐盘试试</button></div></div>`}
      <div class="logger-info">${ic('info', 15)} <span>食物数据库里的“每份”是示意性估算；实际份量因品种、做法不同会有差异。</span></div>
    </section>`;
  }

  function nutrientMiniHtml(c, index) {
    const pct = c.pct;
    const width = pct === null ? 0 : Math.max(3, Math.min(100, pct));
    const amount = c.ref ? `${fmtAmount(c.value)} / ${fmtAmount(c.ref)} ${esc(c.unit)}` : '暂无参考值';
    const title = `${c.label}：约 ${fmtPct(pct)} 参考值（${amount}）`;
    return `<div class="nutrient-mini nutrient-mini--${esc(c.status)}" title="${attr(title)}">
      <div class="nutrient-mini__top"><span>${esc(c.label)}</span><strong>${fmtPct(pct)}</strong></div>
      <div class="mini-bar"><span style="width:${width}%"></span></div>
      <small>${amount}</small>
    </div>`;
  }

  function summaryCardHtml(summary) {
    const profile = ui.diet.profile;
    const d = ui.diet;
    const periodLabel = d.mode === 'week' ? `${E.formatCN(E.weekDates(d.weekAnchor)[0])} – ${E.formatCN(E.weekDates(d.weekAnchor)[6])}` : E.formatCN(d.activeDate);
    const low = summary.lowNutrients.slice(0, 4);
    let body = '';
    if (summary.daysLogged === 0) {
      body = `<div class="summary-empty"><span class="summary-empty__emoji">🗺️</span><h3>营养小地图还没有点亮</h3><p>${d.mode === 'week' ? '先给这一周任意一天加一点食物，这里就会出现粗略估算。' : '在左边加几样今天吃过的食物，就能看到估算。'}</p></div>`;
    } else if (!summary.canEstimate) {
      body = `<div class="callout callout--warm">${ic('info', 19)}<p><strong>4 岁以下不做百分比粗估。</strong>婴幼儿的奶量、辅食和补充剂需要个体化评估，请咨询儿科医生或营养师。</p></div>`;
    } else {
      const lowChips = low.length
        ? `<div class="priority-box"><span class="priority-box__title">${ic('flag', 16)} 可以先留意</span><div class="priority-chips">${low.map((x) => `<span>${esc(x.label)} <b>${fmtPct(x.pct)}</b></span>`).join('')}</div><p>这些只是已记录食物的估算，可能因为漏记而偏低，不代表你体内缺它们。</p></div>`
        : `<div class="priority-box priority-box--ok"><span class="priority-box__title">${ic('check', 16)} 已记录的食物覆盖不错</span><p>继续保持食物多样；估算无法判断体内营养水平。</p></div>`;
      const minis = summary.coverage.map(nutrientMiniHtml).join('');
      const notes = summary.notes.length ? `<ul class="summary-notes">${summary.notes.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>` : '';
      body = `${lowChips}<div class="coverage-head"><strong>${summary.daysLogged > 1 ? '日均' : '估算'}维生素覆盖</strong><span>参考：${esc(E.referenceFor('d', profile.age, profile.sex)?.groupLabel || '')} 年龄组</span></div><div class="nutrient-grid">${minis}</div>${notes}`;
    }
    const groupRows = summary.groupStatus.map((g) => {
      const iconMap = { ok: 'check', low: 'alertTriangle', over: 'info', partial: 'info', noData: 'dot', notJudged: 'clock' };
      const iconName = iconMap[g.status] || 'info';
      return `<li class="group-check group-check--${esc(g.status)}"><span class="group-check__emoji">${esc(g.emoji)}</span><div class="group-check__text"><div><strong>${esc(g.label)}</strong><span>${esc(g.statusText)}</span></div>${['low', 'partial'].includes(g.status) ? `<small>${esc(g.tip)}</small>` : ''}</div><span class="group-check__icon">${ic(iconName, 16)}</span></li>`;
    }).join('');
    return `<aside class="diet-summary-card" aria-labelledby="summary-title">
      <div class="summary-top"><div><span class="eyebrow eyebrow--green">营养小地图 · 粗略估算</span><h2 id="summary-title">${ui.diet.mode === 'week' ? '这一周吃得怎么样？' : '这一天吃得怎么样？'}</h2><p class="summary-period">${esc(periodLabel)}${summary.daysLogged ? ` · 已记录 ${summary.daysLogged} 天 / ${summary.entryCount} 样` : ''}</p></div><span class="estimate-badge">估算</span></div>
      <div class="profile-mini">
        <label>按谁估算？<span class="profile-mini__group"><span>年龄</span><input type="number" inputmode="numeric" min="0" max="120" step="1" data-bind="diet.profile.age" value="${attr(profile.age)}" aria-label="用于估算的年龄"><span>岁</span></span></label>
        <label>生理性别<span class="profile-mini__group"><select data-bind="diet.profile.sex" aria-label="用于估算的生理性别"><option value="unspecified" ${profile.sex === 'unspecified' ? 'selected' : ''}>不透露</option><option value="female" ${profile.sex === 'female' ? 'selected' : ''}>女</option><option value="male" ${profile.sex === 'male' ? 'selected' : ''}>男</option></select></span></label>
      </div>
      ${body}
      <div class="group-check-head"><strong>食物类别小检查</strong><span>${ic('leaf', 14)} 对照膳食指南</span></div>
      <ul class="group-check-list">${groupRows}</ul>
      <p class="summary-disclaimer">${ic('info', 14)} ${esc(summary.disclaimer)}</p>
    </aside>`;
  }

  function planSectionHtml(summary) {
    let priority = summary.gaps.map((g) => g.label).filter((x) => x !== '鱼虾类');
    if (summary.mode === 'day') priority = priority.filter((x) => x !== '鱼虾类');
    if (!priority.length) priority = [];
    const firstWeekText = summary.mode === 'week' ? '鱼类按整周总量估算，单日不用苛求。' : '鱼虾建议看整周，单日不判定；可以切换到“记一周”再看。';
    const priorityText = priority.length
      ? `根据你的记录，这周可以优先补位：<strong>${esc(priority.slice(0, 3).join('、'))}</strong>。`
      : `这份餐单把蔬菜、水果、奶类、全谷、蛋、鱼虾和豆类都安排进来了。`;
    const dayCards = D.PLAN.map((p) => `<article class="plan-day" style="--day-color:${safeColor(p.color, '#FFF0D8')}">
      <header class="plan-day__head"><div><span class="plan-day__day">${esc(p.day)}</span><h3>${esc(p.theme)}</h3></div><span class="plan-day__emoji" aria-hidden="true">${esc(p.emoji)}</span></header>
      <div class="plan-meals">${p.meals.map((m) => `<div class="plan-meal"><span class="plan-meal__emoji" aria-hidden="true">${esc(m.emoji)}</span><div><span class="plan-meal__type">${esc(m.type)}</span><h4>${esc(m.name)}</h4><p>${esc(m.items)}</p></div></div>`).join('')}</div>
      <footer class="plan-day__foot">${p.focus.map((f) => `<span>${esc(f)}</span>`).join('')}</footer>
    </article>`).join('');
    return `<section class="section section--plan" id="weekly-plan"><div class="container">
      <div class="section-head"><div><span class="eyebrow eyebrow--orange">不知道吃什么？照着搭就好</span><h2>一周元气餐单</h2></div><p>${priorityText} 这份餐单面向一般健康家庭，份量按 2–3 人估算；可按食量和过敏情况替换。<br><span class="muted-inline">${esc(firstWeekText)}</span></p></div>
      <div class="plan-scroll-hint">${ic('arrowRight', 15)} 左右滑动，看看这一周</div>
      <div class="plan-track">${dayCards}</div>
      <div class="plan-bottom">
        <details class="plan-tips-box"><summary>${ic('leaf', 18)} 替换与安全小贴士 <span>点开看看</span></summary><ul>${D.PLAN_TIPS.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></details>
        <div class="plan-cta"><span>食材可以同类互换，不必追求昂贵“超级食物”。</span><button type="button" class="btn btn--primary" data-scroll="shopping-list">${ic('shoppingBag', 18)} 查看购物清单</button></div>
      </div>
    </div></section>`;
  }

  function shoppingSectionHtml() {
    const totalItems = D.SHOPPING.reduce((n, g) => n + g.items.length, 0);
    const checked = D.SHOPPING.reduce((n, g) => n + g.items.filter((it) => ui.shoppingChecks[it.id]).length, 0);
    const pct = totalItems ? Math.round(checked / totalItems * 100) : 0;
    const groups = D.SHOPPING.map((g) => `<div class="shop-group"><h3><span>${esc(g.emoji)}</span>${esc(g.group)}<small>${g.items.length} 项</small></h3><div class="shop-items">${g.items.map((it) => { const on = !!ui.shoppingChecks[it.id]; return `<label class="shop-item ${on ? 'is-checked' : ''}"><input type="checkbox" data-shopping="${attr(it.id)}" ${on ? 'checked' : ''}><span class="shop-item__box">${on ? ic('check', 14) : ''}</span><span class="shop-item__text"><strong>${esc(it.name)}</strong><small>${esc(it.amount)}${it.note ? ' · ' + esc(it.note) : ''}</small></span></label>`; }).join('')}</div></div>`).join('');
    return `<section class="section section--shopping" id="shopping-list"><div class="container">
      <div class="section-head"><div><span class="eyebrow eyebrow--green">出发去超市前</span><h2>一周购物清单</h2></div><p>按 2–3 人、7 天估算；生鲜建议分 2–3 次买。勾选状态只保存在本机，下次打开还在。</p></div>
      <div class="shop-progress-card">
        <div class="shop-progress-card__top"><span>${ic('shoppingBag', 20)} 采购进度</span><strong id="shop-progress-text">已勾选 ${checked} / ${totalItems} 项</strong></div>
        <div class="shop-progress"><span id="shop-progress-bar" style="width:${pct}%"></span></div>
        <div class="shop-progress-card__actions"><button type="button" class="btn btn--primary" data-action="download-shopping">${ic('download', 17)} 下载购物清单 .txt</button><button type="button" class="btn btn--ghost btn--small" data-action="clear-shopping-checks">${ic('reset', 15)} 清空勾选</button></div>
      </div>
      <div class="shop-groups">${groups}</div>
      <div class="callout callout--warm callout--inline">${ic('info', 18)}<p>过敏提示：坚果、花生、鱼虾贝、蛋、奶、大豆都是常见过敏原。给自己或孩子吃之前，先确认没有过敏；3 岁以下避免整粒坚果。1 岁以内婴儿不要吃蜂蜜。</p></div>
    </div></section>`;
  }

  P.diet = (ctx) => {
    const d = ui.diet;
    if (d._token !== ctx.token) {
      d._token = ctx.token;
      const qd = ctx.query.get('date');
      if (qd && isDateISO(qd)) { d.activeDate = qd; d.weekAnchor = E.weekStartISO(qd); }
    }
    if (!isDateISO(d.activeDate)) { d.activeDate = today; d.weekAnchor = E.weekStartISO(today); }
    if (d.mode === 'day') d.weekAnchor = E.weekStartISO(d.activeDate);
    let dates = E.weekDates(d.weekAnchor);
    if (d.mode === 'week' && !dates.includes(d.activeDate)) d.activeDate = dates.includes(today) ? today : dates[0];
    if (!['male', 'female', 'unspecified'].includes(d.profile.sex)) d.profile.sex = 'unspecified';
    const summary = summaryFor(d.profile);
    const html = `<div class="page diet-page">
      ${heroHtml()}
      <section class="section section--tight"><div class="container">
        ${modeRowHtml()}
        ${dateBarHtml()}
        <div class="diet-layout">
          ${foodLogHtml()}
          ${summaryCardHtml(summary)}
        </div>
        <p class="diet-consent-note">${ic('lock', 14)} ${store.hasConsent() ? '你的饮食记录已启用本机保存；可在「我的记录」查看、导出或删除。' : '添加食物前会先征求你的同意，同意后数据只保存在当前浏览器本机。'}</p>
      </div></section>
      ${planSectionHtml(summary)}
      ${shoppingSectionHtml()}
    </div>`;
    return { title: '饮食探险', html };
  };

  // ---------- 食物选择弹窗 ----------
  function pickerFoods() {
    const p = ui.diet.picker;
    const q = String(p.query || '').trim().toLowerCase();
    return S().content.foods.filter((f) => f.active !== false).filter((f) => p.category === 'all' || f.category === p.category).filter((f) => !q || [f.name, f.servingLabel, ...Object.keys(f.vitamins || {})].join(' ').toLowerCase().includes(q));
  }
  function foodGridHtml() {
    const foods = pickerFoods();
    if (!foods.length) return `<div class="picker-empty"><span>🍽️</span><h3>没有找到这种食物</h3><p>试试别的关键词，或者换一个类别。</p></div>`;
    const cats = new Map(D.FOOD_CATEGORIES.map((c) => [c.id, c]));
    return foods.map((f) => {
      const cat = cats.get(f.category);
      return `<button type="button" class="picker-food" data-action="food-add" data-food-id="${attr(f.id)}">
        <span class="picker-food__emoji">${esc(f.emoji || '🍽️')}</span>
        <span class="picker-food__text"><strong>${esc(f.name)}</strong><small>${esc(f.servingLabel || '1 份')}</small><em>${esc(cat ? cat.label : '')}</em></span>
        <span class="picker-food__plus">${ic('plus', 15)} 1 份</span>
      </button>`;
    }).join('');
  }
  VS.refreshFoodGrid = () => {
    const input = document.getElementById('food-search');
    if (input) ui.diet.picker.query = input.value;
    const grid = document.getElementById('food-grid');
    if (grid) grid.innerHTML = foodGridHtml();
    const count = document.getElementById('food-grid-count');
    if (count) count.textContent = `共 ${pickerFoods().length} 种可选`;
  };
  function pickerCountText() { const n = logCount(ui.diet.activeDate); return `${E.formatCN(ui.diet.activeDate)} 已添加 ${n} 样`; }
  VS.openFoodPicker = () => {
    ui.diet.picker = { query: '', category: 'all' };
    const cats = [{ id: 'all', label: '全部', emoji: '✨' }, ...D.FOOD_CATEGORIES];
    VS.openModal({
      title: '把食物放进餐盘', eyebrow: `${E.formatCN(ui.diet.activeDate, true)} · 每点一次加 1 份`, iconName: 'utensils', iconTone: 'tone-orange', size: 'lg',
      body: `<div class="food-picker">
        <div class="picker-search"><label for="food-search" class="sr-only">搜索食物</label>${ic('search', 19)}<input id="food-search" type="search" placeholder="搜一搜：鸡蛋、牛奶、胡萝卜、三文鱼……" autocomplete="off" value=""></div>
        <div class="picker-cats">${cats.map((c) => `<button type="button" class="picker-cat ${c.id === 'all' ? 'is-active' : ''}" data-action="food-filter" data-cat="${attr(c.id)}">${c.emoji} ${esc(c.label)}</button>`).join('')}</div>
        <div class="picker-meta"><span id="food-grid-count">共 ${pickerFoods().length} 种可选</span><span>${ic('info', 13)} 份量为示意估算，可重复点击添加</span></div>
        <div class="food-picker-grid" id="food-grid">${foodGridHtml()}</div>
        <p class="picker-note">${ic('leaf', 15)} 这里只有天然食物和常见家常食物，没有补剂、保健品或药品。食物数据库由管理员在本地演示后台维护。</p>
      </div>`,
      footer: `<span class="picker-foot-count" id="food-picker-count">${esc(pickerCountText())}</span><button type="button" class="btn btn--primary" data-modal-close>完成，回餐盘</button>`,
    });
    VS.refreshFoodGrid();
  };
  A['open-food-picker'] = () => VS.ensureConsentThen(() => VS.openFoodPicker());
  A['food-filter'] = (el) => {
    ui.diet.picker.category = el.dataset.cat || 'all';
    document.querySelectorAll('.picker-cat').forEach((b) => b.classList.toggle('is-active', b.dataset.cat === ui.diet.picker.category));
    VS.refreshFoodGrid();
  };
  A['food-add'] = (el) => {
    if (!store.hasConsent()) { VS.toast('请先同意在本机保存健康信息。', 'warn'); return; }
    const food = S().content.foods.find((f) => f.id === el.dataset.foodId && f.active !== false);
    if (!food) { VS.toast('这个食物已经下架了。', 'warn'); return; }
    store.addFoodById(ui.diet.activeDate, food.id);
    VS.refreshCurrent();
    const cnt = document.getElementById('food-picker-count'); if (cnt) cnt.textContent = pickerCountText();
    VS.toast(`已把「${food.name}」放进 ${E.formatCN(ui.diet.activeDate)} 的餐盘。`);
  };

  // ---------- 餐盘交互 ----------
  A['diet-mode'] = (el) => {
    const mode = el.dataset.mode === 'week' ? 'week' : 'day';
    ui.diet.mode = mode;
    if (mode === 'week') { ui.diet.weekAnchor = E.weekStartISO(ui.diet.activeDate); }
    VS.refreshCurrent(); window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  A['diet-day-prev'] = () => { ui.diet.activeDate = E.addDaysISO(ui.diet.activeDate, -1); ui.diet.weekAnchor = E.weekStartISO(ui.diet.activeDate); VS.refreshCurrent(); };
  A['diet-day-next'] = () => { ui.diet.activeDate = E.addDaysISO(ui.diet.activeDate, 1); ui.diet.weekAnchor = E.weekStartISO(ui.diet.activeDate); VS.refreshCurrent(); };
  A['diet-week-prev'] = () => { ui.diet.weekAnchor = E.addDaysISO(ui.diet.weekAnchor, -7); ui.diet.activeDate = ui.diet.weekAnchor; VS.refreshCurrent(); };
  A['diet-week-next'] = () => { ui.diet.weekAnchor = E.addDaysISO(ui.diet.weekAnchor, 7); ui.diet.activeDate = ui.diet.weekAnchor; VS.refreshCurrent(); };
  A['diet-pick-day'] = (el) => { if (isDateISO(el.dataset.date)) { ui.diet.activeDate = el.dataset.date; VS.refreshCurrent(); } };
  A['diet-remove-food'] = (el) => {
    if (!store.hasConsent()) { VS.toast('请先同意在本机保存记录。', 'warn'); return; }
    store.removeFoodEntry(el.dataset.date, el.dataset.uid);
    VS.refreshCurrent(); VS.toast('已从餐盘移除。');
  };
  A['diet-clear-day'] = (el) => {
    const date = el.dataset.date;
    VS.confirmModal({
      title: '清空这一天的食物记录？', message: `<strong>${esc(E.formatCN(date, true))}</strong> 的所有已记录食物会被移除，不能撤销。`, confirmLabel: '清空这一天', tone: 'danger', iconName: 'trash',
      onConfirm: () => { store.clearDietDay(date); VS.refreshCurrent(); VS.toast('这一天的饮食记录已清空。'); },
    });
  };
  A['diet-quick-add'] = (el) => {
    VS.ensureConsentThen(() => {
      const food = S().content.foods.find((f) => f.id === el.dataset.foodId && f.active !== false);
      if (!food) { VS.toast('这个食物已经下架了。', 'warn'); return; }
      store.addFoodById(ui.diet.activeDate, food.id);
      VS.refreshCurrent(); VS.toast(`已添加 1 份「${food.name}」。`);
    });
  };
  A['diet-demo'] = () => {
    VS.ensureConsentThen(() => {
      const date = ui.diet.activeDate;
      const apply = () => {
        store.clearDietDay(date);
        const foods = S().content.foods;
        DEMO_IDS.forEach((id) => { if (foods.some((f) => f.id === id && f.active !== false)) store.addFoodById(date, id); });
        VS.refreshCurrent(); VS.toast(`已为 ${E.formatCN(date)} 放入示例餐盘，可以继续修改。`);
      };
      if (logCount(date) > 0) {
        VS.confirmModal({ title: '用示例餐盘替换这一天？', message: `${esc(E.formatCN(date, true))} 已经记录了 ${logCount(date)} 样食物，示例会替换掉它们。`, confirmLabel: '替换为示例', iconName: 'sparkles', onConfirm: apply });
      } else apply();
    });
  };
  VS.updateShoppingProgress = () => {
    const total = D.SHOPPING.reduce((n, g) => n + g.items.length, 0);
    const checked = D.SHOPPING.reduce((n, g) => n + g.items.filter((it) => ui.shoppingChecks[it.id]).length, 0);
    const pct = total ? Math.round(checked / total * 100) : 0;
    const bar = document.getElementById('shop-progress-bar'); if (bar) bar.style.width = pct + '%';
    const txt = document.getElementById('shop-progress-text'); if (txt) txt.textContent = `已勾选 ${checked} / ${total} 项`;
  };
  A['download-shopping'] = () => {
    const lines = ['维他星 · 一周购物清单', '========================================', '按 2–3 人、7 天估算；生鲜建议分 2–3 次购买。勾选状态来自本机记录。', ''];
    D.SHOPPING.forEach((g) => {
      lines.push(`【${g.group}】`);
      g.items.forEach((it) => { lines.push(`${ui.shoppingChecks[it.id] ? '[x]' : '[ ]'} ${it.name} — ${it.amount}${it.note ? '（' + it.note + '）' : ''}`); });
      lines.push('');
    });
    lines.push('过敏提示：确认自己或家人对蛋、奶、大豆、花生、坚果、鱼虾贝等不过敏；3 岁以下避免整粒坚果，1 岁以内不要吃蜂蜜。');
    lines.push('提示：如正在备孕、怀孕、哺乳，或有慢性病、长期用药、婴幼儿喂养问题，请先让医生或营养师评估后再照搬餐单。');
    U.downloadBlob(`维他星-一周购物清单-${today.replace(/-/g, '')}.txt`, '\uFEFF' + lines.join('\n') + '\n');
    VS.toast('购物清单已下载。');
  };
  A['clear-shopping-checks'] = () => {
    VS.confirmModal({ title: '清空购物清单勾选？', message: '只是取消所有已勾选的采购项，不会删除任何饮食记录。', confirmLabel: '清空勾选', iconName: 'reset', onConfirm: () => { ui.shoppingChecks = {}; VS.writeLocalJson('vitaminStar.shopping.v1', {}); VS.refreshCurrent(); VS.toast('购物清单勾选已清空。'); } });
  };
})(window);
