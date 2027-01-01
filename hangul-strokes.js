// 한글 획 데이터. 따라쓰기 안내 글자, 획순 애니메이션, 획순 도움말이 모두 이 파일을 쓴다.
// 칸 하나는 100×100이고, 획은 [x, y] 점 목록이다. 획의 순서와 점의 방향이 쓰는 순서다.
const HANGUL = (() => {
  const CHO = [..."ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ"];
  const JUNG = [..."ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ"];
  const JONG = ["", ..."ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ"];
  const PAIRS = { ㄲ: "ㄱㄱ", ㄸ: "ㄷㄷ", ㅃ: "ㅂㅂ", ㅆ: "ㅅㅅ", ㅉ: "ㅈㅈ", ㄳ: "ㄱㅅ", ㄵ: "ㄴㅈ", ㄶ: "ㄴㅎ", ㄺ: "ㄹㄱ", ㄻ: "ㄹㅁ", ㄼ: "ㄹㅂ", ㄽ: "ㄹㅅ", ㄾ: "ㄹㅌ", ㄿ: "ㄹㅍ", ㅀ: "ㄹㅎ", ㅄ: "ㅂㅅ" };

  // 시작점에서 왼쪽(반시계)으로 도는 동그라미. 0~1 칸을 꽉 채운다.
  const ring = (top, bottom = 1) => Array.from({ length: 25 }, (_, i) => {
    const a = -Math.PI / 2 - i / 24 * Math.PI * 2;
    return [.5 + .5 * Math.cos(a), (top + bottom) / 2 + (bottom - top) / 2 * Math.sin(a)];
  });
  const curve = (a, b, c) => Array.from({ length: 9 }, (_, i) => {
    const t = i / 8, u = 1 - t;
    return [u * u * a[0] + 2 * u * t * b[0] + t * t * c[0], u * u * a[1] + 2 * u * t * b[1] + t * t * c[1]];
  });

  // 자음 하나. 좌표는 0~1이다. slant는 '가'처럼 ㄱ의 세로획이 왼쪽으로 휘는 자리다.
  function consonant(name, slant) {
    const hook = slant ? [[0, 0], ...curve([1, 0], [.98, .62], [.12, 1])] : [[0, 0], [1, 0], [.96, 1]];
    switch (name) {
      case "ㄱ": return [hook];
      case "ㄴ": return [[[0, 0], [0, 1], [1, slant ? .93 : 1]]];
      case "ㄷ": return [[[0, 0], [1, 0]], [[0, 0], [0, 1], [1, slant ? .95 : 1]]];
      case "ㄹ": return [[[0, 0], [1, 0], [1, .5]], [[0, .5], [1, .5]], [[0, .5], [0, 1], [1, slant ? .96 : 1]]];
      case "ㅁ": return [[[0, 0], [0, 1]], [[0, 0], [1, 0], [1, 1]], [[0, 1], [1, 1]]];
      case "ㅂ": return [[[0, 0], [0, 1]], [[1, 0], [1, 1]], [[0, .48], [1, .48]], [[0, 1], [1, 1]]];
      case "ㅅ": return [curve([.5, 0], [.46, .6], [0, 1]), curve([.46, .38], [.62, .78], [1, 1])];
      case "ㅇ": return [ring(0)];
      case "ㅈ": return [[[.04, 0], ...curve([.92, 0], [.62, .68], [0, 1])], curve([.52, .5], [.68, .82], [1, 1])];
      case "ㅊ": return [[[.42, 0], [.56, .14]], [[.04, .3], ...curve([.92, .3], [.62, .78], [0, 1])], curve([.52, .64], [.68, .88], [1, 1])];
      case "ㅋ": return [hook, slant ? [[.02, .47], [.8, .42]] : [[.02, .47], [.97, .47]]];
      case "ㅌ": return [[[0, 0], [1, 0]], [[0, .5], [.95, .5]], [[0, 0], [0, 1], [1, slant ? .96 : 1]]];
      case "ㅍ": return [[[0, 0], [1, 0]], [[.29, 0], [.33, .97]], [[.71, 0], [.67, .97]], [[0, 1], [1, 1]]];
      case "ㅎ": return [[[.4, 0], [.58, .1]], [[0, .26], [1, .26]], ring(.42).map(([x, y]) => [.5 + (x - .5) * .72, y])];
    }
  }

  // 자음을 상자에 놓는다. 쌍자음과 겹받침은 반씩 나눈다.
  function place(name, [x, y, w, h], slant) {
    const pair = PAIRS[name];
    if (pair) {
      const half = w * .43;
      return [...place(pair[0], [x, y, half, h], slant), ...place(pair[1], [x + w - half, y, half, h], slant)];
    }
    if (name === "ㅇ") { // 너무 납작하거나 길쭉하지 않게 한다.
      const rx = Math.min(w, h * 1.15), ry = Math.min(h, w * 1.1);
      [x, y, w, h] = [x + (w - rx) / 2, y + (h - ry) / 2, rx, ry];
    }
    return consonant(name, slant).map((line) => line.map(([a, b]) => [x + a * w, y + b * h]));
  }

  const h = (x1, x2, y) => [[x1, y], [x2, y]];
  const v = (x, y1, y2) => [[x, y1], [x, y2]];
  // 모음 모양마다 첫 자음 자리와 모음 획을 정한다. b는 모음이 내려올 수 있는 맨 아래다.
  function medial(name, closed) {
    const b = closed ? 58 : 90, mid = closed ? 34 : 48, gap = closed ? 7 : 9;
    const box = closed ? [15, 15, 36, 36] : [13, 22, 37, 52];
    const thin = closed ? [13, 15, 29, 36] : [11, 22, 29, 52];
    const thinner = closed ? [12, 15, 33, 36] : [10, 22, 33, 52];
    switch (name) {
      case "ㅏ": return { box, slant: true, lines: [v(69, 9, b), h(69, 88, mid)] };
      case "ㅑ": return { box, slant: true, lines: [v(69, 9, b), h(69, 88, mid - gap), h(69, 88, mid + gap)] };
      case "ㅓ": return { box: thin, slant: true, lines: [h(51, 73, mid), v(73, 9, b)] };
      case "ㅕ": return { box: thin, slant: true, lines: [h(51, 73, mid - gap), h(51, 73, mid + gap), v(73, 9, b)] };
      case "ㅣ": return { box: closed ? [17, 15, 38, 36] : [15, 22, 40, 52], slant: true, lines: [v(74, 9, b)] };
      case "ㅐ": return { box: thinner, slant: true, lines: [v(60, 13, b - 4), h(60, 80, mid), v(80, 9, b)] };
      case "ㅒ": return { box: thinner, slant: true, lines: [v(60, 13, b - 4), h(60, 80, mid - gap), h(60, 80, mid + gap), v(80, 9, b)] };
      case "ㅔ": return { box: [thin[0] - 2, thin[1], 27, thin[3]], slant: true, lines: [h(44, 62, mid), v(62, 13, b - 4), v(81, 9, b)] };
      case "ㅖ": return { box: [thin[0] - 2, thin[1], 27, thin[3]], slant: true, lines: [h(44, 62, mid - gap), h(44, 62, mid + gap), v(62, 13, b - 4), v(81, 9, b)] };
    }
    const top = closed ? [30, 10, 40, 24] : [28, 14, 44, 36];
    const y = closed ? 50 : 78, under = closed ? 44 : 61, drop = closed ? 61 : 91;
    switch (name) {
      case "ㅗ": return { box: top, lines: [v(50, closed ? 39 : 58, y), h(12, 88, y)] };
      case "ㅛ": return { box: top, lines: [v(39, closed ? 39 : 58, y), v(61, closed ? 39 : 58, y), h(12, 88, y)] };
      case "ㅜ": return { box: top, lines: [h(12, 88, under), v(50, under, drop)] };
      case "ㅠ": return { box: top, lines: [h(12, 88, under), v(38, under, drop), v(62, under, drop)] };
      case "ㅡ": return { box: closed ? top : [28, 18, 44, 38], lines: [h(12, 88, closed ? 47 : 74)] };
    }
    const side = closed ? [18, 11, 34, 23] : [17, 17, 36, 31];
    const low = closed ? 50 : 73, high = closed ? 43 : 60, end = closed ? 60 : 88, arm = closed ? 30 : 44;
    const o = [v(35, closed ? 38 : 54, low), h(9, 61, low)], u = [h(9, 61, high), v(35, high, end)];
    const narrow = closed ? [16, 11, 30, 23] : [15, 17, 32, 31];
    const o2 = [v(31, closed ? 38 : 54, low), h(8, 54, low)], u2 = [h(8, 54, high), v(29, high, end)];
    switch (name) {
      case "ㅘ": return { box: side, lines: [...o, v(73, 9, closed ? 60 : 91), h(73, 90, arm)] };
      case "ㅚ": return { box: side, lines: [...o, v(77, 9, closed ? 60 : 91)] };
      case "ㅙ": return { box: narrow, lines: [...o2, v(64, 13, closed ? 57 : 87), h(64, 82, arm), v(82, 9, closed ? 60 : 91)] };
      case "ㅝ": return { box: side, lines: [...u, h(55, 77, closed ? 52 : 74), v(77, 9, closed ? 61 : 92)] };
      case "ㅟ": return { box: side, lines: [...u, v(77, 9, closed ? 61 : 92)] };
      case "ㅞ": return { box: narrow, lines: [...u2, h(47, 65, closed ? 52 : 74), v(65, 13, closed ? 57 : 87), v(83, 9, closed ? 60 : 91)] };
      case "ㅢ": return { box: side, lines: [h(9, 61, closed ? 47 : 70), v(77, 9, closed ? 60 : 91)] };
    }
  }

  // 음절을 [첫 자음, 모음, 받침] 번호로 나눈다. 한글 음절이 아니면 null.
  function split(char) {
    const n = char.charCodeAt(0) - 0xac00;
    return n >= 0 && n < 11172 && char.length === 1 ? [Math.floor(n / 588), Math.floor(n / 28) % 21, n % 28] : null;
  }

  const SIGNS = {
    ".": [[[20, 82], [25, 86]]],
    ",": [[[24, 76], [24, 84], [16, 94]]],
    "!": [v(50, 16, 66), [[50, 82], [51, 84]]],
    "?": [[[32, 32], ...curve([34, 18], [50, 8], [64, 20]), ...curve([66, 24], [70, 40], [50, 50]), [50, 66]], [[50, 82], [51, 84]]],
  };

  // 글자 하나의 획. part는 그 획이 cho·jung·jong·sign 가운데 어디에 드는지다. 모르는 글자는 빈 목록.
  function strokes(char) {
    if (SIGNS[char]) return SIGNS[char].map((points) => ({ part: "sign", points }));
    const parts = split(char);
    if (!parts) return [];
    const [cho, jung, jong] = parts, { box, slant, lines } = medial(JUNG[jung], jong > 0);
    const of = (part, list) => list.map((points) => ({ part, points }));
    const finalBox = PAIRS[JONG[jong]] ? [20, 69, 62, 23] : [28, 69, 46, 23];
    return [
      ...of("cho", place(CHO[cho], box, slant)),
      ...of("jung", lines),
      ...(jong ? of("jong", place(JONG[jong], finalBox, false)) : []),
    ];
  }

  return { CHO, JUNG, JONG, PAIRS, split, strokes, isSign: (char) => char in SIGNS };
})();
if (typeof module !== "undefined") module.exports = HANGUL;
