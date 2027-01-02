# /// script
# requires-python = ">=3.11"
# dependencies = ["torch", "numpy", "scikit-image", "fonttools", "brotli", "pillow"]
# ///
"""hangul-model.js를 만든다. 실행: uv run tools/train_hangul.py <작업 폴더> [단계 수]

학습 자료는 두 가지뿐이다. 사람이 쓴 글씨를 모은 자료는 쓰지 않는다.
- hangul-strokes.js의 획을 흔들고 이어서 만든 글씨
- tools/fonts.json에 적은 공개 글꼴(SIL OFL, 공공누리 제1유형)과 tools/fonts-nanum.json에 적은
  네이버 클로바 나눔손글씨 글꼴(무료 사용, 유상 제공·판매·배포 금지). 작업 폴더에 내려받고, 저장소에는 넣지 않는다.
글꼴은 가는 뼈대로 바꿔서 앱에서 펜으로 쓴 글씨와 같은 굵기로 다시 그린다.
자음, 모음, 받침으로 나누어 여러 글꼴을 섞고, 획 끝을 늘이거나 줄이거나 이어서 손글씨처럼 만든다.
fonts.json의 use가 tune인 글꼴은 judge.js의 기준값을 정할 때, test인 글꼴은 확인할 때만 쓴다.

draw()와 Net은 judge.js의 rasterize()/classify()와 같은 계산이어야 한다. 한쪽을 바꾸면 다른 쪽도 바꾼다.
"""
import base64
import json
import math
import subprocess
import sys
import urllib.request
from multiprocessing import Pool
from pathlib import Path

import numpy as np
import torch
import torch.nn as nn
import torch.nn.functional as F

ROOT = Path(__file__).resolve().parent.parent
DATA = Path(sys.argv[1])
STEPS = int(sys.argv[2]) if len(sys.argv) > 2 else 20000
SIZE, FIT = 48, 42  # 그림 한 변과, 글씨의 긴 변을 맞추는 길이
POINTS, BATCH = 384, 384
WIDTHS, BLOCKS, NECK = [32, 64, 112, 176], [1, 2, 3], 48
HEADS = [19, 21, 28, 1]  # 첫 자음, 모음, 받침, 한글 한 글자로 볼 수 없음
nan = float("nan")
dev = "mps" if torch.backends.mps.is_available() else "cuda" if torch.cuda.is_available() else "cpu"


# ---- 글꼴 읽기 ----

def read_font(font):
    """글꼴의 음절 2,350개를 뼈대 점 [N, 384, 2]로 바꾼다. 긴 변이 240이다."""
    from fontTools.ttLib import TTFont
    from PIL import Image, ImageDraw, ImageFont
    from skimage.morphology import skeletonize

    saved = DATA / f"{font['id']}.npz"
    if not saved.exists():
        raw, plain = DATA / f"{font['id']}.font", DATA / f"{font['id']}.ttf"
        if not raw.exists():
            request = urllib.request.Request(font["file"], headers={"User-Agent": "Mozilla/5.0"})
            raw.write_bytes(urllib.request.urlopen(request, timeout=120).read())
        table = TTFont(raw)
        table.flavor = None
        table.save(plain)
        try:
            face = ImageFont.truetype(str(plain), 110)
            face.getmask("가")
        except OSError:  # 화면용 다듬기 명령이 잘못된 글꼴은 그 명령을 빼고 연다.
            for name in ("fpgm", "prep", "cvt "):
                if name in table:
                    del table[name]
            for glyph in table["glyf"].glyphOrder:
                table["glyf"][glyph].removeHinting()
            table.save(plain)
            face = ImageFont.truetype(str(plain), 110)
        has, rng, xs, ys = table.getBestCmap(), np.random.default_rng(1), [], []
        for label in range(11172):
            char = chr(0xAC00 + label)
            if 0xAC00 + label not in has or len(char.encode("euc-kr", "ignore")) != 2:
                continue
            image = Image.new("L", (260, 260))
            ImageDraw.Draw(image).text((60, 40), char, 255, font=face)
            y, x = np.nonzero(skeletonize(np.asarray(image) > 110))
            if len(y) < 8:
                continue
            p = np.stack([x, y], 1).astype(float)
            lo, hi = p.min(0), p.max(0)
            p = (p - (lo + hi) / 2) / max((hi - lo).max(), 1)
            p = p[rng.choice(len(p), POINTS, replace=False)] if len(p) > POINTS else np.concatenate([p, np.repeat(p[:1], POINTS - len(p), 0)])
            xs.append(np.round(p * 240).astype(np.int8))
            ys.append(label)
        np.savez(saved, x=np.array(xs), y=np.array(ys))
    found = np.load(saved)
    return found["x"], found["y"]


