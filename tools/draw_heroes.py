"""Draws the 32x32 two-frame hero sprites into public/heroes. Usage: python3 tools/draw_heroes.py"""
from pathlib import Path
from PIL import Image, ImageDraw
OUT = Path(__file__).resolve().parent.parent / 'public' / 'heroes'
LINE, SKIN, SHADE = '#1a1530', '#f0c08c', '#cf9566'

def hero(name, pose):
    im = Image.new('RGBA', (32, 32)); d = ImageDraw.Draw(im)
    r = lambda x, y, w, h, c: d.rectangle((x, y, x + w - 1, y + h - 1), fill=c)
    up = pose - 1  # frame 2 lifts the body and moves the arms
    def body(main, dark, belt, legs='#3b3350', boots='#5a3a22'):
        r(12, 23, 3, 5, legs); r(17, 23, 3, 5, legs)
        r(11 - up, 27, 4, 2, boots); r(17 + up, 27, 4, 2, boots)
        r(11, 14 - up, 10, 10, main); r(18, 14 - up, 3, 10, dark); r(11, 20 - up, 10, 2, belt)
    def head(hair):
        r(12, 6 - up, 8, 8, SKIN); r(18, 6 - up, 2, 8, SHADE); r(11, 4 - up, 9, 3, hair)
        r(11, 6 - up, 1, 4, hair); r(15, 9 - up, 1, 2, LINE); r(18, 9 - up, 1, 2, LINE)
    if name == 'bard':
        body('#8e3bb0', '#6a2588', '#e8c77a'); head('#b5562b')
        r(10, 3 - up, 12, 2, '#2f8f6b'); r(12, 1 - up, 8, 2, '#2f8f6b'); r(9, 0, 2, 4, '#e84a4a')
        r(9, 15 - up, 2, 6, '#8e3bb0'); r(21, 14 - up, 2, 5, '#6a2588')
        r(9, 17 - up, 8, 6, '#c9853f'); r(10, 16 - up, 6, 8, '#c9853f'); r(12, 19 - up, 2, 2, LINE)
        for i in range(6): r(16 + i, 17 - i - up, 2, 2, '#7a4a20')
        r(22, 10 - up, 3, 3, '#7a4a20'); r(13, 20 - up if up else 18, 2, 2, SKIN)
        nx, ny = (26, 4) if up else (27, 7)
        r(nx, ny, 1, 5, '#e8c77a'); r(nx - 2, ny + 4, 3, 2, '#e8c77a'); r(nx + 1, ny, 2, 1, '#e8c77a')
    elif name == 'fighter':
        body('#9aa7bd', '#6f7c95', '#7a4a20', '#6f7c95', '#4a5468'); head('#9aa7bd')
        r(11, 3 - up, 10, 5, '#b9c4d6'); r(18, 3 - up, 3, 5, '#6f7c95'); r(15, 0, 3, 3 - up, '#d63d3d'); r(17, 8 - up, 1, 4, '#6f7c95')
        r(5, 14 - up, 7, 9, '#2f62b8'); r(6, 23 - up, 5, 2, '#2f62b8'); r(5, 14 - up, 7, 1, '#e8c77a'); r(8, 16 - up, 1, 6, '#e8c77a'); r(6, 18 - up, 5, 1, '#e8c77a')
        r(21, 15 - up, 3, 4, '#6f7c95')
        if up: r(23, 3, 2, 12, '#e6edf7'); r(24, 3, 1, 12, '#aab6c9'); r(21, 14, 6, 1, '#e8c77a'); r(23, 15, 2, 3, '#7a4a20')
        else:
            r(21, 17, 6, 1, '#e8c77a'); r(23, 5, 2, 12, '#e6edf7'); r(24, 5, 1, 12, '#aab6c9'); r(23, 18, 2, 3, '#7a4a20')
    elif name == 'rogue':
        r(9, 12 - up, 13, 13, '#1f4a3a'); body('#2f6b4f', '#214d39', '#7a4a20', '#2a2a3a', '#3a2a20'); head('#2f6b4f')
        r(11, 3 - up, 10, 4, '#2f6b4f'); r(10, 5 - up, 2, 8, '#2f6b4f'); r(19, 5 - up, 2, 8, '#214d39'); r(12, 11 - up, 7, 3, '#8a2f3c')
        a = 13 if up else 17
        r(21, a, 4, 2, '#2f6b4f'); r(25, a - 1, 1, 4, '#e8c77a'); r(26, a, 5, 2, '#e6edf7')
        b = 19 if up else 16
        r(8, b, 3, 2, '#2f6b4f'); r(7, b - 1, 1, 4, '#e8c77a'); r(2, b, 5, 2, '#e6edf7')
    elif name == 'wizard':
        r(10, 15 - up, 12, 14, '#2f4fb0'); r(18, 15 - up, 4, 14, '#223b88'); r(9, 25, 14, 4, '#2f4fb0'); r(19, 25, 4, 4, '#223b88'); r(10, 20 - up, 12, 2, '#e8c77a')
        head('#dfe3ee'); r(9, 5 - up, 14, 2, '#223b88'); r(11, 2 - up, 9, 3, '#2f4fb0'); r(13, 0, 5, 2, '#2f4fb0'); r(14, 3 - up, 2, 1, '#e8c77a')
        r(12, 12 - up, 8, 4, '#dfe3ee'); r(13, 16 - up, 6, 3, '#dfe3ee'); r(14, 19 - up, 3, 1, '#dfe3ee')
        r(22, 15 - up, 3, 3, SKIN); r(24, 9 - up, 2, 20 + up, '#7a4a20')
        c = '#9ff0ff' if up else '#4ac3e8'
        r(23, 4 - up, 4, 5, c); r(24, 5 - up, 1, 1, '#ffffff')
        if up:
            for x, y in ((21, 1), (29, 2), (29, 9)): r(x, y, 1, 1, '#9ff0ff')
        r(8, 17 - up, 3, 5, '#2f4fb0')
    else:
        r(10, 15 - up, 12, 14, '#f2ead6'); r(18, 15 - up, 4, 14, '#cdbf9c'); r(9, 26, 14, 3, '#f2ead6'); r(20, 26, 3, 3, '#cdbf9c')
        r(14, 15 - up, 4, 13, '#c9a03a'); r(15, 17 - up, 2, 6, '#fff6d8'); r(13, 19 - up, 6, 2, '#fff6d8')
        head('#7a3f1e'); r(10, 4 - up, 2, 10, '#7a3f1e'); r(11, 3 - up, 10, 2, '#e8c77a')
        a = 11 if up else 15
        r(22, a + 1, 3, 3, SKIN); r(24, a - 2, 2, 12, '#7a4a20'); r(22, a - 6, 6, 5, '#b9c4d6'); r(26, a - 6, 2, 5, '#6f7c95')
        r(7, 16 - up, 3, 5, '#f2ead6'); r(6, 20 - up, 3, 2, SKIN)
        if up: r(4, 13, 1, 5, '#ffe9a0'); r(2, 15, 5, 1, '#ffe9a0')
    # dark outline
    src = im.copy(); px, s = im.load(), src.load()
    for y in range(32):
        for x in range(32):
            if s[x, y][3] == 0 and any(0 <= x+a < 32 and 0 <= y+b < 32 and s[x+a, y+b][3] for a, b in ((1,0),(-1,0),(0,1),(0,-1))):
                px[x, y] = (26, 21, 48, 255)
    return im

if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    sheet = Image.new('RGBA', (5 * 200, 400), '#2b2545')
    for i, n in enumerate(('bard', 'rogue', 'fighter', 'wizard', 'cleric')):
        for p in (1, 2):
            im = hero(n, p); im.save(OUT / f'{n}-{p}.png')
            big = im.resize((192, 192), Image.NEAREST); sheet.paste(big, (i * 200 + 4, (p - 1) * 200 + 4), big)
    sheet.save('/tmp/sheet.png')
