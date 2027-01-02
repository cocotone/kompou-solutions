#!/usr/bin/env node
// 図（SVG）と、Markdown の隣に置く HTML を作る。
// 対象は、各 README.md、営業資料（sales/one-pager.md）、docs/ の 4 文書。
//
//   node scripts/docs/build.mjs           作り直す
//   node scripts/docs/build.mjs --check   作り直しが必要なファイルと、抜けている図を調べる（書き換えない）
//
// 図の元データは cases.mjs、文章の元データは各 Markdown。生成した SVG と HTML は直接編集しない。
import fs from 'node:fs';
import path from 'node:path';
import * as figures from './svg.mjs';
import { cases, covers, root as rootFigures } from './cases.mjs';

const HERE = import.meta.dirname;
const ROOT = path.resolve(HERE, '../..');
const CHECK = process.argv.includes('--check');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const exists = (p) => fs.existsSync(path.join(ROOT, p));
const esc = figures.esc;
const problems = [];
const outputs = new Map(); // 書き出すファイル（リポジトリからの相対パス → 中身）

// ---------- 図 ----------

const svgPath = (dir, name) => name.startsWith('example/')
  ? path.join(dir, 'example/images', `${name.slice(8)}.svg`)
  : path.join(dir, 'images', `${name}.svg`);

for (const [dir, figs] of [['', rootFigures], ...Object.entries(cases)]) {
  for (const [name, [type, title, data]] of Object.entries(figs)) {
    outputs.set(svgPath(dir, name), figures[type](title, data));
  }
}

// HTML を作る Markdown。[ファイル, 種類, ユースケース]
const PAGES = [['README.md', 'root'], ['docs/build-report.md', 'report'], ['docs/findings.md', 'findings'], ['docs/proposals.md', 'proposals'], ['docs/setup.md', 'setup'],
  ...Object.keys(cases).flatMap((d) => [[`${d}/README.md`, 'case', d], [`${d}/example/README.md`, 'example', d], [`${d}/sales/one-pager.md`, 'sales', d]])];
const hasPage = new Set(PAGES.map(([f]) => f));
const toHtml = (f) => f.replace(/\.md$/, '.html');
let current = ''; // いま変換しているファイル（エラーの表示用）

// ---------- Markdown の変換（この資料群で使う書き方だけに対応） ----------

// GitHub の見出しの id と同じ付け方
const slug = (s) => s.replace(/`/g, '').trim().toLowerCase().replace(/[^\p{L}\p{M}\p{N}\p{Pc}\- ]/gu, '').replace(/ /g, '-');

// HTML を作る Markdown と、その README があるフォルダーへのリンクは、HTML に向ける
function link(href, dir) {
  if (/^(https?:|#)/.test(href)) return href;
  const [file, hash] = href.split('#');
  const target = path.join(dir, file);
  if (!exists(target)) problems.push(`${current}：リンク先がない ${href}`);
  let out = file;
  if (hasPage.has(target)) out = toHtml(file);
  else if (file.endsWith('/') && hasPage.has(path.join(target, 'README.md'))) out = `${file}README.html`;
  return out + (hash ? `#${hash}` : '');
}

const TODO = '<span class="todo">要確認</span>';
function inline(s, dir) {
  const keep = [];
  const hold = (html) => `\u0000${keep.push(html) - 1}\u0000`;
  s = s.replace(/`([^`]+)`/g, (_, c) => hold(c === 'TODO（要確認）' ? TODO.replace('todo', 'todo in') : `<code${c.length <= 24 ? ' class="nb"' : ''}>${esc(c)}</code>`)); // 短いコードは途中で改行しない
  s = esc(s)
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, t, href) => {
      const to = link(href, dir);
      return hold(`<a href="${to}">`) + (t.endsWith('.md') && to.endsWith('.html') ? toHtml(t) : t) + hold('</a>');
    })
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/TODO（要確認）：?/g, TODO)
    .replace(/の表の TODO を/g, `の表の「要確認」を`);
  while (/\u0000\d+\u0000/.test(s)) s = s.replace(/\u0000(\d+)\u0000/g, (_, i) => keep[i]);
  return s;
}

function figure(src, alt, dir) {
  const file = path.join(dir, src);
  const svg = outputs.get(file);
  if (!svg) { problems.push(`${current}：cases.mjs にない図 ${src}`); return ''; }
  used.add(file);
  return `<figure class="fig"><p class="hint">図は横にスクロールできます</p><div class="scroll" tabindex="0" role="group" aria-label="${esc(alt)}">\n${svg.trim()}\n</div></figure>`;
}
const used = new Set();

function table(rows, dir) {
  const cells = (r) => r.trim().replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map((c) => c.trim().replace(/\\\|/g, '|'));
  const head = cells(rows[0]);
  const right = cells(rows[1]).map((c) => /^-+:$/.test(c));
  const cls = head.map((h, i) => [/^(Kompou )?導入後$/.test(h) && 'hi', right[i] && 'r'].filter(Boolean).join(' '));
  const at = (i) => (cls[i] ? ` class="${cls[i]}"` : '');
  return `<div class="tbl scroll${head.length > 4 ? ' wide' : ''}" tabindex="0"><table>
