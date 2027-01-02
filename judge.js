// 채점. 칸에 쓴 획과 적혀야 할 글자를 견주어 right(맞음), wrong(틀림), unsure(읽기 어려움), empty(빈칸)를 낸다.
// 무슨 글자인지 맞히는 것이 아니라 "적혀야 할 글자가 아닐 가능성"이 몇 배인지(doubt)를 잰다.
// 문제 하나는 칸마다 잰 doubt를 모두 더해서 정한다. 그래서 한 글자가 조금 흐려도 나머지가 또렷하면 맞음이 된다.
// 맞은 글자를 틀렸다고 하는 실수가 가장 나쁘다. 다른 글자로 또렷하게 읽힐 때만 틀림으로 하고, 나머지는 읽기 어려움으로 둔다.
// 획은 [x, y, x, y, ...] 목록이고, 칸은 { char, x, y, size }다.

// DOUBT: 문제 하나의 doubt 합이 이 아래면 맞음.
// WRONG, CLEAR: 글자 전체가 CLEAR 이상 또렷하게 읽히고, 다른 글자일 가능성이 e^WRONG배보다 크면 틀림.
// ODD: 낙서처럼 글자로 볼 수 없을 가능성. FAR: 안내 글자와 떨어진 거리. INK: 안내 글자의 몇 배로 썼는지. 하나라도 넘으면 맞음으로 하지 않는다.
// 모두 학습에 쓰지 않은 글꼴과 획 데이터를 일부러 많이 흐트러뜨린 글씨로 정했다.
const JUDGE = { DOUBT: 4, WRONG: 7, CLEAR: .98, ODD: .1, FAR: .25, INK: 1.4 };

const readModel = (() => {
  const { widths, blocks, narrow, neck, scales, biases, data } = HANGUL_MODEL;
  const bytes = (text) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
  const scale = new Float32Array(bytes(scales).buffer), bias = new Float32Array(bytes(biases).buffer), packed = new Int8Array(bytes(data).buffer);
  let at = 0, row = 0;
  // 입력 채널 from, 출력 채널 to, 한 변 side인 합성곱 하나의 무게
  const take = (from, to, side) => {
    const each = from * side * side, weights = new Float32Array(each * to);
    for (let o = 0; o < to; o++) for (let i = 0; i < each; i++) weights[o * each + i] = packed[at++] * scale[row + o];
    return { from, to, side, weights, bias: bias.subarray(row, row += to) };
  };
  const stages = widths.map((to, i) => ({
    enter: take(i ? widths[i - 1] : 1, to, 3),
    blocks: Array.from({ length: i ? blocks[i - 1] : 0 }, () => [take(to, narrow[i - 1], 1), take(narrow[i - 1], narrow[i - 1], 3), take(narrow[i - 1], to, 1)]),
  }));
  return { stages, neck: take(widths.at(-1), neck, 1), last: take(neck * 36, 69, 1) };
})();

function inkBox(lines) {
  let l = Infinity, t = Infinity, r = -Infinity, b = -Infinity;
  for (const line of lines) {
    for (let i = 0; i < line.length; i += 2) {
      l = Math.min(l, line[i]); r = Math.max(r, line[i]);
      t = Math.min(t, line[i + 1]); b = Math.max(b, line[i + 1]);
    }
  }
  return { l, t, r, b, w: r - l, h: b - t, size: Math.max(r - l, b - t), cx: (l + r) / 2, cy: (t + b) / 2 };
}

// tools/train_hangul.py의 draw()와 같은 그림이어야 한다. 긴 변을 42칸에 맞춰 48×48 가운데에 그린다.
function rasterize(lines) {
  const { cx, cy, size } = inkBox(lines), k = 42 / Math.max(size, 1e-6), image = new Float32Array(48 * 48);
  const dot = (px, py) => {
    const bx = Math.floor(px), by = Math.floor(py);
    for (let y = Math.max(0, by - 2); y <= Math.min(47, by + 2); y++) {
      for (let x = Math.max(0, bx - 2); x <= Math.min(47, bx + 2); x++) {
        const v = Math.min(1, 1.7 - Math.hypot(x + .5 - px, y + .5 - py));
        if (v > image[y * 48 + x]) image[y * 48 + x] = v;
      }
    }
  };
  for (const line of lines) {
    for (let i = 0; i < line.length; i += 2) {
      const x = (line[i] - cx) * k + 24, y = (line[i + 1] - cy) * k + 24;
      const j = Math.max(0, i - 2), fx = (line[j] - cx) * k + 24, fy = (line[j + 1] - cy) * k + 24;
      const n = Math.max(1, Math.ceil(Math.hypot(x - fx, y - fy) / .6));
      for (let s = 1; s <= n; s++) dot(fx + (x - fx) * s / n, fy + (y - fy) * s / n);
    }
  }
  return image;
}