def split_jamo(x, y, tables):
    """뼈대 점마다 첫 자음 0, 모음 1, 받침 2 가운데 어디에 드는지 정한다. 안내 글자의 획을 글꼴에 맞춰 옮겨 가며 찾는다."""
    out = []
    for a, b in zip(x.split(800), y.split(800)):
        p = a.float() / 240
        lo, hi = p.amin(1, keepdim=True), p.amax(1, keepdim=True)
        p = (p - lo) / (hi - lo).clamp(min=.15)
        n = len(b)
        k = tables[1][0][b][:, :, None].expand(-1, -1, 16).reshape(n, -1)
        t, none = tables[0][0][b].reshape(n, -1, 2), (k < 0)[..., None]
        lo, hi = t.masked_fill(none, 9).amin(1, keepdim=True), t.masked_fill(none, -9).amax(1, keepdim=True)
        t = (t - lo) / (hi - lo).clamp(min=.15)
        for turn_ in range(6):
            near = torch.cdist(p, t).masked_fill((k < 0)[:, None], 99).argmin(2)
            label = k.gather(1, near)
            if turn_ == 5:
                break
            for part in range(3):
                own, mine = label == part, k == part
                def spread(z, m):
                    w = m.float()[..., None]
                    c = (z * w).sum(1) / w.sum(1).clamp(min=1)
                    return c, (((z - c[:, None]) ** 2 * w).sum(1) / w.sum(1).clamp(min=1)).sqrt()
                (cp, sp), (ct, st) = spread(p, own), spread(t, mine)
                s = 1 + (((sp + .03) / (st + .03)).clamp(.6, 1.6) - 1) * .6
                moved = (t - ct[:, None]) * s[:, None] + (ct + (cp - ct) * .7)[:, None]
                t = torch.where((mine & (own.sum(1) > 8)[:, None])[..., None], moved, t)
        out.append(label.to(torch.int8).cpu())  # 기다렸다가 다음으로 가야 메모리가 넘치지 않는다.
    return torch.cat(out).long().to(dev)


def find_ends(x, jamo, most=10):
    """획의 끝 [N, 10, 4](자리와 바깥 방향)와, 그 끝이 드는 자모"""
    ends, parts = [], []
    for a, l in zip(x.split(1500), jamo.split(1500)):
        p = a.float() / 240
        d = torch.cdist(p, p)
        near = (d < .07) & (d > 1e-4)
        n = near.sum(2).clamp(min=1)
        off = torch.einsum("bij,bjd->bid", near.float(), p) / n[..., None] - p
        s = off.norm(dim=-1) / ((d * near).sum(2) / n).clamp(min=1e-4)
        s = s * (near.sum(2) >= 2)
        found = []
        for _ in range(most):
            v, i = s.max(1)
            at = i[:, None, None].expand(-1, 1, 2)
            q, o = p.gather(1, at)[:, 0], -off.gather(1, at)[:, 0]
            o = o / o.norm(dim=-1, keepdim=True).clamp(min=1e-5)
            found.append(torch.cat([q, o], 1).masked_fill(~(v > .8)[:, None], nan))
            s = s * ((p - q[:, None]).norm(dim=-1) > .06)
        e = torch.stack(found, 1)
        ends.append(e)
        parts.append(l.gather(1, torch.cdist(torch.nan_to_num(e[..., :2], nan=9.), p).argmin(2)))
    return torch.cat(ends), torch.cat(parts)


