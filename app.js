// 쓰는 방법. name은 단추와 캡처 파일에 쓰는 이름이다.
const MODES = {
  trace: { name: "따라쓰기", hello: "흐린 글자 위에 번호 순서대로 써 보세요." },
  copy: { name: "보고 쓰기", hello: "지붕의 글을 보고 아래 칸에 써 보세요." },
  dictation: { name: "받아쓰기", hello: "듣기를 누르고, 들리는 대로 써 보세요." },
};
// 캡처할 때 공책 SVG만 따로 그림으로 바꾸므로, 모양을 SVG 안에 함께 담는다.
const SHEET_STYLE = `<style>
  #sheet text { fill: #17303c; font-family: "Jua", "Apple SD Gothic Neo", "Noto Sans KR", system-ui, sans-serif; }
  #sheet .say { font-size: 40px; }
  #sheet .more { font-size: 30px; fill: #3d6275; }
  #sheet .no { font-size: 27px; text-anchor: middle; }
  #sheet .count { font-size: 34px; text-anchor: middle; }
  #sheet .show { font-size: 44px; fill: #fff; }
  #sheet .street { fill: #b5e29b; }
  #sheet .house { --roof: #3fa45b; --wall: #2f7f45; --room: #e0f4e2; }
  #sheet .house.blue { --roof: #3c93d6; --wall: #2a72ad; --room: #def0fc; }
  #sheet .house.purple { --roof: #8b72d4; --wall: #6a52b3; --room: #ebe6fb; }
  #sheet .roof { fill: var(--roof); stroke: var(--roof); stroke-width: 14; stroke-linejoin: round; }
  #sheet .chimney { fill: var(--wall); }
  #sheet .attic, #sheet .cheer { fill: #fff; }
  #sheet .body { fill: var(--room); stroke: var(--wall); stroke-width: 4; }
  #sheet .cell rect { fill: #fff; stroke: var(--wall); stroke-width: 3; }
  #sheet .cell .cross { fill: none; stroke: #c3d3dc; stroke-width: 2; stroke-dasharray: 7 6; }
  #sheet .cell.gap rect { fill: var(--room); }
  #sheet .cell .gap-mark { fill: none; stroke: #9db4c0; stroke-width: 3; stroke-linecap: round; stroke-linejoin: round; }
  #sheet .guide { fill: none; stroke: #c9d1d8; stroke-linecap: round; stroke-linejoin: round; }
  #sheet .start circle { fill: #f07800; }
  #sheet .start text { fill: #fff; text-anchor: middle; }
  #sheet .circle { fill: none; stroke: #d92d2d; stroke-width: 6; }
  #sheet .house:not([data-mark="right"]) :is(.cheer, .circle) { display: none; }
  #sheet .house[data-mark="wrong"] { --roof: #e8685c; --wall: #bf4338; --room: #ffd9d5; }
  #sheet .house[data-mark="wrong"] .cell rect { fill: #ffe3e0; }
  #sheet .house[data-mark="unsure"] { --roof: #d99208; --wall: #a66f00; --room: #fff3c4; }
  #sheet .house.auto .cell rect { fill: #fff; }
  #sheet .house.auto .cell[data-mark="wrong"] rect { fill: #ffb9b1; }
  #sheet .house.auto .cell[data-mark="unsure"] rect { fill: #ffe57a; }
  #sheet .cell[data-mark="empty"] rect { stroke: #f07800; stroke-width: 6; stroke-dasharray: 12 8; }
  #sheet .mascot[data-mood="hello"] .glad, #sheet .mascot:not([data-mood="hello"]) .calm { display: none; }
</style>`;
// 도토리를 든 다람쥐. 160×160 칸에 그린다.
const MASCOT = `<g transform="translate(34 -56)"><g class="mascot" data-mood="hello">
  <path fill="#b9602a" d="M98 146c48 4 66-34 50-74-10-26-42-22-42-2 0 14 14 18 12 34-2 14-14 18-26 18z"/>
  <path fill="#e59a5c" d="M106 134c30 0 42-26 31-55-5-13-19-11-19-2 0 10 13 16 11 32-2 12-12 18-23 19z"/>
  <path fill="#d9813f" d="M38 42C28 14 40 4 52 10c12 7 16 18 14 28zM114 42c10-28-2-38-14-32-12 7-16 18-14 28z"/>
  <path fill="#fbd9b8" d="M44 34c-4-12 0-19 6-15 6 4 8 10 7 16zM108 34c4-12 0-19-6-15-6 4-8 10-7 16z"/>
  <ellipse fill="#b9602a" cx="58" cy="152" rx="17" ry="8"/><ellipse fill="#b9602a" cx="94" cy="152" rx="17" ry="8"/>
  <ellipse fill="#d9813f" cx="76" cy="122" rx="37" ry="33"/>
  <ellipse fill="#fdebd3" cx="76" cy="127" rx="24" ry="26"/>
  <ellipse fill="#d9813f" cx="76" cy="66" rx="50" ry="41"/>
  <ellipse fill="#fdebd3" cx="76" cy="80" rx="35" ry="24"/>
  <ellipse fill="#f49b86" cx="42" cy="80" rx="9" ry="6"/><ellipse fill="#f49b86" cx="110" cy="80" rx="9" ry="6"/>
  <ellipse fill="#4a2a1a" cx="76" cy="71" rx="6" ry="4.500"/>
  <g class="calm">
    <circle fill="#3a2115" cx="55" cy="62" r="7"/><circle fill="#3a2115" cx="97" cy="62" r="7"/>
    <circle fill="#fff" cx="57.500" cy="59.500" r="2.500"/><circle fill="#fff" cx="99.500" cy="59.500" r="2.500"/>
    <path fill="none" stroke="#4a2a1a" stroke-width="3" stroke-linecap="round" d="M66 79q5 7 10 0q5 7 10 0"/>
  </g>
  <g class="glad">
    <path fill="none" stroke="#3a2115" stroke-width="4.500" stroke-linecap="round" d="M47 64q8-11 16 0M89 64q8-11 16 0"/>
    <path fill="#a93b2f" d="M64 79h24q-2 16-12 16t-12-16z"/>
  </g>
  <path fill="#c98a3d" d="M61 118h30c0 16-8 25-15 28-7-3-15-12-15-28z"/>
  <path fill="#77481f" d="M57 119c0-10 8-15 19-15s19 5 19 15c0 3-38 3-38 0zM74 98h5v8h-5z"/>
  <ellipse fill="#d9813f" cx="55" cy="122" rx="9" ry="14" transform="rotate(-35 55 122)"/>
  <ellipse fill="#d9813f" cx="97" cy="122" rx="9" ry="14" transform="rotate(35 97 122)"/>
</g></g>`;
// 쓰는 방법마다 도토리 색이 다르다. [열매, 모자]
const ACORNS = {
  trace: { name: "초록 도토리", colors: ["#9cc653", "#5d7d2b"] },
  copy: { name: "갈색 도토리", colors: ["#c98a3d", "#77481f"] },
  dictation: { name: "황금 도토리", colors: ["#ffcb2e", "#b57a06"] },
};
const acornSvg = (kind, attributes = "") => {
  const [nut, cap] = ACORNS[kind].colors;
  return `<svg viewBox="55 96 42 52" ${attributes}><path fill="${nut}" d="M61 118h30c0 16-8 25-15 28-7-3-15-12-15-28z"/><path fill="${cap}" d="M57 119c0-10 8-15 19-15s19 5 19 15c0 3-38 3-38 0zM74 98h5v8h-5z"/><ellipse fill="#fff" opacity=".45" cx="69" cy="128" rx="2.500" ry="6" transform="rotate(-12 69 128)"/></svg>`;
};
const PAPER_TOP = 60; // 맨 위의 y는 -60이다. 다람쥐와 말풍선이 그 자리에 있다.
const PAPER_WIDTH = 1275; // 획 좌표는 화면 크기와 무관하게 이 폭 기준으로 저장한다.
const ROOF = 66;
const SHEET_ITEMS = 10;
const ROW_CELLS = 10; // 10칸 공책
const ERASER = 48;
const MIN_STEP = 2;
const KEEP_SHEETS = 12; // 글씨를 남겨 두는 장 수. 숫자 집과 저장 공간을 나눠 써서 다 남기지 않는다.
const STORE = "hangul-house-sheet-v1:"; // 뒤에 급과 방법이 붙는다.
const DECK_STORE = "hangul-house-decks-v1";
const PLACE_STORE = "hangul-house-place-v1";
const ACORN_STORE = "hangul-house-acorns-v1";
const SOUND_STORE = "hangul-house-sound-v1";
const COLOR_STORE = "hangul-house-color-v1";
// 하얀 방, 빨간 집, 노란 집 어디에 써도 잘 보이는 진한 색만 둔다.
const COLORS = {
  black: { name: "까만색", value: "#1f1f24" },
  blue: { name: "파란색", value: "#1238b0" },
  pink: { name: "분홍색", value: "#c2186b" },
  green: { name: "초록색", value: "#0b6b34" },
  purple: { name: "보라색", value: "#6a1fb0" },
};
const MIN_LINE = 3; // 이보다 작은 획은 지우다 남은 부스러기로 본다.
const MARKS = { right: "맞음", wrong: "틀림", unsure: "읽기 어려움", empty: "빈칸이 남음" };