<thead><tr>${head.map((h, i) => `<th scope="col"${at(i)}>${inline(h, dir)}</th>`).join('')}</tr></thead>
<tbody>
${rows.slice(2).map((r) => `<tr>${cells(r).map((c, i) => `<td${at(i)}${i && head[i] ? ` data-l="${esc(head[i])}"` : ''}>${inline(c, dir)}</td>`).join('')}</tr>`).join('\n')}
</tbody></table></div>`;
}

// リスト。字下げした行は、直前の項目の中身として扱う
function listOf(lines, tag, mark, dir) {
  const items = [];
  for (const l of lines) {
    if (mark.test(l)) items.push({ text: l.replace(mark, ''), inner: [] });
    else items.at(-1).inner.push(l);
  }
  const li = ({ text, inner }) => {
    const task = text.startsWith('[ ] ');
    const pad = inner.length ? inner[0].match(/^\s*/)[0].length : 0;
    return `<li${task ? ' class="task"' : ''}>${inline(task ? text.slice(4) : text, dir)}${inner.length ? blocks(inner.map((l) => l.slice(pad)), dir) : ''}</li>`;
  };
  return `<${tag}>${items.map(li).join('')}</${tag}>`;
}

function blocks(lines, dir) {
  const out = [];
  let i = 0;
  const take = (re) => { const a = []; while (i < lines.length && re.test(lines[i])) a.push(lines[i++]); return a; };
  while (i < lines.length) {
    const l = lines[i];
    let m;
    if (!l.trim() || /^<!-- .* -->$/.test(l)) { i++; continue; }
    if (l.startsWith('```')) {
      const code = []; i++;
      while (i < lines.length && !lines[i].startsWith('```')) code.push(lines[i++]);
      i++;
      out.push(`<pre class="term" tabindex="0"><code>${esc(code.join('\n'))}</code></pre>`);
    } else if ((m = l.match(/^(#{2,4}) (.+)$/))) {
      out.push(`<h${m[1].length} id="${slug(m[2])}">${inline(m[2], dir)}</h${m[1].length}>`); i++;
    } else if ((m = l.match(/^!\[([^\]]*)\]\(([^)\s]+)\)$/))) {
      out.push(figure(m[2], m[1], dir)); i++;
    } else if (l.startsWith('|')) {
      out.push(table(take(/^\|/), dir));
    } else if (l.startsWith('>')) {
      out.push(`<div class="notice">${blocks(take(/^>/).map((q) => q.replace(/^> ?/, '')), dir)}</div>`);
    } else if (l.startsWith('- ')) {
      out.push(listOf(take(/^(- |\s+\S)/), 'ul', /^- /, dir));
    } else if (/^\d+\. /.test(l)) {
      out.push(listOf(take(/^(\d+\. |\s+\S)/), 'ol', /^\d+\. /, dir));
    } else if (/^\*\*[^*]+\*\*$/.test(l)) {
      out.push(`<p class="label">${inline(l.slice(2, -2), dir)}</p>`); i++; // 太字だけの行は小見出し
    } else if (/^(\s|<|#|\* )/.test(l)) {
      throw new Error(`${current}：対応していない書き方「${l}」`);
    } else {
      out.push(`<p>${take(/^(?!```|#|\||>|- |\d+\. |!\[)\S/).map((v) => inline(v, dir)).join('')}</p>`);
    }
  }
  return out.join('\n');
}

// ---------- ページ ----------

const EN = {
  対象: 'Who', 課題: 'Issue', 従来の方法とコスト: 'Before', 'Kompou での方法': 'Solution', 効果: 'Benefit',
  配布先ごとの条件: 'Conditions', 導入前に決めること: 'Decisions', 技術的な検証: 'Evidence', 関連資料: 'Related',
  このサンプルで確かめられること: 'Overview', 必要なもの: 'Requirements', 手順: 'Steps', 確認方法: 'Check',
  配るもの: 'Contents', 中身: 'Contents', 証明書について: 'Certificate', 入れる場所: 'Locations', 流れ: 'Flow',
  'CI の費用を見積もる': 'Cost', 組み込むときの注意: 'Notes', 'StarTetra の遊び方と作り': 'StarTetra', 起動のしかた: 'Launch', つまずいた点: 'Pitfalls',
  'ほかの GUI ライブラリの結果': 'Libraries', この方法の限界: 'Limits', '実際に公開されている MSI での結果': 'Result',
  'ほかのゲームエンジンで使うには': 'Other Engines',
  'Windows からも、Mac からも': 'Both Ways', 公式で確認されていること: 'Official Tests',
  ユースケース一覧: 'Use Cases', 読み方: 'Guide', ディレクトリ構成: 'Structure', ユースケースを追加するには: 'Contribute',
  こんなお客様に: 'For You', お困りごと: 'Issue', 'Kompou で解決': 'Solution', 導入前と導入後: 'Before / After',
  期待できる効果: 'Benefit', 検証の状況: 'Evidence', 次のステップ: 'Next Step',
  結論: 'Summary', 環境: 'Environment', 結果: 'Result', 追加で確かめたこと: 'More Checks',
  失敗の原因と切り分け: 'Failures', 未検証の項目: 'Not Yet', 表を更新するには: 'Update',
  現状の追記: 'Update', 確かめ方: 'Method', 'Kompou の実際の仕様': 'Specs', '企画書・スライドとの食い違いと修正案': 'Differences',
  ユースケースごとの判断: 'Decisions', 作業計画: 'Plan', 実装して分かったこと: 'Learned', 出典: 'Sources',
  提案の一覧: 'Overview', 'v1.3.0 を公開する': 'Release', 'pkg / dmg の正式対応の条件を決める': 'Support',
  '`cargo kompou` を提供する': 'Cargo', '公式の GitHub Action を提供する': 'CI', 'MDM 向けのプリセットと登録情報の出力': 'MDM',
  '`inspect` と `diff` で、危険な設定の中身まで表示する': 'Inspection', 証明書ストアへの登録を宣言で書けるようにする: 'Certificate',
  '`.app` の組み立てとユニバーサル化を支援する': 'App Bundle', '1 つの定義から複数のパッケージをまとめて作る': 'Batch',
  'macOS / Linux でも ICE に相当する検査をする': 'Validation', ランタイムが必要なアプリの起動方法を用意する: 'Launcher',
  配布物に入っている文書のリンク切れを直す: 'Documents', '`--baseline` の警告で、ビルドを失敗にできるようにする': 'Baseline',
  共通の準備: 'Setup', 全部をまとめてビルドする: 'Build All', 実機での確認: 'On Devices',
};

const css = fs.readFileSync(path.join(HERE, 'page.css'), 'utf8');
const corpSymbol = fs.readFileSync(path.join(HERE, 'assets/cocotone-logo.symbol.svg'), 'utf8').trim();
const kompouLogo = fs.readFileSync(path.join(HERE, 'assets/kompou-logo.svg'), 'utf8');
const kompouView = kompouLogo.match(/viewBox="([^"]+)"/)[1];
const kompouDefs = kompouLogo.match(/<defs>[\s\S]*?<\/defs>/)[0];
const kompouBody = kompouLogo.replace(/^[\s\S]*?<\/defs>/, '').replace(/<\/svg>\s*$/, '').trim();
// ロゴの左にある、梱包の箱だけを取り出したもの
const kompouBox = kompouBody.match(/<g transform="[^"]*scale\(4\.40833\)">([\s\S]*?)<\/g>\s*<g transform="translate\(199\.52/)[1];
const FONTS = 'https://fonts.googleapis.com/css2?family=Inter:wght@500;600;700&family=Noto+Sans+JP:wght@500;700;900&family=Orbitron:wght@500;600;700&display=swap';

