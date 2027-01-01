// 급수표를 살펴본다. 실행: node tools/check_lessons.mjs
// 문제 개수, 겹치는 문제, 공책 칸, 급마다 연습할 내용이 들었는지, 뒤의 급에서 배울 것이 먼저 나오지 않는지를 본다.
import { readFileSync } from "node:fs";

const load = (name, value) => new Function(`${readFileSync(new URL(`../${name}`, import.meta.url), "utf8").replace(/if \(typeof module[^\n]*/, "")}; return ${value};`)();
const LESSONS = load("lessons.js", "LESSONS"), HANGUL = load("hangul-strokes.js", "HANGUL");

const has = (set) => (value) => set.includes(value);
const DOUBLE = has("ㄲㄸㅃㅆㅉ"), STRONG = has("ㅊㅋㅌㅍㅎ"), CLUSTER = has("ㄳㄵㄶㄺㄻㄼㄽㄾㄿㅀㅄ");

// 낱말 안의 소리를 살핀다. 낱말과 낱말 사이는 따지지 않는다.
function sounds(text) {
  const found = new Set();
  for (const word of text.split(/[ .,?!]+/)) {
    const list = [...word].map((c) => HANGUL.split(c)).filter(Boolean);
    for (let i = 0; i + 1 < list.length; i++) {
      const jong = HANGUL.JONG[list[i][2]], cho = HANGUL.CHO[list[i + 1][0]], jung = HANGUL.JUNG[list[i + 1][1]];
      if (!jong) continue;
      if (cho === "ㅇ" && jong !== "ㅇ") found.add("link");
      const stop = !has("ㄴㄹㅁㅇㄵㄶㄻㄼㄽㄾㅀ")(jong);
      if (stop && has("ㄴㅁㄹ")(cho)) found.add("change"); // 국물
      if (has("ㅁㅇ")(jong) && cho === "ㄹ") found.add("change"); // 음료수
      if ((jong === "ㄴ" && cho === "ㄹ") || (jong === "ㄹ" && cho === "ㄴ")) found.add("change"); // 난로, 설날
      if (has("ㄷㅌ")(jong) && cho === "ㅇ" && jung === "ㅣ") found.add("change"); // 같이
      if (stop && cho === "ㅎ") found.add("change"); // 축하
    }
    if (list.some(([, , jong]) => HANGUL.JONG[jong] === "ㅎ")) found.add("change"); // 좋다
  }
  return found;
}

// 이 문제를 쓰려면 몇 번째 급(1학기 1급이 1, 2학기 10급이 20)까지 배워야 하는지와 그 까닭
function needs(text) {
  const need = [[1, "기본 자음과 모음"]];
  for (const char of text) {
    const parts = HANGUL.split(char);
    if (!parts) {
      need.push(char === " " ? [9, "띄어쓰기"] : char === "." ? [10, "마침표"] : [16, `문장 부호 ${char}`]);
      continue;
    }
    const [cho, jung, jong] = [HANGUL.CHO[parts[0]], HANGUL.JUNG[parts[1]], HANGUL.JONG[parts[2]]];
    if (STRONG(cho)) need.push([2, cho]);
    if (DOUBLE(cho)) need.push([4, cho]);
    if (has("ㅐㅔㅒㅖ")(jung)) need.push([5, jung]);
    if (has("ㅘㅝㅚㅟㅢㅙㅞ")(jung)) need.push([6, jung]);
    if (!jong) continue;
    need.push(has("ㄱㄴㄹㅁㅂㅇ")(jong) ? [7, `받침 ${jong}`] : jong === "ㅅ" ? [8, "받침 ㅅ"] : has("ㄷㅈㅊㅋㅌㅍ")(jong) ? [11, `받침 ${jong}`]
      : has("ㄲㅆ")(jong) ? [12, `받침 ${jong}`] : jong === "ㅎ" ? [15, "받침 ㅎ"] : [19, `겹받침 ${jong}`]);
  }
  if ([...text].length > 2) need.push([2, "세 글자"]);
  const found = sounds(text);
  if (found.has("link")) need.push([13, "이어지는 소리"]);
  if (found.has("change")) need.push([15, "소리와 글자가 다른 말"]);
  return need;
}