const $ = (id) => document.getElementById(id);
const paper = $("paper"), canvas = $("ink"), ring = $("ring");
const ctx = canvas.getContext("2d");
const cssColor = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

// 지금 편 곳. term은 학기, no는 급이고 둘 다 0부터 센다.
let { term, no, mode } = readPlace();
let items, houses, paperHeight; // openSheet가 채운다.
// op: { t: "pen" | "erase", p: [x, y, 굵기, ...], c?: 펜 색깔 } 또는 { t: "clear", prev: 지우거나 바꾸기 전 { turn, round, grades, unlocked } }
let ops = [];
// 문제별 { ink, mark, cells }. cells는 자동 채점한 칸별 결과이고, 어른이 정한 표시에는 없다. ink는 채점할 때의 글씨 지문이라, 글씨가 달라지면 표시와 답이 저절로 숨는다.
let grades = [];
let round = 0; // 모두 지우거나 새 문제를 받으면 새 장이 된다. 한 장에서는 도토리를 한 번만 받는다.
let unlocked = false; // 이 장에서 부모님 확인을 마쳤는지
let busy = false; // 자동 채점이 글씨를 읽는 중인지
let grading = false; // 어른이 채점하는 중인지
// 문제 묶음. seed로 섞는 순서가 정해지고, turns에는 급과 방법마다 몇 번째 장인지 적는다.
const decks = JSON.parse(localStorage.getItem(DECK_STORE)) ?? { seed: Math.floor(Math.random() * 1e9), turns: {} };
const acorns = JSON.parse(localStorage.getItem(ACORN_STORE)) ?? []; // { sheet, name, mode, date }
let soundOn = localStorage.getItem(SOUND_STORE) !== "off";
let penColor = localStorage.getItem(COLOR_STORE) ?? "black";
let tool = "pen";
let current = null; // { id, op, rect }

function readPlace() {
  const saved = JSON.parse(localStorage.getItem(PLACE_STORE)) ?? {};
  return LESSONS[saved.term]?.sheets[saved.no] && saved.mode in MODES ? saved : { term: 0, no: 0, mode: "trace" };
}
const sheetKey = () => `${term + 1}-${no + 1}-${mode}`;
const turnNow = () => decks.turns[sheetKey()] ?? 0;
const sheetName = () => `${LESSONS[term].name} ${no + 1}급`;

// ---- 문제 나눠 주기: 한 묶음을 다 쓸 때까지 같은 문제가 나오지 않는다 ----

// 글자로 정해지는 난수. 같은 글자면 늘 같은 순서가 나와서, 지금 몇 번째 장인지만 저장하면 된다.
function randomFrom(text) {
  let h = 2166136261;
  for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = (h + 0x6d2b79f5) | 0;
    let v = Math.imul(h ^ (h >>> 15), 1 | h);
    v = (v + Math.imul(v ^ (v >>> 7), 61 | v)) ^ v;
    return ((v ^ (v >>> 14)) >>> 0) / 4294967296;
  };
}
function shuffled(pool, text) {
  const list = [...pool], random = randomFrom(text);
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}
// 그 급의 turn번째 장(0부터). 세 가지 방법이 같은 순서로 나와서, 따라 쓴 것을 그대로 받아쓸 수 있다.
function deal(pool, turn) {
  if (pool.length <= SHEET_ITEMS) return pool; // 학교 급수표처럼 딱 한 장이면 적힌 순서대로
  const list = [];
  for (let cycle = 0; list.length < (turn + 1) * SHEET_ITEMS; cycle++) {
    const next = shuffled(pool, `${decks.seed}/${term}/${no}/${cycle}`);
    // 묶음이 바뀌는 장에서 같은 문제가 겹치지 않게, 이미 들어간 문제는 뒤로 미룬다.
    const begun = list.slice(Math.floor(list.length / SHEET_ITEMS) * SHEET_ITEMS);
    list.push(...next.filter((text) => !begun.includes(text)), ...next.filter((text) => begun.includes(text)));
  }
  // 짧은 것부터 놓으면 쓰기도 쉽고 집이 둘씩 나란히 선다.
  return list.slice(turn * SHEET_ITEMS, (turn + 1) * SHEET_ITEMS).sort((a, b) => a.length - b.length);
}

// ---- 저장: 점 하나를 글자 세 개로 줄여 담는다. 좌표는 0.5 단위다 ----

const PACK_FROM = 0x4e00, PACK_SHIFT = 200;
const pack = (p) => p.reduce((text, v, i) => text + String.fromCharCode(PACK_FROM + Math.max(0, Math.round(v * 2) + (i % 3 === 2 ? 0 : PACK_SHIFT))), "");
const unpack = (text) => Array.from(text, (c, i) => (c.charCodeAt(0) - PACK_FROM - (i % 3 === 2 ? 0 : PACK_SHIFT)) / 2);

function load() {
  const saved = JSON.parse(localStorage.getItem(STORE + sheetKey()));
  ops = [];
  grades = [];
  round = Date.now();
  unlocked = false;
  // 급수표를 바꿨으면 예전 글씨는 칸이 맞지 않아서 버린다.
  if (saved?.text !== items.join("|")) return;
  ops = saved.ops.map(({ p, ...op }) => ({ ...op, p: unpack(p) }));
  ({ grades, round, unlocked } = saved);
}

function write(key, value) {
  for (;;) {
    try {
      localStorage.setItem(key, value);
      return;
    } catch (error) {
      const oldest = savedSheets().findLast(({ name }) => name !== STORE + sheetKey());
      if (!oldest) throw error;
      localStorage.removeItem(oldest.name);
    }
  }
}
// 최근에 쓴 것부터
const savedSheets = () => Object.keys(localStorage).filter((name) => name.startsWith(STORE))
  .map((name) => ({ name, used: JSON.parse(localStorage.getItem(name)).used })).sort((a, b) => b.used - a.used);

function save() {
  try {
    write(PLACE_STORE, JSON.stringify({ term, no, mode }));
    write(DECK_STORE, JSON.stringify(decks));
    write(ACORN_STORE, JSON.stringify(acorns));
    const active = activeOps();
    if (active.length) {
      write(STORE + sheetKey(), JSON.stringify({
        used: Date.now(), text: items.join("|"), round, grades, unlocked, ops: active.map((op) => ({ ...op, p: pack(op.p) })),
      }));
      savedSheets().slice(KEEP_SHEETS).forEach(({ name }) => localStorage.removeItem(name));
    } else {
      localStorage.removeItem(STORE + sheetKey());
    }
    $("notice").hidden = true;
  } catch {
    $("notice").hidden = false;
  }
}

const activeOps = () => ops.slice(ops.findLastIndex((op) => op.t === "clear") + 1);

function commit() {
  $("undo").disabled = !ops.length;
  $("clear").disabled = !activeOps().length;
  renderGrades();
  save();
  readAhead();
}

// ---- 공책 그리기 ----

// 열 칸이 넘는 문장은 낱말 사이에서 줄을 바꾼다. 줄 끝의 빈칸은 쓰지 않는다.
function wrap(text) {
  const lines = [""];
  for (const word of text.split(" ")) {
    const line = lines.at(-1);
    if (line && line.length + 1 + word.length <= ROW_CELLS) lines[lines.length - 1] += ` ${word}`;
    else lines.push(...word.match(new RegExp(`.{1,${ROW_CELLS}}`, "g")));
  }
  return lines.filter(Boolean);
}

// 짧은 낱말은 큰 칸으로 둘씩 세우고, 문장은 한 줄에 하나씩 놓는다.
// 집의 폭은 늘 칸 수 × 칸 크기다. 지붕의 번호, 단추, 답이 그 폭에 들어가도록 칸 크기를 정했다.
const isShort = (text) => text !== undefined && text.length <= 4;
const cellSize = (text) => text.length <= 3 ? 160 : text.length === 4 ? 128 : 112;
function layout() {
  let top = 206 - ROOF;
  houses = [];
  for (let i = 0; i < items.length;) {
    const row = items.slice(i, i + (isShort(items[i]) && isShort(items[i + 1]) ? 2 : 1)).map((text, k) => {
      const size = cellSize(text), lines = wrap(text), columns = Math.max(...lines.map((line) => line.length));
      return { text, size, lines, columns, x: isShort(text) ? 92 + k * 612 : 77, width: columns * size, height: lines.length * size };
    });
    const bottom = top + ROOF + Math.max(...row.map(({ height }) => height));
    for (const { text, size, lines, columns, x, width, height } of row) {
      const y = bottom - height, cells = [], rests = [];
      lines.forEach((line, r) => {
        for (let c = 0; c < columns; c++) {
          const spot = { x: x + c * size, y: y + r * size, size };
          if (c < line.length) cells.push({ char: line[c], ...spot });
          else rests.push(spot); // 줄이 먼저 끝나서 쓰지 않는 칸
        }
      });
      houses.push({ text, x, y, width, height, cells, rests, row: top });
    }
    i += row.length;
    top = bottom + 42;
  }
  paperHeight = top + PAPER_TOP;
}