// 長い題名は、読点や助詞の後でだけ改行する
const phrases = (s) => s.split(/(?<=[、：])|(?<=[^、]{6}[をに])(?=[^、]{4})/).map((p) => `<span>${p}</span>`).join('');

// ルートの README の一覧から、ユースケースの題名と一言を取る
const list = [...read('README.md').matchAll(/^\| \[([^\]]+)\]\(\.\/([a-z0-9-]+)\/\)[^|]*\| ([^|]+) \|$/gm)].map(([, title, dir, gain]) => ({ dir, title, gain }));
for (const dir of Object.keys(cases)) if (!list.some((c) => c.dir === dir)) problems.push(`README.md：一覧に ${dir} がない`);

// docs/build-report.md の表から、作った記録を取る
const report = read('docs/build-report.md');
const measured = report.match(/計測日：(\S+)/)[1];
const version = report.match(/^\| Kompou \| (\d+\.\d+\.\d+)/m)[1]; // 「環境」の表の Kompou の版
const measuredWith = `Kompou ${version}<br>${measured}`;
const packages = [...report.matchAll(/^\| ([a-z0-9-]+) \| (MSI|pkg|dmg) \| (\S+) \| (\S+) \| (\S+) \| ([^|]+) \| `([^`]+)` \| ([^|]+) \|$/gm)]
  .map(([, dir, type, host, result, time, size, file, note]) => ({ dir, type, host, result, time: Number(time), size, file, note }));

function seal(rows) {
  return rows.length && rows.every((r) => r.result === '成功') ? '<div class="seal"><b>作成<br>成功</b><small>BUILD OK</small></div>' : '';
}
const card = (en, title, mark, items) => `<aside class="record" aria-label="${title}">
<div class="head"><div><div class="en">${en}</div><div class="title">${title}</div></div>${mark}</div>
<dl>${items.map(([k, v, c]) => `<dt>${k}</dt><dd${c ? ` class="${c}"` : ''}>${v}</dd>`).join('')}</dl>
</aside>`;

// 表紙の絵：配りたいものが箱に入り、インストーラーなどになる。中身は cases.mjs の covers
const SLOTS = { 1: [[260, 34]], 2: [[140, 48], [380, 48]], 3: [[92, 62], [260, 34], [428, 62]], 4: [[74, 62], [196, 34], [324, 34], [446, 62]] };
function packingArt(dir) { // ユースケース名か、ページの種類
  const { C, icon, text, arrow } = figures;
  if (!covers[dir]) { problems.push(`cases.mjs の covers に ${dir} がない`); return ''; }
  const { items, outs, badge, aria: said } = covers[dir], at = SLOTS[items.length];
  const label = (x, y, s, o = {}) => text(x, y, s, { size: 13, weight: 700, fill: C.deep, anchor: 'middle', ...o }).svg;
  const xs = outs.length === 1 ? [160] : [44, 276];
  const aria = said ?? `${items.map(([, s]) => s).join('、')}を Kompou に渡すと、${outs.map(([, s, f]) => `${s} ${f}`).join('と、')}ができる`;
  return `<svg class="art" viewBox="0 0 520 462" role="img" aria-label="${esc(aria)}">
