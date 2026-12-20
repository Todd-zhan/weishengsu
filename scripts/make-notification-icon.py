"""生成 Android 状态栏通知小图标（纯白 + 透明底，Android 要求）。
用法：python scripts/make-notification-icon.py
输出：android/app/src/main/res/drawable-*/ic_stat_vitamin_star.png
"""
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
RES = ROOT / "android" / "app" / "src" / "main" / "res"
SIZES = {"mdpi": 24, "hdpi": 36, "xhdpi": 48, "xxhdpi": 72, "xxxhdpi": 96}

def make_icon(px: int) -> Image.Image:
    scale = 4
    side = px * scale
    img = Image.new("RGBA", (side, side), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    k = side / 96.0
    W = (255, 255, 255, 255)
    def ell(box, fill): d.ellipse(tuple(int(v * k) for v in box), fill=fill)
    # 两片叶子、枝干
    d.polygon([(int(x * k), int(y * k)) for x, y in [(44, 29), (42, 15), (54, 10), (60, 21), (52, 30)]], fill=W)
    d.polygon([(int(x * k), int(y * k)) for x, y in [(46, 30), (54, 20), (64, 18), (62, 29), (52, 34)]], fill=W)
    d.line([(48 * k, 26 * k), (48 * k, 41 * k)], fill=W, width=max(2, int(4 * k)))
    # 小维的脸蛋轮廓
    ell((13, 31, 83, 87), W)
    # 掏空眼睛与微笑，让小图标也能认出小维
    ell((29, 47, 38, 59), (0, 0, 0, 0))
    ell((58, 47, 67, 59), (0, 0, 0, 0))
    d.arc(tuple(int(v * k) for v in (33, 54, 63, 75)), start=20, end=160, fill=(0, 0, 0, 0), width=max(2, int(4 * k)))
    return img.resize((px, px), Image.Resampling.LANCZOS)

for density, size in SIZES.items():
    out_dir = RES / f"drawable-{density}"
    out_dir.mkdir(parents=True, exist_ok=True)
    out = out_dir / "ic_stat_vitamin_star.png"
    make_icon(size).save(out)
    print(out.relative_to(ROOT))
