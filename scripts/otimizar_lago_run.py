#!/usr/bin/env python3
"""Build normalized WebP assets from the original 15-file art pack (Pillow)."""
import argparse
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "lago-run/assets"

def save(im, name, quality=86):
    im.save(OUT / (name + ".webp"), "WEBP", quality=quality, method=6, exact=True)

def atlas(src, name, cols, rows, cell, scale, align="bottom"):
    im = Image.open(src / (name + ".png")).convert("RGBA")
    w, h = im.size
    cw, ch = cell
    result = Image.new("RGBA", (cols*cw, rows*ch))
    for y in range(rows):
        for x in range(cols):
            frame = im.crop((round(x*w/cols), round(y*h/rows), round((x+1)*w/cols), round((y+1)*h/rows)))
            bounds = frame.getchannel("A").point(lambda n: 255 if n > 40 else 0).getbbox()
            if not bounds:
                raise ValueError(f"Missing frame: {name} {x},{y}")
            # Preserve native proportions, remove stray near-transparent margins.
            l,t,r,b = bounds
            frame = frame.crop((max(0,l-2),max(0,t-2),min(frame.width,r+2),min(frame.height,b+2)))
            frame = frame.resize((max(1,round(frame.width*scale)),max(1,round(frame.height*scale))), Image.Resampling.LANCZOS)
            if frame.width > cw or frame.height > ch:
                raise ValueError(f"Frame does not fit: {name} {x},{y}")
            result.paste(frame,(x*cw+(cw-frame.width)//2,y*ch+(ch-frame.height-2 if align=="bottom" else (ch-frame.height)//2)))
    save(result,name,91)

def main():
    p=argparse.ArgumentParser();p.add_argument("source",type=Path,help="Directory with original PNGs");src=p.parse_args().source
    OUT.mkdir(parents=True,exist_ok=True)
    for name in ["alfredo-sprites","capi-sprites"]:
        atlas(src,name,6,4,(104,76),.48)
    atlas(src,"coin-sprites",6,2,(64,64),.26,"center")
    atlas(src,"environment-assets",4,3,(80,80),.30)
    for name in ["background-sky","background-horizon","background-lake","background-vegetation","background-ground"]:
        im=Image.open(src/(name+".png"))
        assert im.size==(2048,512),name
        save(im.resize((1024,256),Image.Resampling.LANCZOS),name)
    for phase in ["dawn","day","sunset","night"]:
        name="lighting-"+phase
        im=Image.open(src/(name+".png")).convert("RGB")
        assert im.size==(2048,512),name
        save(im.resize((1024,256),Image.Resampling.LANCZOS),name,82)
    for name in ["avatar-alfredo","avatar-capi"]:
        im=Image.open(src/(name+".png")).convert("RGBA")
        im.thumbnail((100,100),Image.Resampling.LANCZOS)
        save(im,name,87)
if __name__=="__main__":main()