const leftPercent = (x) => `${x / PAPER_WIDTH * 100}%`;
const topPercent = (y) => `${(y + PAPER_TOP) / paperHeight * 100}%`;
function pin(node, x, y, width, height) {
  Object.assign(node.style, { left: leftPercent(x), top: topPercent(y), width: leftPercent(width), height: `${height / paperHeight * 100}%` });
}
const toCell = ({ x, y, size }, [a, b]) => [Math.round((x + a * size / 100) * 10) / 10, Math.round((y + b * size / 100) * 10) / 10];
const toPath = (cell, points) => `M${points.map((point) => toCell(cell, point).join(" ")).join("L")}`;

// 흐린 글자와 획 번호
function drawGuide(cell) {
  const strokes = HANGUL.strokes(cell.char), { size } = cell;
  if (!strokes.length) { // 획 데이터가 없는 글자
    return `<text x="${cell.x + size / 2}" y="${cell.y + size * .78}" style="font-size:${size * .8}px;text-anchor:middle;fill:#c9d1d8">${escapeText(cell.char)}</text>`;
  }
  const r = size * .068, used = [];
  const starts = HANGUL.isSign(cell.char) ? [] : strokes.map(({ points }, i) => {
    // 시작점에 가까우면서 다른 번호와 겹치지 않고 칸을 벗어나지 않는 자리를 찾는다.
    const [a, b] = [points[0], points[Math.min(2, points.length - 1)]], [sx, sy] = toCell(cell, a);
    const ahead = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const inside = (v, from) => Math.min(Math.max(v, from + r + 1), from + size - r - 1);
    const spots = [.7, 1.3, 2, 2.7].flatMap((far) => [180, 135, -135, 90, -90, 45, -45].map((turn) => {
      const angle = ahead + turn / 180 * Math.PI;
      return [inside(sx + Math.cos(angle) * far * r, cell.x), inside(sy + Math.sin(angle) * far * r, cell.y)];
    }));
    const [x, y] = spots.find((spot) => used.every((u) => Math.hypot(u[0] - spot[0], u[1] - spot[1]) >= r * 2)) ?? spots[0];
    used.push([x, y]);
    return `<g class="start"><circle cx="${x}" cy="${y}" r="${r}"/><text x="${x}" y="${y + r * .62}" style="font-size:${r * 1.7}px">${i + 1}</text></g>`;
  });
  return `<path class="guide" stroke-width="${size * .075}" d="${strokes.map(({ points }) => toPath(cell, points)).join("")}"/>${starts.join("")}`;
}
const escapeText = (text) => text.replace(/[&<]/g, (c) => c === "&" ? "&amp;" : "&lt;");

function drawCell(cell) {
  const { x, y, size, char } = cell, gap = char === " ", shown = mode !== "dictation";
  return `<g class="cell${gap && shown ? " gap" : ""}"><rect x="${x}" y="${y}" width="${size}" height="${size}"/>
    ${gap && shown
      ? `<path class="gap-mark" d="M${x + size * .36} ${y + size * .72}l${size * .14} ${size * .14}l${size * .14} ${-size * .14}"/>`
      : `<path class="cross" d="M${x + size / 2} ${y + 4}v${size - 8}M${x + 4} ${y + size / 2}h${size - 8}"/>`}
    ${!gap && mode === "trace" ? drawGuide(cell) : ""}</g>`;
}

// 지붕의 단추. 한 글자 집에서는 그림만 보여 준다.
const PLAY_WIDTH = { trace: 168, copy: 0, dictation: 112 };
const isTiny = ({ cells }) => cells.length === 1;
const playSpot = (house) => isTiny(house) ? { from: 62, width: 46 } : { from: 78, width: PLAY_WIDTH[mode] };
const showFrom = (house) => mode === "copy" ? (isTiny(house) ? 74 : 84) : playSpot(house).from + playSpot(house).width + (isTiny(house) ? 4 : 10);
function renderSheet() {
  const streets = [...new Set(houses.map(({ y, height }) => y + height))]
    .map((y) => `<rect class="street" x="36" y="${y - 6}" width="1203" height="20" rx="10"/>`).join("");
  const rows = [...new Set(houses.map(({ row }) => row))];
  const drawn = houses.map((house, i) => {
    const { x, y, width, height, cells, rests } = house, number = x + (isTiny(house) ? 34 : 42);
    const top = y - ROOF, right = x + width;
    return `<g class="house ${["green", "blue", "purple"][rows.indexOf(house.row) % 3]}" style="--i:${i}">
      <g class="cheer"><circle cx="${right - 44}" cy="${top - 15}" r="6"/><circle cx="${right - 34}" cy="${top - 25}" r="8"/><circle cx="${right - 20}" cy="${top - 29}" r="6"/></g>
      <rect class="chimney" x="${right - 58}" y="${top - 8}" width="26" height="40" rx="5"/>
      <rect class="body" x="${x - 6}" y="${y - 6}" width="${width + 12}" height="${height + 12}" rx="12"/>
      <path class="roof" d="M${x - 8} ${y - 8}L${x + 14} ${top + 6}H${right - 14}L${right + 8} ${y - 8}z"/>
      <circle class="attic" cx="${number}" cy="${y - 32}" r="23"/>
      <text class="no" x="${number}" y="${y - 22}">${i + 1}</text>
      <circle class="circle" cx="${number}" cy="${y - 32}" r="25"/>
      <text class="show" x="${x + showFrom(house)}" y="${y - 17}"></text>
      ${rests.map(({ x, y, size }) => `<g class="cell gap"><rect x="${x}" y="${y}" width="${size}" height="${size}"/></g>`).join("")}${cells.map(drawCell).join("")}
    </g>`;
  }).join("");
  paper.style.setProperty("--height", paperHeight);
  const view = `0 ${-PAPER_TOP} ${PAPER_WIDTH} ${paperHeight}`;
  $("sheet").setAttribute("viewBox", view);
  $("demo").setAttribute("viewBox", view);
  $("sheet").innerHTML = `${SHEET_STYLE}${MASCOT}
    <path fill="#fff" d="M238-46h766a30 30 0 0 1 30 30v82a30 30 0 0 1-30 30h-766a30 30 0 0 1-30-30v-34l-22-14 22-14v-20a30 30 0 0 1 30-30z"/>
    <rect fill="#fff" x="1052" y="-46" width="144" height="142" rx="30"/>
    ${acornSvg(mode, `x="1092" y="-34" width="64" height="79"`)}
    <text class="count" x="1124" y="82">${acorns.length}개</text>
    <text class="say" x="244" y="14"></text><text class="more" x="244" y="66"></text>${streets}${drawn}`;
  pin($("book-open"), 1052, -46, 144, 142);
  renderButtons();
}

const ICONS = {
  trace: [`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5l11 7-11 7z"/></svg>`, "순서 보기"],
  dictation: [`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500z"/><path fill="none" d="M15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a7.800 7.800 0 0 1 0 11"/></svg>`, "듣기"],
};
let markButtons = [], playButtons = [];
function renderButtons() {
  const make = (className, run) => houses.map((house, i) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = className;
    button.addEventListener("click", () => run(i));
    $("marks").append(button);
    return button;
  });
  $("marks").replaceChildren();
  markButtons = make("mark", tapHouse);
  playButtons = PLAY_WIDTH[mode] ? make("play", mode === "trace" ? (i) => demoHouse(i) : sayItem) : [];
  houses.forEach((house, i) => {
    const { x, y } = house, { from, width } = playSpot(house);
    pin(markButtons[i], x - 8, y - ROOF, house.width + 16, ROOF + house.height + 8);
    if (!playButtons[i]) return;
    pin(playButtons[i], x + from, y - 57, width, 50);
    playButtons[i].innerHTML = ICONS[mode][0] + (isTiny(house) ? "" : ICONS[mode][1]);
    playButtons[i].setAttribute("aria-label", `${i + 1}번 ${mode === "trace" ? "쓰는 순서 보기" : "듣기"}`);
  });
}

// 다람쥐가 말한다. 화면을 읽어 주는 기능에도 같은 말을 전한다.
function speak(say, more, mood) {
  document.querySelector("#sheet .say").textContent = say;
  document.querySelector("#sheet .more").textContent = more;
  document.querySelector("#sheet .mascot").dataset.mood = mood;
  $("score").textContent = `${say} ${more}`;
}

