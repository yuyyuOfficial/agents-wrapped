"""Rebuild the offline Chinese glyph sets with fonttools[woff] and Debian fonts-noto-cjk."""
from pathlib import Path
import subprocess
import tempfile

root = Path(__file__).resolve().parents[1]
assets = root / "skills/agents-wrapped/assets"
files = [assets / "zh-CN.json", *assets.glob("*.js"), assets / "zh.css", root / "docs/index.html"]
text = "".join(p.read_text() for p in files)
glyphs = "小满春夏秋冬东西南北一二三四五六七八九十零〇年月日卷星期最近项目回顾，。？！；：“”《》「」（）·、万亿" + text
with tempfile.TemporaryDirectory() as tmp:
    source = Path(tmp) / "glyphs"
    source.write_text("".join(sorted({c for c in glyphs if ord(c) >= 0x3000})))
    for face, weight in [("Serif", "Bold"), ("Sans", "Regular")]:
        path = Path("/usr/share/fonts/opentype/noto") / f"Noto{face}CJK-{weight}.ttc"
        target = assets / "fonts" / f"zh-{face.lower()}.woff2"
        subprocess.run(["pyftsubset", path, "--font-number=2", "--flavor=woff2",
                        f"--text-file={source}", f"--output-file={target}", "--no-hinting"], check=True)