# ---- 획 데이터로 만든 글씨 ----

def read_strokes():
    out = DATA / "strokes.json"
    subprocess.run(["node", ROOT / "tools/export_strokes.mjs", out], check=True)
    tables = json.loads(out.read_text())
    most = max(len(s) for t in tables for s in t)
    x = np.zeros((len(tables), 11172, most, 16, 2), np.float32)
    part = np.full((len(tables), 11172, most), -1, np.int64)
    for v, table in enumerate(tables):
        for n, strokes in enumerate(table):
            for i, s in enumerate(strokes):
                part[v, n, i] = s[0]
                x[v, n, i] = np.array(s[1:]).reshape(16, 2) / 100 - .5
    return torch.tensor(x).to(dev), torch.tensor(part).to(dev)


def rand(shape, lo=0., hi=1.):
    return torch.rand(shape, device=dev) * (hi - lo) + lo


def turn(p, angle):
    c, s = angle.cos(), angle.sin()
    return torch.stack([p[..., 0] * c - p[..., 1] * s, p[..., 0] * s + p[..., 1] * c], -1)


def bend(a, b, n, much):
    """a에서 b까지 [..., 2]를 살짝 휜 선 [..., n, 2]으로 잇는다."""
    t = torch.linspace(0, 1, n, device=dev)[:, None]
    c = b - a
    return a[..., None, :] + c[..., None, :] * t + torch.stack([-c[..., 1], c[..., 0]], -1)[..., None, :] * torch.sin(t * math.pi) * rand((*a.shape[:-1], 1, 1), -much, much)


def synthesize(tables, y, much):
    """음절 번호 [B]를 손으로 쓴 것처럼 흔든 점 [B, P, 2]으로 만든다. 자모마다 모양을 따로 고른다. 없는 획은 NaN."""
    b, xs, ps = len(y), [], []
    for k in range(3):
        v = torch.randint(len(tables[0]), (b,), device=dev)
        q = tables[1][v, y]
        xs.append(tables[0][v, y])
        ps.append(torch.where(q == k, q, -1))
    x, part = torch.cat(xs, 1), torch.cat(ps, 1)
    keep = (part >= 0).float()
    s = int(keep.sum(1).max())
    order = torch.argsort(-keep + torch.arange(keep.shape[1], device=dev) * 1e-3, dim=1)[:, :s]
    part, x = part.gather(1, order), x.gather(1, order[..., None, None].expand(-1, -1, 16, 2))
    real, m = part >= 0, much[:, :, None, None]
    # 모서리를 둥글린다.
    soft = x
    for _ in range(3):
        soft = torch.cat([soft[:, :, :1], (soft[:, :, :-2] + soft[:, :, 1:-1] + soft[:, :, 2:]) / 3, soft[:, :, -1:]], 2)
    w = rand((b, 1, 1, 1)) * .9 * (rand((b, 1, 1, 1)) < .6)
    x = x * (1 - w) + soft * w
    # 첫 자음, 모음, 받침이 따로따로 커지고 밀린다.
    which = part.clamp(min=0)
    pick = lambda t: t.gather(1, which[..., None].expand(-1, -1, t.shape[-1]))[:, :, None]
    mask = F.one_hot(which, 3).float() * real[..., None]
    c = pick(torch.einsum("bsk,bsd->bkd", mask, x.mean(2)) / mask.sum(1)[..., None].clamp(min=1))
    x = (x - c) * torch.exp(pick(rand((b, 3, 2), -.3, .3)) * m) + c + pick(rand((b, 3, 2), -.06, .06)) * m
    # 획마다 길이, 기울기, 자리, 휨이 다르다.
    c = x.mean(2, keepdim=True)
    x = turn((x - c) * torch.exp(rand((b, s, 1, 1), -.35, .3) * m), rand((b, s, 1), -.18, .18) * m[..., 0]) + c + rand((b, s, 1, 2), -.028, .028) * m
    chord = x[:, :, -1:] - x[:, :, :1]
    x = x + torch.stack([-chord[..., 1], chord[..., 0]], -1) * torch.sin(torch.linspace(0, math.pi, 16, device=dev))[None, None, :, None] * rand((b, s, 1, 1), -.15, .15) * m
    # 손을 떼지 않고 다음 획으로 이어 쓴다.
    ends, starts = x[:, :-1, -1], x[:, 1:, 0]
    joined = real[:, 1:] & real[:, :-1] & (rand((b, s - 1)) < rand((b, 1)) ** 2 * .95) & ((ends - starts).norm(dim=-1) < .5)
    joins = bend(ends, starts, 30, .25).masked_fill(~joined[..., None, None], nan)
    mid = x[:, :, :-1, None] + (x[:, :, 1:, None] - x[:, :, :-1, None]) * torch.linspace(0, .75, 4, device=dev)[:, None]
    dense = torch.cat([mid.flatten(2, 3), x[:, :, -1:]], 2).masked_fill(~real[..., None, None], nan)
    return torch.cat([dense.flatten(1, 2), joins.flatten(1, 2)], 1)