// 급 목록. 도토리를 받은 급에는 표시를 붙인다.
function renderLevels() {
  const done = new Set(acorns.map(({ sheet }) => sheet.split("@")[0]));
  $("level").innerHTML = LESSONS.map(({ name, sheets }, t) => `<optgroup label="${name}">${sheets.map(({ title }, n) =>
    `<option value="${t}-${n}">${n + 1}급 ${escapeText(title)}${done.has(`${t + 1}-${n + 1}-${mode}`) ? " ✓" : ""}</option>`).join("")}</optgroup>`).join("");
  $("level").value = `${term}-${no}`;
  $("level-name").textContent = `${term + 1}학기 ${no + 1}급`;
  for (const b of $("modes").children) b.setAttribute("aria-pressed", String(b.dataset.mode === mode));
}

function openSheet() {
  stopDemo();
  stopSpeech();
  $("tip").hidden = true;
  grading = false;
  items = deal(LESSONS[term].sheets[no].items, turnNow());
  load();
  renderLevels();
  drawSheet();
  commit();
  checkVoice();
}
function drawSheet() {
  layout();
  renderSheet();
  fitCanvas();
}
function goTo(place) {
  if (!current && !busy) ({ term, no, mode } = { term, no, mode, ...place });
  openSheetIfIdle();
  scrollTo(0, 0);
}
function openSheetIfIdle() {
  if (current || busy) renderLevels(); // 쓰는 도중에 누르면 고른 값을 되돌려 놓는다.
  else openSheet();
}
$("level").addEventListener("change", (e) => {
  const [t, n] = e.target.value.split("-").map(Number);
  goTo({ term: t, no: n });
});
$("modes").addEventListener("click", (e) => {
  const next = e.target.closest("button")?.dataset.mode;
  if (next && next !== mode) goTo({ mode: next });
});

// ---- 필기 ----

function dip(c, op) {
  c.globalCompositeOperation = op.t === "erase" ? "destination-out" : "source-over";
  c.strokeStyle = c.fillStyle = COLORS[op.c ?? "black"].value;
}

// n번째 점까지 이어지는 조각만 그린다. 쓰는 중과 다시 그릴 때 같은 함수를 써서 모양이 같다.
function drawPoint(c, op, n) {
  const { p } = op, i = n * 3, x = p[i], y = p[i + 1];
  dip(c, op);
  c.beginPath();
  if (n === 0) {
    c.arc(x, y, p[2] / 2, 0, Math.PI * 2);
    c.fill();
    return;
  }
  const px = p[i - 3], py = p[i - 2];
  if (n === 1) c.moveTo(px, py);
  else c.moveTo((p[i - 6] + px) / 2, (p[i - 5] + py) / 2);
  c.quadraticCurveTo(px, py, (px + x) / 2, (py + y) / 2);
  c.lineWidth = p[i - 1];
  c.stroke();
}

function drawEnd(c, op) {
  const { p } = op, i = p.length - 3;
  if (i < 3) return;
  dip(c, op);
  c.beginPath();
  c.moveTo((p[i - 3] + p[i]) / 2, (p[i - 2] + p[i + 1]) / 2);
  c.lineTo(p[i], p[i + 1]);
  c.lineWidth = p[i + 2];
  c.stroke();
}

function redraw(c = ctx) {
  const { width, height } = c.canvas, scale = width / PAPER_WIDTH;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, width, height);
  c.setTransform(scale, 0, 0, scale, 0, PAPER_TOP * scale);
  c.lineCap = c.lineJoin = "round";
  for (const op of activeOps()) {
    for (let n = 0; n < op.p.length / 3; n++) drawPoint(c, op, n);
    if (op !== current?.op) drawEnd(c, op);
  }
}

// 저장할 때와 같은 0.5 단위로 맞춰야 다시 열었을 때 글씨 지문이 같다.
const half = (v) => Math.round(v * 2) / 2;
function addPoint(e) {
  const { op, rect } = current, { p } = op;
  const k = PAPER_WIDTH / rect.width;
  const x = half((e.clientX - rect.left) * k), y = half((e.clientY - rect.top) * k - PAPER_TOP);
  if (p.length && Math.hypot(x - p.at(-3), y - p.at(-2)) < MIN_STEP) return;
  p.push(x, y, op.t === "erase" ? ERASER : half(3.5 + e.pressure * 6));
  drawPoint(ctx, op, p.length / 3 - 1);
}

function moveRing(e) {
  ring.hidden = tool !== "erase" || e.pointerType === "touch";
  if (ring.hidden) return;
  const rect = canvas.getBoundingClientRect();
  const size = ERASER * rect.width / PAPER_WIDTH;
  ring.style.width = ring.style.height = `${size}px`;
  ring.style.transform = `translate(${e.clientX - rect.left - size / 2}px, ${e.clientY - rect.top - size / 2}px)`;
}

function bounds({ p }) {
  let l = Infinity, t = Infinity, r = -Infinity, b = -Infinity;
  for (let i = 0; i < p.length; i += 3) {
    const h = p[i + 2] / 2;
    l = Math.min(l, p[i] - h); r = Math.max(r, p[i] + h);
    t = Math.min(t, p[i + 1] - h); b = Math.max(b, p[i + 1] + h);
  }
  return { l, t, r, b };
}

// 빈 곳만 문지른 지우개질은 기록하지 않는다. 남기면 되돌리기가 헛돈다.
function touchesInk(eraser) {
  const a = bounds(eraser);
  return activeOps().some((op) => {
    if (op.t !== "pen") return false;
    const b = bounds(op);
    return a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b;
  });
}

// ---- 채점: 칸별로 획을 모으고, 지운 부분을 잘라내고, 적혀야 할 글자와 견준다 ----

// 획의 한가운데가 들어 있는 칸. 칸을 조금 벗어난 획은 가까운 칸으로 본다.
function cellAt(op) {
  const { l, t, r, b } = bounds(op), cx = (l + r) / 2, cy = (t + b) / 2;
  let best = null, near = 24;
  houses.forEach(({ cells }, i) => cells.forEach(({ x, y, size }, k) => {
    const off = Math.hypot(Math.max(x - cx, 0, cx - x - size), Math.max(y - cy, 0, cy - y - size));
    if (off < near) [best, near] = [[i, k], off];
  }));
  return best;
}

// 빠르게 그은 획은 점 사이가 멀어서, 지우개로 자를 수 있게 3 간격으로 채운다.
function toLine({ p }) {
  const line = [p[0], p[1]];
  for (let i = 3; i < p.length; i += 3) {
    const dx = p[i] - p[i - 3], dy = p[i + 1] - p[i - 2], n = Math.ceil(Math.hypot(dx, dy) / 3);
    for (let k = 1; k <= n; k++) line.push(p[i - 3] + dx * k / n, p[i - 2] + dy * k / n);
  }
  return line;
}

function segmentDistance(x, y, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / Math.max(dx * dx + dy * dy, 1e-6)));
  return Math.hypot(x - ax - t * dx, y - ay - t * dy);
}

function cut(line, { p }, area) {
  const erased = (x, y) => {
    if (x < area.l || x > area.r || y < area.t || y > area.b) return false;
    for (let i = 0; i < p.length; i += 3) {
      const j = Math.max(0, i - 3);
      if (segmentDistance(x, y, p[j], p[j + 1], p[i], p[i + 1]) < ERASER / 2) return true;
    }
    return false;
  };
  const pieces = [];
  let piece = [];
  for (let i = 0; i < line.length; i += 2) {
    if (!erased(line[i], line[i + 1])) piece.push(line[i], line[i + 1]);
    else if (piece.length) {
      pieces.push(piece);
      piece = [];
    }
  }
  if (piece.length) pieces.push(piece);
  return pieces;
}

function extent(lines) {
  let l = Infinity, t = Infinity, r = -Infinity, b = -Infinity;
  for (const line of lines) {
    for (let i = 0; i < line.length; i += 2) {
      l = Math.min(l, line[i]); r = Math.max(r, line[i]);
      t = Math.min(t, line[i + 1]); b = Math.max(b, line[i + 1]);
    }
  }
  return { cx: (l + r) / 2, cy: (t + b) / 2, size: Math.max(r - l, b - t) };
}

// 문제별, 칸별 획 목록
function readCells() {
  const cells = houses.map((house) => house.cells.map(() => []));
  for (const op of activeOps()) {
    if (op.t === "pen") {
      const at = cellAt(op);
      if (at) cells[at[0]][at[1]].push(toLine(op));
      continue;
    }
    const area = bounds(op);
    houses.forEach(({ x, y, width, height }, i) => {
      if (area.l > x + width + 60 || area.r < x - 60 || area.t > y + height + 60 || area.b < y - 60) return;
      cells[i] = cells[i].map((lines) => lines.flatMap((line) => cut(line, op, area)));
    });
  }
  // 점을 찍기만 한 마침표는 아주 작다. 지우개가 남긴 부스러기만 버린다.
  const erased = activeOps().some((op) => op.t === "erase");
  return cells.map((house) => house.map((lines) => erased ? lines.filter((line) => extent([line]).size >= MIN_LINE) : lines));
}

