/* 维他星 · 通用 UI 片段（图标、头像、文本格式化）。所有动态文本先转义，避免后台内容或反馈注入 HTML。 */
(function (root) {
  'use strict';

  function esc(value) {
    return String(value === null || value === undefined ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function attr(value) { return esc(value); }
  function safeHex(value, fallback) { return /^#[0-9a-fA-F]{6}$/.test(String(value || '')) ? value : fallback; }
  function safeHref(value) {
    const s = String(value || '').trim();
    if (!s) return '#';
    try {
      const u = new URL(s, location.href);
      return ['http:', 'https:'].includes(u.protocol) ? u.href : '#';
    } catch { return '#'; }
  }
  function nl2br(text) { return esc(text).replace(/\n/g, '<br>'); }
  function stripHtml(html) { return String(html || '').replace(/<[^>]*>/g, ''); }

  const ICON_PATHS = {
    home: '<path d="M3 10.8 12 3l9 7.8"/><path d="M5.5 9.5V21h13V9.5"/><path d="M9.5 21v-6h5v6"/>',
    book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5z"/><path d="M4 5.5v16"/><path d="M8 7.5h8M8 11.5h6"/>',
    clipboard: '<rect x="5" y="4" width="14" height="17" rx="2.5"/><path d="M9 4V2.8h6V4"/><path d="M8.5 10h7M8.5 14h5"/><path d="m9 18 1.5 1.5L14 16"/>',
    apple: '<path d="M12 7.5c-1.8-2-6-1.6-7 2.4-1.1 4.2 1.7 9.6 4.5 10 1 .2 1.7-.5 2.5-.5s1.5.7 2.5.5c2.8-.4 5.6-5.8 4.5-10-1-4-5.2-4.4-7-2.4Z"/><path d="M12 7.5c.1-2.2 1.3-4 3.5-4.5"/>',
    stethoscope: '<path d="M5 3v5a4 4 0 0 0 8 0V3"/><path d="M5 3H3.8M13 3h1.2"/><path d="M9 12v3.5a4 4 0 0 0 8 0V13"/><circle cx="18" cy="10.5" r="2.2"/>',
    heart: '<path d="M20.8 5.9a5 5 0 0 0-7.1 0L12 7.6l-1.7-1.7a5 5 0 0 0-7.1 7.1L12 21l8.8-8a5 5 0 0 0 0-7.1Z"/>',
    shield: '<path d="M12 2.8 20 6v6c0 4.6-3.2 7.8-8 9.2-4.8-1.4-8-4.6-8-9.2V6z"/><path d="m8.5 12 2.3 2.3 4.7-5"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>',
    arrowRight: '<path d="M4 12h16M14 6l6 6-6 6"/>',
    arrowLeft: '<path d="M20 12H4M10 6l-6 6 6 6"/>',
    chevronDown: '<path d="m6 9 6 6 6-6"/>',
    chevronRight: '<path d="m9 6 6 6-6 6"/>',
    check: '<path d="m4.5 12.5 5 5 10-11"/>',
    alert: '<path d="M12 3 2.8 20h18.4z"/><path d="M12 9v5M12 17.2v.2"/>',
    alertTriangle: '<path d="M12 3 2.8 20h18.4z"/><path d="M12 9v5M12 17.2v.2"/>',
    star: '<path d="m12 3 2.8 5.8 6.4.9-4.6 4.5 1.1 6.3L12 17.5l-5.7 3 1.1-6.3L2.8 9.7l6.4-.9z"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2.5"/><path d="M7 3v4M17 3v4M3 10h18"/><path d="M8 14h2M14 14h2M8 17.5h2"/>',
    sun: '<circle cx="12" cy="12" r="4.2"/><path d="M12 2v2.5M12 19.5V22M4.2 4.2l1.8 1.8M18 18l1.8 1.8M2 12h2.5M19.5 12H22M4.2 19.8 6 18M18 6l1.8-1.8"/>',
    utensils: '<path d="M6 3v7M3.5 3v4a2.5 2.5 0 0 0 5 0V3M6 10v11"/><path d="M15 3c-2 3-2 6 0 8v10M15 3c2.5 2 3 6 0 8"/>',
    shoppingBag: '<path d="M5 7h14l1 14H4z"/><path d="M8.5 8V6a3.5 3.5 0 0 1 7 0v2"/>',
    download: '<path d="M12 3v12M7 10l5 5 5-5M4 20h16"/>',
    printer: '<path d="M7 8V3h10v5"/><rect x="4" y="8" width="16" height="9" rx="2"/><path d="M7 14h10v7H7z"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6.5 7l1 14h9l1-14M10 11v6M14 11v6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    edit: '<path d="m4 20 4.5-1L20 7.5 16.5 4 5 15.5z"/><path d="m14 6.5 3.5 3.5"/>',
    search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.2"/>',
    sparkles: '<path d="m12 2 1.8 5.2L19 9l-5.2 1.8L12 16l-1.8-5.2L5 9l5.2-1.8z"/><path d="m19 15 .8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
    lock: '<rect x="5" y="10" width="14" height="11" rx="2.5"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/>',
    leaf: '<path d="M20 4C9 4 4 8 4 14c0 3 2 5 5 5 6 0 9-7 11-15Z"/><path d="M4 21c2-6 6-10 12-13"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
    phone: '<path d="M21 16.5v3a2 2 0 0 1-2.2 2A18.5 18.5 0 0 1 3 5.2 2 2 0 0 1 5 3h3l1.5 5-2 1.5a15 15 0 0 0 7 7L16 14z"/>',
    send: '<path d="m21 3-7 18-3.5-7.5L3 10z"/><path d="M10.5 13.5 21 3"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 5a3.5 3.5 0 0 1 0 6.8M17.5 14.5a6 6 0 0 1 4 5.5"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-2.8 2.8-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.6v.2h-4V21a1.7 1.7 0 0 0-1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1L4.2 17l.1-.1a1.7 1.7 0 0 0 .3-1.9A1.7 1.7 0 0 0 3 14H2.8v-4H3a1.7 1.7 0 0 0 1.6-1 1.7 1.7 0 0 0-.3-1.9L4.2 7 7 4.2l.1.1A1.7 1.7 0 0 0 9 4.6a1.7 1.7 0 0 0 1-1.6v-.2h4V3a1.7 1.7 0 0 0 1 1.6 1.7 1.7 0 0 0 1.9-.3l.1-.1L19.8 7l-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.6 1h.2v4H21a1.7 1.7 0 0 0-1.6 1Z"/>',
    reset: '<path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/>',
    message: '<path d="M21 12a8.5 8.5 0 0 1-8.5 8.5H4l1.6-4A8.5 8.5 0 1 1 21 12Z"/><path d="M8 10.5h8M8 14h5"/>',
    bookmark: '<path d="M6 3h12v18l-6-4-6 4z"/>',
    bookmarkFilled: '<path d="M6 3h12v18l-6-4-6 4z" fill="currentColor"/>',
    external: '<path d="M14 4h6v6M20 4 10 14"/><path d="M19 14v5a1.5 1.5 0 0 1-1.5 1.5h-12A1.5 1.5 0 0 1 4 19V7a1.5 1.5 0 0 1 1.5-1.5H10"/>',
    flag: '<path d="M5 21V4M5 4c5-3 8 3 14 0v10c-6 3-9-3-14 0"/>',
    list: '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/>',
    file: '<path d="M6 2.8h8l4 4V21H6z"/><path d="M14 2.8v4h4M9 12h6M9 16h6"/>',
    boldCheck: '<path d="M12 2.8 20 6v6c0 4.6-3.2 7.8-8 9.2-4.8-1.4-8-4.6-8-9.2V6z"/><path d="m8.5 12 2.3 2.3 4.7-5"/>',
    sprout: '<path d="M12 21v-9"/><path d="M12 14c-4 0-7-2.5-7-6 4 0 7 2.3 7 6ZM12 11c0-3.2 2.6-5.8 6-6 0 3.5-2.5 6-6 6Z"/>',
    moon: '<path d="M20 15.2A8.5 8.5 0 0 1 8.8 4a8.8 8.8 0 1 0 11.2 11.2Z"/>',
    smile: '<circle cx="12" cy="12" r="9"/><path d="M8 14c1 2 2.3 3 4 3s3-1 4-3M9 9.5v.2M15 9.5v.2"/>',
    arrowUpRight: '<path d="M7 17 17 7M8 7h9v9"/>',
    dot: '<circle cx="12" cy="12" r="4" fill="currentColor" stroke="none"/>',
    filter: '<path d="M3 5h18l-7 8v6l-4 2v-8z"/>',
    monitor: '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8M12 17v4"/>',
  };

  function icon(name, size = 20, cls = '') {
    const body = ICON_PATHS[name] || ICON_PATHS.sparkles;
    return `<svg class="icon ${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${body}</svg>`;
  }

  function vitAvatar(v, size = 'md') {
    if (!v) return '';
    return `<span class="vit-avatar vit-avatar--${size}" style="--v-color:${safeHex(v.color, '#FF9D62')};--v-soft:${safeHex(v.soft, '#FFF0E5')}" aria-hidden="true">
      <span class="vit-avatar__leaf"></span>
      <span class="vit-avatar__face"><i></i><i></i><b></b></span>
      <span class="vit-avatar__code">${esc(v.code || 'V')}</span>
      <span class="vit-avatar__spark">✦</span>
    </span>`;
  }

  // 安全地将后台可编辑的正文（类似 Markdown 的极简格式）转为 HTML。
  function inlineFormat(text) {
    let s = esc(text);
    s = s.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    return s;
  }
  function renderArticleBody(body) {
    const blocks = String(body || '').split(/\n{2,}/).map((b) => b.trim()).filter(Boolean);
    let html = '';
    for (const block of blocks) {
      const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
      if (!lines.length) continue;
      if (lines.every((l) => l.startsWith('- '))) {
        html += '<ul class="article-list">' + lines.map((l) => `<li>${inlineFormat(l.slice(2))}</li>`).join('') + '</ul>';
      } else if (lines.every((l) => /^\d+[.、]\s*/.test(l))) {
        html += '<ol class="article-list article-list--ordered">' + lines.map((l) => `<li>${inlineFormat(l.replace(/^\d+[.、]\s*/, ''))}</li>`).join('') + '</ol>';
      } else if (lines.every((l) => l.startsWith('> '))) {
        html += '<blockquote class="article-callout">' + lines.map((l) => `<p>${inlineFormat(l.slice(2))}</p>`).join('') + '</blockquote>';
      } else if (lines.length === 1 && lines[0].startsWith('## ')) {
        html += `<h2>${inlineFormat(lines[0].slice(3))}</h2>`;
      } else {
        html += `<p>${lines.map((l) => inlineFormat(l)).join('<br>')}</p>`;
      }
    }
    return html;
  }

  function downloadBlob(filename, content, mime = 'text/plain;charset=utf-8') {
    if (root.VitaNative && root.VitaNative.isNative && root.VitaNative.isNative()) {
      root.VitaNative.saveAndShare(filename, content);
      return;
    }
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename; a.style.display = 'none';
    document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 800);
  }

  function sourceLinks(sources) {
    return (sources || []).map((s) => `<li>${s.url ? `<a href="${attr(safeHref(s.url))}" target="_blank" rel="noopener noreferrer">${esc(s.label)} ${icon('external', 13)}</a>` : esc(s.label)}</li>`).join('');
  }

  root.VitaUI = { esc, attr, safeHex, safeHref, nl2br, stripHtml, icon, vitAvatar, renderArticleBody, downloadBlob, sourceLinks, inlineFormat };
})(window);
