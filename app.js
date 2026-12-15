(() => {
const S = window.STATS, R = window.MSGS, N = R.length;
const NAMES = S.names, COL = ['#2f6bff', '#ff3d8b'];
// theme colours used inside the SVG charts (keep in step with style.css)
const TH = { grid: '#eadcc6', mark: '#ff7a00', empty: '#f3e7d3', ink: '#1d1530', heat: a => `rgba(255,61,139,${a})` };
const SPICY = new RegExp(S.spicy, 'i');   // keeps private stuff out of anything picked at random
const $ = (s, el = document) => el.querySelector(s);
const T = new Float64Array(N);
{ let t = window.T0; for (let i = 0; i < N; i++) { t += R[i][0]; T[i] = t; } }

// ---------- formatting ----------
const pad = n => String(n).padStart(2, '0');
const dkey = t => { const d = new Date(t * 1000); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
const fdate = (t, o) => new Date(t * 1000).toLocaleDateString('en-GB', o || { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
const ftime = t => new Date(t * 1000).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
const fnum = n => Math.round(n).toLocaleString('en-US');
const fdur = s => s >= 3600 ? Math.floor(s / 3600) + 'h ' + Math.floor(s % 3600 / 60) + 'm' : Math.max(1, Math.round(s / 60)) + 'm';
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const iso2t = s => new Date(s + 'T12:00:00').getTime() / 1000;

const dayFirst = new Map();
for (let i = 0; i < N; i++) { const k = dkey(T[i]); if (!dayFirst.has(k)) dayFirst.set(k, i); }

// ---------- tooltip ----------
const tip = document.createElement('div'); tip.className = 'tip'; tip.hidden = true; document.body.appendChild(tip);
const showTip = (e, html) => { tip.innerHTML = html; tip.hidden = false; tip.style.left = Math.min(e.clientX + 14, innerWidth - tip.offsetWidth - 10) + 'px'; tip.style.top = (e.clientY + 14) + 'px'; };
const hideTip = () => tip.hidden = true;
let isTouch = matchMedia('(hover: none)').matches;
addEventListener('pointerdown', e => isTouch = e.pointerType === 'touch', true);
addEventListener('scroll', hideTip, { passive: true });

// ---------- hero ----------
const ASK_T = T[S.milestones.find(m => m[1] === 'Official!')[2]];
{ const STK = ['🐞', '❤️', '🐒', '🫶', '😭', '🐞', '💋', '🐸', '🌝', '🐞', '🍬', '🥺', '🫏', '🐞'];
  $('.bugs').innerHTML = STK.map((e, j) => `<span style="left:${j % 2 ? 87 + (j * 7) % 10 : 1 + (j * 5) % 11}%;top:${(j * 41) % 84 + 6}%;--r:${(j % 5 - 2) * 9}deg;animation-delay:-${j * 1.3}s">${e}</span>`).join(''); }
const countUp = (el, to, ms = 1600) => { const t0 = performance.now(); const f = now => { const p = Math.min(1, (now - t0) / ms); el.textContent = fnum(to * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); };
countUp($('#h-total'), N); countUp($('#h-days'), S.spanDays);
$('#h-since').textContent = fdate(T[0], { day: 'numeric', month: 'short', year: 'numeric' });
countUp($('#h-perday'), N / S.activeDays);
countUp($('#h-love'), S.phrases.find(p => p[0].startsWith('love u'))[1].reduce((a, b) => a + b, 0));
// live "together for" clock + next monthiversary
{ const ask = new Date(ASK_T * 1000), el = $('#clock');
  const tick = () => { let s = Math.max(0, Math.floor(Date.now() / 1000 - ASK_T)); const d = Math.floor(s / 86400); s -= d * 86400;
    const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), sec = s % 60;
    el.innerHTML = [[d, 'days'], [h, 'hrs'], [m, 'min'], [sec, 'sec']].map(([v, l]) => `<div><b>${l === 'days' ? v : pad(v)}</b><small>${l}</small></div>`).join(''); };
  tick(); setInterval(tick, 1000);
  const now = new Date(); let n = new Date(now.getFullYear(), now.getMonth(), ask.getDate());
  if (n <= now) n = new Date(now.getFullYear(), now.getMonth() + 1, ask.getDate());
  const months = (n.getFullYear() - ask.getFullYear()) * 12 + n.getMonth() - ask.getMonth(), left = Math.ceil((n - now) / 864e5);
  $('#next-anniv').textContent = `since ${fdate(ASK_T, { day: 'numeric', month: 'long', year: 'numeric' })} · ${months}-month anniversary in ${left} day${left === 1 ? '' : 's'} 🎉`; }
// catchphrase ticker
{ const W = ['fuck u', 'mofolofo', 'lessgooo', 'u ate?', 'gok gok', 'ummaahh', 'i was crazy once', 'wym was', 'huss huss', 'issoke', 'appi kochee', '67', 'u da real donkey', 'fs fs', 'diabetic', 'dummahh', 'trust', 'stacy', 'larry will steal ur toes', 'love u tooooo'];
  const one = W.map((w, j) => `<span class="${j % 2 ? 'g' : 'm'}">${esc(w)}</span><i>✦</i>`).join('');
  $('#ticker').innerHTML = one + one; }
$('#foot').textContent = `${fdate(T[0])} → ${fdate(T[N - 1])}`;

// ---------- big stats ----------
const sum = a => a[0] + a[1];
const laughs = S.phrases.find(p => p[0].startsWith('laughs'))[1];
const big = [
  [fnum(N), 'messages', `${fnum(S.per[0])} Manu · ${fnum(S.per[1])} Gayathri`],
  [fnum(sum(S.words)), 'words typed', `about ${Math.round(sum(S.words) / 90000)} novels’ worth`],
  [S.activeDays + ' / ' + S.spanDays, 'days we talked', `${S.streak}-day unbroken streak`],
  [fnum(N / S.activeDays), 'messages per day', `peak: ${fnum(S.busiest[1])} on ${fdate(iso2t(S.busiest[0]), { day: 'numeric', month: 'short' })}`],
  [S.calls.hours + 'h', 'on calls', `${S.calls.count} calls · ${S.calls.video} on video`],
  [fnum(sum(S.media.reels)), 'reels & memes shared', 'the true love language'],
  [fnum(sum(S.emojiTotal)), 'emojis', `${fnum(sum(S.emoji[0].concat(S.emoji[1]).filter(e => e[0] === '😭').map(e => e[1])))} of them are 😭`],
  [fnum(sum(laughs)), 'laughs', 'AHAHAHA / lmao / lol / 😂'],
];
$('#bigstats').innerHTML = big.map(b => `<div class="stat"><b>${b[0]}</b><span>${b[1]}</span><i>${b[2]}</i></div>`).join('');

// ---------- head to head ----------
const ph = name => S.phrases.find(p => p[0].includes(name))[1];
const h2h = [
  ['Messages sent', S.per], ['Words typed', S.words], ['Words per message', S.avgLen, v => v.toFixed(1)],
  ['Starts the conversation', S.starters, null, 'after 3h+ of silence'],
  ['Median reply time', S.replyMedian, v => v + 's', 'lower = faster'],
  ['Replies within 10 seconds', S.replyFast, v => v + '%'],
  ['Messages per turn', S.burst, v => v.toFixed(2), 'the double-texter index'],
  ['Reels & memes sent', S.media.reels],
  ['Emojis', S.emojiTotal], ['😭', ph('😭')], ['Laughs', laughs], ['“love u”', ph('love u')],
  ['“sorry”', ph('sorry')], ['Messages after midnight (12–5am)', S.night], ['Edited messages', S.editedCount, null, 'the perfectionist'],
];
$('#h2h').innerHTML = h2h.map(([l, v, f, note]) => {
  f = f || fnum; const t = v[0] + v[1] || 1;
  return `<div class="vs"><div class="lab">${l}${note ? `<em>${note}</em>` : ''}</div><div class="n">${f(v[0])}</div>
  <div class="bar"><div class="bm" style="width:${100 * v[0] / t}%"></div><div class="bg" style="width:${100 * v[1] / t}%"></div></div><div class="n r">${f(v[1])}</div></div>`;
}).join('');

// ---------- timeline ----------
const TL = S.milestones.map(m => m.slice());
TL.sort((a, b) => a[2] - b[2]);
$('#timeline').innerHTML = TL.map(([ic, title, i, desc]) => {
  return `<div class="ms ${/Official|love u”|confession/.test(title) ? 'big' : ''}" data-i="${i}"><div class="ic">${ic}</div><span class="go">read it →</span>
   <span class="d">${fdate(T[i])} · ${ftime(T[i])}</span><b>${title}</b><p>${esc(desc)}</p></div>`; }).join('');
$('#timeline').addEventListener('click', e => {
  const m = e.target.closest('.ms'); if (m) openChat(+m.dataset.i); });

// ---------- before / after ----------
const ba = S.beforeAfter;
$('#beforeafter').innerHTML = [
  ['messages per day', ba.perDay[0], ba.perDay[1]],
  ['“love u”s', ba.love[0], ba.love[1], `${ba.days[0]} days vs ${ba.days[1]} days`],
  ['hours on calls', ba.callHours[0], ba.callHours[1]],
  ['call minutes per day', Math.round(ba.callHours[0] * 60 / ba.days[0]), Math.round(ba.callHours[1] * 60 / ba.days[1])],
].map(([l, a, b, n]) => `<div class="stat"><div class="pair"><b>${fnum(a)}</b><span>→</span><b>${fnum(b)}</b></div><span>${l}</span><i>${n || (a ? '×' + (b / a).toFixed(1) : '') }</i></div>`).join('');

// ---------- charts ----------
const svg = (w, h, inner) => `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid meet">${inner}</svg>`;
// daily stacked area
(() => {
  const D = S.daily, W = 1100, H = 240, P = { l: 40, r: 10, t: 24, b: 26 };
  const max = Math.max(...D.map(d => d[1] + d[2]));
  const x = i => P.l + i * (W - P.l - P.r) / (D.length - 1), y = v => H - P.b - v * (H - P.t - P.b) / max;
  const area = (lo, hi, c) => `<path d="M${D.map((d, i) => x(i) + ',' + y(hi(d))).join('L')}L${D.map((d, i) => [i, d]).reverse().map(([i, d]) => x(i) + ',' + y(lo(d))).join('L')}Z" fill="${c}" opacity=".9"/>`;
  let g = '';
  for (let v = 0; v <= max; v += 1000) g += `<line x1="${P.l}" x2="${W - P.r}" y1="${y(v)}" y2="${y(v)}" stroke="${TH.grid}"/><text x="${P.l - 6}" y="${y(v) + 4}" text-anchor="end">${v / 1000}k</text>`;
  D.forEach((d, i) => { if (d[0].endsWith('-01')) g += `<text x="${x(i)}" y="${H - 6}" text-anchor="middle">${fdate(iso2t(d[0]), { month: 'short' })}</text>`; });
  const mark = (iso, label) => { const i = D.findIndex(d => d[0] === iso); return `<line x1="${x(i)}" x2="${x(i)}" y1="${P.t - 8}" y2="${H - P.b}" stroke="${TH.mark}" stroke-dasharray="3 3"/><text x="${x(i) + 4}" y="${P.t - 10}" style="fill:${TH.mark};font-weight:700">${label}</text>`; };
  g += area(() => 0, d => d[1], COL[0]) + area(d => d[1], d => d[1] + d[2], COL[1]);
  g += mark('2026-06-18', '💌 confession') + mark('2026-09-04', '💍 official') + mark('2026-12-13', '💯 100 days');
  g += `<line id="dl-cur" y1="${P.t}" y2="${H - P.b}" stroke="${TH.ink}" opacity="0"/><rect x="${P.l}" y="0" width="${W - P.l - P.r}" height="${H}" fill="transparent" id="dl-hit" style="cursor:pointer"/>`;
  const el = $('#dailychart'); el.innerHTML = svg(W, H, g);
  const hit = $('#dl-hit'), cur = $('#dl-cur');
  const idx = e => { const r = el.querySelector('svg').getBoundingClientRect(); const vx = (e.clientX - r.left) * W / r.width; return Math.max(0, Math.min(D.length - 1, Math.round((vx - P.l) / ((W - P.l - P.r) / (D.length - 1))))); };
  hit.addEventListener('mousemove', e => { const i = idx(e), d = D[i]; cur.setAttribute('x1', x(i)); cur.setAttribute('x2', x(i)); cur.setAttribute('opacity', .5);
    showTip(e, `<b>${fdate(iso2t(d[0]))}</b><br>${fnum(d[1] + d[2])} messages<br><span style="color:${COL[0]}">Manu ${fnum(d[1])}</span> · <span style="color:${COL[1]}">Gayathri ${fnum(d[2])}</span><br><small>click to read that day</small>`); });
  hit.addEventListener('mouseleave', () => { hideTip(); cur.setAttribute('opacity', 0); });
  let lastTap = -1;
  hit.addEventListener('click', e => { const i = idx(e);
    if (isTouch && lastTap !== i) { lastTap = i; hit.dispatchEvent(new MouseEvent('mousemove', e)); tip.innerHTML = tip.innerHTML.replace('click to read', 'tap again to read'); return; }
    jumpDay(D[i][0]); });
  const zero = D.filter(d => d[1] + d[2] === 0).length;
  $('#daily-note').textContent = `Busiest day: ${fdate(iso2t(S.busiest[0]))} with ${fnum(S.busiest[1])} messages — the night of the first “love u”. ${zero} days with no messages at all.`;
})();

// calendar
(() => {
  const D = S.daily, max = Math.max(...D.map(d => d[1] + d[2]));
  const months = {};
  D.forEach(d => (months[d[0].slice(0, 7)] = months[d[0].slice(0, 7)] || []).push(d));
  const stars = { '2026-06-18': '💌 confession', '2026-09-04': '💍 official', '2026-09-12': '❤️ first love u', '2026-10-04': '🗓️ one month', '2026-11-04': '🗓️ two months', '2026-12-04': '🗓️ three months', '2026-12-13': '💯 100 days', [dkey(T[0])]: '👋 first message' };
  $('#calendar').innerHTML = Object.entries(months).map(([m, days]) => {
    const first = new Date(days[0][0] + 'T12:00:00'); const off = (first.getDay() + 6) % 7 + (first.getDate() - 1);
    const pre = Array.from({ length: (new Date(m + '-01T12:00:00').getDay() + 6) % 7 + (+days[0][0].slice(8) - 1) }, () => '<div class="c off"></div>').join('');
    return `<div><div class="month">${fdate(iso2t(m + '-15'), { month: 'long' })}</div><div class="cells">${pre}${days.map(d => {
      const v = d[1] + d[2], a = v ? .15 + .85 * Math.sqrt(v / max) : 0;
      return `<div class="c ${stars[d[0]] ? 'star' : ''}" data-d="${d[0]}" data-v="${v}" style="background:${v ? TH.heat(a) : TH.empty}"></div>`; }).join('')}</div></div>`;
  }).join('');
  const cal = $('#calendar');
  cal.addEventListener('mousemove', e => { const c = e.target.closest('.c:not(.off)'); if (!c) return hideTip(); showTip(e, `<b>${fdate(iso2t(c.dataset.d))}</b><br>${fnum(+c.dataset.v)} messages${stars[c.dataset.d] ? '<br>' + stars[c.dataset.d] : ''}`); });
  cal.addEventListener('mouseleave', hideTip);
  cal.addEventListener('click', e => { const c = e.target.closest('.c:not(.off)'); if (c && +c.dataset.v) jumpDay(c.dataset.d); });
})();

// heat
(() => {
  const H = S.heat, max = Math.max(...H.flat()), cw = 26, ch = 22, L = 40, Tp = 6;
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  let g = '';
  H.forEach((row, d) => { g += `<text x="${L - 8}" y="${Tp + d * ch + 15}" text-anchor="end">${days[d]}</text>`;
    row.forEach((v, h) => g += `<rect x="${L + h * cw}" y="${Tp + d * ch}" width="${cw - 2}" height="${ch - 2}" rx="4" fill="${TH.heat(.06 + .94 * v / max)}" data-v="${v}" data-l="${days[d]} ${h}:00"/>`); });
  for (let h = 0; h < 24; h += 3) g += `<text x="${L + h * cw + cw / 2}" y="${Tp + 7 * ch + 14}" text-anchor="middle">${h === 0 ? '12a' : h < 12 ? h + 'a' : h === 12 ? '12p' : (h - 12) + 'p'}</text>`;
  const el = $('#heat'); el.innerHTML = svg(L + 24 * cw, Tp + 7 * ch + 22, g);
  el.addEventListener('mousemove', e => { const r = e.target.closest('rect'); if (!r) return hideTip(); showTip(e, `${r.dataset.l} · ${fnum(+r.dataset.v)} messages`); });
  el.addEventListener('mouseleave', hideTip);
  let bd = 0, bh = 0; H.forEach((r, d) => r.forEach((v, h) => { if (v > H[bd][bh]) { bd = d; bh = h; } }));
  $('#heat-note').textContent = `Peak hour: ${days[bd]}s around ${bh % 12 || 12}${bh < 12 ? 'am' : 'pm'}.`;
})();

// hours line
(() => {
  const W = 560, H = 230, P = { l: 36, r: 10, t: 12, b: 26 }, D = S.hours, max = Math.max(...D.flat());
  const x = h => P.l + h * (W - P.l - P.r) / 23, y = v => H - P.b - v * (H - P.t - P.b) / max;
  let g = '';
  for (let h = 0; h < 24; h += 3) g += `<text x="${x(h)}" y="${H - 8}" text-anchor="middle">${h === 0 ? '12a' : h < 12 ? h + 'a' : h === 12 ? '12p' : (h - 12) + 'p'}</text>`;
  D.forEach((s, k) => g += `<path d="M${s.map((v, h) => x(h) + ',' + y(v)).join('L')}" fill="none" stroke="${COL[k]}" stroke-width="2.5"/>` + s.map((v, h) => `<circle cx="${x(h)}" cy="${y(v)}" r="9" fill="transparent" data-t="${NAMES[k]} · ${h}:00 · ${fnum(v)} msgs"/>`).join(''));
  const el = $('#hourchart'); el.innerHTML = svg(W, H, g);
  el.addEventListener('mousemove', e => { const c = e.target.closest('circle'); if (!c) return hideTip(); showTip(e, c.dataset.t); });
  el.addEventListener('mouseleave', hideTip);
  $('#night-note').textContent = `${fnum(sum(S.night))} messages sent between midnight and 5am. Nobody here sleeps.`;
})();

// grouped bars helper
const bars = (el, rows, fmt, unit) => {
  const W = 1100, H = 230, P = { l: 44, r: 10, t: 16, b: 26 }, ks = rows[0].length - 1;
  const max = Math.max(...rows.flatMap(r => r.slice(1))), bw = (W - P.l - P.r) / rows.length;
  const y = v => H - P.b - v * (H - P.t - P.b) / max;
  let g = '';
  rows.forEach((r, i) => { r.slice(1).forEach((v, k) => { const w = (bw * .7) / ks; const xx = P.l + i * bw + bw * .15 + k * w;
    g += `<rect x="${xx}" y="${y(v)}" width="${w - 2}" height="${H - P.b - y(v)}" rx="4" fill="${ks === 1 ? COL[1] : COL[k]}" data-t="${fdate(iso2t(r[0] + '-15'), { month: 'long' })}${ks > 1 ? ' · ' + NAMES[k] : ''}: ${fmt(v)}${unit}"/>`;
    g += `<text x="${xx + (w - 2) / 2}" y="${y(v) - 5}" text-anchor="middle">${fmt(v)}</text>`; });
    g += `<text x="${P.l + i * bw + bw / 2}" y="${H - 8}" text-anchor="middle">${fdate(iso2t(r[0] + '-15'), { month: 'short' })}</text>`; });
  el.innerHTML = svg(W, H, g);
  el.addEventListener('mousemove', e => { const r = e.target.closest('rect'); if (!r) return hideTip(); showTip(e, r.dataset.t); });
  el.addEventListener('mouseleave', hideTip);
};
bars($('#monthchart'), S.monthly, v => v >= 1000 ? (v / 1000).toFixed(1) + 'k' : v, ' messages');
bars($('#callchart'), S.callMonthly, v => v, 'h');

// ---------- words ----------
$('#phrases').innerHTML = S.phrases.filter(p => p[1][0] + p[1][1] > 30).map(([l, v]) => {
  const t = v[0] + v[1]; const w = v[0] > v[1] ? 0 : 1;
  return `<div class="ph"><div class="t">${esc(l)}<span>${fnum(t)}</span></div><div class="bar"><div class="bm" style="width:${100 * v[0] / t}%"></div><div class="bg" style="width:${100 * v[1] / t}%"></div></div>
  <div class="s"><span class="${w === 0 ? 'w' : ''}">Manu ${fnum(v[0])}</span><span class="${w === 1 ? 'w' : ''}">Gayathri ${fnum(v[1])}</span></div></div>`;
}).join('');
[0, 1].forEach(k => {
  const W = S.topWords[k].slice(0, 36), max = W[0][1], min = W[W.length - 1][1];
  const sh = W.slice().sort(() => Math.random() - .5);
  $(k ? '#words-g' : '#words-m').innerHTML = sh.map(([w, c]) => `<span style="font-size:${14 + 22 * (c - min) / (max - min)}px;color:${COL[k]};opacity:${.55 + .45 * (c - min) / (max - min)}" title="${c} times">${esc(w)}<small>${c}</small></span>`).join('');
});
$('#emoji').innerHTML = [0, 1].map(k => { const E = S.emoji[k].slice(0, 10), max = E[0][1];
  return `<div class="col"><b style="color:${COL[k]}">${NAMES[k]}</b>${E.map(([e, c]) => `<div class="row"><span class="e">${e}</span><div class="b" style="width:${70 * c / max}%;background:${COL[k]}"></div><span>${fnum(c)}</span></div>`).join('')}</div>`; }).join('');
{ const M = S.manglish.filter(m => m[1][0] + m[1][1] > 10).sort((a, b) => (b[1][0] + b[1][1]) - (a[1][0] + a[1][1])); const max = Math.max(...M.map(m => m[1][0] + m[1][1]));
  $('#manglish').innerHTML = `<div class="mg">${M.map(([w, v]) => `<b>${esc(w)}</b><div class="bar">${v[0] ? `<div style="width:${100 * v[0] / max}%;background:${COL[0]}">${v[0]}</div>` : ''}${v[1] ? `<div style="width:${100 * v[1] / max}%;background:${COL[1]}">${v[1]}</div>` : ''}</div>`).join('')}</div>`; }

// ---------- calls ----------
const L = S.calls.longest;
$('#callstats').innerHTML = [
  [S.calls.hours + 'h', 'total time on calls', `≈ ${(S.calls.hours / 24).toFixed(1)} full days`],
  [S.calls.count, 'calls connected', `${S.calls.audio} audio · ${S.calls.video} video`],
  [fdur(L[0][0]), 'longest call', fdate(T[L[0][1]])],
  [S.calls.missed, 'missed / unanswered', 'it happens'],
].map(b => `<div class="stat"><b>${b[0]}</b><span>${b[1]}</span><i>${b[2]}</i></div>`).join('');
$('#longcalls').innerHTML = L.map(([d, i, v]) => `<div class="it" data-i="${i}"><span>${v ? '🎥' : '📞'} ${fdate(T[i])}</span><b>${fdur(d)}</b></div>`).join('');
$('#longcalls').addEventListener('click', e => { const it = e.target.closest('.it'); if (it) openChat(+it.dataset.i); });

// ---------- fun facts ----------
const mono = S.monologue, sil = S.silence;
const rxBug = S.reactions.map(r => (r.find(x => x[0] === '🐞') || [0, 0])[1]);
const facts = [
  ['🗣️', `${mono[0]} messages in a row`, `${NAMES[mono[2]]} once sent ${mono[0]} messages in a row before ${NAMES[1 - mono[2]]} got a single word in, on ${fdate(T[mono[1]])}.`, mono[1]],
  ['🤐', `${Math.round(sil[0] / 24 * 10) / 10} days of silence`, `The longest gap in the whole chat: ${sil[0]} hours, ending ${fdate(T[sil[1]])}. Everything else? Non-stop.`, sil[1]],
  ['🔥', `${S.streak}-day streak`, `${S.streak} days in a row without missing a single day of talking.`],
  ['🐞', `${rxBug[0] + rxBug[1]} ladybug reactions`, `The ladybug is clearly a thing. Gayathri: ${rxBug[1]}, Manu: ${rxBug[0]}.`],
  ['✏️', `${fnum(S.editedCount[0])} edits vs ${S.editedCount[1]}`, `Manu edits his messages. Gayathri sends them as-is and lives with it.`],
  ['⚡', `${S.replyMedian[0]}s vs ${S.replyMedian[1]}s`, `Median reply time. ${Math.round(S.replyFast[0])}% of Manu’s replies land within 10 seconds.`],
  ['🎬', `${fnum(sum(S.media.reels))} reels`, `Top meme sources: ${S.memeAccounts.slice(0, 4).map(a => '@' + a[0]).join(', ')}.`],
  ['👋', `Gayathri starts ${Math.round(100 * S.starters[1] / sum(S.starters))}% of conversations`, `After 3+ hours of quiet, she’s usually the one who texts first.`],
  ['🌙', `${fnum(sum(S.night))} after-midnight messages`, `Between 12am and 5am. Split almost exactly 50/50.`],
  ['📅', `${fdate(iso2t(S.quietest[0]), { day: 'numeric', month: 'long' })}`, `The quietest day that still had a message: just ${S.quietest[1]}.`, dayFirst.get(S.quietest[0])],
  ['🤬', `${fnum(sum(ph('fuck u')))} “fuck u”s`, `Roughly ${Math.round(sum(ph('fuck u')) / S.activeDays)} per day. Said with love. Mostly.`],
];
$('#facts').innerHTML = facts.map(([e, b, p, i]) => `<div class="fact"><div class="e">${e}</div><b>${b}</b><p>${esc(p)}</p>${i != null ? `<a data-i="${i}">see it →</a>` : ''}</div>`).join('');
$('#facts').addEventListener('click', e => { const a = e.target.closest('a[data-i]'); if (a) openChat(+a.dataset.i); });
$('#essays').innerHTML = S.essays.map(i => `<div class="letter"><div class="from">${NAMES[R[i][1]]} · ${fdate(T[i])}</div>${esc(R[i][2])}<br><br><a data-i="${i}">read in context →</a></div>`).join('');
$('#essays').addEventListener('click', e => { const a = e.target.closest('a[data-i]'); if (a) openChat(+a.dataset.i); });

// random memory
let memI = 0;
const memory = () => {
  do { memI = Math.floor(Math.random() * N); } while (R[memI][3] !== 0 || R[memI][2].length < 18 || SPICY.test(R[memI][2]));
  let a = memI; while (a > 0 && memI - a < 3) a--;
  let html = `<p class="note" style="margin:0 0 8px">${fdate(T[memI])} · ${ftime(T[memI])}</p>`;
  for (let i = a; i < Math.min(N, memI + 4); i++) if (R[i][3] === 0 && !SPICY.test(R[i][2])) html += `<div class="m ${R[i][1] === 0 ? 'me' : ''}"><div class="bub" ${i === memI ? 'style="outline:3px solid var(--sun)"' : ''}>${esc(R[i][2])}</div></div>`;
  $('#memory').innerHTML = html;
};
memory(); $('#mem-btn').onclick = memory; $('#mem-open').onclick = () => openChat(memI);

// ================= MORE ANALYSIS =================
// generic grouped bars: labels[], series = [[...manu], [...gayathri]]
const gbars = (el, labels, series, fmt = fnum, tipf) => {
  const W = 560, H = 230, P = { l: 10, r: 10, t: 20, b: 26 }, n = labels.length;
  const max = Math.max(...series.flat()) || 1, bw = (W - P.l - P.r) / n, w = bw * .36;
  const y = v => H - P.b - v * (H - P.t - P.b) / max;
  let g = '';
  labels.forEach((lab, i) => {
    series.forEach((s, k) => { const xx = P.l + i * bw + bw * .14 + k * (w + 2), v = s[i];
      g += `<rect x="${xx}" y="${y(v)}" width="${w}" height="${H - P.b - y(v)}" rx="3" fill="${COL[k]}" data-t="${tipf ? tipf(i, k, v) : lab + ' · ' + NAMES[k] + ': ' + fmt(v)}"/>`; });
    g += `<text x="${P.l + i * bw + bw / 2}" y="${H - 8}" text-anchor="middle">${lab}</text>`;
  });
  el.innerHTML = svg(W, H, g);
  el.onmousemove = e => { const r = e.target.closest('rect'); if (!r) return hideTip(); showTip(e, r.dataset.t); };
  el.onmouseleave = hideTip;
};
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
gbars($('#weekchart'), DAYS, S.weekday, fnum);
{ const tot = DAYS.map((_, i) => S.weekday[0][i] + S.weekday[1][i]); const b = tot.indexOf(Math.max(...tot)), q = tot.indexOf(Math.min(...tot));
  $('#week-note').textContent = `${['Mondays', 'Tuesdays', 'Wednesdays', 'Thursdays', 'Fridays', 'Saturdays', 'Sundays'][b]} are the loudest (${fnum(tot[b])} messages); ${['Mondays', 'Tuesdays', 'Wednesdays', 'Thursdays', 'Fridays', 'Saturdays', 'Sundays'][q]} the quietest. Weekends win by a mile.`; }
const monShort = m => fdate(iso2t(m + '-15'), { month: 'short' });
gbars($('#reelchart'), S.reelMonthly.map(r => monShort(r[0])), [S.reelMonthly.map(r => r[1]), S.reelMonthly.map(r => r[2])]);

// word of the month
$('#wotm').innerHTML = S.wordOfMonth.map(([m, ws]) => `<div class="wm"><b>${fdate(iso2t(m + '-15'), { month: 'long' })}</b>${ws.map(([w, c], j) =>
  `<button class="${j ? '' : 'top'}" data-w="${esc(w)}">${esc(w)}<small>${c}</small></button>`).join('')}</div>`).join('');
$('#wotm').addEventListener('click', e => { const b = e.target.closest('button[data-w]'); if (b) explore(b.dataset.w, true); });

// split-bar rows (affection, nicknames)
const splitRows = (rows) => rows.filter(r => r[r.length - 1][0] + r[r.length - 1][1] > 0).map(r => {
  const v = r[r.length - 1], t = v[0] + v[1], lab = r.length === 3 ? `${r[0]} ${r[1]}` : r[0];
  return `<div class="sr" data-w="${esc(r.length === 3 ? r[1] : r[0].split(' /')[0])}"><span class="l">${esc(lab)}</span><span class="n m">${fnum(v[0])}</span><div class="bar"><div class="bm" style="width:${100 * v[0] / t}%"></div><div class="bg" style="width:${100 * v[1] / t}%"></div></div><span class="n g">${fnum(v[1])}</span></div>`;
}).join('');
$('#affection').innerHTML = splitRows(S.affection.slice().sort((a, b) => sum(b[2]) - sum(a[2])));
$('#nicknames').innerHTML = splitRows(S.nicknames.slice().sort((a, b) => sum(b[1]) - sum(a[1])));
$('#topics').innerHTML = S.topics.slice().sort((a, b) => sum(b[2]) - sum(a[2])).map(([e, l, v]) => `<div class="tp"><span class="e">${e}</span><b>${fnum(sum(v))}</b><span>${esc(l)}</span>
  <div class="bar"><div class="bm" style="width:${100 * v[0] / (sum(v) || 1)}%"></div><div class="bg" style="width:${100 * v[1] / (sum(v) || 1)}%"></div></div></div>`).join('');

// texting habits
{ const ss = S.sessions;
  $('#textstats').innerHTML = [
    [fnum(ss.count), 'separate conversations', 'a new one starts after 20 min of quiet'],
    [ss.medianMsgs, 'messages in a typical one', `averaging ${Math.round(ss.avgMins)} minutes`],
    [ss.longest[0] + 'h', 'longest non-stop chat', `${fnum(ss.longest[2])} messages, ${fdate(T[ss.longest[1]], { day: 'numeric', month: 'short' })}`, ss.longest[1]],
    [fnum(sum(S.questions)), 'question marks', `Manu ${fnum(S.questions[0])} · Gayathri ${fnum(S.questions[1])}`],
    [S.capsPct[1] + '%', 'of Gayathri’s texts are ALL CAPS', `Manu: only ${S.capsPct[0]}%. She yells.`],
    [fnum(sum(S.affection.find(a => a[1] === 'miss u')[2])), '“miss u”s', `Gayathri ${fnum(S.affection.find(a => a[1] === 'miss u')[2][1])} · Manu ${fnum(S.affection.find(a => a[1] === 'miss u')[2][0])}`],
  ].map(b => `<div class="stat ${b[3] != null ? 'link' : ''}" ${b[3] != null ? `data-i="${b[3]}"` : ''}><b>${b[0]}</b><span>${b[1]}</span><i>${b[2]}</i></div>`).join('');
  $('#textstats').addEventListener('click', e => { const s = e.target.closest('[data-i]'); if (s) openChat(+s.dataset.i); });
}
{ const D = S.replyDist, pct = D.map(r => { const t = r.reduce((a, b) => a + b, 0); return r.map(v => Math.round(1000 * v / t) / 10); });
  gbars($('#replychart'), S.replyBuckets, pct, v => v + '%', (i, k, v) => `${NAMES[k]} · ${S.replyBuckets[i]}: ${v}% of replies (${fnum(D[k][i])})`);
  $('#reply-note').textContent = `${Math.round(pct[0][0] + pct[0][1])}% of Manu’s and ${Math.round(pct[1][0] + pct[1][1])}% of Gayathri’s replies arrive within 30 seconds. Leaving someone on read is not a thing here.`; }
{ const fl = S.firstLast, row = (l, v) => `<div class="fl"><div class="lab">${l}</div><div class="bar big"><div class="bm" style="width:${100 * v[0] / sum(v)}%">Manu ${v[0]}</div><div class="bg" style="width:${100 * v[1] / sum(v)}%">Gayathri ${v[1]}</div></div></div>`;
  $('#firstlast').innerHTML = row('☀️ Sends the first message of the day', fl[0]) + row('🌙 Gets the last word of the night', fl[1]); }
$('#stretch').innerHTML = S.stretch.map(([w, n, i, s]) => `<div class="it" data-i="${i}"><span class="sw" style="color:${COL[s]}">${esc(w)}</span><b>${n} letters</b></div>`).join('');
$('#stretch').addEventListener('click', e => { const it = e.target.closest('.it'); if (it) openChat(+it.dataset.i); });

// ================= PLAY =================
// who said it?
const QPOOL = []; for (let i = 0; i < N; i++) { const t = R[i][2]; if (R[i][3] === 0 && t.length >= 22 && t.length <= 170 && t.split(/\s+/).length >= 5 && !/manu|gayathri|gayu/i.test(t) && !SPICY.test(t)) QPOOL.push(i); }
const qs = { score: 0, n: 0, streak: 0, best: +(localStorage.getItem('qbest') || 0), cur: -1, done: false };
const quizNext = () => {
  qs.cur = QPOOL[Math.floor(Math.random() * QPOOL.length)]; qs.done = false;
  $('#quiz').innerHTML = `<div class="qmsg">“${esc(R[qs.cur][2])}”</div>
    <div class="row qbtns"><button class="btn qa" data-a="0" style="background:${COL[0]}">Manu</button><button class="btn qa" data-a="1">Gayathri</button></div>
    <div class="qres"></div><div class="qscore">Score <b>${qs.score}/${qs.n}</b> · streak <b>${qs.streak}</b> · best streak <b>${qs.best}</b></div>`;
};
$('#quiz').addEventListener('click', e => {
  const b = e.target.closest('.qa'); if (b && !qs.done) {
    qs.done = true; const ok = +b.dataset.a === R[qs.cur][1]; qs.n++;
    if (ok) { qs.score++; qs.streak++; if (qs.streak > qs.best) { qs.best = qs.streak; localStorage.setItem('qbest', qs.best); } } else qs.streak = 0;
    const w = NAMES[R[qs.cur][1]];
    $('#quiz .qbtns').innerHTML = `<button class="btn" id="q-next">Next one →</button><button class="btn ghost" id="q-open">Read it in the chat</button>`;
    $('#quiz .qres').innerHTML = `<p class="${ok ? 'ok' : 'no'}">${ok ? ['Correct!', 'Nailed it.', 'You know them too well.', 'Yep!'][qs.n % 4] : 'Nope.'} It was <b style="color:${COL[R[qs.cur][1]]}">${w}</b>, ${fdate(T[qs.cur])} at ${ftime(T[qs.cur])}.</p>`;
    $('#quiz .qscore').innerHTML = `Score <b>${qs.score}/${qs.n}</b> · streak <b>${qs.streak}</b> · best streak <b>${qs.best}</b>`;
    return;
  }
  if (e.target.closest('#q-next')) quizNext();
  if (e.target.closest('#q-open')) openChat(qs.cur);
});
quizNext();

// word explorer
let LOW = null;
const MONTHS = S.monthly.map(m => m[0]);
function explore(q, scroll) {
  q = (q || '').trim(); if (!q) return;
  $('#wx').value = q;
  if (scroll) $('#play').scrollIntoView({ behavior: 'smooth' });
  if (!LOW) LOW = R.map(r => r[2].toLowerCase());
  const e = q.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp((/^\w/.test(q) ? '\\b' : '') + e + (/\w$/.test(q) ? '\\b' : ''), 'g');
  const per = [0, 0], mon = MONTHS.map(() => [0, 0]), day = new Map(); let first = -1, last = -1;
  for (let i = 0; i < N; i++) { if (R[i][3] !== 0 && R[i][3] !== 1) continue; const t = LOW[i]; if (!t.includes(q.toLowerCase())) continue;
    const c = (t.match(re) || []).length; if (!c) continue;
    const s = R[i][1]; per[s] += c; if (first < 0) first = i; last = i;
    const k = dkey(T[i]); mon[MONTHS.indexOf(k.slice(0, 7))][s] += c; day.set(k, (day.get(k) || 0) + c); }
  const tot = sum(per);
  if (!tot) { $('#wx-out').innerHTML = `<p class="note">“${esc(q)}” has never been said. Not once. Somebody should fix that.</p>`; return; }
  const pk = [...day.entries()].sort((a, b) => b[1] - a[1])[0];
  $('#wx-out').innerHTML = `<div class="wxr"><div class="big"><b>${fnum(tot)}</b><span>times “${esc(q)}” was said</span></div>
    <div class="vs"><div class="lab">Manu vs Gayathri<em>${per[0] === per[1] ? 'dead even' : NAMES[per[0] > per[1] ? 0 : 1] + ' says it more'}</em></div><div class="n">${fnum(per[0])}</div><div class="bar"><div class="bm" style="width:${100 * per[0] / tot}%"></div><div class="bg" style="width:${100 * per[1] / tot}%"></div></div><div class="n r">${fnum(per[1])}</div></div>
    <div class="facts3"><a data-i="${first}">🥇 First: <b>${NAMES[R[first][1]]}</b>, ${fdate(T[first], { day: 'numeric', month: 'short', year: 'numeric' })}</a>
    <a data-d="${pk[0]}">📈 Peak day: <b>${fdate(iso2t(pk[0]), { day: 'numeric', month: 'short' })}</b> (${fnum(pk[1])}×)</a>
    <a data-i="${last}">🕐 Latest: <b>${NAMES[R[last][1]]}</b>, ${fdate(T[last], { day: 'numeric', month: 'short' })}</a></div></div>
    <div id="wx-chart" class="chart"></div>`;
  gbars($('#wx-chart'), MONTHS.map(monShort), [mon.map(m => m[0]), mon.map(m => m[1])]);
}
$('#wx-form').addEventListener('submit', e => { e.preventDefault(); explore($('#wx').value); });
$('#wx-out').addEventListener('click', e => { const a = e.target.closest('a[data-i]'); if (a) openChat(+a.dataset.i); const d = e.target.closest('a[data-d]'); if (d) jumpDay(d.dataset.d); });
const CHIPS = ['love u', 'miss u', 'mofolofo', 'lessgoo', 'u ate', 'gok gok', 'larry', 'stacy', 'mofo', 'pookie', 'appi', 'gay', 'sorry', 'sleep', '😭', '🐞', 'dummah', 'aight', 'cute', 'gf', 'bf'];
$('#wx-chips').innerHTML = CHIPS.map(c => `<button data-w="${esc(c)}">${esc(c)}</button>`).join('');
$('#wx-chips').addEventListener('click', e => { const b = e.target.closest('button'); if (b) explore(b.dataset.w); });
explore('love u');

// on this day: the same date in every month
let otdDay = new Date().getDate();
const otd = () => {
  const ord = n => n + (n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th');
  $('#otd-title').innerHTML = `On this day <button class="mini-btn" id="otd-p">‹</button> the ${ord(otdDay)} of every month <button class="mini-btn" id="otd-n">›</button>`;
  $('#otd').innerHTML = S.daily.filter(d => +d[0].slice(8) === otdDay).map(d => {
    const n = d[1] + d[2]; if (!n) return `<div class="od empty"><b>${fdate(iso2t(d[0]), { month: 'long', year: 'numeric' })}</b><p>Silence. Not a single message.</p></div>`;
    const a = dayFirst.get(d[0]); let best = -1, bl = 0;
    for (let i = a; i < N && dkey(T[i]) === d[0]; i++) if (R[i][3] === 0 && R[i][2].length > bl && R[i][2].length < 240 && !/\\\[/.test(R[i][2]) && !SPICY.test(R[i][2])) { best = i; bl = R[i][2].length; }
    return `<div class="od" data-d="${d[0]}"><b>${fdate(iso2t(d[0]), { weekday: 'short', day: 'numeric', month: 'long' })}</b><span>${fnum(n)} messages</span>${best >= 0 ? `<p><em style="color:${COL[R[best][1]]}">${NAMES[R[best][1]]}:</em> ${esc(R[best][2])}</p>` : ''}<a>read that day →</a></div>`;
  }).join('') || '<p class="note">No days like that in the chat.</p>';
};
$('#otd-title').addEventListener('click', e => { if (e.target.id === 'otd-p') { otdDay = otdDay === 1 ? 31 : otdDay - 1; otd(); } if (e.target.id === 'otd-n') { otdDay = otdDay === 31 ? 1 : otdDay + 1; otd(); } });
$('#otd').addEventListener('click', e => { const d = e.target.closest('.od[data-d]'); if (d) jumpDay(d.dataset.d); });
otd();

// awards
{ const A = (e, t, v, fmt, lowWins, sub) => { const w = lowWins ? (v[0] < v[1] ? 0 : 1) : (v[0] > v[1] ? 0 : 1); fmt = fmt || fnum;
    return `<div class="aw" style="--c:${COL[w]}"><div class="e">${e}</div><span class="t">${t}</span><b>${NAMES[w]}</b><i>${fmt(v[w])} vs ${fmt(v[1 - w])}${sub ? ' · ' + sub : ''}</i></div>`; };
  const af = l => S.affection.find(a => a[1] === l)[2];
  $('#awards').innerHTML = [
    A('🦉', 'Night Owl', S.night, null, false, 'msgs 12–5am'), A('⚡', 'Speed Demon', S.replyMedian, v => v + 's', true, 'median reply'),
    A('📣', 'Double Texter', S.burst, v => v.toFixed(2), false, 'msgs per turn'), A('👋', 'Conversation Starter', S.starters),
    A('🎬', 'Meme Supplier', S.media.reels, null, false, 'reels'),
    A('😭', 'Most Dramatic', ph('😭'), null, false, 'crying emojis'), A('🔊', 'CAPS LOCK CHAMPION', S.capsPct, v => v + '%'),
    A('🙇', 'Professional Apologiser', af('sorry'), null, false, 'sorries'), A('❓', 'Most Curious', S.questions, null, false, 'question marks'),
    A('📝', 'The Essayist', S.avgLen, v => v.toFixed(1), false, 'words / message'), A('✏️', 'The Perfectionist', S.editedCount, null, false, 'edits'),
    A('🌙', 'Gets the Last Word', S.firstLast[1], null, false, 'nights'), A('😍', 'Biggest Flirt', af('cute / pretty'), null, false, 'cute / pretty'),
    A('🥺', 'Misses the Most', af('miss u'), null, false, '“miss u”s'), A('❤️', 'Says “love u” More', af('love u')),
  ].join(''); }

// ================= INSIDE JOKES =================
const shortD = t => fdate(t, { day: 'numeric', month: 'short' });
const split2 = (v) => { const t = v[0] + v[1] || 1; return `<div class="bar"><div class="bm" style="width:${100 * v[0] / t}%"></div><div class="bg" style="width:${100 * v[1] / t}%"></div></div>`; };
{ const J = S.jokes, pos = J.map(() => 0);
  $('#jokegrid').innerHTML = J.map(([e, l, blurb, v, first], j) => {
    const w = v[0] === v[1] ? -1 : v[0] > v[1] ? 0 : 1;
    return `<div class="joke" data-j="${j}"><div class="top"><span class="e">${e}</span><b>${fnum(sum(v))}×</b></div><span class="l">${esc(l)}</span>
      <p>${esc(blurb)}</p>${split2(v)}<div class="who"><span style="color:var(--m)">Manu ${v[0]}</span><span style="color:var(--g)">Gayathri ${v[1]}</span></div>
      <div class="acts"><a data-a="first">first time · ${shortD(T[first])} →</a><a data-a="next">another one 🎲</a></div></div>`; }).join('');
  $('#jokegrid').addEventListener('click', e => { const a = e.target.closest('a[data-a]'); if (!a) return; const j = +a.closest('.joke').dataset.j;
    if (a.dataset.a === 'first') return openChat(J[j][4]);
    const ex = J[j][5]; openChat(ex[pos[j]++ % ex.length]); });
  const U = S.udaReal.filter(u => !SPICY.test(u[0])), mx = U[0][1];
  $('#udareal').innerHTML = U.map(([w, n]) => `<button data-w="u da real ${esc(w)}" style="font-size:${13 + 10 * n / mx}px">u da real <b>${esc(w)}</b><small>${n}</small></button>`).join('');
  $('#udareal').addEventListener('click', e => { const b = e.target.closest('button[data-w]'); if (b) explore(b.dataset.w, true); });
}
// theme wars
{ const TH = S.themes, days = new Map();
  TH.forEach(t => { const k = dkey(T[t[0]]); if (!days.has(k)) days.set(k, []); days.get(k).push(t); });
  const by = [0, 0]; TH.forEach(t => by[t[1]]++);
  const fav = Object.entries(TH.reduce((a, t) => (a[t[2]] = (a[t[2]] || 0) + 1, a), {})).sort((a, b) => b[1] - a[1]);
  const [bd, bl] = [...days.entries()].sort((a, b) => b[1].length - a[1].length)[0];
  $('#themes').innerHTML = `<p class="lead"><b>${TH.length}</b> chat theme changes across <b>${days.size}</b> separate battles. Gayathri fired ${by[1]} shots, Manu ${by[0]}.
    The worst one was ${fdate(iso2t(bd), { day: 'numeric', month: 'long' })}: <b>${bl.length} changes</b>, ${fdur(T[bl[bl.length - 1][0]] - T[bl[0][0]])} of chaos. Most fought-over theme: <b>${esc(fav[0][0])}</b> (${fav[0][1]}×).</p>` +
    [...days.entries()].map(([d, l]) => `<div class="battle" data-i="${l[0][0]}"><div class="bd">${fdate(iso2t(d), { day: 'numeric', month: 'short' })}<small>${l.length} changes</small></div>
      <div class="th">${l.map(t => `<span style="--c:${COL[t[1]]}">${esc(t[2])}</span>`).join('')}</div></div>`).join('') +
    `<p class="note">Blue = Manu changed it, pink = Gayathri. Tap a battle to read it.</p>`;
  $('#themes').addEventListener('click', e => { const b = e.target.closest('.battle'); if (b) openChat(+b.dataset.i); });
}
// nickname war
{ const NK = S.nicks;
  if (NK.length) {
    const fin = [NK.filter(n => n[2] === 0).pop(), NK.filter(n => n[2] === 1).pop()];
    $('#nicks').innerHTML = `<p class="lead">On ${fdate(T[NK[0][0]], { day: 'numeric', month: 'long' })}, ${NK.length} nicknames were handed out in ${fdur(T[NK[NK.length - 1][0]] - T[NK[0][0]])}. Final result: Manu is <b>${esc(fin[0] ? fin[0][3] : '—')}</b>${fin[1] ? `, Gayathri is <b>${esc(fin[1][3])}</b>` : ''}.</p>` +
      NK.map(([i, by, to, name]) => `<div class="nk" data-i="${i}"><span class="by" style="color:${COL[by]}">${NAMES[by]}</span><span class="ar">${by === to ? 'renamed their own' : 'renamed ' + NAMES[to]}</span><b>${esc(name)}</b></div>`).join('');
    $('#nicks').addEventListener('click', e => { const n = e.target.closest('.nk'); if (n) openChat(+n.dataset.i); });
  }
}
// mood ring
{ const MM = S.moodMonthly;
  const rate = MM.map(([m, sw, sa, n]) => [m, 1000 * sw / n, 1000 * sa / n]); const mx = Math.max(...rate.flatMap(r => [r[1], r[2]]));
  $('#mood').innerHTML = rate.map(([m, sw, sa]) => `<div class="mr"><span class="ml">${fdate(iso2t(m + '-15'), { month: 'short' })}</span>
    <div class="mb"><div class="sw" style="width:${88 * sw / mx}%"><i>${sw.toFixed(1)}</i></div><div class="sa" style="width:${88 * sa / mx}%"><i>${sa.toFixed(1)}</i></div></div>
    <span class="mi">${sw > sa ? '💗' : sw > sa * .7 ? '💞' : '🧂'}</span></div>`).join('');
  const first = rate[0], last = rate[rate.length - 1];
  $('#mood-note').textContent = `Sweet (pink) and salty (gold) words per 1,000 messages. In ${fdate(iso2t(first[0] + '-15'), { month: 'long' })} it was ${(first[2] / first[1]).toFixed(1)} salty words for every sweet one. By ${fdate(iso2t(last[0] + '-15'), { month: 'long' })}: ${(last[1] / last[2]).toFixed(2)} sweet for every salty. Character development.`;
  const dayRow = ([d, n, tot]) => `<div class="it" data-d="${d}"><span>${fdate(iso2t(d), { weekday: 'short', day: 'numeric', month: 'long' })}</span><b>${n} in ${fnum(tot)}</b></div>`;
  $('#sweetdays').innerHTML = S.sweetDays.map(dayRow).join(''); $('#saltydays').innerHTML = S.saltyDays.map(dayRow).join('');
  ['#sweetdays', '#saltydays'].forEach(id => $(id).addEventListener('click', e => { const it = e.target.closest('.it'); if (it) jumpDay(it.dataset.d); }));
}
// more fun facts
{ const G = S.gnLies, L = S.laughs, B = S.brb;
  const lh = S.loveHours.map(a => a.slice()); const lt = lh[0].map((v, h) => v + lh[1][h]); const lpeak = lt.indexOf(Math.max(...lt));
  const hr = h => (h % 12 || 12) + (h < 12 ? 'am' : 'pm');
  const F = [
    ['🌚', `${sum(G.lies)} goodnight lies`, `Out of ${sum(G.total)} goodnights, ${sum(G.lies)} were followed by 15+ more messages within the hour. Record: ${NAMES[G.worst[2]]} said goodnight and then sent ${G.worst[0]} more messages.`, G.worst[1]],
    ['⏱️', `“brb” = ${B[0][1]} min`, `When Manu says brb / one sec, he’s back in ${B[0][1]} minutes (median, ${B[0][0]} times). Longest “one sec”: ${fdur(B[0][2] * 60)}. Gayathri: ${B[1][1]} min over ${B[1][0]} times.`],
    ['🤣', `${fnum(sum(L.total))} laughs`, `Every AHAHA, lol, lmao and 😂 counted. Manu ${fnum(L.total[0])}, Gayathri ${fnum(L.total[1])}. The longest laugh ever typed was ${L.longest[0]} letters, by ${NAMES[L.longest[2]]}.`, L.longest[1]],
    ['💘', `“love u” o’clock: ${hr(lpeak)}`, `The hour when “love u” is said the most (${fnum(lt[lpeak])} times across the whole chat).`],
    ['🏜️', `Dry texting: ${S.dry[0]}% vs ${S.dry[1]}%`, `Share of messages that are just “k”, “ok”, “hmm” or “aight”. ${S.dry[0] < S.dry[1] ? 'Manu' : 'Gayathri'} is slightly less dry. Neither of you is dry.`],
    ['🎨', `${S.themes.length} theme changes`, `${S.themes.filter(t => t[2].startsWith('Cats')).length} of them were to Cats 😺. It’s a cat household, apparently.`],
  ];
  $('#morefacts').innerHTML = F.map(([e, b, p, i]) => `<div class="fact"><div class="e">${e}</div><b>${b}</b><p>${esc(p)}</p>${i != null ? `<a data-i="${i}">see it →</a>` : ''}</div>`).join('');
  $('#morefacts').addEventListener('click', e => { const a = e.target.closest('a[data-i]'); if (a) openChat(+a.dataset.i); });
}

// ================= MORE GAMES =================
const pick = a => a[Math.floor(Math.random() * a.length)];
const SYSRE = /^(You|gayuchii) (changed|set|started|sent|reacted|liked|named)|Sent a doodle|Update your app/;
const score = (k, v) => { const b = +(localStorage.getItem(k) || 0); if (v > b) localStorage.setItem(k, v); return Math.max(b, v); };

// guess the month
{ const MO = S.monthly.map(m => m[0]); const g = { s: 0, n: 0, cur: -1, done: false };
  const next = () => { g.cur = pick(QPOOL); g.done = false;
    const a = Math.max(0, g.cur - 1);
    $('#gm').innerHTML = `<div class="qmsg sm"><span style="color:${COL[R[g.cur][1]]}">${NAMES[R[g.cur][1]]}:</span> “${esc(R[g.cur][2])}”</div>
      <div class="months">${MO.map((m, j) => `<button class="btn ghost" data-m="${j}">${monShort(m)}</button>`).join('')}</div>
      <div class="qres"></div><div class="qscore">Points <b>${g.s}</b> in ${g.n} rounds · 3 for the exact month, 1 if you’re one off</div>`; };
  $('#gm').addEventListener('click', e => {
    const b = e.target.closest('button[data-m]');
    if (b && !g.done) { g.done = true; g.n++; const ans = MO.indexOf(dkey(T[g.cur]).slice(0, 7)), d = Math.abs(+b.dataset.m - ans), p = d === 0 ? 3 : d === 1 ? 1 : 0; g.s += p;
      $('#gm .months').querySelectorAll('button').forEach((x, j) => { x.disabled = true; if (j === ans) x.classList.add('right'); else if (x === b) x.classList.add('wrong'); });
      $('#gm .qres').innerHTML = `<p class="${p ? 'ok' : 'no'}">${p === 3 ? 'Exactly right! +3' : p ? 'So close. +1' : 'Not even close.'} It was ${fdate(T[g.cur])}, ${ftime(T[g.cur])}.</p><div class="row"><button class="btn" data-x="next">Next →</button><button class="btn ghost" data-x="open">Read it in the chat</button></div>`;
      $('#gm .qscore').innerHTML = `Points <b>${g.s}</b> in ${g.n} rounds · best ever <b>${score('gmbest', g.s)}</b>`; return; }
    const x = e.target.closest('[data-x]'); if (!x) return; if (x.dataset.x === 'next') next(); else openChat(g.cur); });
  next(); }

// higher or lower
{ let LW = null; const cache = new Map();
  const count = q => { if (cache.has(q)) return cache.get(q); if (!LW) LW = R.map(r => r[3] === 0 ? r[2].toLowerCase() : '');
    const e = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), re = new RegExp((/^\w/.test(q) ? '\\b' : '') + e + (/\w$/.test(q) ? '\\b' : ''), 'g'); let c = 0;
    for (let i = 0; i < N; i++) { const t = LW[i]; if (t && t.includes(q)) c += (t.match(re) || []).length; } cache.set(q, c); return c; };
  const POOL = [...new Set(['love u', 'miss u', 'mofo', 'pookie', 'appi', 'sorry', 'sleep', '😭', '🐞', 'dummah', 'aight', 'cute', 'gay', 'fuck u', 'fuck off', 'stfu', 'istg', 'weirdo',
    'baby', 'boi', 'vro', 'donkey', 'mofolofo', 'lessgoo', 'gok gok', 'larry', 'stacy', 'issoke', 'u ate', 'diabetic', 'huss', '67', 'appi kochee', 'hungry', 'exam', 'mom', 'trust', 'bored', 'pretty', 'kiss', 'hate u', 'goodnight', 'enthe', 'nee', 'njaan', 'idk', 'bruh', 'ummm', 'lmao', '🥺', '😞', '❤️', '💀', 'call', 'tired', 'food', 'school', 'tmrw',
    ...S.topWords[0].slice(0, 25).map(w => w[0]), ...S.topWords[1].slice(0, 25).map(w => w[0])])];
  const h = { a: null, b: null, streak: 0, done: false };
  const fresh = () => { let w; do w = pick(POOL); while (w === h.a || count(w) < 5); return w; };
  const draw = () => { h.done = false;
    $('#hl').innerHTML = `<div class="hlv"><div class="hc"><b>“${esc(h.a)}”</b><span>${fnum(count(h.a))}</span><small>times</small></div><div class="vsx">vs</div>
      <div class="hc q"><b>“${esc(h.b)}”</b><span>?</span><small>times</small></div></div>
      <div class="row qbtns"><button class="btn" data-h="1">Higher ⬆</button><button class="btn ghost" data-h="0">Lower ⬇</button></div><div class="qres"></div>
      <div class="qscore">Streak <b>${h.streak}</b> · best <b>${score('hlbest', 0)}</b></div>`; };
  const start = () => { h.a = fresh(); h.b = fresh(); h.streak = 0; draw(); };
  $('#hl').addEventListener('click', e => {
    const b = e.target.closest('button[data-h]');
    if (b && !h.done) { h.done = true; const ca = count(h.a), cb = count(h.b), ok = cb === ca || (+b.dataset.h ? cb > ca : cb < ca);
      $('#hl .hc.q span').textContent = fnum(cb); $('#hl .hc.q').classList.add(ok ? 'right' : 'wrong');
      if (ok) h.streak++; const best = score('hlbest', h.streak);
      $('#hl .qbtns').innerHTML = ok ? `<button class="btn" data-n="go">Keep going →</button>` : `<button class="btn" data-n="new">Try again</button>`;
      $('#hl .qres').innerHTML = `<p class="${ok ? 'ok' : 'no'}">${ok ? 'Correct!' : 'Nope!'} “${esc(h.b)}” was said ${fnum(cb)} times${ok ? '.' : `. Your streak ends at ${h.streak}.`}</p>`;
      $('#hl .qscore').innerHTML = `Streak <b>${h.streak}</b> · best <b>${best}</b>`; return; }
    const n = e.target.closest('button[data-n]'); if (!n) return;
    if (n.dataset.n === 'go') { h.a = h.b; h.b = fresh(); draw(); } else start(); });
  start(); }

// markov bots: one per person, trained on their own messages
const BOT = [null, null]; let REAL = null;
const trainBot = s => { if (BOT[s]) return BOT[s]; const m = new Map(), starts = [];
  for (let i = 0; i < N; i++) { if (R[i][3] !== 0 || R[i][1] !== s) continue; const t = R[i][2]; if (!t || SYSRE.test(t) || /https?:/.test(t)) continue;
    const w = t.split(/\s+/).filter(Boolean); if (w.length < 2) continue; starts.push(w[0] + ' ' + w[1]);
    for (let j = 0; j < w.length - 1; j++) { const k = w[j] + ' ' + w[j + 1], nx = j + 2 < w.length ? w[j + 2] : '\u0000'; let a = m.get(k); if (!a) m.set(k, a = []); a.push(nx); } }
  return BOT[s] = { m, starts }; };
const say = (s, min = 5, max = 22) => { const b = trainBot(s); if (!REAL) REAL = new Set(R.filter(r => r[3] === 0).map(r => r[2].toLowerCase()));
  for (let tries = 0; tries < 60; tries++) { let [w1, w2] = pick(b.starts).split(' '); const out = [w1, w2];
    while (out.length < max) { const a = b.m.get(w1 + ' ' + w2); if (!a) break; const nx = pick(a); if (nx === '\u0000') break; out.push(nx); w1 = w2; w2 = nx; }
    const txt = out.join(' '); if (out.length >= min && txt.length <= 170 && !REAL.has(txt.toLowerCase()) && !SPICY.test(txt)) return txt; }
  return pick(b.starts) + '…'; };

// real or bot?
{ const r = { s: 0, n: 0, real: false, who: 0, i: -1, txt: '', done: false };
  const next = () => { r.done = false; r.real = Math.random() < .5;
    if (r.real) { r.i = pick(QPOOL); r.who = R[r.i][1]; r.txt = R[r.i][2]; } else { r.who = Math.random() < .5 ? 0 : 1; r.txt = say(r.who, 6); }
    $('#rob').innerHTML = `<div class="qmsg"><span style="color:${COL[r.who]}">${NAMES[r.who]}:</span> “${esc(r.txt)}”</div>
      <div class="row qbtns"><button class="btn" data-r="1">💬 Real</button><button class="btn ghost" data-r="0">🤖 Bot</button></div><div class="qres"></div>
      <div class="qscore">Score <b>${r.s}/${r.n}</b></div>`; };
  $('#rob').addEventListener('click', e => {
    const b = e.target.closest('button[data-r]');
    if (b && !r.done) { r.done = true; r.n++; const ok = (+b.dataset.r === 1) === r.real; if (ok) r.s++;
      $('#rob .qbtns').innerHTML = `<button class="btn" data-x="next">Next →</button>${r.real ? '<button class="btn ghost" data-x="open">Read it in the chat</button>' : ''}`;
      $('#rob .qres').innerHTML = `<p class="${ok ? 'ok' : 'no'}">${ok ? 'Correct!' : 'Fooled you!'} ${r.real ? `That’s real: ${fdate(T[r.i])} at ${ftime(T[r.i])}.` : `A robot made that up, stitched together from ${NAMES[r.who]}’s real messages.`}</p>`;
      $('#rob .qscore').innerHTML = `Score <b>${r.s}/${r.n}</b>`; return; }
    const x = e.target.closest('[data-x]'); if (!x) return; if (x.dataset.x === 'next') next(); else openChat(r.i); });
  // train lazily so the page loads fast
  $('#rob').innerHTML = '<button class="btn" id="rob-go">Start 🤖</button>'; $('#rob').addEventListener('click', e => { if (e.target.id === 'rob-go') next(); }); }

// text like…
{ const bub = (s, t) => `<div class="m ${s === 0 ? 'me' : ''}"><div class="bub" style="${s === 0 ? '' : ''}">${esc(t)}</div></div>`;
  $('#tl-m').onclick = () => $('#tl-out').innerHTML = bub(0, say(0)) + bub(0, say(0, 2, 8));
  $('#tl-g').onclick = () => $('#tl-out').innerHTML = bub(1, say(1)) + bub(1, say(1, 2, 8));
  $('#tl-c').onclick = () => { let h = ''; for (let k = 0; k < 6; k++) h += bub(k % 2, say(k % 2, 2, 14)); $('#tl-out').innerHTML = h; }; }

// ================= ROUND 3: chapters, love, cast, storms =================
const MON = S.monthly.map(m => m[0]);
const monLong = m => fdate(iso2t(m + '-15'), { month: 'long' });
// chapters
{ const wotm = new Map(S.wordOfMonth), best = new Map(S.monthBest.map(b => [b[0], b.slice(1)])), calls = new Map(S.callMonthly), love = new Map(S.loveMonthly.map(r => [r[0], r[1] + r[2]]));
  const msgs = new Map(S.monthly.map(r => [r[0], r[1] + r[2]]));
  const tilt = [-1.2, .8, -.5, 1.1, -.9, .6, -1, .9, -.4];
  $('#chapters').innerHTML = S.chapters.map(([m, title, blurb], j) => {
    const w = (wotm.get(m) || [])[0], b = best.get(m);
    return `<article class="chap" style="--t:${tilt[j % tilt.length]}deg;--c:${['var(--m)', 'var(--g)', 'var(--sun)', 'var(--mint)', 'var(--lav)'][j % 5]}" data-m="${m}">
      <div class="cn">Chapter ${j + 1}</div><div class="cm">${monLong(m)}</div><b>${esc(title)}</b><p>${esc(blurb)}</p>
      <div class="cs"><span><b>${fnum(msgs.get(m))}</b>messages</span><span><b>${fnum(love.get(m) || 0)}</b>“love u”s</span><span><b>${calls.get(m) || 0}h</b>on calls</span></div>
      <div class="cf">${w ? `<button data-w="${esc(w[0])}">word: <b>${esc(w[0])}</b></button>` : ''}<button data-d="${b[0]}">loudest: <b>${fdate(iso2t(b[0]), { day: 'numeric', month: 'short' })}</b> (${fnum(b[1])})</button><button data-r="${m}">random moment 🎲</button></div></article>`; }).join('');
  $('#chapters').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.w) return explore(b.dataset.w, true);
    if (b.dataset.d) return jumpDay(b.dataset.d);
    if (b.dataset.r) { const pool = QPOOL.filter(i => dkey(T[i]).startsWith(b.dataset.r)); if (pool.length) openChat(pick(pool)); }
  }); }

// love stats
{ const lu = S.phrases.find(p => p[0].startsWith('love u'))[1], LB = S.loveBack, kiss = S.kissMonthly.reduce((a, r) => a + r[1] + r[2], 0);
  const mlf = S.mofoEvo.mofolofo.reduce((a, r) => [a[0] + r[1], a[1] + r[2]], [0, 0]);
  const peak = S.loveMonthly.slice().sort((a, b) => (b[1] + b[2]) - (a[1] + a[2]))[0];
  $('#lovestats').innerHTML = [
    [fnum(sum(lu)), '“love u”s', `Manu ${fnum(lu[0])} · Gayathri ${fnum(lu[1])}`],
    [LB.median[1] + 's', 'for Gayathri to say it back', `when Manu says it first (median). Manu takes ${LB.median[0]}s.`],
    [LB.pct[0] + '%', 'of Manu’s “love u”s get one back', `within half an hour. Gayathri’s: ${LB.pct[1]}%.`],
    [fnum(kiss), 'kisses typed', 'ummaahh, 😘, 💋 and “kisses”'],
    [fnum(sum(mlf)), '“mofolofo”s', `Manu ${fnum(mlf[0])} · Gayathri ${fnum(mlf[1])}`],
    [fnum(sum(S.ate)), '“u ate?” check-ins', `Gayathri asks ${fnum(S.ate[1])} times, Manu ${fnum(S.ate[0])}`],
  ].map(b => `<div class="stat"><b>${b[0]}</b><span>${b[1]}</span><i>${b[2]}</i></div>`).join('');
  const L = S.loveMonthly.filter(r => r[0] >= '2026-09' || r[1] + r[2] > 0);
  gbars($('#lovechart'), L.map(r => monShort(r[0])), [L.map(r => r[1]), L.map(r => r[2])]);
  $('#love-note').textContent = `${fnum(S.loveMonthly.filter(r => r[0] < '2026-09').reduce((a, r) => a + r[1] + r[2], 0))} before Sep 4. Then ${fnum(sum(lu) - S.loveMonthly.filter(r => r[0] < '2026-09').reduce((a, r) => a + r[1] + r[2], 0))} after. ${monLong(peak[0])} was the peak: ${fnum(peak[1] + peak[2])}, about ${Math.round((peak[1] + peak[2]) / 31)} a day.`;
  const E = S.mofoEvo, ms = E.mofo.map((r, j) => [r[0], r[1] + r[2], E.mofolofo[j][1] + E.mofolofo[j][2]]).filter(r => r[1] + r[2] > 0);
  { const W = 560, H = 230, P = { l: 10, r: 10, t: 20, b: 26 }, n = ms.length, max = Math.max(...ms.map(r => r[1] + r[2])), bw = (W - P.l - P.r) / n;
    const y = v => (H - P.t - P.b) * v / max; let g = '';
    ms.forEach(([m, a, b], i) => { const x = P.l + i * bw + bw * .18, w = bw * .64, base = H - P.b;
      g += `<rect x="${x}" y="${base - y(a)}" width="${w}" height="${y(a)}" rx="3" fill="${COL[0]}" data-t="${monLong(m)}: ${fnum(a)} × mofo"/>`;
      if (b) g += `<rect x="${x}" y="${base - y(a) - y(b)}" width="${w}" height="${y(b)}" rx="3" fill="#ffc93c" data-t="${monLong(m)}: ${fnum(b)} × mofolofo"/>`;
      g += `<text x="${x + w / 2}" y="${base - y(a) - y(b) - 5}" text-anchor="middle">${fnum(a + b)}</text><text x="${x + w / 2}" y="${H - 8}" text-anchor="middle">${monShort(m)}</text>`; });
    const el = $('#mofochart'); el.innerHTML = svg(W, H, g); el.onmousemove = e => { const r = e.target.closest('rect'); if (!r) return hideTip(); showTip(e, r.dataset.t); }; el.onmouseleave = hideTip; }
  const first = S.milestones.find(m => m[1] === 'Mofo evolves');
  $('#mofo-note').innerHTML = `Blue = plain “mofo”, yellow = the evolved form. First “mofolofo”: ${first ? `<a data-i="${first[2]}">${fdate(T[first[2]], { day: 'numeric', month: 'long' })} →</a>` : '—'}`;
  $('#mofo-note').addEventListener('click', e => { const a = e.target.closest('a[data-i]'); if (a) openChat(+a.dataset.i); });
}

// the love jar
{ const J = S.loveJar.filter(i => !SPICY.test(R[i][2])); let last = -1, n = 0;
  $('#jar-hearts').innerHTML = Array.from({ length: 18 }, (_, j) => `<i style="--x:${(j * 37) % 80 + 6}%;--y:${(j * 53) % 60 + 30}%;--d:${j * .4}s">${['❤️', '💌', '🩷', '💙', '🐞'][j % 5]}</i>`).join('');
  $('#jar-sub').textContent = `${fnum(J.length)} sweet notes, picked out of ${fnum(N)} messages.`;
  const pull = () => { let i; do i = pick(J); while (i === last && J.length > 1); last = i; n++;
    const jar = $('#jar'); jar.classList.remove('shake'); void jar.offsetWidth; jar.classList.add('shake');
    $('#jar-note').innerHTML = `<div class="note-in" style="--t:${(n % 2 ? -1 : 1) * (1 + Math.random() * 1.5)}deg"><span class="from" style="color:${COL[R[i][1]]}">${NAMES[R[i][1]]} → ${NAMES[1 - R[i][1]]}</span>
      <p class="hand big">“${esc(R[i][2])}”</p><span class="when">${fdate(T[i])} · ${ftime(T[i])}</span><div class="row"><button class="btn" data-x="again">Another one 💌</button><button class="btn ghost" data-x="open">Read it in the chat →</button></div></div>`;
    $('#jar-note').dataset.i = i; };
  $('#jar').onclick = pull;
  $('#jar-note').addEventListener('click', e => { const x = e.target.closest('[data-x]'); if (!x) return; if (x.dataset.x === 'again') pull(); else openChat(+$('#jar-note').dataset.i); }); }

// Malayalam per month
{ const P = S.malayalamPct; gbars($('#mlchart'), P.map(r => monShort(r[0])), [P.map(r => r[1])], v => v + '%', (i, k, v) => `${monLong(P[i][0])}: ${v}% of messages have Malayalam in them`);
  const pk = P.slice().sort((a, b) => b[1] - a[1])[0];
  $('#ml-note').textContent = `Malayalam words that sneak in between the English. ${fnum(S.malayalamTotal)} messages have some. ${monLong(pk[0])} was the most Malayalam month (${pk[1]}%), the month of “appi kochee”.`; }

// cast of characters
{ const C = S.cast, pos = C.map(() => 0);
  $('#cast').innerHTML = C.map(([e, nm, blurb, v, first], j) => `<div class="castc" data-j="${j}" style="--t:${[-2, 1.5, -1][j % 3]}deg"><div class="pic">${e}</div><b>${esc(nm)}</b><span class="cnt">mentioned ${fnum(sum(v))}×</span><p>${esc(blurb)}</p>
    <div class="who"><span style="color:var(--m)">Manu ${v[0]}</span><span style="color:var(--g)">Gayathri ${v[1]}</span></div>
    <div class="acts"><a data-a="first">first sighting · ${fdate(T[first], { day: 'numeric', month: 'short' })} →</a><a data-a="next">another 🎲</a></div></div>`).join('');
  $('#cast').addEventListener('click', e => { const a = e.target.closest('a[data-a]'); if (!a) return; const j = +a.closest('.castc').dataset.j;
    if (a.dataset.a === 'first') return openChat(C[j][4]); const ex = C[j][5]; openChat(ex[pos[j]++ % ex.length]); }); }

// sorry storms
{ const St = S.storms, p = Math.round(100 * St.who[0] / sum(St.who));
  $('#storms').innerHTML = `<div class="stormrow">
    <div class="stat"><b>${fnum(St.count)}</b><span>sorry storms</span><i>roughly one every ${Math.round(S.activeDays / St.count * 24)} hours</i></div>
    <div class="stat"><b>${St.medianMins}m</b><span>to make up</span><i>median, from the first sorry to the next “love u”</i></div>
    <div class="stat link" data-i="${St.biggest[1]}"><b>${St.biggest[0]}</b><span>sorries in the biggest one</span><i>${fdate(T[St.biggest[1]], { day: 'numeric', month: 'long' })}, tap to read</i></div>
    <div class="stat"><b>${p}%</b><span>of storm sorries are Manu’s</span><i>${fnum(St.who[0])} vs ${fnum(St.who[1])}. Professional apologiser.</i></div></div>
    <p class="note">Every storm passed. ${fnum(St.fixed)} of them ended with a “love u” within 12 hours, and the rest just quietly turned back into “fuck u”.</p>`;
  $('#storms').addEventListener('click', e => { const s = e.target.closest('[data-i]'); if (s) openChat(+s.dataset.i); }); }

// ================= WRAPPED =================
{ const W = $('#wrapped');
  const topE = k => S.emoji[k][0][0], topW = k => S.topWords[k][0][0];
  const busiestI = dayFirst.get(S.busiest[0]);
  const gnW = S.gnLies.worst, nk = S.nicks, th = S.themes, lc = S.calls.longest[0];
  const fu = sum(ph('fuck u'));
  const sweetM = S.moodMonthly.slice().sort((a, b) => b[1] / b[3] - a[1] / a[3])[0];
  const SL = [
    ['🎁', 'Manu & Gayathri', `<p>${fdate(T[0], { day: 'numeric', month: 'long' })} → ${fdate(T[N - 1], { day: 'numeric', month: 'long', year: 'numeric' })}</p><p class="big2">Your chat, wrapped.</p>`],
    ['💬', fnum(N), `<p>messages sent. That’s <b>${fnum(N / S.activeDays)}</b> a day, every day, for ${S.spanDays} days.</p>`],
    ['⚖️', `${Math.round(100 * S.per[0] / N)}% · ${Math.round(100 * S.per[1] / N)}%`, `<p>Manu sent ${fnum(S.per[0])}. Gayathri sent ${fnum(S.per[1])}. Basically a tie.</p>`],
    ['📅', fdate(iso2t(S.busiest[0]), { day: 'numeric', month: 'long' }), `<p>was the loudest day ever: <b>${fnum(S.busiest[1])}</b> messages.</p>`],
    ['🤬', fnum(fu) + '×', `<p>“fuck u”. Roughly ${Math.round(fu / S.activeDays)} a day. The national anthem of this chat.</p>`],
    ['🏅', topE(0) === topE(1) ? topE(0) : `${topE(0)}  ${topE(1)}`, topE(0) === topE(1) ? `<p>is the top emoji for <b>both</b> of you. ${fnum(S.emoji[0][0][1] + S.emoji[1][0][1])} of them. Somebody is always crying.</p>` : `<p>Top emojis. Manu’s is ${topE(0)}, Gayathri’s is ${topE(1)}.</p>`],
    topW(0) === topW(1)
      ? ['🔤', `“${esc(topW(0))}”`, `<p>is the favourite real word for <b>both</b> of you. Runners-up: Manu’s “${esc(S.topWords[0][1][0])}”, Gayathri’s “${esc(S.topWords[1][1][0])}”.</p>`]
      : ['🔤', `“${esc(topW(0))}” · “${esc(topW(1))}”`, `<p>Favourite words (the real ones, not the filler). Manu, then Gayathri.</p>`],
    ['📞', fdur(lc[0]), `<p>The longest call, on ${fdate(T[lc[1]], { day: 'numeric', month: 'long' })}. ${S.calls.hours} hours on the phone in total.</p>`],
    ['🎨', `${th.length} theme changes`, `<p>The theme wars. Cats 😺 won ${th.filter(t => t[2].startsWith('Cats')).length} times. Nobody won the war.</p>`],
    ...(nk.length ? [['🏷️', `${nk.length} nicknames`, `<p>handed out in a single day. It ended with <b>${esc(nk[nk.length - 1][3])}</b>.</p>`]] : []),
    ['🌚', `${gnW[0]} messages`, `<p>sent by ${NAMES[gnW[2]]} <i>after</i> saying goodnight. ${sum(S.gnLies.lies)} goodnights were lies.</p>`],
    ['🤣', `${S.laughs.longest[0]} letters`, `<p>The longest laugh ever typed, by ${NAMES[S.laughs.longest[2]]}. ${fnum(sum(S.laughs.total))} laughs in total.</p>`],
    ['💗', fdate(iso2t(sweetM[0] + '-15'), { month: 'long' }), `<p>was the sweetest month. Most love-u’s, miss-u’s and ❤️s per message.</p>`],
    ['🐒', fnum(S.mofoEvo.mofolofo.reduce((x, r) => x + r[1] + r[2], 0)) + '×', `<p>“mofolofo”. Mofo evolved in late September and never looked back.</p>`],
    ['⏱️', S.loveBack.median[1] + ' seconds', `<p>is how long it takes Gayathri to say “love u” back. Manu: ${S.loveBack.median[0]} seconds. Nobody is playing hard to get.</p>`],
    ['⛈️', `${S.storms.count} sorry storms`, `<p>Survived every single one. Median time to make up: <b>${S.storms.medianMins} minutes</b>.</p>`],
    ['🫙', `${fnum(S.loveJar.length)} sweet notes`, `<p>are waiting in the love jar on this page. Go pull one out.</p>`],
    ['🐞', `${Math.floor((Date.now() / 1000 - ASK_T) / 86400)} days`, `<p>since “will u be my bf????”.</p><p class="big2">To be continued, mofolofo…</p>`],
  ];
  let k = 0, timer = 0;
  const show = n => { k = Math.max(0, Math.min(SL.length - 1, n)); const [e, b, p] = SL[k];
    W.querySelector('.bars').innerHTML = SL.map((_, j) => `<i class="${j < k ? 'done' : j === k ? 'now' : ''}"></i>`).join('');
    W.querySelector('.slide').innerHTML = `<div class="se">${e}</div><b>${b}</b>${p}${k === SL.length - 1 ? '<button class="btn" data-close>Back to the site</button>' : ''}`;
    W.style.setProperty('--hue', (k * 37) % 360); clearTimeout(timer); if (k < SL.length - 1) timer = setTimeout(() => show(k + 1), 6500); };
  const open = () => { W.hidden = false; document.body.style.overflow = 'hidden'; show(0); };
  const close = () => { W.hidden = true; document.body.style.overflow = ''; clearTimeout(timer); };
  document.querySelectorAll('[data-wrapped]').forEach(b => b.onclick = open);
  W.addEventListener('click', e => { if (e.target.closest('.x, [data-close]')) return close(); show(e.clientX < innerWidth / 3 ? k - 1 : k + 1); });
  addEventListener('keydown', e => { if (W.hidden) return; if (e.key === 'Escape') close(); if (e.key === 'ArrowRight' || e.key === ' ') show(k + 1); if (e.key === 'ArrowLeft') show(k - 1); });
}

// ================= CHAT =================
const BLOCK = 150, NB = Math.ceil(N / BLOCK), MAXB = 24;
const sc = $('#scroller'), blocksEl = $('#blocks');
sc.style.position = 'relative';
let A = 0, B = -1, hl = '', hlRe = null;

const hilite = s => hlRe ? esc(s).replace(hlRe, '<mark>$&</mark>') : esc(s);
function msgHTML(i) {
  const [, s, text, k, x, ed, rx] = R[i], t = T[i];
  let pre = '', first = i === 0 || R[i - 1][1] !== s;
  if (i === 0 || dkey(T[i - 1]) !== dkey(t)) { pre = `<div class="dayhdr"><span>${fdate(t, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</span></div>`; first = true; }
  else if (t - T[i - 1] > 3600) { pre = `<div class="gaphdr">${ftime(t)}</div>`; first = true; }
  const who = NAMES[s];
  if (k === 5) return pre + `<div class="sys" id="m${i}" data-i="${i}"><span>${x[2] || !x[0] ? `📵 ${who === 'Manu' ? 'Gayathri' : 'Manu'} missed a ${x[1] ? 'video' : 'audio'} call` : `${x[1] ? '🎥 Video' : '📞 Audio'} call · ${fdur(x[0])}`} · ${ftime(t)}</span></div>`;
  if (k === 9 || k === 8) return pre + `<div class="sys" id="m${i}" data-i="${i}"><span>${esc(text.replace(/^You /, 'Manu '))} · ${ftime(t)}</span></div>`;
  let body, cls = 'bub';
  const tm = `<span class="tm">${ftime(t)}</span>`;
  if (k === 1) {
    cls += ' share'; const [link, st, ow] = x;
    body = `<a href="${esc(link || '#')}" target="_blank" rel="noopener"><span class="ow">🎞️ ${ow ? '@' + esc(ow) : link ? 'shared post' : 'shared post (unavailable)'}</span>${st ? `<span class="tx">${esc(st.slice(0, 140))}</span>` : ''}</a>${text ? `<span class="cap">${hilite(text)}</span>` : ''}`;
  }
  else body = hilite(text);
  const rxs = rx && rx.length ? `<span class="rx">${rx.map(r => r[0]).join('')}</span>` : '';
  return pre + `<div class="m ${s === 0 ? 'me' : ''} ${first ? 'first' : ''} ${rxs ? 'has-rx' : ''}" id="m${i}" data-i="${i}"><div class="${cls}" title="${who} · ${fdate(t)} ${ftime(t)}">${body}${ed ? '<span class="ed">edited</span>' : ''}${tm}${rxs}</div></div>`;
}
function blockEl(b) {
  const d = document.createElement('div'); d.className = 'block'; d.dataset.b = b;
  let h = ''; for (let i = b * BLOCK; i < Math.min(N, (b + 1) * BLOCK); i++) h += msgHTML(i);
  d.innerHTML = h; return d;
}
function append() { B++; blocksEl.appendChild(blockEl(B)); if (B - A + 1 > MAXB) { const f = blocksEl.firstElementChild, h = f.offsetHeight; f.remove(); A++; sc.scrollTop -= h; } }
function prepend() { A--; const before = sc.scrollHeight; blocksEl.insertBefore(blockEl(A), blocksEl.firstElementChild); sc.scrollTop += sc.scrollHeight - before; if (B - A + 1 > MAXB) { blocksEl.lastElementChild.remove(); B--; } }
function fill() {
  for (let n = 0; n < 6; n++) {
    if (sc.scrollHeight - sc.scrollTop - sc.clientHeight < 1600 && B < NB - 1) append();
    else if (sc.scrollTop < 1600 && A > 0) prepend();
    else break;
  }
}
function jump(i, flash = true, align = .3) {
  i = Math.max(0, Math.min(N - 1, i));
  const b = Math.floor(i / BLOCK);
  blocksEl.innerHTML = ''; A = b; B = b - 1; append();
  const el = document.getElementById('m' + i);
  const pos = () => sc.scrollTop = i === 0 ? 0 : el.offsetTop - sc.clientHeight * align;
  pos(); fill(); pos();
  if (flash) { el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); }
  onScroll();
}
function openChat(i) { (innerWidth <= 820 ? $('.chatwrap') : $('#chat')).scrollIntoView({ behavior: 'smooth' }); jump(i); }
blocksEl.addEventListener('click', e => { const m = e.target.closest('.m'); if (m && !e.target.closest('a')) m.classList.toggle('show-tm'); });
function jumpDay(iso) {
  let i = dayFirst.get(iso);
  if (i == null) { const t = iso2t(iso); i = T.findIndex(v => v >= t); if (i < 0) i = N - 1; }
  openChat(i);
}
window.openChat = openChat;
document.querySelectorAll('a[href="#chat"]').forEach(a => a.addEventListener('click', e => { if (innerWidth <= 820) { e.preventDefault(); $('.chatwrap').scrollIntoView({ behavior: 'smooth' }); } }));

let ticking = false, curTop = 0;
function topIndex() {
  const y = sc.scrollTop + 8;
  for (const bl of blocksEl.children) {
    if (bl.offsetTop + bl.offsetHeight < y) continue;
    for (const el of bl.querySelectorAll('[data-i]')) if (el.offsetTop + el.offsetHeight >= y) return +el.dataset.i;
  }
  return curTop;
}
function onScroll() {
  fill();
  if (ticking) return; ticking = true;
  requestAnimationFrame(() => { ticking = false; curTop = topIndex();
    $('#chat-date').textContent = fdate(T[curTop], { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) + ' · message ' + fnum(curTop + 1) + ' of ' + fnum(N);
    if (!scrubbing) scrub.value = curTop; });
}
sc.addEventListener('scroll', onScroll, { passive: true });

// scrubber
const scrub = $('#scrub'), sl = $('#scrub-label'); let scrubbing = false;
scrub.max = N - 1;
scrub.addEventListener('input', () => { scrubbing = true; const i = +scrub.value; sl.textContent = fdate(T[i], { day: 'numeric', month: 'short', year: 'numeric' });
  sl.style.top = (10 + (scrub.offsetHeight - 20) * i / (N - 1)) + 'px'; sl.classList.add('on'); });
scrub.addEventListener('change', () => { scrubbing = false; sl.classList.remove('on'); jump(+scrub.value, false, 0); });

// buttons, date
$('#go-start').onclick = () => jump(0, true, 0);
$('#go-end').onclick = () => jump(N - 1, true, .9);
const jd = $('#jumpdate'); jd.min = dkey(T[0]); jd.max = dkey(T[N - 1]); jd.value = jd.min;
jd.addEventListener('change', () => { if (jd.value) { let i = dayFirst.get(jd.value); if (i == null) { const t = iso2t(jd.value) - 43200; i = T.findIndex(v => v >= t); } jump(i < 0 ? N - 1 : i, true, 0.05); } });

// search
let lower = null, matches = [], mi = -1;
const res = $('#search-results'), cnt = $('#search-count');
function runSearch() {
  const q = $('#search').value.trim().toLowerCase();
  if (!q) { hl = ''; hlRe = null; matches = []; cnt.textContent = ''; res.hidden = true; jump(curTop, false, 0); return; }
  if (!lower) lower = R.map(r => r[2].toLowerCase());
  matches = []; for (let i = 0; i < N; i++) if (lower[i].includes(q)) matches.push(i);
  hl = q; hlRe = new RegExp(esc(q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
  mi = -1; cnt.textContent = matches.length ? `${fnum(matches.length)} found` : 'none';
  res.hidden = false;
  res.innerHTML = `<div class="hd"><span>${fnum(matches.length)} messages${matches.length > 400 ? ' · showing first 400' : ''}</span><button type="button" id="res-x">close ✕</button></div>` +
    matches.slice(0, 400).map((i, n) => `<div class="r" data-n="${n}"><small>${NAMES[R[i][1]]} · ${fdate(T[i])} ${ftime(T[i])}</small>${hilite(R[i][2].slice(0, 160))}</div>`).join('');
  $('#res-x').onclick = () => res.hidden = true;
}
function goMatch(n) { if (!matches.length) return; mi = (n + matches.length) % matches.length; cnt.textContent = `${mi + 1} / ${fnum(matches.length)}`; jump(matches[mi]); }
$('#search-form').addEventListener('submit', e => { e.preventDefault(); runSearch(); if (matches.length) goMatch(0); });
$('#search').addEventListener('search', () => { if (!$('#search').value) runSearch(); });
res.addEventListener('click', e => { const r = e.target.closest('.r'); if (r) { goMatch(+r.dataset.n); if (innerWidth <= 820) res.hidden = true; } });
$('#s-next').onclick = () => goMatch(mi + 1);
$('#s-prev').onclick = () => goMatch(mi - 1);

jump(0, false, 0);
})();

// ---------- nav: highlight the section on screen, keep it visible in the phone strip ----------
(() => {
  const links = [...document.querySelectorAll('#navlinks a')], strip = document.getElementById('navlinks'), pill = document.querySelector('nav.top .pill');
  const ids = links.map(a => a.getAttribute('href').slice(1)).concat('chat');
  const secs = ids.map(id => document.getElementById(id)).filter(Boolean);
  let cur = null;
  const set = id => {
    if (id === cur) return; cur = id;
    links.forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + id));
    pill.classList.toggle('on', id === 'chat');
    const a = links.find(a => a.classList.contains('on'));
    if (a && strip.scrollWidth > strip.clientWidth) strip.scrollTo({ left: a.offsetLeft - strip.clientWidth / 2 + a.offsetWidth / 2, behavior: 'smooth' });
  };
  const check = () => { const y = innerHeight * .35; let id = null; for (const s of secs) if (s.getBoundingClientRect().top <= y) id = s.id; set(id); };
  let raf = 0; addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; check(); }); }, { passive: true });
  addEventListener('resize', check); check();
  const nav = document.querySelector('nav.top'); const sh = () => nav.classList.toggle('scrolled', scrollY > 8); addEventListener('scroll', sh, { passive: true }); sh();
})();