// 0은 글씨 없음
function fingerprint(cells) {
  let h = 0;
  cells.forEach((lines, k) => {
    for (const line of lines) {
      h = (Math.imul(h, 31) + k + 1) | 0;
      for (const v of line) h = (Math.imul(h, 31) + Math.round(v * 10)) | 0;
    }
  });
  return h || (cells.some((lines) => lines.length) ? 1 : 0);
}

// 문제 하나를 자동으로 채점한다. 칸마다 judge.js가 읽은 결과를 모은다.
const SCORE = { right: 2, unsure: 1, empty: 0, wrong: 0 };
function judgeHouse(i, ink) {
  const { cells } = houses[i], held = ink.map((lines) => [...lines]), results = cells.map((cell, k) => judgeCell(ink[k], cell));
  const loose = new Set(), score = (...list) => list.reduce((sum, { mark }) => sum + SCORE[mark], 0);
  // 옆 칸에 걸친 획은 어느 글자의 것인지 헷갈린다. 옮겨 보고 더 잘 맞으면 그쪽 획으로 본다.
  cells.forEach(({ x, size, y }, k) => {
    for (const line of ink[k]) {
      const { cx } = extent([line]), to = cx < x + size * .15 ? k - 1 : cx > x + size * .85 ? k + 1 : -1;
      if (cells[to]?.y !== y || results[k].mark === "right") continue;
      const from = held[k].filter((l) => l !== line), into = [...held[to], line];
      const after = [judgeCell(from, cells[k]), judgeCell(into, cells[to])];
      if (score(...after) > score(results[k], results[to])) [held[k], held[to], results[k], results[to]] = [from, into, ...after];
      else loose.add(k).add(to);
    }
  });
  for (const k of loose) if (results[k].mark === "wrong") results[k].mark = "unsure";
  const marks = settle(results);
  // 써야 할 칸이 비었으면 아직 덜 쓴 것이다. 띄어 쓸 칸에 글자를 써서 밀린 것은 틀린 답이다.
  const shifted = cells.some(({ char }, k) => char === " " && marks[k] === "wrong");
  const mark = marks.includes("empty") && !shifted ? "empty"
    : marks.includes("wrong") || marks.includes("empty") ? "wrong" : marks.includes("unsure") ? "unsure" : "right";
  return { mark, cells: marks };
}

// 쓰다가 잠깐 쉬는 동안 한 칸씩 미리 읽어 둔다. 그래서 채점을 누르면 오래 기다리지 않는다.
let aheadTimer;
function readAhead(wait = 1200) {
  clearTimeout(aheadTimer);
  aheadTimer = setTimeout(() => {
    if (current || busy || grading) return;
    const sheet = readCells();
    for (let i = 0; i < sheet.length; i++) {
      const k = sheet[i].findIndex((lines, n) => lines.length && !hasRead(lines, houses[i].cells[n]));
      if (k < 0) continue;
      judgeCell(sheet[i][k], houses[i].cells[k]);
      return readAhead(80);
    }
  }, wait);
}

// 써야 할 칸을 다 채웠는지
const isFull = (cells, i) => houses[i].cells.every(({ char }, k) => char === " " || cells[k].length);

// ---- 어른 채점: 부모님 확인을 마치면 집을 눌러 맞음과 틀림을 정한다 ----

function setGrading(on) {
  grading = on;
  paper.classList.toggle("grading", on);
  $("grade-bar").hidden = !on;
  $("grade-bar").classList.toggle("by-hand", on);
  $("grade").setAttribute("aria-pressed", String(on));
  $("grade-help").textContent = "집을 누르면 맞음, 한 번 더 누르면 틀림이에요.";
}
function startGrading() {
  stopDemo();
  $("tip").hidden = true;
  setGrading(true);
  commit();
}
function endGrading() {
  setGrading(false);
  showGrades();
}
// 채점한 결과를 보여 주고, 모두 맞았으면 도토리를 준다.
function showGrades() {
  commit();
  $("grade-bar").hidden = false; // 모두 맞았을 때도 어른이 고칠 수 있다.
  $("grade-help").textContent = $("sheet").querySelector('.house[data-mark="unsure"]') ? "노란 집은 틀린 것이 아니라 읽기 어려운 거예요. 부모님이 봐 주세요." : "채점은 부모님이 고칠 수 있어요.";
  scrollTo(0, 0);
  $("sheet").classList.add("reveal");
  setTimeout(() => $("sheet").classList.remove("reveal"), 1500);
  playGrades();
  if (award()) celebrate(1700);
}
function mark(i, cells, to) {
  grades[i] = { ink: fingerprint(cells), mark: to };
}
function tapHouse(i) {
  const cells = readCells()[i], ink = fingerprint(cells), now = grades[i]?.ink === ink ? grades[i].mark : null;
  if (!ink) {
    $("grade-help").textContent = `${i + 1}번은 아직 쓰지 않았어요.`;
    return;
  }
  // 빈칸이 있으면 틀림부터 나온다. 칸을 벗어나게 쓴 글씨일 수도 있어서 한 번 더 누르면 맞음이 된다.
  const full = isFull(cells, i), [first, second] = full ? ["right", "wrong"] : ["wrong", "right"];
  mark(i, cells, now === first ? second : first);
  $("grade-help").textContent = `${i + 1}번: ${full ? "" : "빈칸이 있어요. "}${MARKS[grades[i].mark]}`;
  if (grades[i].mark === "right") play([[784, 0], [1047, .09]]);
  commit();
}
// 아직 정하지 않은 집만 한꺼번에 맞음으로 한다. 틀린 것만 골라 누르면 된다.
$("grade-all").addEventListener("click", () => {
  let skipped = 0;
  readCells().forEach((cells, i) => {
    if (!fingerprint(cells) || !isFull(cells, i)) skipped++;
    else if (grades[i]?.ink !== fingerprint(cells) || !["right", "wrong"].includes(grades[i].mark)) mark(i, cells, "right");
  });
  play([[784, 0], [1047, .09]]);
  commit();
  $("grade-help").textContent = skipped ? `빈칸이 있는 집 ${skipped}개는 빼고 맞음으로 했어요.` : "모두 정했어요. 틀린 집이 있으면 눌러 주세요.";
});
$("grade-done").addEventListener("click", endGrading);
function askGrading() {
  if (unlocked) startGrading();
  else askParent();
}
$("grade-hand").addEventListener("click", askGrading);

// ---- 자동 채점: 읽기 어려운 것은 노랗게 두고, 어른이 모두 고칠 수 있다 ----

$("grade").addEventListener("click", async () => {
  if (current || busy) return;
  if (grading) return endGrading();
  stopDemo();
  $("tip").hidden = true;
  busy = true;
  speak("글씨를 읽고 있어요.", "잠깐만 기다려 주세요.", "hello");
  const sheet = readCells();
  for (let i = 0; i < sheet.length; i++) {
    const ink = fingerprint(sheet[i]);
    // 글씨가 그대로면 어른이 정한 표시를 지킨다.
    if (!ink || (grades[i]?.ink === ink && !grades[i].cells)) continue;
    await new Promise((next) => setTimeout(next)); // 읽는 동안 화면이 멈추지 않게 한다.
    grades[i] = { ink, ...judgeHouse(i, sheet[i]) };
  }
  busy = false;
  showGrades();
});

// ---- 부모님 확인: 채점하면 도토리를 받을 수 있어서, 저학년이 못 푸는 곱셈으로 막는다 ----

let product = 0, typed = "";

// 23~89 가운데 일의 자리가 3 이상인 수 × 6~9. 늘 받아올림이 있고 답은 세 자리다.
// 틀리면 문제를 바꿔서 찍어 맞히지 못하게 한다.
function newQuestion() {
  const pick = (min, max) => min + Math.floor(Math.random() * (max - min + 1));
  const a = pick(2, 8) * 10 + pick(3, 9), b = pick(6, 9);
  product = a * b;
  $("gate-question").textContent = `${a} × ${b} =`;
  type("");
}
function type(text) {
  typed = text;
  $("gate-answer").textContent = typed;
  $("gate-ok").disabled = typed.length < 3;
}
function askParent() {
  newQuestion();
  $("gate-hint").textContent = "문제를 풀면 채점할 수 있어요.";
  $("gate").showModal();
}
$("gate-keys").addEventListener("click", (e) => {
  const key = e.target.closest("button")?.dataset.key;
  if (key === "back") type(typed.slice(0, -1));
  else if (key && typed.length < 3) type(typed + key);
});
$("gate-ok").addEventListener("click", () => {
  if (Number(typed) !== product) {
    newQuestion();
    $("gate-hint").textContent = "답이 달라요. 새 문제를 풀어 주세요.";
    return;
  }
  unlocked = true; // 이 장을 다 채점할 때까지 다시 묻지 않는다.
  $("gate").close();
  startGrading();
});
$("gate-close").addEventListener("click", () => $("gate").close());

