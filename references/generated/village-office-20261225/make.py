"""마을 조사소 배경: 생성 원본(village-office-1.png) → assets/village-office.webp. Pillow가 있는 python으로 실행한다.
종탑 꼭대기 장식의 가로대가 십자가로 보일 수 있어, 그 몇 픽셀만 양옆 언덕 색으로 채운다. 나머지 그림은 그대로다."""
from pathlib import Path
from PIL import Image
here = Path(__file__).resolve().parent
im = Image.open(here / 'village-office-1.png').convert('RGB'); px = im.load()
for y in range(306, 318):
    for x, clean in [(x, 792) for x in range(794, 800)] + [(x, 810) for x in range(803, 809)]:
        px[x, y] = tuple(round(sum(px[clean + d, y][c] for d in (-1, 0, 1)) / 3) for c in range(3))
im.save(here.parents[2] / 'assets/village-office.webp', quality=88, method=6)
