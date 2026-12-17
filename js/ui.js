export function h(html) {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
}
export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
let toastEl = null, toastT = 0;
export function toast(msg, ms = 2200) {
  if (toastEl) toastEl.remove();
  toastEl = h(`<div class="toast" role="status">${esc(msg)}</div>`);
  document.body.append(toastEl);
  clearTimeout(toastT);
  toastT = setTimeout(() => { toastEl && toastEl.remove(); toastEl = null; }, ms);
}