function renderGrades() {
  const count = { right: 0, wrong: 0, unsure: 0, empty: 0, blank: 0, pending: 0 };
  const drawn = document.querySelectorAll("#sheet .house");
  readCells().map(fingerprint).forEach((ink, i) => {
    const grade = ink && grades[i]?.ink === ink ? grades[i] : null, mark = grade?.mark ?? null, shown = mark && mark !== "empty";
    count[mark ?? (ink ? "pending" : "blank")]++;
    drawn[i].dataset.mark = mark ?? "";
    drawn[i].classList.toggle("auto", !!grade?.cells);
    [...drawn[i].querySelectorAll(".cell")].slice(-houses[i].cells.length).forEach((cell, k) => { cell.dataset.mark = grade?.cells?.[k] ?? ""; });
    drawn[i].querySelector(".show").textContent = mode === "copy" || (mode === "dictation" && (shown || grading)) ? items[i] : "";
    markButtons[i].setAttribute("aria-label", `${i + 1}번 ${items[i]} ${mark ? MARKS[mark] : ink ? "채점 전" : "빈칸"}`);
  });
  const total = items.length;
  $("grade").disabled = count.blank === total && !grading;
  if (grading) {
    speak("어른이 채점하고 있어요.", "집을 눌러 맞음과 틀림을 정해 주세요.", "hello");
  } else if (count.right + count.wrong + count.unsure + count.empty === 0) {
    speak(`${sheetName()} ${LESSONS[term].sheets[no].title}`, MODES[mode].hello, "hello");
  } else if (count.right === total) {
    speak(`${total}문제 모두 맞았어요!`, "정말 대단해요! 도토리를 받았어요.", "glad");
  } else {
    speak(`${total}문제 중 ${count.right}개 맞았어요!`, [
      count.empty && `빈칸이 남은 집 ${count.empty}개`,
      count.pending && `채점할 집 ${count.pending}개`,
      count.blank && `안 쓴 집 ${count.blank}개`,
      count.unsure ? "노란 집은 읽기 어려워요" : count.wrong && "빨간 집은 다시 써 봐요",
    ].filter(Boolean).join(" · "), count.right ? "glad" : "hello");
  }
}

// ---- 획순: 안내 글자와 같은 획 데이터를 차례로 긋는다 ----

let demoTimer, demoHouseOpen = -1;
function stopDemo() {
  clearTimeout(demoTimer);
  $("demo").replaceChildren();
  playButtons[demoHouseOpen]?.classList.remove("on");
  demoHouseOpen = -1;
}
function demoCells(cells) {
  stopDemo();
  let at = 150;
  for (const cell of cells) {
    for (const { points } of HANGUL.strokes(cell.char)) {
      const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
      const length = points.reduce((sum, [x, y], i) => i ? sum + Math.hypot(x - points[i - 1][0], y - points[i - 1][1]) : 0, 0);
      const duration = Math.min(900, 180 + length * 6);
      path.setAttribute("d", toPath(cell, points));
      path.setAttribute("pathLength", 1);
      path.setAttribute("stroke-width", cell.size * .085);
      $("demo").append(path);
      path.animate([{ strokeDashoffset: 1, opacity: 1 }, { strokeDashoffset: 0, opacity: 1 }], { duration, delay: at, fill: "forwards", easing: "ease-in-out" });
      at += duration + 160;
    }
    at += 180;
  }
  demoTimer = setTimeout(stopDemo, at + 900);
}
function demoHouse(i) {
  if (demoHouseOpen === i) return stopDemo();
  demoCells(houses[i].cells);
  demoHouseOpen = i;
  playButtons[i].classList.add("on");
}
// 손가락으로 글자 하나를 톡 누르면 그 글자만 보여 준다.
canvas.addEventListener("click", (e) => {
  if (mode !== "trace" || e.pointerType !== "touch") return;
  const rect = canvas.getBoundingClientRect(), k = PAPER_WIDTH / rect.width;
  const x = (e.clientX - rect.left) * k, y = (e.clientY - rect.top) * k - PAPER_TOP;
  const cell = houses.flatMap((house) => house.cells).find((c) => x >= c.x && x < c.x + c.size && y >= c.y && y < c.y + c.size);
  if (cell) demoCells([cell]);
});