<circle cx="260" cy="236" r="172" fill="#ffffff" stroke="${C.edge}"/>
<circle cx="260" cy="236" r="194" fill="none" stroke="${C.pale}" stroke-dasharray="2 10" stroke-linecap="round"/>
${at.map(([x, y]) => `<path class="in" d="M${x} ${y + 64} Q${x + (260 - x) * 0.25} 152 ${260 + (x - 260) * 0.3} 172" fill="none" stroke="${C.soft}" stroke-width="1.6" stroke-dasharray="5 6"/>`).join('')}
<use class="box" href="#kompou-box" x="148" y="158" width="224" height="208"/>
${badge ? icon(badge, 372, 262, 66) : ''}
${items.map(([ic, s], i) => `<g class="item" style="animation-delay:-${i * 1.3}s">${icon(ic, ...at[i], 68)}${label(at[i][0], at[i][1] + 39, s)}</g>`).join('')}
${outs.length === 1 ? arrow([[260, 362], [260, 388]], C.mid) : arrow([[216, 356], [216, 372], [144, 372], [144, 388]], C.mid) + arrow([[304, 356], [304, 372], [376, 372], [376, 388]], C.mid)}
${outs.map(([ic, s, f], i) => `<rect x="${xs[i]}" y="392" width="200" height="64" fill="#ffffff" stroke="${C.edge}"/><rect x="${xs[i]}" y="392" width="200" height="3" fill="${C.blue}"/>${icon(ic, xs[i] + 38, 426, 42)}${label(xs[i] + 70, 403, s, { size: 12, fill: C.sub, anchor: 'start' })}${label(xs[i] + 70, 423, f, { size: 17, fill: C.blue, anchor: 'start' })}`).join('')}
</svg>`;
}
// 公式サイトの表紙と同じ、マス目が少しずつ埋まっていく背景。中央ほど高く積む
function packingCells() {
  const cols = 44, rows = 5, out = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const k = r * cols + c;
    if ((r + 1) / rows <= 1 - Math.sin((Math.PI * c) / (cols - 1)) ** 1.2 * 0.95) continue;
    out.push(`<rect x="${c * 30 + 0.5}" y="${r * 30 + 0.5}" width="24" height="24" style="--d:${5 + ((k * 37) % 40) / 10}s;--dl:-${((k * 53) % 70) / 10}s"/>`);
  }
  return `<svg class="cells" viewBox="0 0 ${cols * 30 - 5} ${rows * 30}" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${out.join('')}</svg>`;
}

// 表紙の絵の下に置く、横長の記録
const strip = (en, title, mark, items) => `<aside class="record strip" aria-label="${title}"><div><div class="en">${en}</div><div class="title">${title}</div></div>
<dl>${items.map(([k, v, c]) => `<div><dt>${k}</dt><dd${c ? ` class="${c}"` : ''}>${v}</dd></div>`).join('')}</dl>${mark}</aside>`;

function recordFor(dir, kind) {
  if (kind === 'root') {
    return strip('Build Record', '作成の記録', seal(packages), [
      ['サンプル', `${list.length} 件すべて作成<small>インストーラーは計 ${packages.length} 個</small>`],
      ['環境', `Mac 1 台<small>${measuredWith}</small>`],
      ['Kompou の料金', '無料<small>MIT ライセンスのオープンソース</small>'],
      ['実機への導入', '未検証<small>Windows と Mac で、これから確かめる</small>', 'yet'],
    ]);
  }
  if (kind === 'report') {
    const ok = packages.filter((p) => p.result === '成功').length;
    const n = (t) => packages.filter((p) => p.type === t).length;
    return strip('Build Record', '検証の記録', seal(packages), [
      ['サンプル', `${new Set(packages.map((p) => p.dir)).size} 件`],
      ['インストーラー', `${packages.length} 個中 ${ok} 個が成功<small>MSI ${n('MSI')}、pkg ${n('pkg')}、dmg ${n('dmg')}</small>`],
      ['環境', `Mac 1 台<small>${measuredWith}</small>`],
      ['実機への導入', '未検証<small>Windows と Mac で、これから確かめる</small>', 'yet'],
    ]);
  }
  if (kind === 'findings') {
    const n = read('docs/findings.md').match(/^\| \d+ \| /gm).length;
    return strip('Research', '調査の記録', '', [
      ['対象', 'Kompou 1.3.0<small>調査時は公開前。1.4.3 での現状を追記</small>'],
      ['修正案', `${n} 件<small>企画書とスライドの記述について</small>`],
      ['ユースケース', '成り立たないものはなし<small>営業資料に書く前に直す前提は複数ある</small>'],
      ['MDM での配布', '未検証<small>公式文書の条件だけを確認</small>', 'yet'],
    ]);
  }
  if (kind === 'proposals') {
    const rank = [...read('docs/proposals.md').matchAll(/^\| \d+ \| .* \| (高|中|低) \| /gm)].map((m) => m[1]);
    return strip('Proposals', '提案の件数', '', [
      ...Object.entries({ 高: '営業で説明する価値に関わる', 中: 'サンプル側で自作の処理が必要', 低: '困る場面が限られる' })
        .map(([r, why]) => [`優先度 ${r}`, `${rank.filter((v) => v === r).length} 件<small>${why}</small>`]),
      ['Issue の起票', 'まだしていない<small>そのまま起票できる形で用意</small>', 'yet'],
    ]);
  }
  if (kind === 'setup') {
    return strip('Requirements', '使うもの', '', [
      ['Kompou', `1.3.0 以降<small>最新版を推奨。検証は ${version}</small>`],
      ['そのほか', 'jq、bash<small>サンプルごとの追加は、各サンプルの手順に記載</small>'],
      ['全部をビルド', `<code>scripts/build-all.sh</code><small>Apple M4 の Mac の仮想マシンで<br>${report.match(/全体で (.+?)かかりました/)[1]}</small>`],
    ]);
  }
  const rows = packages.filter((p) => p.dir === dir);
  if (!rows.length) problems.push(`docs/build-report.md：${dir} の記録がない`);
  if (kind === 'example') {
    return card('Output', '作れるもの', seal(rows), [
      ['実行', '<code>./build.sh</code>'],
      ['成果物', rows.map((r) => `<div class="files">${esc(r.file)}<span>${r.size}</span></div>`).join('')],
    ]);
  }
  const types = ['MSI', 'pkg', 'dmg'].filter((t) => rows.some((r) => r.type === t));
  const times = rows.map((r) => r.time).filter((t) => !Number.isNaN(t));
  const slow = Math.max(...times);
  return strip('Build Record', '作成の記録', seal(rows), [
    ['作った形式', `${types.join(' / ')}<small>Windows 用${types.length > 1 ? 'と Mac 用' : ''}<br>計 ${rows.length} 個</small>`],
    ...(times.length ? [['作成の時間', `${slow < 1 ? '1 つあたり 1 秒未満' : `1 つあたり最長 ${slow.toFixed(1)} 秒`}<small>プログラムのビルドは含まない</small>`]] : []),
    ['環境', `Mac 1 台<small>${measuredWith}</small>`],
    ['実機への導入', '未検証<small>確認の手順はサンプルに用意</small>', 'yet'],
  ]);
}

function page(file, kind, caseDir) {
  current = file;
  const dir = path.dirname(file) === '.' ? '' : path.dirname(file);
  const src = read(file);
  const lines = src.split('\n');
  const h1 = lines[0].replace(/^# /, '');
  const firstH2 = lines.findIndex((l) => l.startsWith('## '));
  const intro = lines.slice(1, firstH2);
  const up = path.relative(dir || '.', '.') || '.';
  const item = list.find((c) => c.dir === caseDir);

  // 章に分ける
  const sections = [];
  let fence = false;
  for (const l of lines.slice(firstH2)) {
    if (l.startsWith('```')) fence = !fence;
    if (!fence && l.startsWith('## ')) {
      const [, n, name] = l.slice(3).match(/^(?:(\d+)\. )?(.+)$/); // 「1. 題名」の番号は、章の番号として使う
      sections.push({ id: slug(l.slice(3)), n, title: name, lines: [] });
    }
    else sections.at(-1).lines.push(l);
  }
  for (const s of sections) if (!EN[s.title]) problems.push(`${file}：見出し「${s.title}」の英字がない（build.mjs の EN に足す）`);

  // 表紙
  const one = kind !== 'sales' && intro.filter((l) => /^> /.test(l)).length === 1; // 一言だけの引用はリード文にする
  const introHtml = one
    ? `<p class="lead">${inline(intro.find((l) => l.startsWith('> ')).slice(2), dir)}</p>`
      + blocks(intro.filter((l) => !l.startsWith('> ')), dir).replace(/<p>/g, '<p class="lead">')
    : kind === 'sales' ? `<p class="lead">${esc(item.gain)}。</p>`
      : blocks(intro.filter((l) => !l.startsWith('>')), dir).replace(/<p>/g, '<p class="lead">');
  const notice = one ? '' : blocks(intro.filter((l) => l.startsWith('>')), dir);
  const who = src.match(/^- \*\*誰が\*\*：(.+)$/m);
  const kicker = {
    root: () => '実機も VM もなしで、Windows 用と Mac 用のインストーラーを', report: () => '何を確かめ、何がまだか',
    findings: () => '企画書の前提は、実際に成り立つか', proposals: () => '足りない機能と、その直し方', setup: () => 'サンプルを動かすエンジニアの方へ',
    case: () => `対象：${esc(who[1])}`, example: () => `サンプルと手順 ／ ${esc(item.title)}`, sales: () => `営業資料 ／ ${esc(item.title)}`,
  }[kind]();
  const title = h1.replace(/^サンプル：/, '');
  const btn = (href, label, primary) => `<a class="btn${primary ? ' primary' : ''}" href="${href}">${label}</a>`;
  const btns = kind === 'root' ? [btn('#ユースケース一覧', 'ユースケースを見る', 1), btn('https://cocotone.github.io/kompou/', 'Kompou の公式サイト')]
    : kind === 'report' ? [btn('#結果', '結果を見る', 1), btn('#未検証の項目', '未検証の項目')]
    : kind === 'findings' ? [btn('#結論', '結論を見る', 1), btn('#2-企画書スライドとの食い違いと修正案', '食い違いと修正案')]
    : kind === 'proposals' ? [btn('#提案の一覧', '提案の一覧を見る', 1), btn('./findings.html', '調査結果')]
    : kind === 'setup' ? [btn('#共通の準備', '準備を始める', 1), btn('#実機での確認', '実機での確認')]
    : kind === 'sales' ? [btn('#kompou-で解決', '解決のしかたを見る', 1), btn('../README.html', 'ユースケースの概要')]
    : kind === 'example' ? [btn('#手順', '手順を見る', 1), btn('../README.html', 'ユースケースの概要')]
      : [btn('#kompou-での方法', '解決のしかたを見る', 1), btn('./example/README.html', 'サンプルと手順')];

  const nav = [[`${up}/README.html`, '一覧', kind === 'root']];
  if (item) {
    const base = kind === 'case' ? '.' : '..';
    nav.push([`${base}/README.html`, '概要', kind === 'case'], [`${base}/example/README.html`, 'サンプル', kind === 'example'], [`${base}/sales/one-pager.html`, '営業資料', kind === 'sales']);
  } else nav.push([`${up}/docs/build-report.html`, '検証の記録', kind === 'report'], [`${up}/docs/findings.html`, '調査結果', kind === 'findings'], [`${up}/docs/proposals.html`, '提案', kind === 'proposals'], [`${up}/docs/setup.html`, '準備', kind === 'setup']);

  // 見出しに番号がある文書ではその番号を、ない文書では上からの順番を付ける
  const numbered = sections.some((s) => s.n);
  const no = (i) => { const n = numbered ? sections[i].n : i + 1; return n ? `<b>${String(n).padStart(2, '0')}</b>` : ''; };
  const body = sections.map((s, i) => `<section id="${s.id}"${i % 2 ? '' : ' class="band"'}>
<div class="wrap">
<div class="head2"><div class="num">${no(i)}${EN[s.title] ?? ''}</div><h2>${phrases(inline(s.title, dir))}</h2></div>
<div class="body">
${i === 0 && notice ? `${notice}\n` : ''}${blocks(s.lines, dir)}
</div>
</div>
</section>`).join('\n');

  // 同じ一覧の、前後のユースケース
  let more = '';
  if (item) {
    const at = list.indexOf(item);
    const near = [list[(at + list.length - 1) % list.length], list[(at + 1) % list.length]];
    const tail = { case: 'README.html', example: 'example/README.html', sales: 'sales/one-pager.html' }[kind];
    more = `<section class="more-sec${sections.length % 2 ? '' : ' band'}"><div class="wrap">
<div class="head2"><div class="num">More</div><h2>ほかのユースケース</h2></div>
<div class="more">${near.map((c, i) => `<a href="${up}/${c.dir}/${tail}"><div class="k">${i ? 'NEXT' : 'PREV'}</div><b>${esc(c.title)}</b><span>${esc(c.gain)}</span></a>`).join('')}<a href="${up}/README.html"><div class="k">ALL</div><b>すべてのユースケース</b><span>${list.length} 件の一覧に戻る</span></a></div>
</div></section>`;
  }
  const cover = kind !== 'example'; // 箱の絵を大きく置くページ。サンプルには、作れるものの表を置く
  const label = { root: 'ソリューション集', case: 'ユースケース', example: 'サンプル', sales: '営業資料', report: '検証の記録', findings: '調査結果', proposals: '提案', setup: '準備' }[kind];
  const desc = esc((one ? intro.find((l) => l.startsWith('> ')).slice(2) : {
    root: 'Windows だけで Mac 用を、Mac だけで Windows 用を。Kompou で解決できる課題を、ユースケースごとに図と動くサンプルでまとめた資料です。',
    report: 'Kompou のサンプルで、何を確かめ、何が未検証かの記録です。',
    findings: 'Kompou の実際の仕様と、企画書との食い違い、その修正案です。',
    proposals: 'サンプルを作って分かった、Kompou 本体への改善の提案です。',
    setup: 'サンプルを動かす準備と、実機での確認の手順です。',
    example: `${item?.title}：サンプルの手順と確認方法`, sales: `${item?.title}：${item?.gain}`,
  }[kind]).replace(/[`*]/g, ''));

  return `<!doctype html>
<!-- ${path.basename(file)} から scripts/docs/build.mjs で生成。直接編集しない -->
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(h1.replace(/`/g, ''))} | ${kind === 'root' ? 'COCOTONE' : 'Kompou solutions'}</title>
<meta name="description" content="${desc}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="${FONTS.replace(/&/g, '&amp;')}" rel="stylesheet">
<style>
${css}</style>
</head>
<body>
<svg class="defs" aria-hidden="true">${kompouDefs}${corpSymbol}<symbol id="kompou-logo" viewBox="${kompouView}">${kompouBody}</symbol><symbol id="kompou-box" viewBox="3 6 42 39">${kompouBox}</symbol></svg>
<header class="top"><div class="wrap">
<a class="logo" href="https://www.cocotone.jp/" aria-label="株式会社COCOTONE"><svg viewBox="0 0 182 26" aria-hidden="true"><use href="#cctn-logo"/></svg></a>
<a class="prod" href="https://cocotone.github.io/kompou/" aria-label="Kompou の公式サイト"><svg viewBox="${kompouView}" aria-hidden="true"><use href="#kompou-logo"/></svg></a><span class="doclabel">${label}</span>
<nav aria-label="資料の切り替え">${nav.map(([h, t, on]) => `<a href="${h}"${on ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav>
</div></header>
<main>
<div class="hero${cover ? ' cover' : ''}">
${packingCells()}<div class="orbs" aria-hidden="true"><i style="width:760px;height:760px;right:-220px;top:-260px"></i><i style="width:420px;height:420px;left:-180px;bottom:-200px"></i></div>
<div class="wrap">
<div class="cols">
<div>
${kind === 'example' ? '<svg class="mark" viewBox="0 0 42 39" aria-hidden="true"><use href="#kompou-box"/></svg>' : ''}<div class="kicker">${kicker}</div>
${kind === 'root'
    ? `<h1 class="brand" aria-label="${esc(title)}"><svg viewBox="${kompouView}" aria-hidden="true"><use href="#kompou-logo"/></svg><span aria-hidden="true">Solutions</span></h1>`
    : `<h1>${phrases(inline(title, dir))}</h1>`}
${introHtml}
<div class="btns">${btns.join('')}</div>
</div>
${cover ? packingArt(caseDir ?? kind) : recordFor(caseDir, kind)}
</div>
${cover ? recordFor(caseDir, kind) : ''}
<nav class="chips" aria-label="この資料の内容">${sections.map((s, i) => `<a href="#${s.id}">${no(i)}${inline(s.title, dir)}</a>`).join('')}</nav>
</div>
</div>
${body}
${more}
</main>
<footer><div class="wrap">
<div><p>画面と出力の例は、サンプルのものです。「要確認」は、根拠のある数字がまだない項目です。</p>
<p>Windows は Microsoft グループの商標です。Mac と macOS は Apple Inc. の商標です。</p></div>
<div class="corp"><a class="logo" href="https://www.cocotone.jp/" aria-label="株式会社COCOTONE"><svg viewBox="0 0 182 26" aria-hidden="true"><use href="#cctn-logo"/></svg></a><span>株式会社COCOTONE</span><small>© 2026 COCOTONE, Inc.</small></div>
</div></footer>
</body>
</html>
`;
}

for (const [file, kind, dir] of PAGES) outputs.set(toHtml(file), page(file, kind, dir));

// ---------- 確認と書き出し ----------

// 作ったのに、どの README にも載っていない図
for (const p of outputs.keys()) if (p.endsWith('.svg') && !used.has(p)) problems.push(`README に載っていない図：${p}`);
// ページ内のリンク（#…）の行き先
for (const [p, html] of outputs) {
  if (!p.endsWith('.html')) continue;
  for (const [, href] of html.matchAll(/ href="([^"]+)"/g)) {
    if (/^https?:/.test(href)) continue;
    const [file, hash] = href.split('#');
    const target = file ? path.join(path.dirname(p), file) : p;
    if (file && !outputs.has(target) && !exists(target)) problems.push(`${p}：リンク先がない ${href}`);
    if (hash && outputs.has(target) && !outputs.get(target).includes(` id="${hash}"`)) problems.push(`${p}：見出しがない ${href}`);
  }
}

let changed = 0;
for (const [p, text] of outputs) {
  if (exists(p) && read(p) === text) continue;
  changed++;
  if (CHECK) { problems.push(`作り直しが必要：${p}`); continue; }
  fs.mkdirSync(path.dirname(path.join(ROOT, p)), { recursive: true });
  fs.writeFileSync(path.join(ROOT, p), text);
}

const count = (ext) => [...outputs.keys()].filter((p) => p.endsWith(ext)).length;
console.log(`図 ${count('.svg')} 枚、ページ ${count('.html')} 件${CHECK ? 'を確認' : `（書き換え ${changed} 件）`}`);
if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