const parts = (text) => [...text].map((c) => HANGUL.split(c)).filter(Boolean).map(([a, b, c]) => [HANGUL.CHO[a], HANGUL.JUNG[b], HANGUL.JONG[c]]);
const words = (text) => text.split(" ").length;
// 급마다 그 급에서 연습할 내용이 문제에 들어 있는지
const POINTS = [
  (t) => t.length === 2,
  (t) => parts(t).some(([cho]) => STRONG(cho)),
  (t) => t.length >= 3,
  (t) => parts(t).some(([cho]) => DOUBLE(cho)),
  (t) => parts(t).some(([, jung]) => has("ㅐㅔㅒㅖ")(jung)),
  (t) => parts(t).some(([, jung]) => has("ㅘㅝㅚㅟㅢㅙㅞ")(jung)),
  (t) => parts(t).some(([, , jong]) => jong),
  (t) => parts(t).some(([, , jong]) => jong === "ㅅ") || parts(t).filter(([, , jong]) => jong).length >= 2,
  (t) => words(t) >= 2,
  (t) => t.endsWith(".") && words(t) >= 2,
  (t) => parts(t).some(([, , jong]) => jong && has("ㄷㅈㅊㅋㅌㅍ")(jong)),
  (t) => parts(t).some(([, , jong]) => jong && has("ㄲㅆ")(jong)),
  (t) => words(t) === 1 && sounds(t).has("link"),
  (t) => words(t) >= 2 && sounds(t).has("link"),
  (t) => sounds(t).has("change"),
  (t) => /[,?!]/.test(t),
  (t) => words(t) >= 3,
  (t) => /(^| )(한|두|세|네|다섯|여섯|열|스무|반|첫) |(ㄹ|을|는|은|운|본|온|될|올|할|갈|실|놀|내|네) (수|것|거|곳|대로|적|만큼|지|때)/.test(t),
  (t) => parts(t).some(([, , jong]) => jong && CLUSTER(jong)),
  () => true,
];

let bad = 0, total = 0, widest = 0;
const seen = new Map(), syllables = new Set();
const report = (where, text, why) => { bad++; console.log(`✗ ${where} "${text}": ${why}`); };
LESSONS.forEach(({ name, sheets }, t) => sheets.forEach(({ title, items }, n) => {
  const level = t * 10 + n + 1, where = `${name} ${n + 1}급`;
  total += items.length;
  console.log(`${where.padEnd(8)} ${String(items.length).padStart(3)}개  ${title}`);
  if (items.length < 30) report(where, title, "문제가 30개보다 적음");
  for (const text of items) {
    if (seen.has(text)) report(where, text, `${seen.get(text)}과 겹침`);
    seen.set(text, where);
    widest = Math.max(widest, text.length);
    if (text !== text.trim() || text.includes("  ") || text !== text.normalize("NFC")) report(where, text, "빈칸이나 글자 모양이 이상함");
    for (const char of text) {
      if (char !== " " && !HANGUL.strokes(char).length) report(where, text, `획 데이터가 없는 글자 ${char}`);
      if (HANGUL.split(char)) syllables.add(char);
    }
    for (const [at, why] of needs(text)) if (at > level) report(where, text, `${why}은(는) ${at > 10 ? `2학기 ${at - 10}` : `1학기 ${at}`}급에서 배움`);
    if (!POINTS[level - 1]?.(text)) report(where, text, "이 급에서 연습할 내용이 없음");
  }
}));
console.log(`모두 ${total}문제, 서로 다른 글자 ${syllables.size}개, 가장 긴 문제 ${widest}칸, 문제점 ${bad}개`);
process.exitCode = bad ? 1 : 0;