// 획을 12점으로 고르게 나눈다.
function sample(points) {
  const at = [0];
  for (let i = 1; i < points.length; i++) at.push(at[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
  return Array.from({ length: 12 }, (_, n) => {
    const want = at.at(-1) * n / 11, i = Math.max(1, at.findIndex((v) => v >= want - 1e-9));
    if (points.length < 2) return points[0];
    const t = (want - at[i - 1]) / Math.max(at[i] - at[i - 1], 1e-9);
    return [0, 1].map((d) => points[i - 1][d] + t * (points[i][d] - points[i - 1][d]));
  });
}
const gapBetween = (a, b) => a.reduce((sum, [x, y], i) => sum + Math.hypot(x - b[i][0], y - b[i][1]), 0) / a.length;
const turning = (points) => points.reduce((sum, [x, y], i) => {
  const [nx, ny] = points[(i + 1) % points.length];
  return sum + x * ny - nx * y;
}, 0);

// 방금 그은 획이 안내 획과 뚜렷하게 다를 때만 부드럽게 알려 준다.
// 이어 쓴 획처럼 어느 안내 획과도 닮지 않은 것은 그냥 둔다.
function orderHint(strokes, drawn) {
  const guides = strokes.map(({ points }) => sample(points)), done = new Set();
  let hint = "";
  for (const points of drawn) {
    const line = sample(points), back = [...line].reverse();
    const next = guides.findIndex((_, i) => !done.has(i));
    if (next < 0) return "";
    const fits = guides.map((guide, i) => ({ i, ahead: gapBetween(line, guide), behind: gapBetween(back, guide), isNew: !done.has(i) }));
    const best = fits.filter((fit) => fit.isNew).reduce((a, b) => Math.min(b.ahead, b.behind) < Math.min(a.ahead, a.behind) ? b : a);
    hint = "";
    const isRing = guides[best.i].length > 2 && Math.hypot(strokes[best.i].points[0][0] - strokes[best.i].points.at(-1)[0], strokes[best.i].points[0][1] - strokes[best.i].points.at(-1)[1]) < 1;
    const fit = Math.min(best.ahead, best.behind);
    if (isRing && Math.hypot(line[0][0] - line[11][0], line[0][1] - line[11][1]) < 22) {
      if (turning(line) > 0) hint = "ㅇ은 위에서 시작해 왼쪽으로 돌려요";
    } else if (fit > 13) { // 이어 썼거나 많이 벗어난 획
      done.add(next);
      continue;
    } else if (best.behind < best.ahead * .5) {
      hint = `${best.i + 1}번은 숫자가 있는 쪽에서 시작해요`;
    }
    if (best.i !== next && Math.min(fits[next].ahead, fits[next].behind) > fit + 10) hint = `${next + 1}번 획을 먼저 써요`;
    done.add(best.i);
  }
  return hint;
}
let tipTimer;
function hintOrder(op) {
  const at = cellAt(op);
  if (!at) return;
  const cell = houses[at[0]].cells[at[1]], { x, y, size } = cell;
  const drawn = activeOps().filter((o) => o.t === "pen" && cellAt(o)?.join() === at.join())
    .map(({ p }) => Array.from({ length: p.length / 3 }, (_, i) => [(p[i * 3] - x) / size * 100, (p[i * 3 + 1] - y) / size * 100]));
  const hint = orderHint(HANGUL.strokes(cell.char), drawn), tip = $("tip");
  tip.hidden = !hint;
  if (!hint) return;
  tip.textContent = hint;
  tip.style.left = leftPercent(Math.min(Math.max(x + size / 2, 220), PAPER_WIDTH - 220));
  tip.style.top = topPercent(y - 6);
  clearTimeout(tipTimer);
  tipTimer = setTimeout(() => { tip.hidden = true; }, 2600);
}

// ---- 읽어 주기: 기기에 들어 있는 한국어 목소리를 쓴다 ----

const synth = window.speechSynthesis;
const koreanVoice = () => {
  const voices = synth?.getVoices().filter(({ lang }) => /^ko\b/i.test(lang.replace("_", "-"))) ?? [];
  // 인터넷이 없어도 읽을 수 있는 목소리를 먼저 쓴다.
  return voices.find((v) => v.localService && v.default) ?? voices.find((v) => v.localService) ?? voices[0];
};
let voiceTimer, speechTimer;
function checkVoice() {
  clearTimeout(voiceTimer);
  if (mode !== "dictation" || koreanVoice()) {
    $("no-voice").hidden = true;
    return;
  }
  // 목소리 목록은 늦게 올 수 있어서 잠깐 기다렸다가 알린다.
  voiceTimer = setTimeout(() => { $("no-voice").hidden = mode !== "dictation" || !!koreanVoice(); }, 1500);
}
synth?.addEventListener?.("voiceschanged", () => { if (koreanVoice()) checkVoice(); });
function stopSpeech() {
  clearTimeout(speechTimer);
  synth?.cancel();
  for (const b of playButtons) b.classList.remove("on");
}
function sayItem(i) {
  const voice = koreanVoice();
  stopSpeech();
  if (!voice) {
    $("no-voice").hidden = false;
    $("no-voice").scrollIntoView({ block: "center" });
    return;
  }
  const words = new SpeechSynthesisUtterance(items[i]), button = playButtons[i];
  words.voice = voice;
  words.lang = voice.lang;
  words.rate = 1;
  const failed = () => {
    button.classList.remove("on");
    speak("소리를 읽어 주지 못했어요.", "듣기를 한 번 더 눌러 보세요.", "hello");
  };
  words.onstart = () => clearTimeout(speechTimer);
  words.onend = () => button.classList.remove("on");
  words.onerror = (e) => {
    clearTimeout(speechTimer);
    if (!["canceled", "interrupted"].includes(e.error)) failed();
  };
  button.classList.add("on");
  speechTimer = setTimeout(failed, 5000);
  synth.speak(words);
  sayItem.last = words; // Safari는 붙들어 두지 않으면 끝났다는 소식이 오지 않을 때가 있다.
}

// ---- 효과음: 파일 없이 실로폰 같은 소리를 만든다 ----

let audio;

// notes: [진동수, 시작(초)] 목록
function play(notes, volume = .2) {
  if (!soundOn) return;
  audio ??= new AudioContext();
  audio.resume(); // iPad는 손으로 누른 순간에만 소리를 켤 수 있고, 화면을 껐다 켜면 다시 멈춰 있다.
  const start = audio.currentTime + .03;
  for (const [frequency, at] of notes) {
    // 4배음을 살짝 얹으면 나무 건반 소리가 난다.
    for (const [ratio, level, length] of [[1, volume, .45], [4, volume / 5, .12]]) {
      const tone = audio.createOscillator(), gain = audio.createGain();
      tone.frequency.value = frequency * ratio;
      gain.gain.setValueAtTime(0, start + at);
      gain.gain.linearRampToValueAtTime(level, start + at + .005);
      gain.gain.exponentialRampToValueAtTime(.0001, start + at + length);
      tone.connect(gain).connect(audio.destination);
      tone.start(start + at);
      tone.stop(start + at + length);
    }
  }
}

// 동그라미가 나타나는 순서(style.css의 80ms 간격)에 맞춰 음이 올라간다. 틀린 집은 소리 없이 지나간다.
function playGrades() {
  const drawn = [...document.querySelectorAll("#sheet .house")];
  const notes = drawn.flatMap((house, i) => house.dataset.mark === "right"
    ? [[523 * 2 ** ((Math.floor(i / 5) * 12 + [0, 2, 4, 7, 9][i % 5]) / 12), i * .08]] : []);
  play(notes, .1);
  if (notes.length === drawn.length) play([[784, 1.15], [1047, 1.27], [1319, 1.39], [1568, 1.51]]);
}

// ---- 도토리 스티커: 한 급을 모두 맞히면 하나 받는다 ----

function award() {
  const sheet = `${sheetKey()}@${round}`;
  const allRight = document.querySelectorAll('#sheet .house[data-mark="right"]').length === items.length;
  if (!allRight || acorns.some((acorn) => acorn.sheet === sheet)) return false;
  acorns.push({ sheet, name: sheetName(), mode, date: Date.now() });
  save();
  renderLevels();
  return true;
}

// 도토리가 가운데에 나타났다가 도토리 칸으로 들어간다. 들어갈 때 개수가 오른다.
function celebrate(delay) {
  const land = () => {
    document.querySelector("#sheet .count").textContent = `${acorns.length}개`;
    play([[1319, 0], [1568, .07], [2093, .14]], .15);
  };
  scrollTo(0, 0);
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return land();
  const prize = document.createElement("div");
  prize.className = "prize";
  prize.innerHTML = acornSvg(mode);
  prize.style.animationDelay = `${delay}ms`;
  prize.addEventListener("animationend", () => {
    prize.remove();
    land();
  });
  paper.append(prize);
}

function renderBook() {
  const total = acorns.length, slots = Math.max(10, Math.ceil(total / 10) * 10), left = slots - total;
  $("book-title").textContent = total ? `도토리 ${total}개를 모았어요!` : "도토리를 모아 봐요!";
  $("book-more").textContent = !total ? "한 급을 모두 맞히면 도토리를 하나 받아요."
    : left ? `${left}개를 더 모으면 ${slots}개가 돼요.` : `${slots}칸을 꽉 채웠어요!`;
  $("book-list").innerHTML = Array.from({ length: slots }, (_, i) => {
    if (i >= total) return `<li class="blank"></li>`;
    const kind = acorns[i].mode, day = new Date(acorns[i].date);
    return `<li>${acornSvg(kind, `role="img" aria-label="${ACORNS[kind].name} ${acorns[i].name}"`)}<span>${day.getMonth() + 1}월 ${day.getDate()}일</span></li>`;
  }).join("");
  $("sound").setAttribute("aria-pressed", String(soundOn));
  $("sound-label").textContent = soundOn ? "소리 켜짐" : "소리 꺼짐";
}
$("book-open").addEventListener("click", () => {
  renderBook();
  $("book").showModal();
});
$("book-close").addEventListener("click", () => $("book").close());

// ---- 도토리 옮기기: 홈 화면 앱마다 저장 공간이 따로라서, 글자로 바꿔 복사하고 붙여넣는다 ----

const ACORN_CODE = "hangul1.";
const toCode = (list) => ACORN_CODE + btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(list))));

