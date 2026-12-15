(() => {
const S = window.STATS, R = window.MSGS, N = R.length;
const NAMES = S.names, COL = ['#7fa8ff', '#ff7eb3'];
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
// media paths in the data are relative to the export folder (one level above /site)
const MEDIA = '../';
const mediaList = x => (Array.isArray(x) ? x : []).map(p => p[0] === '!' ? null : MEDIA + p);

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
$('.bugs').innerHTML = Array.from({ length: 12 }, () => `<span style="left:${Math.random() * 96}%;top:${Math.random() * 92}%;animation-delay:-${Math.random() * 14}s">${Math.random() < .7 ? '🐞' : '❤'}</span>`).join('');
const countUp = (el, to, ms = 1600) => { const t0 = performance.now(); const f = now => { const p = Math.min(1, (now - t0) / ms); el.textContent = fnum(to * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); };
countUp($('#h-total'), N); countUp($('#h-days'), S.spanDays);
$('#h-since').textContent = fdate(T[0], { day: 'numeric', month: 'short', year: 'numeric' });
countUp($('#h-together'), Math.floor((Date.now() / 1000 - ASK_T) / 86400));
countUp($('#h-perday'), N / S.activeDays);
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
  [fnum(sum(S.media.voice)), 'voice notes', `Gayathri sent ${Math.round(100 * S.media.voice[1] / sum(S.media.voice))}% of them`],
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
  ['Voice notes', S.media.voice], ['Reels & memes sent', S.media.reels], ['Photos', S.media.photos],
  ['Emojis', S.emojiTotal], ['😭', ph('😭')], ['Laughs', laughs], ['“love u”', ph('love u')],
  ['“sorry”', ph('sorry')], ['Messages after midnight (12–5am)', S.night], ['Edited messages', S.editedCount, null, 'the perfectionist'],
];
$('#h2h').innerHTML = h2h.map(([l, v, f, note]) => {
  f = f || fnum; const t = v[0] + v[1] || 1;
  return `<div class="vs"><div class="lab">${l}${note ? `<em>${note}</em>` : ''}</div><div class="n">${f(v[0])}</div>
  <div class="bar"><div class="bm" style="width:${100 * v[0] / t}%"></div><div class="bg" style="width:${100 * v[1] / t}%"></div></div><div class="n r">${f(v[1])}</div></div>`;
}).join('');

// ---------- timeline ----------
// media (photos, videos, voice notes) sent within 6 hours of a milestone
const nearMedia = (i, win = 6 * 3600) => {
  const vis = [], voice = []; let more = 0;
  const take = j => { const k = R[j][3], u = mediaList(R[j][4]);
    if (k === 2 || k === 4) u.forEach(x => x && (vis.length < 4 ? vis.push({ i: j, u: x, v: k === 4, s: R[j][1] }) : more++));
    else if (k === 3) u.forEach(x => x && (voice.length < 3 ? voice.push({ i: j, u: x, s: R[j][1] }) : more++)); };
  take(i);
  for (let d = 1; ; d++) { const a = i - d, b = i + d, okA = a >= 0 && T[i] - T[a] < win, okB = b < N && T[b] - T[i] < win;
    if (!okA && !okB) break; if (okB) take(b); if (okA) take(a); }
  vis.sort((x, y) => x.i - y.i); voice.sort((x, y) => x.i - y.i);
  return { vis, voice, more };
};
const TL = S.milestones.map(m => m.slice());
{ // the day with the most voice notes gets its own milestone
  const vd = new Map(); for (let i = 0; i < N; i++) if (R[i][3] === 3) { const k = dkey(T[i]); vd.set(k, (vd.get(k) || 0) + 1); }
  const [day, n] = [...vd.entries()].sort((a, b) => b[1] - a[1])[0];
  TL.push(['🎙️', 'The voice note marathon', dayFirst.get(day) + R.slice(dayFirst.get(day)).findIndex(r => r[3] === 3), `${n} voice notes in a single day — the most ever. Typing was clearly too slow.`]);
  TL.sort((a, b) => a[2] - b[2]);
}
const TLM = [];
$('#timeline').innerHTML = TL.map(([ic, title, i, desc]) => {
  const md = nearMedia(i); let media = '';
  if (md.vis.length || md.voice.length) {
    const set = TLM.push(md.vis) - 1;
    media = `<div class="tlm">${md.vis.length ? `<div class="th">${md.vis.map((g, n) => `<button class="tt" data-set="${set}" data-n="${n}" title="${NAMES[g.s]} · ${ftime(T[g.i])}" style="--c:${COL[g.s]}">${g.v ? `<video src="${g.u}#t=0.1" preload="metadata" muted playsinline></video><span class="play">▶</span>` : `<img src="${g.u}" loading="lazy" alt="">`}</button>`).join('')}</div>` : ''}
      ${md.voice.map(v => `<div class="tv"><span style="color:${COL[v.s]}">🎙️ ${NAMES[v.s]} · ${ftime(T[v.i])}</span><audio controls preload="none" src="${v.u}"></audio></div>`).join('')}
      ${md.more ? `<span class="more">+${md.more} more around this moment — read it →</span>` : ''}</div>`;
  }
  return `<div class="ms ${/Official|love u”|confession/.test(title) ? 'big' : ''}" data-i="${i}"><div class="ic">${ic}</div><span class="go">read it →</span>
   <span class="d">${fdate(T[i])} · ${ftime(T[i])}</span><b>${title}</b><p>${esc(desc)}</p>${media}</div>`; }).join('');
$('#timeline').addEventListener('click', e => {
  const tt = e.target.closest('.tt'); if (tt) { lbOpen(TLM[+tt.dataset.set], +tt.dataset.n); return; }
  if (e.target.closest('audio, .tv')) return;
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
  for (let v = 0; v <= max; v += 1000) g += `<line x1="${P.l}" x2="${W - P.r}" y1="${y(v)}" y2="${y(v)}" stroke="#2a203b"/><text x="${P.l - 6}" y="${y(v) + 4}" text-anchor="end">${v / 1000}k</text>`;
  D.forEach((d, i) => { if (d[0].endsWith('-01')) g += `<text x="${x(i)}" y="${H - 6}" text-anchor="middle">${fdate(iso2t(d[0]), { month: 'short' })}</text>`; });
  const mark = (iso, label) => { const i = D.findIndex(d => d[0] === iso); return `<line x1="${x(i)}" x2="${x(i)}" y1="${P.t - 8}" y2="${H - P.b}" stroke="#ffd27a" stroke-dasharray="3 3"/><text x="${x(i) + 4}" y="${P.t - 10}" style="fill:#ffd27a">${label}</text>`; };
  g += area(() => 0, d => d[1], COL[0]) + area(d => d[1], d => d[1] + d[2], COL[1]);
  g += mark('2026-06-18', '💌 confession') + mark('2026-09-04', '💍 official');
  g += `<line id="dl-cur" y1="${P.t}" y2="${H - P.b}" stroke="#fff" opacity="0"/><rect x="${P.l}" y="0" width="${W - P.l - P.r}" height="${H}" fill="transparent" id="dl-hit" style="cursor:pointer"/>`;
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
  const stars = { '2026-06-18': '💌 confession', '2026-09-04': '💍 official', '2026-09-12': '❤️ first love u', [dkey(T[0])]: '👋 first message' };
  $('#calendar').innerHTML = Object.entries(months).map(([m, days]) => {
    const first = new Date(days[0][0] + 'T12:00:00'); const off = (first.getDay() + 6) % 7 + (first.getDate() - 1);
    const pre = Array.from({ length: (new Date(m + '-01T12:00:00').getDay() + 6) % 7 + (+days[0][0].slice(8) - 1) }, () => '<div class="c off"></div>').join('');
    return `<div><div class="month">${fdate(iso2t(m + '-15'), { month: 'long' })}</div><div class="cells">${pre}${days.map(d => {
      const v = d[1] + d[2], a = v ? .15 + .85 * Math.sqrt(v / max) : 0;
      return `<div class="c ${stars[d[0]] ? 'star' : ''}" data-d="${d[0]}" data-v="${v}" style="background:${v ? `rgba(255,126,179,${a})` : '#241a33'}"></div>`; }).join('')}</div></div>`;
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
    row.forEach((v, h) => g += `<rect x="${L + h * cw}" y="${Tp + d * ch}" width="${cw - 2}" height="${ch - 2}" rx="4" fill="rgba(255,126,179,${.06 + .94 * v / max})" data-v="${v}" data-l="${days[d]} ${h}:00"/>`); });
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
  ['🗣️', `${mono[0]} messages in a row`, `${NAMES[mono[2]]} once sent ${mono[0]} messages without a single reply, on ${fdate(T[mono[1]])}.`, mono[1]],
  ['🤐', `${Math.round(sil[0] / 24 * 10) / 10} days of silence`, `The longest gap in the whole chat: ${sil[0]} hours, ending ${fdate(T[sil[1]])}. Everything else? Non-stop.`, sil[1]],
  ['🔥', `${S.streak}-day streak`, `${S.streak} days in a row without missing a single day of talking.`],
  ['🐞', `${rxBug[0] + rxBug[1]} ladybug reactions`, `The ladybug is clearly a thing. Gayathri: ${rxBug[1]}, Manu: ${rxBug[0]}.`],
  ['✏️', `${fnum(S.editedCount[0])} edits vs ${S.editedCount[1]}`, `Manu edits his messages. Gayathri sends them as-is and lives with it.`],
  ['⚡', `${S.replyMedian[0]}s vs ${S.replyMedian[1]}s`, `Median reply time. ${Math.round(S.replyFast[0])}% of Manu’s replies land within 10 seconds.`],
  ['🎬', `${fnum(sum(S.media.reels))} reels`, `Top meme sources: ${S.memeAccounts.slice(0, 4).map(a => '@' + a[0]).join(', ')}.`],
  ['🎙️', `${S.media.voice[1]} vs ${S.media.voice[0]} voice notes`, `Gayathri would rather say it out loud.`],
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
  do { memI = Math.floor(Math.random() * N); } while (R[memI][3] !== 0 || R[memI][2].length < 18);
  let a = memI; while (a > 0 && memI - a < 3) a--;
  let html = `<p class="note" style="margin:0 0 8px">${fdate(T[memI])} · ${ftime(T[memI])}</p>`;
  for (let i = a; i < Math.min(N, memI + 4); i++) if (R[i][3] === 0) html += `<div class="m ${R[i][1] === 0 ? 'me' : ''}"><div class="bub" ${i === memI ? 'style="outline:2px solid #ffd27a"' : ''}>${esc(R[i][2])}</div></div>`;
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

// ================= GALLERY =================
const GAL = [];
for (let i = 0; i < N; i++) { const k = R[i][3]; if (k === 2 || k === 4 || k === 6) mediaList(R[i][4]).forEach(u => u && GAL.push({ i, u, v: k === 4, s: R[i][1] })); }
GAL.reverse(); // newest first
let galF = 'all', galN = 0, galList = [];
const galRender = (reset) => {
  if (reset) { galN = 0; $('#gal').innerHTML = ''; galList = GAL.filter(g => galF === 'all' || (galF === 'v' ? g.v : String(g.s) === galF)); }
  const add = galList.slice(galN, galN + 40); galN += add.length;
  $('#gal').insertAdjacentHTML('beforeend', add.map((g, j) => `<button class="gi ${g.v ? 'vid' : ''}" data-n="${galN - add.length + j}" style="--c:${COL[g.s]}">${g.v ? `<video src="${g.u}#t=0.1" preload="metadata" muted playsinline></video><span class="play">▶</span>` : `<img src="${g.u}" loading="lazy" alt="">`}<span class="d">${fdate(T[g.i], { day: 'numeric', month: 'short' })}</span></button>`).join(''));
  $('#gal-more').hidden = galN >= galList.length;
};
galRender(true);
$('#gal-more').onclick = () => galRender(false);
$('#gal-filter').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; galF = b.dataset.f; $('#gal-filter').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); galRender(true); });
// lightbox
const lb = $('#lb'); let lbN = 0, lbSet = [];
const lbShow = n => { lbN = (n + lbSet.length) % lbSet.length; const g = lbSet[lbN];
  lb.querySelector('.in').innerHTML = g.v ? `<video src="${g.u}" controls autoplay playsinline></video>` : `<img src="${g.u}" alt="">`;
  lb.querySelector('.cap').innerHTML = `<b style="color:${COL[g.s]}">${NAMES[g.s]}</b> · ${fdate(T[g.i])} · ${ftime(T[g.i])} · ${lbN + 1} / ${lbSet.length} <a data-i="${g.i}">see it in the chat →</a>`; };
const lbOpen = (set, n) => { lbSet = set; lb.hidden = false; document.body.style.overflow = 'hidden'; lbShow(n); };
const lbClose = () => { lb.hidden = true; lb.querySelector('.in').innerHTML = ''; document.body.style.overflow = ''; };
$('#gal').addEventListener('click', e => { const b = e.target.closest('.gi'); if (b) lbOpen(galList, +b.dataset.n); });
lb.addEventListener('click', e => {
  if (e.target.closest('.x') || e.target === lb) return lbClose();
  if (e.target.closest('.prev')) return lbShow(lbN - 1);
  if (e.target.closest('.next')) return lbShow(lbN + 1);
  const a = e.target.closest('a[data-i]'); if (a) { lbClose(); openChat(+a.dataset.i); }
});
addEventListener('keydown', e => { if (lb.hidden) return; if (e.key === 'Escape') lbClose(); if (e.key === 'ArrowLeft') lbShow(lbN - 1); if (e.key === 'ArrowRight') lbShow(lbN + 1); });
// photos inside the chat open in the lightbox too
document.addEventListener('click', e => { const im = e.target.closest('img[data-lb]'); if (!im) return; const i = +im.dataset.lb;
  const set = GAL.filter(g => !g.v); const n = set.findIndex(g => g.i === i && im.src.endsWith(g.u.slice(2))); lbOpen(set, Math.max(0, n)); });

// voice-note jukebox
const VOICE = []; for (let i = 0; i < N; i++) if (R[i][3] === 3) { const u = mediaList(R[i][4])[0]; if (u) VOICE.push(i); }
let jukeI = -1;
const ctx = (i, before = 2, after = 2) => { let h = ''; let a = i, c = 0; while (a > 0 && c < before) { a--; if (R[a][3] === 0) c++; }
  let b = i, d = 0; while (b < N - 1 && d < after) { b++; if (R[b][3] === 0) d++; }
  for (let j = a; j <= b; j++) if (R[j][3] === 0 || j === i) h += j === i ? `<div class="m ${R[j][1] === 0 ? 'me' : ''}"><div class="bub hl">🎙️ this voice note</div></div>` : `<div class="m ${R[j][1] === 0 ? 'me' : ''}"><div class="bub">${esc(R[j][2])}</div></div>`;
  return h; };
const juke = who => { const pool = who == null ? VOICE : VOICE.filter(i => R[i][1] === who); jukeI = pool[Math.floor(Math.random() * pool.length)];
  const s = R[jukeI][1], u = mediaList(R[jukeI][4])[0];
  $('#juke').innerHTML = `<div class="jk"><div class="av" style="background:${COL[s]}">${NAMES[s][0]}</div><div><b>${NAMES[s]}</b><small>${fdate(T[jukeI])} · ${ftime(T[jukeI])}</small></div></div>
    <audio controls autoplay src="${u}"></audio><div class="ctx">${ctx(jukeI)}</div>`; };
$('#juke').innerHTML = `<p class="note" style="margin:0">${fnum(VOICE.length)} voice notes saved. ${fnum(S.media.voice[1])} from Gayathri, ${fnum(S.media.voice[0])} from Manu. Press play and get a random one with what was said around it.</p>`;
$('#juke-btn').onclick = () => juke(); $('#juke-g').onclick = () => juke(1); $('#juke-m').onclick = () => juke(0);
$('#juke-open').onclick = () => { if (jukeI >= 0) openChat(jukeI); };

// ================= PLAY =================
// who said it?
const QPOOL = []; for (let i = 0; i < N; i++) { const t = R[i][2]; if (R[i][3] === 0 && t.length >= 22 && t.length <= 170 && t.split(/\s+/).length >= 5 && !/manu|gayathri|gayu/i.test(t)) QPOOL.push(i); }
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
const CHIPS = ['love u', 'miss u', 'mofo', 'pookie', 'appi', 'gay', 'sorry', 'sleep', '😭', '🐞', 'dummah', 'aight', 'cute', 'gf', 'bf'];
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
    for (let i = a; i < N && dkey(T[i]) === d[0]; i++) if (R[i][3] === 0 && R[i][2].length > bl && R[i][2].length < 240 && !/\\\[/.test(R[i][2])) { best = i; bl = R[i][2].length; }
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
    A('🎬', 'Meme Supplier', S.media.reels, null, false, 'reels'), A('🎙️', 'Voice of the Relationship', S.media.voice, null, false, 'voice notes'),
    A('😭', 'Most Dramatic', ph('😭'), null, false, 'crying emojis'), A('🔊', 'CAPS LOCK CHAMPION', S.capsPct, v => v + '%'),
    A('🙇', 'Professional Apologiser', af('sorry'), null, false, 'sorries'), A('❓', 'Most Curious', S.questions, null, false, 'question marks'),
    A('📝', 'The Essayist', S.avgLen, v => v.toFixed(1), false, 'words / message'), A('✏️', 'The Perfectionist', S.editedCount, null, false, 'edits'),
    A('🌙', 'Gets the Last Word', S.firstLast[1], null, false, 'nights'), A('😍', 'Biggest Flirt', af('cute / pretty'), null, false, 'cute / pretty'),
    A('🥺', 'Misses the Most', af('miss u'), null, false, '“miss u”s'), A('❤️', 'Says “love u” More', af('love u')),
  ].join(''); }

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
  } else if (k === 2) { cls += ' pic'; body = mediaList(x).map(u => u ? `<img src="${u}" loading="lazy" alt="photo" data-lb="${i}">` : '📷 Photo (missing)').join(''); }
  else if (k === 3) { cls += ' voice'; body = mediaList(x).map(u => u ? `<span class="vl">🎙️</span><audio controls preload="none" src="${u}"></audio>` : '🎙️ Voice note (missing)').join(''); }
  else if (k === 4) { cls += ' pic'; body = mediaList(x).map(u => u ? `<video controls preload="metadata" playsinline src="${u}#t=0.1"></video>` : '🎬 Video (missing)').join(''); }
  else if (k === 6) { cls += ' pic'; body = mediaList(x).map(u => u ? `<img src="${u}" loading="lazy" alt="gif">` : 'GIF').join('') + (text ? `<span class="cap">${hilite(text)}</span>` : ''); }
  else if (k === 7) { cls += ' media'; body = '📎 Attachment'; }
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