# ---- 글꼴로 만든 글씨 ----

def box(z, mask):
    lo, hi = z.masked_fill(~mask[..., None], 9).amin(1), z.masked_fill(~mask[..., None], -9).amax(1)
    return (lo + hi) / 2, hi - lo


def blend(fonts, i):
    """음절은 그대로 두고, 자음·모음·받침을 서로 다른 글꼴에서 가져온다. 점 [B, P, 2]과 획의 끝 [B, 12, 4]"""
    x, y, jamo, ends, end_jamo, where, weight = fonts
    b, base, mine, points, tips = len(i), x[i].float() / 240, jamo[i], [], []
    mixed, others_ = rand((b, 1)) < .75, where[y[i]]
    for k in range(3):
        f = torch.multinomial((others_ >= 0).float() * weight, 1)
        j = torch.where(mixed & (rand((b, 1)) < .6), others_.gather(1, f), i[:, None])[:, 0]
        p, m, e = x[j].float() / 240, jamo[j] == k, ends[j]
        good = ((m.sum(1) > 5) & ((mine == k).sum(1) > 5))[:, None]
        (c, s), (c0, s0) = [[v.masked_fill(~good, 0) for v in box(*a)] for a in ((p, m), (base, mine == k))]
        a = rand((b, 1)) * good
        to = c + (c0 - c) * a + rand((b, 2), -.04, .04) * good
        r = torch.exp(((s0 + .08) / (s + .08)).clamp(.5, 2).log() * a + rand((b, 2), -.15, .15) * good)
        points.append(((p - c[:, None]) * r[:, None] + to[:, None]).masked_fill(~m[..., None], nan))
        tip = torch.cat([(e[..., :2] - c[:, None]) * r[:, None] + to[:, None], e[..., 2:]], -1)
        tips.append(tip.masked_fill(~((end_jamo[j] == k) & ~e[..., 0].isnan())[..., None], nan))
    tips = torch.cat(tips, 1)
    order = torch.argsort(tips[..., 0].isnan().float() + rand(tips.shape[:2]) * .1, dim=1)[:, :12]
    return torch.cat(points, 1), tips.gather(1, order[..., None].expand(-1, -1, 4))


