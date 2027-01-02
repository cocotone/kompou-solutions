// 図の部品。色と形は Kompou の公式サイト（kompou-site の cocotone.css）に合わせる：
// 角丸なし、細い罫線、白い円に線画のアイコン、ブルーの階調。
// HTML に埋め込んでもページに影響しないよう、<style> は使わず属性で書く。

export const C = {
  blue: '#1a47b8', deep: '#14398f', mid: '#3361d8', soft: '#5f84e6', pale: '#c9d6f7', wash: '#e8eefd',
  band: '#f3f5fb', text: '#1b1b1b', sub: '#3a4253', faint: '#5a6375', line: '#d5dcec', edge: '#c9d2e6',
  onDeep: '#d9e2fa', no: '#a8433f', noWash: '#f6e6e5',
};
const SANS = "'Noto Sans JP','Hiragino Sans','Hiragino Kaku Gothic ProN','Yu Gothic',Meiryo,sans-serif";
const MONO = "'Cascadia Mono',Consolas,'SFMono-Regular',Menlo,monospace";
const TECH = "Orbitron,Eurostile,Arial,sans-serif";
const W = 1000, M = 28;

export const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// ---------- 文字 ----------
const charW = (ch, font) => {
  if (ch.codePointAt(0) > 0x2000) return 1.03;
  if (font === 'mono') return 0.61;
  if (/[A-Z0-9%@mwMW#]/.test(ch)) return 0.7;
  return /[ .,:;'|!ijl()]/.test(ch) ? 0.36 : 0.59;
};
export const textW = (s, size, font) => [...s].reduce((a, c) => a + charW(c, font), 0) * size;

const seg = new Intl.Segmenter('ja', { granularity: 'word' });
const NO_START = /^[、。，．・）」』】！？：；ー〜…%/\\.,:;)\]}]/, NO_END = /[（「『【([{]$/;
function tokens(s) {
  const out = [];
  for (const { segment } of seg.segment(s)) {
    const prev = out[out.length - 1];
    // 行頭・行末に置けない文字と、英数字の続き（cargo-xwin、1.0.0 など）は前の語につなぐ
    if (prev !== undefined && segment !== ' ' && prev !== ' ' &&
      (NO_START.test(segment) || NO_END.test(prev) || (/[\x21-\x7e]$/.test(prev) && /^[\x21-\x7e]/.test(segment) && !/[\\/]$/.test(prev))))
      out[out.length - 1] += segment;
    // 助詞や活用語尾を行頭に残さない
    else if (prev !== undefined && /^[ぁ-ん]{1,3}$/.test(segment) && prev !== ' ') out[out.length - 1] += segment;
    // 「具体的」「Windows 版」「プラグイン」などを途中で切らない
    else if (prev !== undefined && prev !== ' ' && (/^[的化]/.test(segment) || (/[ァ-ヶー]$/.test(prev) && /^[ァ-ヶー]{1,2}$/.test(segment)))) out[out.length - 1] += segment;
    else if (prev === ' ' && out.length > 1 && /^[用版分台社個]/.test(segment)) { out.pop(); out[out.length - 1] += ' ' + segment; }
    else out.push(segment);
  }
  return out;
}
function fit(s, width, size, font) {
  const lines = [''];
  // パスは、区切り文字の後ろで改行する
  for (const t of font === 'mono' ? s.split(/(?<=[\\/])(?=[^ ])/) : tokens(s)) {
    const cur = lines[lines.length - 1];
    if (cur === '' || textW(cur + t, size, font) <= width) lines[lines.length - 1] = cur + t;
    else lines.push(t.trimStart());
  }
  return lines.map((l) => l.trim()).filter(Boolean);
}
// 行数を変えない範囲で幅を詰め、最後の行だけ短くなるのを防ぐ
export function wrap(s, width, size, font) {
  return String(s).split('\n').flatMap((p) => {
    const base = fit(p, width, size, font);
    let best = base;
    for (let w = width - size; w > width * 0.5; w -= size / 2) {
      const l = fit(p, w, size, font);
      if (l.length > base.length) break;
      best = l;
    }
    return best;
  });
}
// 複数行の文字。y は 1 行目の上端。高さ h も返す
export function text(x, y, s, { w = 9999, size = 13, weight = 500, fill = C.sub, anchor = 'start', font = 'sans', lh = 1.55, spacing } = {}) {
  if (!s) return { svg: '', h: 0 };
  const lines = wrap(s, w, size, font), step = size * lh;
  const fam = { sans: SANS, mono: MONO, tech: TECH }[font];
  const attr = `font-family="${fam}" font-size="${size}" font-weight="${weight}" fill="${fill}"` +
    (anchor === 'start' ? '' : ` text-anchor="${anchor}"`) + (spacing ? ` letter-spacing="${spacing}"` : '');
  const check = process.env.CHECK && w < 9999 ? ` data-max="${w}"` : '';
  return {
    h: lines.length * step,
    svg: lines.map((l, i) => `<text x="${r(x)}" y="${r(y + i * step + size * 1.08)}" ${attr}${check}>${esc(l)}</text>`).join('\n'),
  };
}
const r = (n) => Math.round(n * 10) / 10;

// ---------- 形 ----------
export const rect = (x, y, w, h, fill, stroke, sw = 1) =>
  `<rect x="${r(x)}" y="${r(y)}" width="${r(w)}" height="${r(h)}" fill="${fill}"${stroke ? ` stroke="${stroke}" stroke-width="${sw}"` : ''}/>`;
export const path = (d, stroke = C.soft, sw = 1.5, extra = '') => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${sw}" ${extra}/>`;
// 矢印。最後の点に三角を付ける（marker の id がページ内で重ならないよう、直接描く）
export function arrow(pts, color = C.mid) {
  const [x1, y1] = pts[pts.length - 2], [x2, y2] = pts[pts.length - 1];
  const a = Math.atan2(y2 - y1, x2 - x1), s = 8, q = 0.45;
  const p = (t) => `${r(x2 - s * Math.cos(a + t))},${r(y2 - s * Math.sin(a + t))}`;
  const end = [x2 - 6 * Math.cos(a), y2 - 6 * Math.sin(a)];
  return path('M' + [...pts.slice(0, -1), end].map((v) => v.map(r).join(' ')).join(' L'), color, 1.6) +
    `<polygon points="${r(x2)},${r(y2)} ${p(q)} ${p(-q)}" fill="${color}"/>`;
}

// 48×48 の線画
const I = {
  person: '<circle cx="24" cy="16" r="7"/><path d="M10 40c0-9 6-14 14-14s14 5 14 14"/>',
  team: '<circle cx="18" cy="17" r="6"/><path d="M7 38c0-8 5-12 11-12s11 4 11 12"/><path d="M30 12a6 6 0 0 1 0 11M33 27c5 1 8 5 8 11"/>',
  code: '<path d="M17 15 8 24l9 9M31 15l9 9-9 9M27 11l-6 26"/>',
  laptop: '<rect x="10" y="11" width="28" height="19"/><path d="M5 36h38"/>',
  win: '<rect x="8" y="9" width="32" height="22"/><path d="M24 9v22M8 20h32M17 39h14M24 31v8"/>',
  ci: '<rect x="8" y="9" width="32" height="12"/><rect x="8" y="27" width="32" height="12"/><path d="M14 15h.01M14 33h.01M20 15h13M20 33h13"/>',
  box: '<path d="M8 16 24 8l16 8v17L24 41 8 33z"/><path d="M8 16l16 8 16-8M24 24v17"/>',
  gear: '<circle cx="24" cy="24" r="6"/><path d="M24 8v7M24 33v7M8 24h7M33 24h7M13 13l5 5M30 30l5 5M35 13l-5 5M18 30l-5 5"/>',
  key: '<circle cx="16" cy="24" r="7"/><path d="M23 24h18M35 24v7M41 24v5"/>',
  shield: '<path d="M24 7l14 5v11c0 9-6 15-14 18-8-3-14-9-14-18V12z"/><path d="M17 24l5 5 9-10"/>',
  file: '<path d="M13 7h15l8 8v26H13z"/><path d="M28 7v8h8M19 24h11M19 31h11"/>',
  cloud: '<path d="M15 35a8 8 0 0 1 0-16 11 11 0 0 1 21 3 7 7 0 0 1-1 13z"/>',
  look: '<circle cx="21" cy="21" r="11"/><path d="M29 29l11 11"/>',
  coin: '<circle cx="24" cy="24" r="15"/><path d="M18 16l6 8 6-8M24 24v10M18 26h12M18 30h12"/>',
  ai: '<rect x="9" y="14" width="30" height="22"/><path d="M24 7v7M18 23h.01M30 23h.01M18 30h12M5 22v6M43 22v6"/>',
  music: '<path d="M18 36V12l20-4v24"/><circle cx="13" cy="36" r="5"/><circle cx="33" cy="32" r="5"/>',
  globe: '<circle cx="24" cy="24" r="15"/><path d="M9 24h30M24 9c9 9 9 21 0 30M24 9c-9 9-9 21 0 30"/>',
  clock: '<circle cx="24" cy="24" r="15"/><path d="M24 14v10l7 5"/>',
  chat: '<path d="M8 10h32v22H22l-8 7v-7H8z"/><path d="M15 18h18M15 24h11"/>',
  font: '<path d="M11 38 23 10h2l12 28M15 29h18"/>',
  stop: '<circle cx="24" cy="24" r="15"/><path d="M14 14l20 20"/>',
  window: '<rect x="7" y="10" width="34" height="28"/><path d="M7 18h34M12 14h.01M17 14h.01"/>',
};
export const ICONS = Object.keys(I);
// 白い円に線画のアイコン
export function icon(name, cx, cy, d = 46, { color = C.blue, bg = '#ffffff', ring = C.pale } = {}) {
  if (!I[name]) throw new Error('アイコンがない：' + name);
  const s = d * 0.58;
  return `<circle cx="${r(cx)}" cy="${r(cy)}" r="${d / 2}" fill="${bg}" stroke="${ring}"/>` +
    `<svg x="${r(cx - s / 2)}" y="${r(cy - s / 2)}" width="${r(s)}" height="${r(s)}" viewBox="0 0 48 48"><g fill="none" stroke="${color}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${I[name]}</g></svg>`;
}
const tick = (x, y, color = C.blue) => path(`M${r(x)} ${r(y)} l4 4.5 l7.5 -9`, color, 2);
const cross = (x, y, color = C.no) => path(`M${r(x)} ${r(y - 4)} l9 9 M${r(x + 9)} ${r(y - 4)} l-9 9`, color, 2);

function doc(title, desc, h, body, w = W) {
  h = Math.ceil(h);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${esc(title)}">
<title>${esc(title)}</title>
<desc>${esc(desc)}</desc>
<rect width="${w}" height="${h}" fill="#ffffff"/>
${[body].flat(9).filter(Boolean).join('\n')}
</svg>
`;
}
// 見出し：青い文字と、右へ伸びる細い線（サイトの .num と同じ形）
function head(title) {
  const t = text(M, 22, title, { size: 18, weight: 700, fill: C.blue, spacing: '.04em' });
  const x = M + textW(title, 18) * 1.07 + 18;
  return [t.svg, x < W - M ? path(`M${r(x)} 37 H${W - M}`, C.soft, 1) : ''];
}
const TOP = 66;

// ---------- 図の型 ----------
// 関係図：組織ごとの列。組織名から、組織図のように役割をつなぐ
export function who(title, { cols, edges }) {
  const n = cols.length, gap = n === 2 ? 104 : 84, cw = (W - 2 * M - gap * (n - 1)) / n;
  const out = [head(title)]; let bottom = 0; const mids = [];
  cols.forEach((c, i) => {
    const x = M + i * (cw + gap); let y = TOP;
    out.push(rect(x, y, cw, 46, C.deep), text(x + cw / 2, y + 12, c.org, { w: cw - 16, size: 15, weight: 700, fill: '#ffffff', anchor: 'middle' }).svg);
    y += 46; const trunkTop = y; let last = y; y += 18;
    c.roles.forEach(([ic, name, does, gain, hi], k) => {
      const cx = x + 30, w = cw - 30, tx = cx + 70, tw = w - 70 - 12;
      const a = text(tx, y + 14, name, { w: tw, size: 15, weight: 700, fill: C.deep });
      const b = text(tx, y + 14 + a.h + 2, does, { w: tw, size: 12.5 });
      const gy = y + 14 + a.h + b.h + 12;
      const g = text(tx + 20, gy, gain, { w: tw - 20, size: 13, weight: 700, fill: hi ? C.deep : C.text });
      const h = gy + g.h + 12 - y;
      out.push(rect(cx, y, w, h, hi ? C.wash : '#ffffff', hi ? C.soft : C.edge));
      if (hi) out.push(rect(cx, y, 4, h, C.blue));
      out.push(icon(ic, cx + 38, y + 38), a.svg, b.svg, path(`M${r(tx)} ${r(gy - 5)} H${r(cx + w - 12)}`, C.line, 1), tick(tx, gy + 9), g.svg);
      last = y + 38; out.push(path(`M${r(x + 12)} ${r(last)} H${r(cx)}`, C.soft));
      if (k === 0) mids[i] = last;
      y += h + 16;
    });
    out.push(path(`M${r(x + 12)} ${trunkTop} V${r(last)}`, C.soft));
    bottom = Math.max(bottom, y);
  });
  edges.forEach((e, i) => {
    const x1 = M + (i + 1) * cw + i * gap + 8, x2 = x1 + gap - 16, y = TOP + 23;
    const t = text((x1 + x2) / 2, 0, e, { w: gap - 8, size: 12.5, weight: 700, fill: C.blue, anchor: 'middle' });
    const u = text((x1 + x2) / 2, y + 12, e, { w: gap - 8, size: 12.5, weight: 700, fill: C.blue, anchor: 'middle' });
    out.push(arrow([[x1, y], [x2, y]]), u.svg); void t;
  });
  out.push(tick(M, bottom + 12), text(M + 20, bottom + 2, '得られること', { size: 12 }).svg,
    rect(M + 118, bottom + 4, 16, 14, C.wash, C.soft), text(M + 142, bottom + 2, '特に恩恵が大きい人', { size: 12 }).svg);
  return doc(title, cols.map((c) => `${c.org}：${c.roles.map((q) => `${q[1]}は「${q[3]}」`).join('、')}`).join('。'), bottom + 34, out);
}

// 比較：これまでの流れと、Kompou を使った流れ
export function compare(title, { before, after, labels = ['これまで', 'Kompou を使うと'] }) {
  const out = [head(title)]; let y = TOP;
  const lane = (data, label, dark) => {
    const lw = 138, x0 = M + lw, n = data.steps.length, gap = 30, sw = (W - M - 16 - x0 - gap * (n - 1)) / n;
    const parts = []; let h = 0;
    data.steps.forEach(([ic, t, note, bad], i) => {
      const x = x0 + i * (sw + gap), cx = x + sw / 2, col = bad ? C.no : dark ? '#ffffff' : C.deep;
      const a = text(cx, y + 80, t, { w: sw + 10, size: 14, weight: 700, fill: col, anchor: 'middle' });
      const b = text(cx, y + 82 + a.h, note, { w: sw + 10, size: 12, fill: bad ? C.no : dark ? C.onDeep : C.sub, anchor: 'middle' });
      parts.push(icon(ic, cx, y + 46, 52, bad ? { color: C.no, bg: C.noWash, ring: '#e0b9b7' } : {}), a.svg, b.svg);
      if (i) parts.push(arrow([[x - gap - sw / 2 + 36, y + 46], [cx - 36, y + 46]], dark ? '#9db5f2' : C.soft));
      h = Math.max(h, 82 + a.h + b.h);
    });
    h += 14;
    const res = text(x0 + 26, y + h + 10, data.result, { w: W - M - x0 - 50, size: 13.5, weight: 700, fill: dark ? '#ffffff' : C.no });
    const H = h + res.h + 24;
    const ln = text(M + lw / 2, y + H / 2 - (label.length > 6 ? 22 : 12), label, { w: lw - 24, size: 15, weight: 700, fill: dark ? '#ffffff' : C.sub, anchor: 'middle' });
    out.push(rect(M, y, W - 2 * M, H, dark ? C.deep : C.band, dark ? '' : C.line), dark ? '' : '', ln.svg, parts,
      path(`M${x0} ${r(y + h)} H${W - M - 16}`, dark ? '#4a66ad' : C.line, 1), dark ? tick(x0, y + h + 21, '#9db5f2') : cross(x0, y + h + 20), res.svg);
    y += H;
  };
  lane(before, labels[0], false); y += 18; lane(after, labels[1], true);
  return doc(title, `${labels[0]}：${before.steps.map((s) => s[1]).join(' → ')}。${before.result} ${labels[1]}：${after.steps.map((s) => s[1]).join(' → ')}。${after.result}`, y + 20, out);
}

// 作業の流れ：担当ごとの段に、左から順に工程を置く
export function swim(title, { lanes, steps }) {
  const lw = 122, gap = 22, n = steps.length, x0 = M + lw + 6, sw = (W - M - 10 - x0 - gap * (n - 1)) / n;
  const out = [head(title)], cells = [], hs = lanes.map(() => 84);
  const cell = ([lane, t, note], i, y) => {
    const a = text(0, 0, t, { w: sw - 17, size: 13 }), b = text(0, 0, note, { w: sw - 17, size: 11.5 });
    return { h: 34 + a.h + b.h + 12, draw: (x, top) => [
      rect(x, top, sw, 34 + a.h + b.h + 12, '#ffffff', C.edge), rect(x, top, sw, 3, C.blue),
      text(x + 10, top + 11, String(i + 1).padStart(2, '0'), { size: 12, weight: 600, fill: C.blue, font: 'tech', spacing: '.1em' }).svg,
      text(x + 10, top + 32, t, { w: sw - 17, size: 13, weight: 700, fill: C.deep }).svg,
      text(x + 10, top + 34 + a.h, note, { w: sw - 17, size: 11.5 }).svg] };
  };
  steps.forEach((s, i) => { const c = cell(s, i); cells.push(c); hs[s[0]] = Math.max(hs[s[0]], c.h + 28); });
  const ys = []; let y = TOP;
  const names = lanes.map(([, name]) => wrap(name, lw - 12, 13).length);
  lanes.forEach((_, i) => { hs[i] = Math.max(hs[i], 64 + names[i] * 20 + 12); });
  lanes.forEach(([ic, name], i) => {
    ys.push(y);
    out.push(rect(M, y, W - 2 * M, hs[i], i % 2 ? '#ffffff' : C.band, C.line), icon(ic, M + lw / 2, y + hs[i] / 2 - 4 - names[i] * 10, 44),
      text(M + lw / 2, y + hs[i] / 2 + 23 - names[i] * 10, name, { w: lw - 12, size: 13, weight: 700, fill: C.deep, anchor: 'middle' }).svg);
    y += hs[i];
  });
  const X = (i) => x0 + i * (sw + gap), Y = (i) => ys[steps[i][0]] + hs[steps[i][0]] / 2;
  steps.forEach((s, i) => {
    if (i) { const a = X(i) - gap, m = X(i) - gap / 2 - 2; out.push(Y(i) === Y(i - 1) ? arrow([[a, Y(i)], [X(i), Y(i)]]) : arrow([[a, Y(i - 1)], [m, Y(i - 1)], [m, Y(i)], [X(i), Y(i)]])); }
  });
  steps.forEach((s, i) => out.push(cells[i].draw(X(i), Y(i) - cells[i].h / 2)));
  return doc(title, steps.map((s, i) => `${i + 1}. ${lanes[s[0]][1]}：${s[1]}${s[2] ? `（${s[2]}）` : ''}`).join(' '), y + 20, out);
}

// build.sh の中身：入力 → 工程 → 成果物 → 検査
export function pipe(title, { inputs, steps, outputs, checks }) {
  const out = [head(title)], g = 46, w = [246, 330, W - 2 * M - 246 - 330 - 2 * g], x = [M, M + 246 + g, M + 246 + 330 + 2 * g];
  ['入力', 'build.sh が行うこと', '出来上がるもの'].forEach((t, i) => out.push(text(x[i], TOP - 6, t, { size: 13, weight: 700, fill: C.blue }).svg));
  const top = TOP + 24; const ends = [top, top, top];
  inputs.forEach(([f, note]) => {
    const a = text(x[0] + 14, ends[0] + 10, f, { w: w[0] - 26, size: 12.5, weight: 600, fill: C.deep, font: 'mono' }), b = text(x[0] + 14, ends[0] + 10 + a.h, note, { w: w[0] - 26, size: 12 });
    const h = a.h + b.h + 20; out.push(rect(x[0], ends[0], w[0], h, C.band, C.line), a.svg, b.svg); ends[0] += h + 10;
  });
  steps.forEach(([t, tool], i) => {
    const a = text(x[1] + 58, ends[1] + 12, t, { w: w[1] - 72, size: 13.5, weight: 700, fill: '#ffffff' }), b = text(x[1] + 58, ends[1] + 12 + a.h, tool, { w: w[1] - 72, size: 12, fill: C.onDeep, font: /^[\x20-\x7e]+$/.test(tool) ? 'mono' : 'sans' });
    const h = a.h + b.h + 24;
    if (i) out.push(arrow([[x[1] + 28, ends[1] - 14], [x[1] + 28, ends[1]]]));
    out.push(rect(x[1], ends[1], w[1], h, C.deep), text(x[1] + 28, ends[1] + h / 2 - 11, String(i + 1).padStart(2, '0'), { size: 15, weight: 600, fill: '#9db5f2', anchor: 'middle', font: 'tech' }).svg, a.svg, b.svg);
    ends[1] += h + 14;
  });
  outputs.forEach(([f, note]) => {
    const a = text(x[2] + 14, ends[2] + 10, f, { w: w[2] - 26, size: 12.5, weight: 600, fill: C.deep, font: 'mono' }), b = text(x[2] + 14, ends[2] + 10 + a.h, note, { w: w[2] - 26, size: 12 });
    const h = a.h + b.h + 20; out.push(rect(x[2], ends[2], w[2], h, C.wash, C.soft), rect(x[2], ends[2], 4, h, C.blue), a.svg, b.svg); ends[2] += h + 10;
  });
  const my = top + 34, last = ends[1] - 42, oy = Math.min(last, ends[2] - 38), mx = x[1] + w[1] + g / 2;
  out.push(arrow([[x[0] + w[0] + 6, my], [x[1] - 6, my]]), arrow(oy === last ? [[x[1] + w[1], oy], [x[2] - 4, oy]] : [[x[1] + w[1], last], [mx, last], [mx, oy], [x[2] - 4, oy]]));
  let y = Math.max(...ends) + 8; const y0 = y;
  const body = []; y += 14;
  checks.forEach((c) => { const t = text(M + 210, y, c, { w: W - 2 * M - 230, size: 13, fill: C.text }); body.push(tick(M + 186, y + 11), t.svg); y += t.h + 5; });
  y += 10; out.push(rect(M, y0, W - 2 * M, y - y0, '#ffffff', C.soft), icon('look', M + 36, y0 + (y - y0) / 2, 40), text(M + 66, (y0 + y) / 2 - 20, '自動で\n確かめること', { size: 13, weight: 700, fill: C.blue }).svg, body);
  return doc(title, `入力：${inputs.map((i) => i[0]).join('、')}。工程：${steps.map((s) => s[0]).join(' → ')}。成果物：${outputs.map((o) => o[0]).join('、')}。検査：${checks.join('、')}`, y + 20, out);
}

// つながり：節点と、説明つきの矢印。branches があれば最後で二手に分かれる
export function chain(title, { nodes, edges, branches, note }) {
  const out = [head(title)], n = nodes.length + (branches ? 1 : 0), gap = 92, w = (W - 2 * M - gap * (n - 1)) / n;
  const box = ([ic, t, d, kind], x, y, h) => {
    const dark = kind === 'hi', bad = kind === 'no';
    const a = text(x + w / 2, y + 74, t, { w: w - 20, size: 14.5, weight: 700, fill: dark ? '#ffffff' : bad ? C.no : C.deep, anchor: 'middle' });
    const b = text(x + w / 2, y + 77 + a.h, d, { w: w - 20, size: 12.5, fill: dark ? C.onDeep : C.sub, anchor: 'middle' });
    const H = h || 77 + a.h + b.h + 16;
    return { H, svg: [rect(x, y, w, H, dark ? C.deep : bad ? C.noWash : '#ffffff', dark ? '' : bad ? '#e0b9b7' : C.edge), icon(ic, x + w / 2, y + 42, 46, bad ? { color: C.no, ring: '#e0b9b7' } : {}), a.svg, b.svg] };
  };
  const H = Math.max(...nodes.map((v) => box(v, 0, 0).H)), bh = branches ? branches.map((b) => box(b.node, 0, 0).H) : [];
  const total = branches ? Math.max(H, bh[0] + bh[1] + 22) : H, y = TOP + (total - H) / 2;
  const lab = (s, cx, by) => { const t = text(0, 0, s, { w: gap - 14, size: 12, weight: 700 }); return text(cx, by - t.h - 6, s, { w: gap - 14, size: 12, weight: 700, fill: C.blue, anchor: 'middle' }).svg; };
  nodes.forEach((v, i) => {
    const x = M + i * (w + gap); out.push(box(v, x, y, H).svg);
    if (i) out.push(arrow([[x - gap + 5, y + H / 2], [x - 5, y + H / 2]]), lab(edges[i - 1], x - gap / 2, y + H / 2));
  });
  if (branches) {
    const x = M + nodes.length * (w + gap); let by = TOP;
    branches.forEach((b, i) => {
      const c = by + bh[i] / 2, m = x - gap / 2 - 18, s = y + H / 2; out.push(box(b.node, x, by, bh[i]).svg,
        arrow([[x - gap + 5, s], [m, s], [m, c], [x - 5, c]], C.mid), text(x - 30, c - 24, b.label, { size: 12, weight: 700, fill: b.node[3] === 'no' ? C.no : C.blue, anchor: 'middle' }).svg);
      by += bh[i] + 22;
    });
  }
  let b = TOP + total + 16; if (note) { const t = text(M, b, note, { w: W - 2 * M, size: 13 }); out.push(t.svg); b += t.h + 6; }
  return doc(title, [...nodes.map((v) => v[1]), ...(branches || []).map((v) => `${v.label}：${v.node[1]}`)].join(' → ') + '。' + (note || ''), b + 8, out);
}

// 対応表：左の項目が、右のそれぞれでどうなるか。セルは文字列か [印, 文字列]（印は ok / part / no / none）
export function grid(title, { heads, rows, widths, mono, note }) {
  const out = [head(title)], tot = widths.reduce((a, b) => a + b, 0), ws = widths.map((v) => (v / tot) * (W - 2 * M));
  const xs = ws.map((_, i) => M + ws.slice(0, i).reduce((a, b) => a + b, 0)); let y = TOP;
  out.push(rect(M, y, W - 2 * M, 38, C.deep)); heads.forEach((h, i) => out.push(text(xs[i] + 16, y + 9, h, { size: 13, weight: 700, fill: '#ffffff' }).svg)); y += 38;
  rows.forEach(([ic, name, ...cells], k) => {
    const parts = [text(xs[0] + 68, 0, name, { w: ws[0] - 80, size: 14, weight: 700, fill: C.deep })];
    const pos = [xs[0] + 68], marks = [null];
    cells.forEach((c, i) => { const [m, s] = Array.isArray(c) ? c : [null, c], dx = m ? 42 : 16; marks.push(m); pos.push(xs[i + 1] + dx);
      parts.push(text(0, 0, s, { w: ws[i + 1] - dx - 12, size: mono ? 12.5 : 13, font: mono && /[\\/]/.test(s) ? 'mono' : 'sans' })); });
    const h = Math.max(62, ...parts.map((p) => p.h + 24));
    out.push(rect(M, y, W - 2 * M, h, k % 2 ? C.band : '#ffffff', C.line), icon(ic, xs[0] + 36, y + h / 2, 42));
    [name, ...cells].forEach((c, i) => {
      const [m, s] = Array.isArray(c) ? c : [null, c], ty = y + (h - parts[i].h) / 2;
      const o = i ? { w: ws[i] - (m ? 42 : 16) - 12, size: mono ? 12.5 : 13, font: mono && /[\\/]/.test(s) ? 'mono' : 'sans', fill: m === 'no' ? C.no : C.text } : { w: ws[0] - 80, size: 14, weight: 700, fill: C.deep };
      out.push(text(pos[i], ty, s, o).svg);
      const mx = xs[i] + 16, my = y + h / 2;
      if (m === 'ok') out.push(tick(mx, my)); if (m === 'no') out.push(cross(mx, my)); if (m === 'part') out.push(`<polygon points="${mx + 6},${my - 7} ${mx + 13},${my + 6} ${mx - 1},${my + 6}" fill="none" stroke="#9a6a00" stroke-width="1.8"/>`); if (m === 'none') out.push(path(`M${mx} ${my} h12`, C.faint, 1.8));
    });
    y += h;
  });
  y += 14; if (note) { const t = text(M, y, note, { w: W - 2 * M, size: 13 }); out.push(t.svg); y += t.h + 8; }
  return doc(title, rows.map(([, n, ...c]) => `${n}：${c.map((v, i) => `${heads[i + 1]}は${Array.isArray(v) ? v[1] : v}`).join('、')}`).join('。'), y + 8, out);
}

// 質問を上から順にたどり、はいなら右の答えに進む
export function ladder(title, { questions, last }) {
  const out = [head(title)], qw = 400, gx = 92, ax = M + qw + gx, aw = W - M - ax; let y = TOP; const desc = [];
  questions.forEach(([q, ic, a, d]) => {
    const t = text(0, 0, q, { w: qw - 40, size: 14.5, weight: 700 }), p = text(ax + 70, y + 12, a, { w: aw - 84, size: 14.5, weight: 700, fill: C.deep }), b = text(ax + 70, y + 14 + p.h, d, { w: aw - 84, size: 12.5 });
    const h = Math.max(72, p.h + b.h + 28, t.h + 28), c = y + h / 2;
    out.push(rect(M, y, qw, h, C.deep), text(M + 20, c - t.h / 2, q, { w: qw - 40, size: 14.5, weight: 700, fill: '#ffffff' }).svg,
      rect(ax, y, aw, h, C.wash, C.soft), icon(ic, ax + 36, c, 44), p.svg, b.svg, arrow([[M + qw + 4, c], [ax - 4, c]]), text(M + qw + gx / 2, c - 24, 'はい', { size: 12.5, weight: 700, fill: C.blue, anchor: 'middle' }).svg,
      arrow([[M + 60, y + h + 2], [M + 60, y + h + 32]]), text(M + 74, y + h + 7, 'いいえ', { size: 12.5, weight: 700, fill: C.blue }).svg);
    y += h + 34; desc.push(`${q} はい：${a}（${d}）`);
  });
  const [ic, a, d] = last, p = text(M + 70, y + 12, a, { w: W - 2 * M - 90, size: 14.5, weight: 700, fill: C.deep }), b = text(M + 70, y + 14 + p.h, d, { w: W - 2 * M - 90, size: 12.5 }), h = p.h + b.h + 28;
  out.push(rect(M, y, W - 2 * M, h, C.band, C.line), icon(ic, M + 36, y + h / 2, 44), p.svg, b.svg);
  return doc(title, desc.join('。') + `。どれでもない場合：${a}`, y + h + 22, out);
}

// 横棒
export function bars(title, { rows, note }) {
  const out = [head(title)], max = Math.max(...rows.map((q) => q[2])), x0 = M + 200, full = W - M - x0 - 210; let y = TOP + 6;
  rows.forEach(([ic, name, v, label, hi]) => {
    out.push(icon(ic, M + 26, y + 24, 44), text(M + 62, y + 13, name, { size: 15, weight: 700, fill: C.deep }).svg, rect(x0, y + 8, full, 32, C.band), rect(x0, y + 8, (v / max) * full, 32, hi ? C.blue : C.pale),
      text(x0 + (v / max) * full + 12, y + 13, label, { size: 14, weight: 700, fill: hi ? C.blue : C.text }).svg); y += 62;
  });
  const t = text(M, y + 4, note, { w: W - 2 * M, size: 13 }); out.push(t.svg);
  return doc(title, rows.map((q) => `${q[1]}：${q[3]}`).join('、') + '。' + note, y + t.h + 20, out);
}

// 入れ子：大きな枠の中に、何が入っているか
export function nest(title, { cols, join, note }) {
  const n = cols.length, gap = join ? 64 : 24, w = (W - 2 * M - gap * (n - 1)) / n, out = [head(title)], bodies = []; let H = 0;
  cols.forEach((c, i) => {
    const x = M + i * (w + gap), dark = c.kind === 'hi', b = []; let y = TOP + 14;
    const a = text(x + 72, y + 2, c.title, { w: w - 88, size: 16, weight: 700, fill: dark ? '#ffffff' : C.deep }), d = text(x + 72, y + 4 + a.h, c.note, { w: w - 88, size: 12.5, fill: dark ? C.onDeep : C.sub });
    b.push(icon(c.icon, x + 40, y + 24, 46), a.svg, d.svg); y += Math.max(58, a.h + d.h + 12);
    c.items.forEach(([t, s, k]) => {
      const p = text(x + 30, y + 10, t, { w: w - 60, size: 13.5, weight: 700, fill: k === 'no' ? C.no : C.deep }), q = text(x + 30, y + 10 + p.h, s, { w: w - 60, size: 12 });
      const h = p.h + q.h + 20; b.push(rect(x + 16, y, w - 32, h, k === 'no' ? C.noWash : k === 'hi' ? C.wash : '#ffffff', k === 'no' ? '#e0b9b7' : k === 'hi' ? C.soft : C.edge), p.svg, q.svg); y += h + 8;
    });
    H = Math.max(H, y + 8 - TOP); bodies.push([x, dark, b]);
  });
  bodies.forEach(([x, dark, b], i) => { out.push(rect(x, TOP, w, H, dark ? C.deep : C.band, dark ? '' : C.line), b); if (i && join) out.push(arrow([[x - gap + 8, TOP + H / 2], [x - 8, TOP + H / 2]]), text(x - gap / 2, TOP + H / 2 + 8, join, { w: gap - 4, size: 12, weight: 700, fill: C.blue, anchor: 'middle' }).svg); });
  let y = TOP + H + 14; if (note) { const t = text(M, y, note, { w: W - 2 * M, size: 13 }); out.push(t.svg); y += t.h + 8; }
  return doc(title, cols.map((c) => `${c.title}：${c.items.map((i) => i[0]).join('、')}`).join('。') + '。' + (note || ''), y + 6, out);
}

// どの PC からでも両方：左の PC のどれからでも、中央を通って右のすべてができる
export function hub(title, { hosts, center, outs, note }) {
  const out = [head(title)], lw = 330, rw = 236, cw = 190, lx = M, cx = M + lw + 72, rx = W - M - rw, rowH = 84, gap = 14;
  const H = hosts.length * rowH + (hosts.length - 1) * gap, mid = TOP + H / 2;
  // 左右から中央の箱へ、幹を 1 本にまとめてつなぐ
  const lm = lx + lw + 30, rm = cx + cw + 36;
  hosts.forEach(([ic, name, gain], i) => {
    const y = TOP + i * (rowH + gap), c = y + rowH / 2;
    const a = text(0, 0, name, { w: lw - 92, size: 16 }), b = text(0, 0, gain, { w: lw - 112, size: 13 }), top = c - (a.h + b.h + 4) / 2;
    out.push(rect(lx, y, lw, rowH, '#ffffff', C.edge), rect(lx, y, 4, rowH, C.blue), icon(ic, lx + 44, c, 48),
      text(lx + 80, top, name, { w: lw - 92, size: 16, weight: 700, fill: C.deep }).svg, tick(lx + 80, top + a.h + 14), text(lx + 100, top + a.h + 4, gain, { w: lw - 112, size: 13, weight: 700, fill: C.text }).svg,
      path(`M${lx + lw} ${r(c)} H${lm} V${r(mid)}`, C.mid, 1.6));
  });
  out.push(arrow([[lm, mid], [cx - 4, mid]]));
  const [ci, ct, cd] = center, a = text(cx + cw / 2, mid + 6, ct, { w: cw - 20, size: 19, weight: 700, fill: '#ffffff', anchor: 'middle' });
  out.push(rect(cx, TOP, cw, H, C.deep), icon(ci, cx + cw / 2, mid - 34, 62), a.svg, text(cx + cw / 2, mid + 10 + a.h, cd, { w: cw - 24, size: 13, fill: C.onDeep, anchor: 'middle' }).svg);
  const oh = (H - gap * (outs.length - 1)) / outs.length;
  out.push(path(`M${cx + cw} ${r(mid)} H${rm}`, C.mid, 1.6));
  outs.forEach(([ic, name, file], i) => {
    const y = TOP + i * (oh + gap), c = y + oh / 2;
    out.push(rect(rx, y, rw, oh, C.wash, C.soft), rect(rx, y, rw, 3, C.blue), icon(ic, rx + 46, c, 52), text(rx + 86, c - 27, name, { size: 13, weight: 700 }).svg, text(rx + 86, c - 5, file, { size: 20, weight: 700, fill: C.blue }).svg,
      arrow([[rm, mid], [rm, c], [rx - 4, c]]));
  });
  let y = TOP + H + 16; if (note) { const t = text(M, y, note, { w: W - 2 * M, size: 13 }); out.push(t.svg); y += t.h + 8; }
  return doc(title, `${hosts.map((h) => `${h[1]}（${h[2]}）`).join('、')}のどれからでも、${outs.map((o) => `${o[1]}の ${o[2]}`).join('と、')}の両方を作れる。${note || ''}`, y + 6, out);
}