// 합성곱. 한 변이 3이면 둘레에 0을 덧대고, 1이면 채널만 섞는다.
function convolve(input, size, { from, to, side, weights, bias }) {
  const area = size * size, out = new Float32Array(to * area);
  if (side === 1) {
    for (let o = 0; o < to; o++) {
      const plane = out.subarray(o * area, (o + 1) * area).fill(bias[o]);
      for (let c = 0; c < from; c += 4) { // 채널 수는 모두 4의 배수다.
        const k = o * from + c, a = weights[k], b = weights[k + 1], d = weights[k + 2], e = weights[k + 3];
        for (let i = 0, p = c * area; i < area; i++, p++) plane[i] += a * input[p] + b * input[p + area] + d * input[p + 2 * area] + e * input[p + 3 * area];
      }
    }
    return out;
  }
  const wide = size + 2, all = wide * wide, padded = new Float32Array(from * all);
  for (let c = 0; c < from; c++) for (let y = 0; y < size; y++) padded.set(input.subarray(c * area + y * size, c * area + (y + 1) * size), c * all + (y + 1) * wide + 1);
  for (let o = 0; o < to; o++) {
    const plane = out.subarray(o * area, (o + 1) * area).fill(bias[o]);
    for (let c = 0; c < from; c++) {
      const [a, b, d, e, f, g, h, j, l] = weights.subarray((o * from + c) * 9, (o * from + c) * 9 + 9);
      for (let y = 0, i = 0; y < size; y++) {
        for (let x = 0, p = c * all + y * wide, q = p + wide, r = q + wide; x < size; x++, i++, p++, q++, r++) {
          plane[i] += a * padded[p] + b * padded[p + 1] + d * padded[p + 2] + e * padded[q] + f * padded[q + 1] + g * padded[q + 2] + h * padded[r] + j * padded[r + 1] + l * padded[r + 2];
        }
      }
    }
  }
  return out;
}
function clip(values) {
  for (let i = 0; i < values.length; i++) if (values[i] < 0) values[i] = 0;
  return values;
}
// 2×2 칸에서 가장 큰 값만 남긴다.
function shrink(input, size) {
  const half = size / 2, area = size * size, channels = input.length / area, out = new Float32Array(channels * half * half);
  for (let c = 0, o = 0; c < channels; c++) {
    for (let y = 0; y < half; y++) {
      for (let x = 0, i = c * area + y * 2 * size; x < half; x++, i += 2) out[o++] = Math.max(input[i], input[i + 1], input[i + size], input[i + size + 1]);
    }
  }
  return out;
}

// 첫 자음 19개, 모음 21개, 받침 28개의 확률과, 글자로 볼 수 없을 확률 odd
function classify(lines) {
  const { stages, neck, last } = readModel;
  let v = rasterize(lines), size = 48;
  stages.forEach(({ enter, blocks }, i) => {
    if (i) [v, size] = [shrink(v, size), size / 2];
    v = clip(convolve(v, size, enter));
    for (const [squeeze, look, widen] of blocks) {
      const added = convolve(clip(convolve(clip(convolve(v, size, squeeze)), size, look)), size, widen);
      for (let k = 0; k < v.length; k++) added[k] += v[k];
      v = clip(added);
    }
  });
  const scores = Array.from(convolve(clip(convolve(v, size, neck)), 1, last));
  const share = (part) => {
    const top = Math.max(...part), exp = part.map((s) => Math.exp(s - top)), total = exp.reduce((a, b) => a + b);
    return exp.map((e) => e / total);
  };
  return { parts: [share(scores.slice(0, 19)), share(scores.slice(19, 40)), share(scores.slice(40, 68))], odd: 1 / (1 + Math.exp(-scores[68])) };
}
const guide = (char) => HANGUL.strokes(char).map((stroke) => stroke.points.flat());
// 같은 크기로 그렸을 때 칠해진 넓이. 글자 위에 줄을 긋거나 한 칸에 두 글자를 쓰면 안내 글자보다 훨씬 넓다.
const inkOf = (lines) => rasterize(lines).reduce((sum, v) => sum + v, 0);

