"""Draws the home-screen icons as 32x32 pixel art and writes every size.

Run from the project root:  python3 scripts/make-icons.py   (needs Pillow)
Only needed when changing the artwork; the PNGs are committed.

The artwork stays inside the middle 80% circle, because Android crops
icons to a circle, squircle, etc.
"""
import math
from PIL import Image

N = 32


def rgb(h):
    return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))


class Art:
    def __init__(self, bands, centre, step):
        """Background: stepped rings of colour (bands) around a centre."""
        self.im = Image.new("RGB", (N, N))
        for y in range(N):
            for x in range(N):
                d = math.hypot(x + .5 - centre[0], y + .5 - centre[1]) / step
                i = int(d)
                if d - i > .7 and (x + y) % 2:  # checker dither between rings
                    i += 1
                self.im.putpixel((x, y), rgb(bands[min(i, len(bands) - 1)]))

    def box(self, x, y, w, h, c):
        for j in range(y, y + h):
            for i in range(x, x + w):
                self.im.putpixel((i, j), rgb(c))

    def dots(self, c, *pts):
        for p in pts:
            self.im.putpixel(p, rgb(c))

    def rows(self, top, rows, pal):
        """Rows of characters, centred; '.' is transparent."""
        for j, r in enumerate(rows):
            assert len(r) % 2 == 0, r
            x0 = N // 2 - len(r) // 2
            for i, ch in enumerate(r):
                if ch != ".":
                    self.im.putpixel((x0 + i, top + j), rgb(pal[ch]))


def lantern():
    a = Art(["#6f6a3c", "#55573a", "#434a36", "#353c31", "#2c322d", "#252826"], (16, 18), 3.3)
    pal = {"L": "#F3F1EB", "M": "#C9C6B8", "D": "#8F8C80", "K": "#3a3b35",
           "o": "#d9822f", "a": "#f0ab45", "y": "#f9d272", "w": "#fff6d2"}
    a.rows(4, [
        ".....LLMM.....",
        "...LL....MD...",
        "..L........D..",
        "..L...LD...D..",
        "..L..LLMD..D..",
        "..L.LLMMMD.D..",
        "..LLLLMMMMDD..",
        ".LLLLMMMMMMDD.",
        ".KKKKKKKKKKKK.",
        "..LoaayyaaoD..",
        "..LaayyyyaaD..",
        "..LaayyyyaaD..",
        "..LayyywyyaD..",
        "..LayywwyyaD..",
        "..LaywwwwyaD..",
        "..LaywwwwyaD..",
        "..LayywwyyaD..",
        "..LoaayyaaoD..",
        "..LooaKKaooD..",
        ".KKKKKKKKKKKK.",
        ".LLLLMMMMMMDD.",
        "LLLLMMMMMMMDDD",
        "KKKKKKKKKKKKKK",
    ], pal)
    return a.im


def castle():
    a = Art(["#f6cf7d", "#eda95c", "#d97f4f", "#b25a50", "#823f52", "#57304c", "#3a2540"], (16, 19), 3.4)
    L, M, D, K, W = "#e9dcb9", "#c4b28c", "#8d7a5e", "#4b3b3a", "#ffd76a"
    a.dots("#f6e8c0", (4, 5), (26, 4), (29, 9), (2, 11), (22, 2), (9, 2))
    # Hill
    for y, x0 in ((23, 6), (24, 4), (25, 2), (26, 1)):
        a.box(x0, y, N - 2 * x0, 1, "#5d6b3c")
    a.box(0, 27, N, 5, "#465430")
    a.box(0, 30, N, 2, "#35412a")
    # Side towers, then the keep in front
    for x in (6, 21):
        a.box(x, 13, 5, 11, M)
        a.box(x, 13, 1, 11, L)
        a.box(x + 4, 13, 1, 11, D)
        a.dots(M, (x, 12), (x + 2, 12)); a.dots(D, (x + 4, 12))
        a.box(x, 14, 5, 1, D)
        a.box(x + 2, 17, 1, 2, W)
    a.box(11, 11, 10, 13, M)
    a.box(11, 11, 2, 13, L)
    a.box(19, 11, 2, 13, D)
    for x, c in ((11, L), (14, M), (17, M)):
        a.box(x, 10, 2, 1, c)
    a.box(20, 10, 1, 1, D)
    a.box(11, 12, 10, 1, D)
    a.box(13, 14, 2, 3, W); a.box(17, 14, 2, 3, W)
    a.dots("#f09a3e", (13, 16), (14, 16), (17, 16), (18, 16))
    a.dots(D, (12, 18), (15, 18), (12, 21))
    # Gate
    a.box(15, 19, 2, 1, K); a.box(14, 20, 4, 4, K)
    a.dots("#9a7b48", (15, 21), (17, 21), (15, 23), (17, 23))
    # Path and banner
    a.box(14, 24, 4, 1, "#b79a63"); a.box(13, 25, 5, 1, "#b79a63"); a.box(13, 26, 6, 2, "#a3864f"); a.box(12, 28, 8, 4, "#8d7344")
    a.box(15, 5, 1, 5, K)
    a.box(16, 5, 5, 1, "#c9503f"); a.box(16, 6, 4, 1, "#a13a30"); a.box(16, 7, 5, 1, "#7d231c")
    return a.im