def rewrite(p, e, much):
    """획 끝을 줄이고, 늘이고, 가까운 끝끼리 잇는다."""
    b, k = e.shape[:2]
    q, out = e[..., :2], e[..., 2:]
    cut = (rand((b, k), .02, .1) * (rand((b, k)) < .16 * much)).masked_fill(q[..., 0].isnan(), 0)
    p = p.masked_fill((torch.cdist(p, torch.nan_to_num(q, nan=9.)) < cut[:, None]).any(2)[..., None], nan)
    t = torch.linspace(0, 1, 9, device=dev)[:, None]
    tail = q[:, :, None] + turn(out, rand((b, k), -.5, .5))[:, :, None] * t * (rand((b, k), .02, .16) * much)[..., None, None]
    tail = tail.masked_fill(~((rand((b, k)) < .25 * much) & (cut == 0))[..., None, None], nan)
    i, j = torch.randint(k, (2, b, 5), device=dev)
    a, c = [q.gather(1, n[..., None].expand(-1, -1, 2)) for n in (i, j)]
    joined = (i != j) & ((a - c).norm(dim=-1) < .42) & (rand((b, 5)) < rand((b, 1)) ** 2 * .9 * much)
    join = bend(a, c, 26, .25).masked_fill(~joined[..., None, None], nan)
    return torch.cat([p, tail.flatten(1, 2), join.flatten(1, 2)], 1)


# ---- 함께 쓰는 흔들기 ----

def rubber(p, much):
    """고무판처럼 늘이고 기울인다."""
    b = len(p)
    knots = F.interpolate(torch.randn(b, 2, 4, 4, device=dev) * .05 * much[..., None, None], size=(24, 24), mode="bicubic", align_corners=True)
    p = p + F.grid_sample(knots, torch.nan_to_num(p * 1.7, nan=0.)[:, None].clamp(-1, 1), align_corners=True)[:, :, 0].transpose(1, 2)
    u = lambda v: rand((b, 1), -v, v) * much
    x, y = p[..., 0], p[..., 1]
    x = x * torch.exp(u(.3)) + y * u(.35) + u(.25) * y * y
    return turn(torch.stack([x, y + x * u(.15)], -1), u(.18))


def warp(p, much):
    """기울이고, 찌그러뜨리고, 물결처럼 흔든다."""
    b = len(p)
    u = lambda v: rand((b, 1), -v, v) * much
    x, y = p[..., 0], p[..., 1]
    x = x * torch.exp(u(.25)) + y * u(.3)
    p = turn(torch.stack([x, y], -1), u(.2))
    wave = lambda lo, hi: rand((b, 1, 2)) * .045 * much * torch.sin(p.flip(-1) * rand((b, 1, 2), lo, hi) + rand((b, 1, 2), 0, 2 * math.pi))
    return p + wave(3, 9) + wave(10, 26) * .25


def line(points, n):
    """꺾은선 [B, K, 2]을 점으로 편다."""
    t = torch.linspace(0, 1, n, device=dev)[:, None]
    return (points[:, :-1, None] * (1 - t) + points[:, 1:, None] * t).flatten(1, 2)


def simple(x, part):
    """획 [B, S, 16, 2]을 조금 흔들어 점 [B, P, 2]으로 편다. 글자가 아닌 것을 만들 때 쓴다."""
    s, real = part.shape[1], part >= 0
    c = x.mean(2, keepdim=True)
    x = turn((x - c) * torch.exp(rand((len(x), s, 1, 1), -.2, .2)), rand((len(x), s, 1), -.15, .15)) + c + rand((len(x), s, 1, 2), -.03, .03)
    mid = x[:, :, :-1, None] + (x[:, :, 1:, None] - x[:, :, :-1, None]) * torch.linspace(0, .75, 4, device=dev)[:, None]
    return torch.cat([mid.flatten(2, 3), x[:, :, -1:]], 2).masked_fill(~real[..., None, None], nan).flatten(1, 2)