// 안내 글자의 획과 얼마나 떨어져 있는지. 서로의 가장 가까운 점까지 거리의 평균이고, 글자 크기가 1이다.
// 신경망이 처음 보는 낙서를 우연히 그 글자로 읽는 일을 막는 두 번째 확인이다.
function distanceToGuide(lines, char) {
  const points = (list) => {
    const { l, t, w, h } = inkBox(list), out = [], sx = Math.max(w, h * .35, 1e-6), sy = Math.max(h, w * .35, 1e-6);
    for (const line of list) {
      for (let i = 0; i < line.length; i += 2) {
        const j = Math.max(0, i - 2), n = Math.max(1, Math.ceil(Math.hypot((line[i] - line[j]) / sx, (line[i + 1] - line[j + 1]) / sy) / .04));
        for (let s = 1; s <= n; s++) out.push([(line[j] + (line[i] - line[j]) * s / n - l) / sx, (line[j + 1] + (line[i + 1] - line[j + 1]) * s / n - t) / sy]);
      }
    }
    const step = Math.ceil(out.length / 260);
    return out.filter((_, i) => i % step === 0);
  };
  const a = points(lines), b = points(guide(char));
  const oneWay = (from, to) => from.reduce((sum, [x, y]) => {
    let near = Infinity;
    for (const [u, v] of to) near = Math.min(near, (x - u) ** 2 + (y - v) ** 2);
    return sum + Math.sqrt(near);
  }, 0) / from.length;
  return Math.max(oneWay(a, b), oneWay(b, a));
}

// 한 번 읽은 칸은 기억해 둔다. 글씨가 그대로면 다시 읽지 않는다.
const readBefore = new Map();
const keyOf = (lines, char) => `${char}:${lines.join("/")}`;
const hasRead = (lines, { char }) => !HANGUL.split(char) || readBefore.has(keyOf(lines, char));
function judgeSyllable(lines, char) {
  const key = keyOf(lines, char);
  if (!readBefore.has(key)) {
    if (readBefore.size > 500) readBefore.clear();
    readBefore.set(key, readSyllable(lines, char));
  }
  return { ...readBefore.get(key) };
}
function readSyllable(lines, char) {
  const { parts, odd } = classify(lines), expected = HANGUL.split(char);
  let sure = 1, clear = 1, other = 0;
  parts.forEach((part, i) => {
    const mine = part[expected[i]], best = Math.max(...part);
    sure *= mine;
    clear *= best;
    other = Math.max(other, Math.log(best / Math.max(mine, 1e-12)));
  });
  const doubt = (1 - sure) / Math.max(sure, 1e-9);
  if (odd < .05 && clear >= JUDGE.CLEAR && other > JUDGE.WRONG) return { mark: "wrong", doubt };
  const fits = doubt <= JUDGE.DOUBT && odd < JUDGE.ODD && inkOf(lines) < inkOf(guide(char)) * JUDGE.INK && distanceToGuide(lines, char) < JUDGE.FAR;
  return { mark: fits ? "right" : "unsure", doubt };
}

// 문제 하나의 칸을 함께 본다. 칸마다는 괜찮아도 의심을 더해서 넘치면, 가장 흐린 칸을 읽기 어려움으로 돌린다.
function settle(results) {
  const marks = results.map(({ mark }) => mark);
  if (marks.every((mark) => mark === "right") && results.reduce((sum, { doubt }) => sum + doubt, 0) > JUDGE.DOUBT) {
    marks[results.reduce((top, { doubt }, i) => doubt > results[top].doubt ? i : top, 0)] = "unsure";
  }
  return marks;
}

// ---- 문장 부호: 크기와 모양으로 가린다 ----

const pathLength = (line) => {
  let sum = 0;
  for (let i = 2; i < line.length; i += 2) sum += Math.hypot(line[i] - line[i - 2], line[i + 1] - line[i - 1]);
  return sum;
};

