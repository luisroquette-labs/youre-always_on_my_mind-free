#!/usr/bin/env python3
"""Generate the static sharing image and favicons (requires Pillow and CairoSVG)."""
from io import BytesIO
from pathlib import Path
import math

import cairosvg
from PIL import Image, ImageChops, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
BRAND = ROOT / 'assets' / 'brand'
SVG = BRAND / 'icon.svg'
SERIF = '/usr/share/fonts/truetype/liberation2/LiberationSerif-Regular.ttf'
ITALIC = '/usr/share/fonts/truetype/liberation2/LiberationSerif-Italic.ttf'
SANS = '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'


def icon(size):
    image = Image.open(BytesIO(cairosvg.svg2png(url=str(SVG), output_width=size, output_height=size))).convert('RGBA')
    scale = 4
    mask = Image.new('L', (size * scale, size * scale), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, size * scale - 1, size * scale - 1), radius=52 * size * scale / 240, fill=255)
    mask = mask.resize((size, size), Image.Resampling.LANCZOS)
    image.putalpha(ImageChops.multiply(image.getchannel('A'), mask))
    return image


image = Image.new('RGB', (1200, 630))
pixels = image.load()
for y in range(630):
    for x in range(1200):
        glow = math.exp(-(((x - 950) / 390) ** 2 + ((y - 310) / 360) ** 2))
        pixels[x, y] = (int(7 + 9 * glow), int(17 + 20 * glow), int(38 + 38 * glow))
draw = ImageDraw.Draw(image, 'RGBA')
for x in range(0, 1200, 80):
    draw.line((x, 0, x, 630), fill=(125, 160, 225, 12))
for y in range(0, 630, 80):
    draw.line((0, y, 1200, y), fill=(125, 160, 225, 12))
draw.text((80, 103), "YOU'RE ALWAYS ON MY MIND", font=ImageFont.truetype(SANS, 19), fill='#a7b8da', stroke_width=0)
draw.text((76, 190), 'Your context', font=ImageFont.truetype(SERIF, 79), fill='#edf3ff')
draw.text((76, 275), "doesn't reset.", font=ImageFont.truetype(ITALIC, 79), fill='#4dc8ff')
draw.text((80, 435), 'Local memory cockpit  ·  Free  ·  MIT', font=ImageFont.truetype(SANS, 21), fill='#a7b8da')
image.paste(icon(290), (830, 170), icon(290))
image.save(BRAND / 'og-image.png', optimize=True)
for size, name in [(32, 'favicon-32.png'), (180, 'apple-touch-icon.png')]:
    icon(size).save(BRAND / name, optimize=True)
icon(256).save(BRAND / 'favicon.ico', sizes=[(16, 16), (32, 32), (48, 48), (256, 256)])
