# Uygulama ikonunu çizer: py -3.11 ikon.py
from PIL import Image, ImageDraw
n = 1024
im = Image.new('RGB', (n, n), '#0f2a6b')
d = ImageDraw.Draw(im)
d.rounded_rectangle((212, 232, 812, 812), 90, fill='#eef4ff')
d.rounded_rectangle((212, 232, 812, 400), 90, fill='#7dbdff')
d.rectangle((212, 330, 812, 400), fill='#7dbdff')
for x in (352, 672):
    d.rounded_rectangle((x - 24, 172, x + 24, 300), 24, fill='#eef4ff')
d.line((372, 600, 482, 706, 662, 506), fill='#0f2a6b', width=70, joint='curve')
for x, y in ((372, 600), (662, 506)):
    d.ellipse((x - 35, y - 35, x + 35, y + 35), fill='#0f2a6b')
for boy in (180, 192, 512):
    im.resize((boy, boy), Image.LANCZOS).save(f'public/ikon-{boy}.png')