def others(tables, n):
    """낙서, 줄 긋기, 자음이나 모음만 쓴 것, 두 글자를 겹쳐 쓴 것, 글자 위에 줄을 그은 것"""
    x, part = tables
    k = n // 5
    def some(m):
        v, i = torch.randint(len(x), (m,), device=dev), torch.randint(11172, (m,), device=dev)
        return x[v, i], part[v, i]
    loose = line(rand((k, 13, 2), -.5, .5), 60)
    for i in range(k):
        loose[i, torch.randint(1, 13, (1,)).item() * 60:] = float("nan")
    rows = torch.arange(14, device=dev)[None, :] / 13 - .5
    zig = torch.stack([(torch.arange(14, device=dev) % 2 - .5) * rand((k, 1), .3, 1), rows.expand(k, -1)], -1)
    zigzag = warp(line(turn(zig + rand((k, 14, 2), -.07, .07), rand((k, 1), 0, 3.2)), 60), 1)
    xs, ps = some(k)
    only = torch.where(rand((k, 1)) < .5, ps == 0, ps == 1)
    alone = simple(xs, torch.where(only, ps, -1))
    a, b = simple(*some(k)), simple(*some(k))
    shift = turn(torch.tensor([[1., 0.]], device=dev).expand(k, 2), rand((k,), 0, 1.6))[:, None] * rand((k, 1, 1), .5, 1.)
    both = torch.cat([a, b + shift], 1)
    rest = n - 4 * k
    struck = torch.cat([simple(*some(rest)), line(turn(torch.stack([(torch.arange(9, device=dev) % 2 - .5) * rand((rest, 1), .7, 1.1), (torch.arange(9, device=dev)[None] / 8 - .5) * rand((rest, 1), .5, 1)], -1), rand((rest, 1), -.5, .5)), 60)], 1)
    return [loose, zigzag, alone, both, struck]


# ---- 그림과 신경망 ----

def draw(p, radius):
    """점 [B, P, 2](빈 자리는 NaN) → [B, 1, 48, 48]. 긴 변을 42칸에 맞추고 가운데에 놓는다."""
    lo, hi = torch.nan_to_num(p, nan=1e6).amin(1), torch.nan_to_num(p, nan=-1e6).amax(1)
    p = (p - ((lo + hi) / 2)[:, None]) * (FIT / (hi - lo).amax(1).clamp(min=1e-6))[:, None, None] + SIZE / 2
    b, n = p.shape[:2]
    gone = p[..., 0].isnan()
    p = torch.nan_to_num(p, nan=0.)
    base = p.floor()
    reach = torch.arange(-2, 3, device=dev)
    off = torch.stack(torch.meshgrid(reach, reach, indexing="xy"), -1).reshape(1, 1, -1, 2)
    at = base[:, :, None] + off
    ink = (radius[:, None, None] + .5 - (at + .5 - p[:, :, None]).norm(dim=-1)).clamp(0, 1)
    ink = ink * ~gone[..., None] * ((at >= 0) & (at < SIZE)).all(-1)
    cell = (at[..., 1].clamp(0, SIZE - 1) * SIZE + at[..., 0].clamp(0, SIZE - 1)).long()
    image = torch.zeros(b, SIZE * SIZE, device=dev)
    return image.scatter_reduce(1, cell.flatten(1), ink.flatten(1), "amax").reshape(b, 1, SIZE, SIZE)


