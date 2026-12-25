#!/usr/bin/env python3
"""열 스테이지 놀이 그림 가공(제작 전용): 생성 원본 시트 → 칸 크기가 같은 스프라이트 시트 WebP + src/stage-sheets.js.
칸을 넘어 삐져나온 부분도 제 그림에 붙도록, 격자 칼질이 아니라 이어진 덩어리를 찾아 가까운 칸에 넣는다.
원본이 아직 없는 그림은 회색 임시 그림을 넣어 화면이 깨지지 않게 한다(--strict 면 실패).
실행: <Pillow·numpy가 있는 python> scripts/build-stage-art.py [--strict] [이름...]"""
import json, sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
SRC, OUT = ROOT / 'references/generated/play-20261224', ROOT / 'assets/stages'
cfg = json.loads((ROOT / 'scripts/stage-art.json').read_text('utf-8'))
strict = '--strict' in sys.argv
only = [a for a in sys.argv[1:] if not a.startswith('-')]
wanted = lambda name: not only or name in only
missing = []
OUT.mkdir(parents=True, exist_ok=True)


def clean(a, name, fill=()):
    """생성 시트의 배경에 남는 옅은 안개를 걷어 낸다. 가장자리 색에 섞인 배경색도 되돌린다."""
    edge = np.concatenate([a[:6].reshape(-1, 4), a[-6:].reshape(-1, 4), a[:, :6].reshape(-1, 4), a[:, -6:].reshape(-1, 4)]).astype(float)
    haze = np.percentile(edge[:, 3], 99.5)
    if haze > 236: raise SystemExit(f'{name}: 배경이 투명하지 않아요({haze:.0f})')
    if haze < 6: return a
    lo = min(haze + 14, 238); cover = np.clip((a[..., 3].astype(float) - lo) / (249 - lo), 0, 1)
    # 윤곽 안쪽은 꽉 채운다: 안개가 짙은 시트에서는 흰 털·밝은 옷까지 함께 옅어진다.
    body = Image.fromarray(((a[..., 3] >= 246) * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(7)).filter(ImageFilter.MinFilter(7))
    cover[np.asarray(body.filter(ImageFilter.MinFilter(5))) > 0] = 1
    for x0, y0, x1, y1 in fill: cover[y0:y1, x0:x1] = 1  # 그 밖에 옅게 남은 자리(원본 좌표)는 시트 설정의 fill로 채운다
    back = np.median(edge[:, :3], axis=0); rgb = a[..., :3].astype(float); part = (cover > 0) & (cover < 1); c = cover[part][:, None]
    rgb[part] = np.clip((rgb[part] - (1 - c) * back) / np.maximum(c, .25), 0, 255)
    out = np.dstack([rgb, cover * 255]).round().astype(np.uint8); out[cover == 0] = 0
    return out


def blobs(alpha, step=4):
    """이어진 덩어리 번호표(1/step 크기)와 덩어리마다 (넓이, 중심x, 중심y)."""
    h, w = alpha.shape
    small = alpha[: h // step * step, : w // step * step].reshape(h // step, step, w // step, step).max(axis=(1, 3)) > 24
    label = np.zeros(small.shape, int); info = {}; n = 0
    for sy, sx in zip(*np.nonzero(small)):
        if label[sy, sx]: continue
        n += 1; stack = [(sy, sx)]; label[sy, sx] = n; area = tx = ty = 0
        while stack:
            y, x = stack.pop(); area += 1; tx += x; ty += y
            for ny in (y - 1, y, y + 1):
                for nx in (x - 1, x, x + 1):
                    if 0 <= ny < small.shape[0] and 0 <= nx < small.shape[1] and small[ny, nx] and not label[ny, nx]:
                        label[ny, nx] = n; stack.append((ny, nx))
        info[n] = (area, tx / area * step, ty / area * step)
    return label, info


def cut(source, cols, rows, step=4, fill=()):
    """시트에서 칸마다 투명 그림 하나씩. 작은 부스러기(칸 그림의 0.4% 미만)는 버린다."""
    a = clean(np.array(Image.open(source).convert('RGBA')), source.name, fill); h, w = a.shape[:2]
    label, info = blobs(a[..., 3], step); cells = {}
    for n, (area, cx, cy) in info.items():
        cells.setdefault((min(rows - 1, int(cy / h * rows)), min(cols - 1, int(cx / w * cols))), []).append((n, area))
    out = []
    for r in range(rows):
        for c in range(cols):
            mine = cells.get((r, c), [])
            if not mine: raise SystemExit(f'{source.name}: {r + 1}행 {c + 1}열이 비었어요')
            big = max(area for _, area in mine); keep = [n for n, area in mine if area >= big * .004]
            mask = np.isin(label, keep).repeat(step, 0).repeat(step, 1)
            full = np.zeros((h, w), bool); full[: mask.shape[0], : mask.shape[1]] = mask
            piece = a.copy(); piece[~full] = 0
            box = Image.fromarray(piece).getbbox(); out.append(Image.fromarray(piece).crop(box))
    return out


def pack(pieces, cols, rows, cell, align, each):
    """같은 시트의 그림은 같은 비율로 줄인다(each면 칸마다). 서 있는 그림은 발을 칸 아래에 맞춘다."""
    cw, ch = cell; pad = round(min(cw, ch) * .03)
    fit = lambda p: min((cw - 2 * pad) / p.width, (ch - 2 * pad) / p.height)
    common = min(fit(p) for p in pieces); atlas = Image.new('RGBA', (cw * cols, ch * rows))
    for i, p in enumerate(pieces):
        k = fit(p) if each else common; q = p.resize((max(1, round(p.width * k)), max(1, round(p.height * k))), Image.LANCZOS)
        x = i % cols * cw + (cw - q.width) // 2; y = i // cols * ch + ((ch - q.height) // 2 if align == 'middle' else ch - pad - q.height)
        atlas.paste(q, (x, y), q)
    return atlas


def placeholder(cols, rows, cell):
    im = Image.new('RGBA', (cell[0] * cols, cell[1] * rows)); d = ImageDraw.Draw(im)
    for i in range(cols * rows):
        x, y = i % cols * cell[0], i // cols * cell[1]; hue = (i * 47) % 160
        d.rounded_rectangle((x + cell[0] * .12, y + cell[1] * .12, x + cell[0] * .88, y + cell[1] * .97), 40, fill=(90 + hue, 170, 200 - hue // 2, 235), outline=(40, 70, 80, 255), width=6)
        d.text((x + cell[0] * .45, y + cell[1] * .45), str(i), fill=(255, 255, 255, 255), font_size=cell[1] // 4)
    return im


def source(name):
    p = SRC / f'{name}.png'
    if p.exists(): return p
    missing.append(name); return None


def save(im, name, **kw):
    im.save(OUT / f'{name}.webp', quality=kw.get('quality', 88), alpha_quality=100, method=6, exact=False)


def one_sheet(name):
    s = cfg['sheets'][name]; cols, rows = s['grid']; p = source(s['source'])
    assert len(s['poses']) == cols * rows, name
    save(pack(cut(p, cols, rows, fill=s.get('fill', ())), cols, rows, s['cell'], s.get('align'), s.get('each', False)) if p else placeholder(cols, rows, s['cell']), name)


def one_boards(_):
    b = cfg['boards']; p = source(b['source']); parts = cut(p, *b['grid']) if p else [None] * len(b['names'])
    for n, part in zip(b['names'], parts):
        if part is None:
            part = Image.new('RGBA', (600, 240)); ImageDraw.Draw(part).rounded_rectangle((4, 4, 596, 236), 28, fill=(255, 250, 236, 255), outline=(120, 90, 50, 255), width=10)
        save(part.resize((600, round(600 * part.height / part.width)), Image.LANCZOS), 'board-' + n)


def one_film(name):
    p = source(cfg['films'][name]); size = 560
    if not p: return save(placeholder(3, 1, [size, size]), 'film-' + name)
    im = Image.open(p).convert('RGB'); paper = np.array(im).astype(int).min(axis=2) > 236
    ink = np.nonzero(paper.mean(axis=0) < .9)[0]; runs = np.split(ink, np.nonzero(np.diff(ink) > 3)[0] + 1)
    runs = sorted(sorted(runs, key=len)[-3:], key=lambda r: r[0])
    if len(runs) != 3: raise SystemExit(f'{name}: 세 칸을 못 찾았어요')
    atlas = Image.new('RGB', (size * 3, size))
    for i, run in enumerate(runs):
        x0, x1 = run[0] + 2, run[-1] - 1; ys = np.nonzero(paper[:, x0:x1].mean(axis=1) < .9)[0]; y0, y1 = ys[0] + 2, ys[-1] - 1
        half = min(x1 - x0, y1 - y0) // 2; cx, cy = (x0 + x1) // 2, (y0 + y1) // 2
        atlas.paste(im.crop((cx - half, cy - half, cx + half, cy + half)).resize((size, size), Image.LANCZOS), (i * size, 0))
    save(atlas, 'film-' + name, quality=84)


def one_single(name):
    s = cfg['single'][name]; p = source(s['source'])
    if p and s.get('flat'): im = Image.open(p).convert('RGB'); return save(im.resize((s['width'], round(s['width'] * im.height / im.width)), Image.LANCZOS), name, quality=82)  # 네모난 바탕 그림
    if p and 'sheet' in s: sheet = cfg['sheets'][s['sheet']]; im = cut(p, *sheet['grid'])[sheet['poses'].index(s['pose'])]
    elif p: im = Image.fromarray(clean(np.array(Image.open(p).convert('RGBA')), p.name))
    if p: im = im.crop(im.getchannel('A').point(lambda v: 255 * (v > 90)).getbbox()); t = round(im.width * s.get('trim', 0)); im = im.crop((t, 0, im.width - t, im.height)); im = im.resize((s['width'], round(s['width'] * im.height / im.width)), Image.LANCZOS)
    else: im = Image.new('RGBA', (s['width'], s['width'] // 5), (170, 120, 70, 255))
    save(im, name)


def one_background(name):
    p = source(cfg['backgrounds'][name]); im = Image.open(p).convert('RGB') if p else Image.new('RGB', (1672, 941), (150, 190, 200))
    if im.width > 1672: im = im.resize((1672, round(im.height * 1672 / im.width)), Image.LANCZOS)
    save(im, 'bg-' + name, quality=82)


def fresh(kind, name):
    """원본보다 새 그림은 다시 만들지 않는다. 이름을 직접 적으면 항상 다시 만든다."""
    if only: return False
    made = [OUT / f"board-{n}.webp" for n in cfg['boards']['names']] if kind == 'boards' else [OUT / f"{dict(film='film-', background='bg-').get(kind, '')}{name}.webp"]
    origin = cfg['boards']['source'] if kind == 'boards' else cfg['films'][name] if kind == 'film' else cfg['backgrounds'][name] if kind == 'background' else cfg['single' if kind == 'single' else 'sheets'][name]['source']
    src = SRC / f'{origin}.png'
    if not src.exists(): missing.append(origin)
    return all(m.exists() and (not src.exists() or m.stat().st_mtime >= src.stat().st_mtime) for m in made)


def job(kind_name):
    kind, name = kind_name; missing.clear()
    if not fresh(kind, name): missing.clear(); globals()['one_' + kind](name)
    return list(missing)


if __name__ == '__main__':
    jobs = [('sheet', n) for n in cfg['sheets'] if wanted(n)] + [('film', n) for n in cfg['films'] if wanted('film-' + n)] + [('single', n) for n in cfg['single'] if wanted(n)] + [('background', n) for n in cfg['backgrounds'] if wanted('bg-' + n)] + ([('boards', '')] if wanted('boards') else [])
    with ProcessPoolExecutor(6) as pool: missing = [m for part in pool.map(job, jobs) for m in part]
    lines = ['// Made by scripts/build-stage-art.py from scripts/stage-art.json. Do not edit by hand.', 'export const SHEETS={']
    for name, s in cfg['sheets'].items():
        lines.append(f" {json.dumps(name)}:{{cols:{s['grid'][0]},rows:{s['grid'][1]},ratio:{round(s['cell'][0] / s['cell'][1], 4)},poses:{json.dumps(s['poses'])}}},")
    for name in cfg['films']: lines.append(f' {json.dumps("film-" + name)}:{{cols:3,rows:1,ratio:1,poses:["0","1","2"]}},')
    (ROOT / 'src/stage-sheets.js').write_text('\n'.join(lines) + '\n};\n', 'utf-8')
    print('만든 폴더', OUT.relative_to(ROOT), '· 임시 그림', len(set(missing)), sorted(set(missing))[:40])
    if strict and missing: sys.exit(1)