function readAcornCode(text) {
  const code = text.replace(/\s/g, "");
  if (!code.startsWith(ACORN_CODE)) return null;
  try {
    const bytes = Uint8Array.from(atob(code.slice(ACORN_CODE.length)), (c) => c.charCodeAt(0));
    const list = JSON.parse(new TextDecoder().decode(bytes));
    const valid = list.every(({ sheet, name, mode, date }) =>
      typeof sheet === "string" && /^[^<>&"]{1,40}$/.test(name) && mode in ACORNS && Number.isFinite(date));
    return valid ? list : null;
  } catch {
    return null; // 일부만 복사된 글자
  }
}

$("move-open").addEventListener("click", () => {
  $("book").close();
  $("move-code").value = $("move-result").textContent = "";
  $("move-copy").disabled = !acorns.length;
  $("move").showModal();
});
$("move-close").addEventListener("click", () => $("move").close());
$("move-copy").addEventListener("click", async () => {
  const code = toCode(acorns);
  try {
    await navigator.clipboard.writeText(code);
    $("move-result").textContent = `도토리 ${acorns.length}개를 복사했어요.`;
  } catch {
    // http 주소로 열었거나 복사를 막아 둔 경우
    $("move-code").value = code;
    $("move-code").select();
    $("move-result").textContent = "위 글자를 모두 골라 복사해 주세요.";
  }
});
$("move-paste").addEventListener("click", () => {
  const list = readAcornCode($("move-code").value);
  if (!list) {
    $("move-result").textContent = "도토리를 찾지 못했어요. 처음부터 끝까지 복사했는지 봐 주세요.";
    return;
  }
  const before = acorns.length;
  for (const { sheet, name, mode, date } of list) {
    if (!acorns.some((acorn) => acorn.sheet === sheet)) acorns.push({ sheet, name, mode, date });
  }
  acorns.sort((a, b) => a.date - b.date);
  save();
  renderLevels();
  document.querySelector("#sheet .count").textContent = `${acorns.length}개`;
  const added = acorns.length - before;
  $("move-code").value = "";
  $("move-result").textContent = added ? `도토리 ${added}개를 가져왔어요. 이제 모두 ${acorns.length}개예요!` : "이미 다 있는 도토리예요.";
  if (added) play([[1319, 0], [1568, .07], [2093, .14]], .15);
});
$("sound").addEventListener("click", () => {
  soundOn = !soundOn;
  localStorage.setItem(SOUND_STORE, soundOn ? "on" : "off");
  renderBook();
  play([[784, 0], [1047, .09]]);
});

// ---- 캡처: 공책, 글씨, 채점 결과를 한 장에 겹치고 맨 위에 날짜를 적는다 ----

async function capture(now) {
  const SCALE = 2, HEADER = 52;
  const layer = (height) => {
    const c = document.createElement("canvas").getContext("2d");
    c.canvas.width = PAPER_WIDTH * SCALE;
    c.canvas.height = height * SCALE;
    return c;
  };
  await document.fonts.ready;
  // 그림으로 바꾼 SVG는 페이지의 글꼴을 못 쓴다. 글자는 빼 두었다가 캔버스에 직접 쓴다.
  const texts = [...$("sheet").querySelectorAll("text")].map((node) => {
    const { fontSize, fontFamily, fill, textAnchor } = getComputedStyle(node);
    return { text: node.textContent, x: +node.getAttribute("x"), y: +node.getAttribute("y"),
      font: `${fontSize} ${fontFamily}`, fill, align: textAnchor === "middle" ? "center" : "left" };
  });
  const svg = $("sheet").cloneNode(true);
  svg.querySelectorAll("text").forEach((node) => node.remove());
  svg.setAttribute("width", PAPER_WIDTH * SCALE);
  svg.setAttribute("height", paperHeight * SCALE);
  const sheet = new Image();
  sheet.src = `data:image/svg+xml,${encodeURIComponent(new XMLSerializer().serializeToString(svg))}`;
  // 지우개는 겹친 층을 모두 지우므로 글씨는 따로 그려서 얹는다.
  const ink = layer(paperHeight);
  redraw(ink);
  await sheet.decode();

  const c = layer(HEADER + paperHeight);
  c.scale(SCALE, SCALE);
  c.fillStyle = cssColor("--sky");
  c.fillRect(0, 0, PAPER_WIDTH, HEADER + paperHeight);
  c.fillStyle = cssColor("--text");
  c.font = `30px ${getComputedStyle(document.body).fontFamily}`;
  c.textAlign = "right";
  c.fillText(now.toLocaleString("ko-KR", {
    year: "numeric", month: "long", day: "numeric", weekday: "long", hour: "numeric", minute: "2-digit",
  }), 1190, 40);
  c.textAlign = "left";
  c.fillText(`${sheetName()} ${MODES[mode].name}`, 77, 40);
  c.drawImage(sheet, 0, HEADER, PAPER_WIDTH, paperHeight);
  c.translate(0, HEADER + PAPER_TOP);
  for (const { text, x, y, font, fill, align } of texts) {
    c.font = font;
    c.fillStyle = fill;
    c.textAlign = align;
    c.fillText(text, x, y);
  }
  c.drawImage(ink.canvas, 0, -PAPER_TOP, PAPER_WIDTH, paperHeight);
  return new Promise((done) => c.canvas.toBlob(done, "image/png"));
}

$("capture").addEventListener("click", async () => {
  if (current || busy || $("shot").open) return;
  const now = new Date(), two = (n) => String(n).padStart(2, "0");
  const url = URL.createObjectURL(await capture(now));
  $("shot-image").src = $("shot-save").href = url;
  $("shot-save").download =
    `${sheetName().replace(" ", "")}_${MODES[mode].name}_${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}_${two(now.getHours())}${two(now.getMinutes())}.png`;
  await $("shot-image").decode(); // 큰 그림이라 기다리지 않으면 Safari에서 빈 창이 먼저 뜬다.
  $("shot").showModal();
});
$("shot-close").addEventListener("click", () => $("shot").close());
$("shot").addEventListener("close", () => URL.revokeObjectURL($("shot-image").src));

canvas.addEventListener("pointerdown", (e) => {
  // 손가락은 스크롤 전용이라 손바닥이 닿아도 글씨가 써지지 않는다.
  if (current || busy || e.pointerType === "touch" || e.button !== 0) return;
  if (!grading) $("grade-bar").hidden = true;
  stopDemo();
  $("tip").hidden = true;
  canvas.setPointerCapture(e.pointerId);
  current = { id: e.pointerId, op: tool === "pen" ? { t: "pen", c: penColor, p: [] } : { t: "erase", p: [] }, rect: canvas.getBoundingClientRect() };
  ops.push(current.op);
  addPoint(e);
  moveRing(e);
});

canvas.addEventListener("pointermove", (e) => {
  if (current && e.pointerId !== current.id) return;
  moveRing(e);
  if (!current) return;
  const batch = e.getCoalescedEvents?.() ?? [];
  for (const point of batch.length ? batch : [e]) addPoint(point);
});

function finish(e) {
  if (e.pointerId !== current?.id) return;
  const { op } = current;
  current = null;
  drawEnd(ctx, op);
  if (op.t === "erase" && !touchesInk(op)) ops.pop();
  if (e.pointerType !== "mouse") ring.hidden = true;
  commit();
  if (op.t === "pen" && mode === "trace") hintOrder(op);
}
canvas.addEventListener("pointerup", finish);
canvas.addEventListener("pointercancel", finish);
canvas.addEventListener("pointerleave", () => { if (!current) ring.hidden = true; });

// touch-action은 펜슬과 손가락을 구분하지 못한다. 펜슬로 쓰는 동안의 스크롤은 여기서 막는다.
for (const type of ["touchstart", "touchmove"]) {
  canvas.addEventListener(type, (e) => {
    const stylus = [...e.changedTouches].some((t) => t.touchType === "stylus");
    if ((current || stylus) && e.cancelable) e.preventDefault();
  }, { passive: false });
}

const toolButtons = document.querySelectorAll("[data-tool]");
const palette = $("palette"), penButton = document.querySelector('[data-tool="pen"]');

function selectTool(name) {
  tool = name;
  for (const b of toolButtons) b.setAttribute("aria-pressed", String(b.dataset.tool === name));
  paper.classList.toggle("erasing", name === "erase");
}
function showPalette(open) {
  palette.hidden = !open;
  penButton.setAttribute("aria-expanded", String(open));
}
function selectColor(name) {
  penColor = name;
  localStorage.setItem(COLOR_STORE, name);
  document.documentElement.style.setProperty("--pen", COLORS[name].value);
  for (const b of palette.children) b.setAttribute("aria-pressed", String(b.dataset.color === name));
}
for (const button of toolButtons) {
  button.addEventListener("click", () => {
    selectTool(button.dataset.tool);
    showPalette(button === penButton && palette.hidden);
  });
}
for (const [name, color] of Object.entries(COLORS)) {
  const button = document.createElement("button");
  button.type = "button";
  button.dataset.color = name;
  button.style.setProperty("--color", color.value);
  button.setAttribute("aria-label", color.name);
  button.addEventListener("click", () => {
    selectColor(name);
    showPalette(false);
    penButton.focus({ preventScroll: true });
  });
  palette.append(button);
}
selectColor(penColor);
// 색을 고르지 않고 바로 글씨를 쓰면 저절로 닫힌다.
document.addEventListener("pointerdown", (e) => {
  if (!palette.contains(e.target) && !penButton.contains(e.target)) showPalette(false);
});
document.addEventListener("keydown", (e) => { if (e.key === "Escape") showPalette(false); });
// 획을 긋는 도중에 다른 손으로 누르면 진행 중인 획의 순서가 꼬이므로 무시한다.
$("undo").addEventListener("click", () => {
  if (current || busy) return;
  const { prev } = ops.pop();
  if (prev) turnTo(prev);
  redraw();
  commit();
});
// 지우거나 바꾸기 전으로 되돌릴 수 있게 지금 장을 적어 두고 새 장을 편다.
function turnPage(turn) {
  ops.push({ t: "clear", prev: { turn: turnNow(), round, grades, unlocked } });
  turnTo({ turn, round: Date.now(), grades: [], unlocked: false });
  redraw();
  commit();
}
function turnTo({ turn, ...page }) {
  const changed = turn !== turnNow();
  ({ round, grades, unlocked } = page);
  stopDemo();
  stopSpeech();
  setGrading(false);
  if (!changed) return;
  decks.turns[sheetKey()] = turn;
  items = deal(LESSONS[term].sheets[no].items, turn);
  drawSheet();
}
$("clear").addEventListener("click", () => { if (!current && !busy) turnPage(turnNow()); });
$("renew").addEventListener("click", () => {
  if (current || busy) return;
  turnPage(turnNow() + 1);
  scrollTo(0, 0);
});

function fitCanvas() {
  const width = paper.clientWidth, height = paper.clientHeight;
  // 아이패드 Safari는 너무 큰 캔버스를 그리지 못한다. 긴 급은 선명도를 조금 낮춘다.
  const scale = Math.min(devicePixelRatio, Math.sqrt(14e6 / (width * height)));
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  if (current) current.rect = canvas.getBoundingClientRect();
  redraw();
}
addEventListener("pagehide", stopSpeech);
openSheet();
new ResizeObserver(fitCanvas).observe(paper);

// https 주소나 이 컴퓨터(localhost)에서 열었을 때만 된다. 파일로 열면 건너뛴다.
if (isSecureContext && location.protocol !== "file:") {
  navigator.serviceWorker?.register("sw.js");
  navigator.storage?.persist?.(); // 도토리가 저장 공간 정리로 지워지지 않게 부탁한다.
}