def layer(a, b, side):
    return nn.Sequential(nn.Conv2d(a, b, side, padding=side // 2, bias=False), nn.BatchNorm2d(b))


class Block(nn.Module):
    def __init__(self, wide, narrow):
        super().__init__()
        self.squeeze, self.look, self.widen = layer(wide, narrow, 1), layer(narrow, narrow, 3), layer(narrow, wide, 1)

    def forward(self, x):
        return F.relu(x + self.widen(F.relu(self.look(F.relu(self.squeeze(x))))))


class Net(nn.Module):
    def __init__(self):
        super().__init__()
        self.enter = nn.ModuleList(layer(a, b, 3) for a, b in zip([1] + WIDTHS, WIDTHS))
        self.blocks = nn.ModuleList(nn.Sequential(*[Block(w, w // 24 * 8) for _ in range(n)]) for w, n in zip(WIDTHS, [0] + BLOCKS))
        self.neck, self.last = layer(WIDTHS[-1], NECK, 1), nn.Linear(NECK * 36, sum(HEADS))

    def forward(self, x):
        for i, (enter, blocks) in enumerate(zip(self.enter, self.blocks)):
            x = blocks(F.relu(enter(F.max_pool2d(x, 2) if i else x)))
        return self.last(F.dropout(F.relu(self.neck(x)).flatten(1), .2, self.training)).split(HEADS, 1)


def parts_of(y):
    return y // 588, y // 28 % 21, y % 28


def check(net, x, y):
    """자음·모음·받침을 모두 맞힌 비율"""
    hits = 0
    with torch.no_grad():
        for a, b in zip(x.split(1000), y.split(1000)):
            out = net(draw(warp(a.float() / 240, 1), torch.full((len(a),), 1.2, device=dev)))
            hits += torch.stack([o.argmax(1) == t for o, t in zip(out, parts_of(b))]).all(0).sum().item()
    return hits / len(x)


def save(net):
    layers = []
    for enter, blocks in zip(net.enter, net.blocks):
        layers += [enter, *(part for block in blocks for part in (block.squeeze, block.look, block.widen))]
    tensors = []
    for conv, norm in [*layers, net.neck]:  # 정규화를 합성곱에 합친다.
        k = norm.weight / (norm.running_var + norm.eps).sqrt()
        tensors.append((conv.weight * k[:, None, None, None], norm.bias - norm.running_mean * k))
    tensors.append((net.last.weight, net.last.bias))
    data, scales, biases = b"", [], []
    for weight, bias in tensors:  # 출력 채널마다 눈금을 따로 둔 8비트 정수
        w = weight.detach().cpu().numpy().reshape(len(weight), -1)
        scale = np.abs(w).max(1) / 127 + 1e-12
        data += np.round(w / scale[:, None]).astype(np.int8).tobytes()
        scales.append(scale)
        biases.append(bias.detach().cpu().numpy())
    pack = lambda parts: base64.b64encode(np.concatenate(parts).astype("<f4").tobytes()).decode()
    model = {"widths": WIDTHS, "blocks": BLOCKS, "narrow": [w // 24 * 8 for w in WIDTHS[1:]], "neck": NECK,
             "scales": pack(scales), "biases": pack(biases), "data": base64.b64encode(data).decode()}
    (ROOT / "hangul-model.js").write_text(
        "// tools/train_hangul.py가 만든 파일. 직접 고치지 않는다.\n"
        "// 학습 자료: hangul-strokes.js의 획, tools/fonts.json의 공개 글꼴(SIL OFL, 공공누리 제1유형), tools/fonts-nanum.json의 네이버 클로바 나눔손글씨 글꼴. 출처와 조건은 docs/auto-marking.md에 있다.\n"
        f"const HANGUL_MODEL = {json.dumps(model)};\n"
        'if (typeof module !== "undefined") module.exports = HANGUL_MODEL;\n', encoding="utf-8")


def main():
    torch.manual_seed(7)
    DATA.mkdir(parents=True, exist_ok=True)
    fonts = [font for path in sorted((ROOT / "tools").glob("fonts*.json")) for font in json.loads(path.read_text(encoding="utf-8"))]
    with Pool(8) as pool:
        read = pool.map(read_font, fonts, chunksize=1)
    both = lambda some: (torch.tensor(np.concatenate([x for x, _ in some])).to(dev), torch.tensor(np.concatenate([y for _, y in some])).long().to(dev))
    train = [(font, got) for font, got in zip(fonts, read) if font["use"] == "train"]
    x, y = both([got for _, got in train])
    tune = both([got for font, got in zip(fonts, read) if font["use"] == "tune"])
    tables = read_strokes()
    font_of = torch.tensor(np.repeat(np.arange(len(train)), [len(got[1]) for _, got in train])).to(dev)
    where = torch.full((11172, len(train)), -1, device=dev)
    where[y, font_of] = torch.arange(len(y), device=dev)
    weight = torch.tensor([1. if font.get("hand") else .35 for font, _ in train], device=dev)
    saved = DATA / "jamo.npy"
    if not saved.exists():
        np.save(saved, split_jamo(x, y, tables).cpu().numpy().astype(np.int8))
    jamo = torch.tensor(np.load(saved)).long().to(dev)
    print(f"글꼴 {len(train)}종, 글자 {len(y)}개", flush=True)
    data = (x, y, jamo, *find_ends(x, jamo), where, weight)
    # 급수표에 나오는 음절을 더 자주 쓴다. 1,000문제에 581개가 있다.
    used = torch.tensor(sorted({ord(c) - 0xAC00 for c in (ROOT / "lessons.js").read_text(encoding="utf-8") if "가" <= c <= "힣"}), device=dev)
    often = torch.cumsum((1 + 1.5 * torch.isin(y, used).float()) * torch.where(weight < 1, .45, 1.)[font_of], 0)
    common = y.unique()
    net = Net().to(dev)
    steady = Net().to(dev).eval()  # 학습한 값의 이동 평균
    steady.load_state_dict(net.state_dict())
    opt = torch.optim.AdamW(net.parameters(), 1e-3, weight_decay=.02)
    sched = torch.optim.lr_scheduler.OneCycleLR(opt, 4e-3, STEPS, pct_start=.15)
    n_font, n_stroke = int(BATCH * .57), int(BATCH * .34)
    for step in range(STEPS):
        i = torch.searchsorted(often, torch.rand(n_font, device=dev) * often[-1]).clamp(max=len(y) - 1)
        q = rand((n_font, 1), .1, 1.4)
        points = [warp(rubber(rewrite(*blend(data, i), q), q), .7)]
        some = lambda pool, n: pool[torch.randint(len(pool), (n,), device=dev)]
        made = torch.cat([some(used, n_stroke // 2), some(common, n_stroke // 4), torch.randint(11172, (n_stroke - n_stroke // 2 - n_stroke // 4,), device=dev)])
        q = rand((n_stroke, 1), .2, 1.5)
        points.append(warp(rubber(synthesize(tables, made, q), q * .6), .7))
        points += others(tables, BATCH - n_font - n_stroke)
        images, labels = torch.cat([draw(p, rand((len(p),), .8, 1.5)) for p in points]), torch.cat([y[i], made])
        out, good = net(images), len(labels)
        odd = (torch.arange(len(images), device=dev) >= good).float()
        loss = sum(F.cross_entropy(o[:good], t, label_smoothing=.003) for o, t in zip(out, parts_of(labels)))
        loss = loss + F.binary_cross_entropy_with_logits(out[3][:, 0], odd)
        opt.zero_grad()
        loss.backward()
        opt.step()
        sched.step()
        if step % 4 == 0:
            keep = min(.998, (step + 1) / (step + 40))
            for a, b in zip(steady.state_dict().values(), net.state_dict().values()):
                if a.dtype.is_floating_point:
                    a.lerp_(b, 1 - keep)
        if (step + 1) % 1000 == 0 or step + 1 == STEPS:
            print(f"{step + 1}단계 손실 {loss.item():.3f} 처음 보는 글꼴 {check(steady, *tune):.4f}", flush=True)
            save(steady)


if __name__ == "__main__":
    main()
