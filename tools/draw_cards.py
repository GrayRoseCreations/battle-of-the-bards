"""Draws the 48x32 two-frame card pictures into public/cards. Usage: python3 tools/draw_cards.py"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw
sys.path.insert(0, str(Path(__file__).parent))
from draw_heroes import hero
OUT = Path(__file__).resolve().parent.parent / 'public' / 'cards'
W, H = 48, 32
LINE, GOLD, WHITE = '#1a1530', '#e8c77a', '#fff6d8'
SKY = {'buff': ('#1d4a3c', '#2c6b50'), 'debuff': ('#4a1c2c', '#6e2b38'), 'heal': ('#1b3c62', '#285a86'), 'control': ('#3a2158', '#563280')}
KIND = {'inspire': 'buff', 'encourage': 'buff', 'haste': 'buff', 'crescendo': 'buff', 'insult': 'debuff', 'distract': 'debuff', 'lullaby': 'debuff',
        'mockery': 'debuff', 'reprise': 'heal', 'encore': 'heal', 'soothing-melody': 'heal', 'seduce': 'control', 'counter-song': 'control'}

def card(name, pose):
    dark, glow = SKY[KIND[name]]
    im = Image.new('RGBA', (W, H), dark); d = ImageDraw.Draw(im)
    up = pose - 1
    r = lambda x, y, w, h, c: d.rectangle((x, y, x + w - 1, y + h - 1), fill=c)
    d.ellipse((7, 1, 40, 34), fill=glow); r(0, 28, W, 4, '#6b4326'); r(0, 28, W, 1, '#8f5f38')

    def put(who, x, y, p=pose, flip=False, crop=None, turn=0):
        s = hero(who, p)
        if crop: s = s.crop(crop)
        if flip: s = s.transpose(Image.FLIP_LEFT_RIGHT)
        if turn: s = s.rotate(turn, expand=True)
        im.paste(s, (x, y), s)
    def note(x, y, c=GOLD, two=False):
        r(x + 2, y, 1, 6, c); r(x, y + 5, 3, 2, c); r(x + 3, y, 2, 2, c)
        if two: r(x + 7, y, 1, 6, c); r(x + 5, y + 5, 3, 2, c); r(x + 3, y, 5, 2, c)
    def spark(x, y, c=WHITE):
        r(x - 1, y, 3, 1, c); r(x, y - 1, 1, 3, c)
    def heart(x, y, c='#ff5c7a', big=False):
        if big:
            for i, (a, w) in enumerate(((1, 3), (0, 9), (0, 9), (0, 9), (1, 7), (2, 5), (3, 3), (4, 1))): r(x + a, y + i, w, 1, c)
            r(x + 5, y, 3, 1, c); r(x + 2, y + 1, 2, 2, '#ffc4cf')
        else: r(x, y, 2, 2, c); r(x + 3, y, 2, 2, c); r(x, y + 1, 5, 2, c); r(x + 1, y + 3, 3, 1, c); r(x + 2, y + 4, 1, 1, c)
    def bubble(x, y, w, h, side, c=WHITE):
        r(x + 1, y, w - 2, h, c); r(x, y + 1, w, h - 2, c)
        if side == 'l': r(x + 2, y + h, 3, 1, c); r(x + 1, y + h + 1, 2, 1, c)
        else: r(x + w - 5, y + h, 3, 1, c); r(x + w - 3, y + h + 1, 2, 1, c)

    if name == 'inspire':          # a blade catching fire with song
        r(23, 3 - up, 3, 20, '#e6edf7'); r(25, 3 - up, 1, 20, '#aab6c9'); r(24, 2 - up, 1, 1, '#e6edf7')
        r(18, 22 - up, 13, 2, GOLD); r(23, 24 - up, 3, 4, '#7a4a20'); r(22, 28 - up, 5, 2, GOLD)
        for x, y, h in ((20, 9, 8), (28, 7, 9), (18, 15, 6), (30, 14, 7)):
            y -= 2 * up if x % 4 == 0 else -up
            r(x, y, 2, h, '#ff9a3c'); r(x, y + 2, 1, h - 3, '#ffe27a')
        note(6, 9 - 2 * up, two=True); note(38, 13 + up)
    elif name == 'encourage':      # a glowing shield
        c = '#7fe0b2' if up else '#4cb889'
        for i, w in enumerate((18, 18, 18, 18, 18, 18, 18, 18, 18, 18, 16, 16, 14, 12, 10, 8, 6, 4, 2)):
            r(24 - w // 2 - 1, 5 + i, w + 2, 2, c)
        for i, w in enumerate((18, 18, 18, 18, 18, 18, 18, 18, 18, 18, 16, 16, 14, 12, 10, 8, 6, 4)):
            r(24 - w // 2, 6 + i, w // 2, 1, '#2f62b8'); r(24, 6 + i, w - w // 2, 1, '#234b90')
        r(23, 8, 2, 13, GOLD); r(18, 12, 12, 2, GOLD)
        note(5, 8 + 2 * up, WHITE); note(38, 10 - 2 * up, WHITE)
        for x, y in ((11, 22), (36, 5)) if up else ((10, 5), (37, 23)): spark(x, y)
    elif name == 'insult':         # rude words crack a breastplate
        put('bard', -7, 1)
        bubble(20, 2 - up, 13, 9, 'l'); [r(x, 4 - up + o, 2, 2, c) for x, o, c in ((22, 0, '#c0392b'), (25, 2, LINE), (28, 0, '#c0392b'))]; r(23, 8 - up, 7, 1, LINE)
        r(34, 14, 11, 12, '#9aa7bd'); r(41, 14, 4, 12, '#6f7c95'); r(37, 14, 5, 2, dark); r(32, 14, 3, 4, '#b9c4d6'); r(44, 14, 3, 4, '#6f7c95')
        for x, y in ((40, 16), (39, 18), (40, 20), (38, 22), (39, 24)): r(x, y, 1 + up, 2, LINE)
        if up: r(35, 27, 2, 1, '#9aa7bd'); r(44, 11, 2, 2, '#b9c4d6')
    elif name == 'distract':       # a fighter staring at a butterfly
        put('fighter', 1, 0, 1)
        x, y = (34, 6) if up else (36, 9)
        w = 3 if up else 5
        r(x - w, y, w, 4, '#ffb347'); r(x + 1, y, w, 4, '#ffb347'); r(x - w + 1, y + 4, w - 1, 3, '#ff7f50'); r(x + 1, y + 4, w - 1, 3, '#ff7f50'); r(x, y - 1, 1, 8, LINE); r(x - 1, y - 2, 1, 1, LINE); r(x + 1, y - 2, 1, 1, LINE)
        r(x - w, y, 1, 1, glow); r(x + w, y, 1, 1, glow); r(x - w + 1, y + 6, 1, 1, glow); r(x + w - 1, y + 6, 1, 1, glow); r(x - w + 1, y + 2, 1, 1, WHITE); r(x + w - 1, y + 2, 1, 1, WHITE)
        for a, b in ((30, 19), (34, 21), (39, 20), (42, 17)): r(a, b, 1, 1, WHITE)
    elif name == 'haste':          # a winged boot
        x = 17 + 2 * up
        r(x + 3, 6, 9, 13, '#9a5b2c'); r(x + 9, 6, 3, 13, '#74421e'); r(x + 3, 19, 17, 6, '#9a5b2c'); r(x + 12, 17, 6, 3, '#9a5b2c'); r(x + 2, 25, 19, 2, '#4a2a14'); r(x + 2, 5, 11, 3, GOLD)
        for i, w in enumerate((10, 11, 9, 7, 4)):
            y = 9 + i * 2 - (3 if up else 0) + (0 if up else i // 2)
            r(x + 5 - w, y, w, 2, WHITE); r(x + 5 - w, y + 1, w - 2, 1, '#cfd8ea')
        for y, w in ((21, 8), (24, 11), (17, 5)): r(1 + (y % 3) - up, y, w, 1, '#a5f0cf')
        note(39, 5 + up)
    elif name == 'reprise':        # a hero called back into the light
        for i in range(26): r(19 - i // 5, 2 + i, 10 + 2 * (i // 5), 1, '#4d8fc4' if up else '#3f7fb3')
        r(8, 15, 9, 13, '#8b93a5'); r(9, 13, 7, 2, '#8b93a5'); r(14, 15, 3, 13, '#666e80'); r(12, 17, 1, 6, LINE); r(10, 19, 5, 1, LINE)
        put('rogue', 11, 1 - up, 1)
        note(38, 8 - up); spark(19, 6 + 3 * up); spark(33, 14 - 3 * up)
    elif name == 'encore':         # the whole party back on stage
        for i in range(27): r(24 - 6 - i // 2, i, 12 + i, 1, '#3b75a8')
        for i, (who, x) in enumerate((('rogue', 3), ('fighter', 13), ('wizard', 23), ('cleric', 33))): put(who, x, 2 if i % 2 == up else 0, 1, crop=(9, 0, 22, 29))
        r(0, 0, 3, 28, '#a8323e'); r(46, 0, 2, 28, '#a8323e'); r(2, 0, 1, 28, '#7c2230')
    elif name == 'seduce':         # a rose and hearts
        heart(20, 3 - up, big=True)
        r(23, 17, 2, 11, '#2f8f5b'); r(25, 21 - up, 5, 2, '#3fae70'); r(18, 23 + up, 5, 2, '#3fae70')
        r(19, 11, 10, 8, '#d62848'); r(20, 19, 8, 1, '#9c1b36'); r(21, 13, 5, 1, '#ff7f95'); r(20, 15, 2, 3, '#9c1b36'); r(26, 13, 2, 4, '#9c1b36'); r(23, 15, 2, 2, '#ff7f95')
        for x, y in ((6, 14), (36, 10)): heart(x, y - 3 * up)
        for x, y in ((11, 4), (34, 22)): heart(x, y + 2 * up, '#ff9db0')
    elif name == 'soothing-melody':  # a harp and a mending heart
        r(10, 3, 3, 23, '#d9a441'); r(12, 3, 14, 3, '#d9a441'); r(24, 5, 3, 5, '#d9a441'); r(22, 10, 3, 5, '#d9a441'); r(19, 15, 3, 5, '#d9a441'); r(16, 20, 3, 4, '#d9a441'); r(8, 25, 12, 3, '#a87427')
        for x, b in ((14, 23), (17, 19), (20, 14), (23, 9)): r(x + (up if x % 2 else 0), 6, 1, b - 6, WHITE)
        heart(32, 11 - up, '#6fe0a0', True); r(36, 12 - up, 1, 5, WHITE); r(34, 14 - up, 5, 1, WHITE)
        note(29, 2 + up, '#bfe6ff'); note(41, 3 - up + 1, '#bfe6ff')
    elif name == 'counter-song':   # a wave of music shattering a spell
        put('bard', -7, 1)
        for i, x in enumerate((21, 25, 29)):
            if (i + up) % 2 == 0 or i == 1: h = 6 + i * 4; r(x, 15 - h // 2, 1, h, WHITE); r(x - 1, 15 - h // 2 - 1, 1, 1, WHITE); r(x - 1, 15 + h // 2, 1, 1, WHITE)
        o = 2 * up
        for x, y, w, h in ((34, 9, 4, 5), (40, 8, 4, 6), (35, 17, 5, 4), (41, 17, 3, 5)):
            a = x + (o if x > 38 else 0); b = y + (o if y > 15 else -o)
            r(a, b, w, h, '#b06ad1'); r(a, b, w - 1, 1, '#e3b5f5')
        spark(39, 15, GOLD)
    elif name == 'lullaby':        # moon over a sleeping wizard
        d.ellipse((30, 2, 43, 15), fill='#ffe9a0'); d.ellipse((34, 0, 46, 12), fill=dark)
        s = hero('wizard', 1).rotate(90, expand=True); im.paste(s, (2, 5), s)
        def z(x, y, n): r(x, y, n, 1, WHITE); r(x, y + n - 1, n, 1, WHITE); [r(x + n - 1 - i, y + i, 1, 1, WHITE) for i in range(n)]
        z(8, 12 - up, 4); z(14, 6 - up, 5); z(22, 1 + up, 5)
        spark(29, 17 + up, '#ffe9a0'); spark(44, 18 - up, '#ffe9a0')
    elif name == 'crescendo':      # rising bars of sound
        for i in range(6):
            h = 4 + i * 4 - (2 if (i + up) % 2 else 0)
            r(5 + i * 7, 28 - h, 5, h, ('#4cb889', '#5cc48f', '#7bd08a', '#a5d87f', '#d3d877', GOLD)[i]); r(5 + i * 7, 28 - h, 5, 1, WHITE)
        note(8, 11 - up, WHITE); note(20, 4 + up, WHITE, True)
    else:                          # mockery: a jester's face
        c1, c2 = ('#d63d3d', GOLD)
        r(16, 12, 16, 13, '#f0c08c'); r(28, 12, 4, 13, '#cf9566'); r(18, 25, 12, 2, '#f0c08c')
        r(15, 8, 9, 5, c1); r(24, 8, 9, 5, c2)
        r(10, 5 + up, 6, 5, c1); r(7, 9 + up, 4, 5, c1); r(6, 14 + up, 4, 3, WHITE)
        r(32, 5 + up, 6, 5, c2); r(37, 9 + up, 4, 5, c2); r(38, 14 + up, 4, 3, WHITE); r(21, 3, 6, 5, c1); r(24, 3, 3, 5, c2); r(22, 0 + up, 4, 3, WHITE)
        r(19, 15, 3, 1 + up, LINE); r(26, 15, 3, 1 + up, LINE); r(23, 17, 2, 2, '#e0606a')
        r(19, 20, 10, 3, LINE); r(18, 19, 1, 2, LINE); r(29, 19, 1, 2, LINE); r(24, 21, 4, 3 + 2 * up, '#ff7f95')
    return im.convert('RGB')

if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    sheet = Image.new('RGB', (5 * 246, 6 * 166), '#15122b')
    for i, n in enumerate(KIND):
        for p in (1, 2):
            im = card(n, p); im.save(OUT / f'{n}-{p}.png')
            sheet.paste(im.resize((240, 160), Image.NEAREST), ((i % 5) * 246, (i // 5 * 2 + p - 1) * 166))
    sheet.save('/tmp/cards.png')