def starship():
    a = Art(["#5a3566", "#482b57", "#382247", "#2a1a35", "#1b121f"], (16, 18), 3.9)
    a.dots("#F3F1EB", (5, 6), (26, 5), (28, 14), (3, 16), (23, 9), (8, 2), (29, 25), (4, 26))
    a.dots("#9d7fae", (9, 9), (2, 9), (29, 20), (20, 3), (7, 29), (24, 29))
    pal = {"L": "#F3F1EB", "M": "#C9C6B8", "D": "#8F8C80", "K": "#4a4650",
           "C": "#7FC4BC", "c": "#4f9a98", "w": "#d8fff6", "G": "#97A57A", "R": "#c9503f",
           "o": "#e0692f", "y": "#f9b64a", "W": "#fff2c0"}
    a.rows(4, [
        "..........LM..........",
        ".........LLMD.........",
        ".........LLMD.........",
        "........LLMMMD........",
        "........LwCCcD........",
        "........LCCCcD........",
        ".......LLCCccMD.......",
        ".......LLCCccMD.......",
        ".......LLLMMMMD.......",
        "......KLLLKKMMDK......",
        "......KLLLKKMMDK......",
        ".....GMLLLKKMMDDG.....",
        "....GMMLLLMMMMDDDG....",
        "...GMMMLLLMMMMDDDDG...",
        "..GMMMKLLLMMMMDKDDDG..",
        ".RMMMMKLLLRRMMDKDDDDR.",
        ".RMMMKKLLLRRMMDKKDDDR.",
        ".RKKKKKDLLMMMDDKKKKKR.",
        "....KKKKKDMMDKKKKK....",
        "....oyyo.KKKK.oyyo....",
        "....oWWo.oyyo.oWWo....",
        ".....yy..oWWo..yy.....",
        ".....oo...yy...oo.....",
        "..........oo..........",
    ], pal)
    return a.im


def scaled(im, size):
    """Whole-number scaling only, so pixels stay even; edges are extended."""
    k = size // N
    big = im.resize((N * k, N * k), Image.NEAREST)
    pad = (size - N * k) // 2
    out = Image.new("RGB", (size, size))
    for y in range(size):
        for x in range(size):
            out.putpixel((x, y), big.getpixel((min(max(x - pad, 0), N * k - 1), min(max(y - pad, 0), N * k - 1))))
    return out


if __name__ == "__main__":
    for name, im in (("site", lantern()), ("fantasy", castle()), ("scifi", starship())):
        for size in (180, 192, 512):
            scaled(im, size).save(f"assets/icons/{name}-{size}.png", optimize=True)
    # Browser-tab icons for the main site, cropped closer so they read small.
    small = lantern().crop((3, 3, 29, 29))
    for size in (16, 32):
        small.resize((size, size), Image.BOX).save(f"assets/favicon/favicon-{size}.png", optimize=True)
    small.resize((48, 48), Image.BOX).save("favicon.ico", sizes=[(16, 16), (32, 32), (48, 48)])
