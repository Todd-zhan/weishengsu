/* 维他星 · 本机数据仓库
 * 所有健康记录和后台内容修改都只存在当前浏览器的 localStorage 中，不发送网络请求。
 * 正式版应改为登录后的服务端存储，并补充权限、加密、审计与数据主体权利流程。
 */
(function (root) {
  'use strict';
  const DATA = root.VITA_DATA;
  const E = root.VitaEngine;
  const KEY = 'vitaminStar.v1';
  const VERSION = 1;

  function freshContent() {
    return {
      vitamins: E.clone(DATA.VITAMINS),
      symptoms: E.clone(DATA.SYMPTOMS),
      riskRules: E.clone(DATA.RISK_RULES),
      foods: E.clone(DATA.FOODS),
      articles: E.clone(DATA.ARTICLES),
    };
  }

  function freshState() {
    return {
      version: VERSION,
      consent: null,
      profile: { age: 30, sex: 'unspecified' },
      assessments: [],
      dietLogs: {},
      wellbeingLogs: {},
      reminders: [],
      favorites: [],
      feedbacks: [],
      auditLog: [],
      content: freshContent(),
    };
  }

  let loadWarning = '';
  let saveWarning = '';
  let state = freshState();

  function isValidState(obj) {
    return obj && obj.version === VERSION && obj.content && Array.isArray(obj.content.vitamins)
      && Array.isArray(obj.assessments) && obj.dietLogs && typeof obj.dietLogs === 'object';
  }

  function load() {
    loadWarning = '';
    saveWarning = '';
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return state;
      const parsed = JSON.parse(raw);
      if (!isValidState(parsed)) {
        loadWarning = '发现旧版本地数据，已重新载入初始内容。';
        return state;
      }
      // 用默认值补齐可能缺少的新字段，避免旧数据破坏页面。
      const base = freshState();
      state = { ...base, ...parsed, content: { ...base.content, ...parsed.content }, profile: { ...base.profile, ...(parsed.profile || {}) } };
    } catch (err) {
      loadWarning = '读取本机记录失败，已使用初始内容。';
      state = freshState();
    }
    return state;
  }

  function persist() {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
      saveWarning = '';
      return true;
    } catch (err) {
      saveWarning = '本机存储空间不足或被浏览器禁用，刚才的更改可能没有保存。请先导出并清理旧记录，或检查隐私设置。';
      return false;
    }
  }

  function getState() { return state; }
  function getWarnings() { return { loadWarning, saveWarning }; }
  function clearWarnings() { loadWarning = ''; saveWarning = ''; }

  function resetAll() {
    state = freshState();
    persist();
  }

  function resetHealth() {
    state.consent = null;
    state.profile = { age: 30, sex: 'unspecified' };
    state.assessments = [];
    state.dietLogs = {};
    state.wellbeingLogs = {};
    state.reminders = [];
    state.favorites = [];
    state.feedbacks = [];
    return persist();
  }

  function resetContent() {
    state.content = freshContent();
    state.auditLog.unshift({ at: Date.now(), action: '恢复初始内容', collection: 'vitamins', label: '全部演示内容' });
    if (state.auditLog.length > 30) state.auditLog.length = 30;
    return persist();
  }

  // ---------- 同意与个人记录 ----------
  function hasConsent() {
    return !!(state.consent && state.consent.granted && state.consent.version === DATA.META.updatedAt);
  }
  function grantConsent() {
    state.consent = { granted: true, grantedAt: Date.now(), version: DATA.META.updatedAt };
    return persist();
  }
  function consentRecord() { return state.consent; }

  function setProfile(age, sex) {
    state.profile = { age: E.round(age, 0) || 30, sex: ['male', 'female', 'unspecified'].includes(sex) ? sex : 'unspecified' };
    return persist();
  }

  function exportHealth() {
    return {
      app: '维他星 · 小小营养探险队', appVersion: DATA.META.version, exportedAt: new Date().toISOString(),
      notice: '这是保存在当前浏览器本机的健康与使用记录导出。它不是医疗报告，也不能作为诊断依据。',
      consent: state.consent, profile: state.profile,
      assessments: state.assessments, dietLogs: state.dietLogs, wellbeingLogs: state.wellbeingLogs,
      reminders: state.reminders, favorites: state.favorites, feedbacks: state.feedbacks,
    };
  }

  function addAssessment(result) {
    const copy = E.clone(result);
    copy.id = copy.id || ('a' + Date.now() + Math.floor(Math.random() * 1000));
    state.assessments.unshift(copy);
    if (state.assessments.length > 50) state.assessments.length = 50;
    const ok = persist();
    return { ok, item: copy };
  }
  function getAssessment(id) {
    if (id) return state.assessments.find((a) => a.id === id) || null;
    return state.assessments[0] || null;
  }
  function removeAssessment(id) {
    state.assessments = state.assessments.filter((a) => a.id !== id);
    return persist();
  }

  // ---------- 饮食记录 ----------
  function addFood(date, food) {
    if (!food) return null;
    if (!Array.isArray(state.dietLogs[date])) state.dietLogs[date] = [];
    const entry = {
      uid: 'f' + Date.now() + Math.floor(Math.random() * 1e5),
      foodId: food.id, name: food.name, emoji: food.emoji || '🍽️', category: food.category || 'grain',
      servingLabel: food.servingLabel || '1 份', grams: Number(food.grams) || 0,
      groupAmounts: E.clone(food.groupAmounts || {}), vitamins: E.clone(food.vitamins || {}),
      addedAt: Date.now(),
    };
    state.dietLogs[date].push(entry);
    persist();
    return entry;
  }
  function addFoodById(date, foodId) {
    const food = state.content.foods.find((f) => f.id === foodId && f.active !== false);
    return food ? addFood(date, food) : null;
  }
  function removeFoodEntry(date, uid) {
    if (!Array.isArray(state.dietLogs[date])) return false;
    state.dietLogs[date] = state.dietLogs[date].filter((e) => e.uid !== uid);
    if (!state.dietLogs[date].length) delete state.dietLogs[date];
    return persist();
  }
  function clearDietDay(date) {
    delete state.dietLogs[date];
    return persist();
  }
  function getDietEntries(date) {
    return Array.isArray(state.dietLogs[date]) ? state.dietLogs[date] : [];
  }

  // ---------- 日晒与症状日记 ----------
  function saveWellbeing(log) {
    if (!log || !log.date) return false;
    state.wellbeingLogs[log.date] = { ...log, updatedAt: Date.now() };
    return persist();
  }
  function removeWellbeing(date) {
    delete state.wellbeingLogs[date];
    return persist();
  }
  function getRecentWellbeing(days = 14) {
    const today = E.todayISO();
    const out = [];
    for (let i = days - 1; i >= 0; i--) {
      const date = E.addDaysISO(today, -i);
      if (state.wellbeingLogs[date]) out.push(state.wellbeingLogs[date]);
    }
    return out;
  }

  // ---------- 复查提醒 ----------
  function addReminder({ title, date, time, note }) {
    const item = {
      id: 'r' + Date.now() + Math.floor(Math.random() * 1000),
      title: String(title || '').trim().slice(0, 80) || '复查提醒',
      date, time: time || '', note: String(note || '').trim().slice(0, 200),
      completed: false, createdAt: Date.now(),
    };
    state.reminders.push(item);
    state.reminders.sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || '')));
    persist();
    return item;
  }
  function toggleReminder(id) {
    const r = state.reminders.find((x) => x.id === id);
    if (r) { r.completed = !r.completed; persist(); }
    return r;
  }
  function removeReminder(id) {
    state.reminders = state.reminders.filter((x) => x.id !== id);
    return persist();
  }
  function dueReminders() {
    const today = E.todayISO();
    return state.reminders.filter((r) => !r.completed && r.date <= today);
  }

  // ---------- 收藏 ----------
  function isFavorite(type, id) {
    return state.favorites.some((f) => f.type === type && f.id === id);
  }
  function toggleFavorite(type, id) {
    const idx = state.favorites.findIndex((f) => f.type === type && f.id === id);
    let added;
    if (idx >= 0) { state.favorites.splice(idx, 1); added = false; }
    else { state.favorites.unshift({ type, id, addedAt: Date.now() }); added = true; }
    persist();
    return added;
  }

  // ---------- 反馈 ----------
  function addFeedback({ type, topic, message, contact }) {
    const item = {
      id: 'fb' + Date.now() + Math.floor(Math.random() * 1000),
      type: type || '使用建议', topic: String(topic || '').trim().slice(0, 100),
      message: String(message || '').trim().slice(0, 1500), contact: String(contact || '').trim().slice(0, 100),
      status: 'new', reply: '', createdAt: Date.now(), authorLocal: true,
    };
    state.feedbacks.unshift(item);
    persist();
    return item;
  }
  function updateFeedback(id, patch) {
    const fb = state.feedbacks.find((x) => x.id === id);
    if (!fb) return null;
    Object.assign(fb, patch, { updatedAt: Date.now() });
    persist();
    return fb;
  }
  function removeFeedback(id) {
    state.feedbacks = state.feedbacks.filter((x) => x.id !== id);
    return persist();
  }

  // ---------- 后台内容维护 ----------
  function logAudit(action, collection, label) {
    state.auditLog.unshift({ at: Date.now(), action, collection, label: String(label || '').slice(0, 80) });
    if (state.auditLog.length > 30) state.auditLog.length = 30;
  }
  function upsertContent(collection, item, actionLabel) {
    const arr = state.content[collection];
    if (!Array.isArray(arr)) throw new Error('Unknown collection: ' + collection);
    const idx = arr.findIndex((x) => x.id === item.id);
    if (idx >= 0) arr[idx] = E.clone(item);
    else arr.push(E.clone(item));
    logAudit(actionLabel || (idx >= 0 ? '编辑' : '新增'), collection, item.name || item.title || item.label || item.id);
    persist();
    return item;
  }
  function removeContent(collection, id) {
    const arr = state.content[collection];
    if (!Array.isArray(arr)) return false;
    const old = arr.find((x) => x.id === id);
    state.content[collection] = arr.filter((x) => x.id !== id);
    logAudit('删除', collection, old ? (old.name || old.title || old.label || id) : id);
    return persist();
  }
  function setContentStatus(collection, id, status) {
    const item = state.content[collection].find((x) => x.id === id);
    if (!item) return null;
    item.status = status;
    item.updatedAt = new Date().toISOString().slice(0, 10);
    logAudit(status === 'published' ? '发布' : status === 'withdrawn' ? '撤回' : '保存草稿', collection, item.name || item.title || id);
    persist();
    return item;
  }
  function addCorrection(articleId, note) {
    const item = state.content.articles.find((a) => a.id === articleId);
    if (!item) return null;
    item.correctionNote = String(note || '').trim().slice(0, 400);
    item.correctionAt = E.todayISO();
    item.updatedAt = E.todayISO();
    logAudit('发布更正说明', 'articles', item.title);
    persist();
    return item;
  }

  root.VitaStore = {
    KEY, VERSION, load, persist, getState, getWarnings, clearWarnings, resetAll, resetHealth,
    resetContent,
    hasConsent, grantConsent, consentRecord, setProfile, exportHealth,
    addAssessment, getAssessment, removeAssessment,
    addFood, addFoodById, removeFoodEntry, clearDietDay, getDietEntries,
    saveWellbeing, removeWellbeing, getRecentWellbeing,
    addReminder, toggleReminder, removeReminder, dueReminders,
    isFavorite, toggleFavorite,
    addFeedback, updateFeedback, removeFeedback,
    upsertContent, removeContent, setContentStatus, addCorrection,
  };
})(typeof window !== 'undefined' ? window : globalThis);
