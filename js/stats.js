// 访客统计（Umami，和金雀老虎机共用一个网站编号，按页面地址 /link-match/ 区分）。
// 只报设备、来的时间、玩了多久，不报游戏里的操作。游戏加载好、空下来才去取脚本，取不到就当没有，照常玩。
const ID = '49270333-ccf0-45e5-8df5-0d53f39e7c23', SRC = 'https://cloud.umami.is/script.js', HOST = 'wangyuanpei8-del.github.io', OFF = 'umami.disabled', DEV = 'finch-slot-visitor', WHO = 'dianxin-who';
const get = k => { try { return localStorage.getItem(k); } catch { return null; } }, set = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { /* 隐私模式 */ } };
// 每台设备一个随机编号；用 ?who=名字 的专用链接打开过，就在编号前面加上这个名字
function visitor() { let v = get(DEV); if (!v) { const a = crypto.getRandomValues(new Uint8Array(6)); v = '访客-' + [...a].map(n => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[n % 32]).join(''); set(DEV, v); if (get(DEV) !== v) v = ''; } const w = get(WHO) || new URLSearchParams(location.search).get('who')?.trim().slice(0, 12); return w ? w + (v ? '-' + v.slice(3) : '') : v; }
export function begin(say) {
  const q = new URLSearchParams(location.search), p = q.get('nostat'), w = q.get('who')?.trim().slice(0, 12); if (w) set(WHO, w);
  if (p !== null) { set(OFF, p !== '0' ? '1' : null); history.replaceState(null, '', location.pathname); say(p !== '0' ? '这台设备不计入访客统计' : '这台设备重新计入统计'); }
  if (location.hostname !== HOST || navigator.webdriver) return; const muted = () => !!get(OFF);
  const go = () => { if (muted()) return; const s = document.createElement('script'); s.async = true; s.src = SRC; s.dataset.websiteId = ID; s.dataset.domains = HOST; s.dataset.excludeSearch = 'true'; s.dataset.tag = '点心连连看'; const v = visitor(); if (v) s.dataset.distinctId = v; document.head.append(s); };
  setTimeout(() => (window.requestIdleCallback ? requestIdleCallback(go, { timeout: 4000 }) : go()), 2500);
  let on = performance.now(), sum = 0, told = 0; document.addEventListener('visibilitychange', () => { if (!document.hidden) { on = performance.now(); return; } sum += performance.now() - on; on = performance.now(); const m = Math.round(sum / 6e4); if (m > told && !muted()) { told = m; try { Promise.resolve(window.umami?.track('离开', { 玩了几分钟: m })).catch(() => { }); } catch { /* 忽略 */ } } });
}