// 쓴 것이 어느 문장 부호로 보이는지. 모르면 null.
function readSign(lines, size) {
  const all = inkBox(lines), { w, h } = all, u = size / 100, length = lines.reduce((sum, line) => sum + pathLength(line), 0);
  // 작은 점이나 작은 동그라미는 마침표, 아래로 꼬리가 뻗은 작은 획은 쉼표다.
  if (all.size < 9 * u) return ".";
  if (all.size < 34 * u && lines.length <= 2 && h < 34 * u) {
    const long = lines.reduce((a, b) => pathLength(a) > pathLength(b) ? a : b);
    const gap = Math.hypot(long[0] - long.at(-2), long[1] - long.at(-1)), closed = length > 2.2 * all.size && gap < .5 * all.size;
    const filled = length > 4 * all.size; // 점을 여러 번 문질러 찍은 것
    if (closed || filled) return all.size < 30 * u ? "." : null;
    const falls = long.at(-1) - long[1];
    return h > w * .8 && Math.abs(falls) > .55 * h ? "," : all.size < 13 * u ? "." : null;
  }
  // 느낌표와 물음표: 위에 긴 획, 아래에 떨어진 점
  const dots = lines.filter((line) => { const box = inkBox([line]); return box.size < 24 * u && box.cy > all.t + h * .68; });
  const body = lines.filter((line) => !dots.includes(line));
  if (!dots.length || !body.length || h < 30 * u) return null;
  const top = inkBox(body), dot = inkBox(dots);
  if (dot.t < top.b - h * .06 || dot.l > top.r + 14 * u || dot.r < top.l - 14 * u) return null;
  if (body.length === 1 && top.w < top.h * .3 && pathLength(body[0]) < top.h * 1.25) return "!";
  // 물음표: 위쪽이 오른쪽으로 불룩하고, 끝은 가운데 아래로 내려온다.
  if (body.length <= 2 && top.w > top.h * .28 && top.w < top.h * 1.3) {
    const line = body.reduce((a, b) => pathLength(a) > pathLength(b) ? a : b);
    const down = line[1] <= line.at(-1) ? line : line.reduceRight((out, _, i) => i % 2 ? out : [...out, line[i], line[i + 1]], []);
    let right = 0;
    for (let i = 0; i < down.length; i += 2) if (down[i] > down[right]) right = i;
    const long = pathLength(line), endsLow = down.at(-1) > top.t + top.h * .75;
    const bulges = down[right] - down[0] > top.w * .35 && down[right] - down.at(-2) > top.w * .15 && down[right + 1] < top.t + top.h * .65;
    if (endsLow && bulges && long > top.h * 1.2 && long < top.h * 3.2) return "?";
  }
  return null;
}

function judgeSign(lines, { char, size }) {
  const sign = readSign(lines, size);
  if (sign === char) return "right";
  // 글자를 또렷하게 썼으면 틀림이다. 부호끼리는 모양이 비슷해서 느낌표와 물음표가 마침표로 읽힐 때처럼 확실할 때만 틀림으로 한다.
  const tall = (s) => s === "!" || s === "?";
  if (sign && tall(sign) !== tall(char)) return "wrong";
  return clearSyllable(lines, size) ? "wrong" : "unsure";
}
function clearSyllable(lines, size) {
  if (inkBox(lines).size < size * .35) return false;
  const { parts, odd } = classify(lines);
  return odd < .05 && parts.every((p) => Math.max(...p) > .9);
}

// 띄어 쓴 칸에는 아무것도 없거나 ∨ 표시만 있어야 한다.
function judgeGap(lines, { size }) {
  if (!lines.length || inkBox(lines).size < size * .12) return "right";
  if (lines.length === 1) {
    const line = lines[0], box = inkBox(lines);
    let low = 0;
    for (let i = 0; i < line.length; i += 2) if (line[i + 1] > line[low + 1]) low = i;
    const arms = Math.min(line[low + 1] - line[1], line[low + 1] - line.at(-1));
    if (arms > box.h * .5 && pathLength(line) < (box.w + box.h) * 1.9 && Math.abs(line.at(-2) - line[0]) > box.w * .6) return "right";
  }
  return clearSyllable(lines, size) ? "wrong" : "unsure";
}

function judgeCell(lines, cell) {
  const plain = (mark) => ({ mark, doubt: 0 });
  if (cell.char === " ") return plain(judgeGap(lines, cell));
  if (!lines.length) return plain("empty");
  if (HANGUL.isSign(cell.char)) return plain(judgeSign(lines, cell));
  if (!HANGUL.split(cell.char)) return plain("unsure"); // 획 데이터가 없는 글자는 사람이 본다.
  return judgeSyllable(lines, cell.char);
}
if (typeof module !== "undefined") module.exports = { JUDGE, judgeCell, settle, classify, distanceToGuide, readSign, rasterize };
