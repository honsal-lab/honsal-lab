#!/usr/bin/env python3
"""
혼살랩 인스타 캐러셀 카드 생성기 (1080×1350 · 4:5)

근거
- 구조: docs/reel-manual-qtd78bcui.md — 2026-12-13 직접 해부한 @levelupbubu_ 캐러셀 5장
        (결론 카피 → 증거 화면 → 3카드 → 도식 → CTA)
- 디자인: 기존 혼살랩 카드와 같은 토큰 (따뜻한 오프화이트 · 오렌지 · 큰 숫자)
        = work/narangd/make_images.py 로 만든 downloads/narangd-insta/carousel-*.png
- 내규: docs/content-playbook.md 3.1(확인값 슬롯) 3.2(금지 표현) 3.6(엔딩 멘트) 13절(캐러셀 규격)

사용법
  python3 make_carousel.py --spec spec_example.json --out out/example
  python3 make_carousel.py --spec spec_example.json --out out/x --only 1,3

원칙
- 화면에 그리는 숫자는 spec에 적힌 값뿐이다. 빈 칸은 그리지 않는다(5칸 게이지와 같은 원칙).
- 모든 장 좌상단 `#광고 · 제휴 링크 포함`, 우상단 혼살랩 워드마크, 하단 `0N / 0M` 자동.
- 마지막 장 엔딩 멘트·확인 시각·금지 표현을 스크립트가 스스로 검사한다(유노 검수 1차).
"""
import argparse
import json
import os
import sys

from PIL import Image, ImageDraw, ImageFont, ImageFilter

W, H = 1080, 1350
M = 96  # 좌우 여백

# ── 브랜드 토큰 (기존 혼살랩 카드에서 픽셀 확인)
BG = (251, 247, 241)         # #FBF7F1 오프화이트
BG_DISC = (246, 238, 227)    # 우상단 원
INK = (28, 26, 23)           # #1C1A17
SUB = (107, 102, 95)         # #6B665F
MUTED = (150, 143, 134)      # #968F86
ORANGE = (232, 84, 31)       # #E8541F 강조
CARD = (244, 237, 227)       # #F4EDE3 카드
CARD_LINE = (233, 224, 212)
MARK = (246, 227, 184)       # #F6E3B8 형광펜(옐로)
WHITE = (255, 255, 255)

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "../../.."))  # 워크스페이스 루트
FONT_PATH = os.path.join(ROOT, "assets/fonts/NotoSansKR.ttf")
if not os.path.exists(FONT_PATH):
    FONT_PATH = "/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Regular.ttf"


def resolve(path):
    """이미지 경로: 절대경로 → cwd → 워크스페이스 루트 순으로 찾는다."""
    if not path:
        return None
    if os.path.isabs(path) and os.path.exists(path):
        return path
    if os.path.exists(path):
        return path
    q = os.path.join(ROOT, path)
    return q if os.path.exists(q) else None


def F(size, weight="Black"):
    f = ImageFont.truetype(FONT_PATH, size)
    try:
        f.set_variation_by_name(weight)
    except Exception:
        pass
    return f


def tw(d, s, f):
    return d.textlength(s, font=f)


def wrap(d, text, f, max_w):
    out = []
    for para in str(text).split("\n"):
        if not para:
            out.append("")
            continue
        cur = ""
        for ch in para:
            if tw(d, cur + ch, f) <= max_w or not cur:
                cur += ch
            else:
                if " " in cur:
                    head, tail = cur.rsplit(" ", 1)
                    out.append(head)
                    cur = tail + ch
                else:
                    out.append(cur)
                    cur = ch
        out.append(cur)
    return out


def fit(d, text, max_w, size, min_size=36, weight="Black", max_lines=2):
    s = size
    while s > min_size:
        f = F(s, weight)
        lines = wrap(d, text, f, max_w)
        if len(lines) <= max_lines:
            return f, lines
        s -= 4
    f = F(min_size, weight)
    return f, wrap(d, text, f, max_w)


def tokenize(text):
    """`[강조]` = 오렌지 글자, `{형광펜}` = 옐로 마커."""
    toks, buf, cur = [], "", None
    for ch in str(text):
        if ch == "[":
            if buf:
                toks.append((buf, cur))
            buf, cur = "", "orange"
        elif ch == "{":
            if buf:
                toks.append((buf, cur))
            buf, cur = "", "mark"
        elif ch in "]}" and cur:
            if buf:
                toks.append((buf, cur))
            buf, cur = "", None
        else:
            buf += ch
    if buf:
        toks.append((buf, cur))
    return toks


def draw_marked_line(d, x, y, text, f, align="left", width=None):
    """한 줄을 토큰별 색으로 그린다. align=center면 width 안에서 가운데 정렬."""
    toks = tokenize(text)
    total = sum(tw(d, t, f) for t, _ in toks)
    if align == "center":
        x = (width - total) / 2
    for t, col in toks:
        if col == "mark":
            bb = d.textbbox((x, y), t, font=f)
            d.rounded_rectangle([bb[0] - 12, bb[1] - 6, bb[2] + 12, bb[3] + 8], radius=6, fill=MARK)
            d.text((x, y), t, font=f, fill=INK)
        else:
            d.text((x, y), t, font=f, fill=ORANGE if col == "orange" else INK)
        x += tw(d, t, f)
    return total


def base_canvas():
    img = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(img)
    d.ellipse([W - 470, -330, W + 190, 330], fill=BG_DISC)  # 우상단 원(기존 카드와 동일)
    return img, d


def chrome(img, d, idx, total, footer="20%대 자취템 추천", handle="@honsal_lab7"):
    """모든 장 공통: 대가성 배지 · 워드마크 · 푸터."""
    # 좌상단 대가성
    f = F(26, "SemiBold")
    label = "#광고 · 제휴 링크 포함"
    w = tw(d, label, f)
    d.rounded_rectangle([M, 42, M + w + 44, 42 + 56], radius=28, fill=(239, 233, 225))
    d.text((M + 22, 56), label, font=f, fill=SUB)
    # 우상단 워드마크
    fw = F(32, "Black")
    wm = "혼살랩"
    ww = tw(d, wm, fw)
    d.ellipse([W - M - ww - 34, 58, W - M - ww - 14, 78], fill=ORANGE)
    d.text((W - M - ww, 50), wm, font=fw, fill=INK)
    # 구분선 + 푸터
    d.line([M, H - 92, W - M, H - 92], fill=CARD_LINE, width=2)
    ff = F(26, "Medium")
    d.text((M, H - 70), f"혼살랩 · {footer}", font=ff, fill=MUTED)
    idxs = f"{idx:02d} / {total:02d}"
    d.text((W - M - tw(d, idxs, ff), H - 70), idxs, font=ff, fill=MUTED)


def card(d, x, y, w, h, fill=CARD, line=None, radius=22):
    d.rounded_rectangle([x, y, x + w, y + h], radius=radius, fill=fill, outline=line, width=2 if line else 1)


def paste_rounded(img, im, x, y, radius=24, shadow=16):
    mask = Image.new("L", im.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, im.size[0], im.size[1]], radius=radius, fill=255)
    sh = Image.new("RGBA", (im.size[0] + shadow * 2, im.size[1] + shadow * 2), (0, 0, 0, 0))
    ImageDraw.Draw(sh).rounded_rectangle(
        [shadow, shadow, shadow + im.size[0], shadow + im.size[1]], radius=radius, fill=(120, 110, 100, 60))
    sh = sh.filter(ImageFilter.GaussianBlur(shadow / 2))
    img.paste(sh, (int(x - shadow), int(y - shadow + 8)), sh)
    img.paste(im, (int(x), int(y)), mask)


def kicker(d, text, y, size=34):
    f = F(size, "Bold")
    d.text((M, y), text, font=f, fill=SUB)
    return y + int(size * 1.5)


def big(d, text, y, size=150, color=INK, weight="Black"):
    f = F(size, weight)
    d.text((M, y), text, font=f, fill=color)
    return y + int(size * 1.32)


def body(d, text, y, size=36, color=SUB, gap=1.5, weight="Medium", x=M, max_w=None):
    f = F(size, weight)
    for ln in wrap(d, text, f, max_w or (W - 2 * M)):
        d.text((x, y), ln, font=f, fill=color)
        y += int(size * gap)
    return y


# ── 장 유형 ──────────────────────────────────────────────────────────────
def s_cover(img, d, s):
    y = kicker(d, s.get("kicker", ""), 170) if s.get("kicker") else 170
    f, lines = fit(d, s.get("title", ""), W - 2 * M, s.get("title_size", 54), max_lines=2)
    for ln in lines:
        draw_marked_line(d, M, y, ln, f)
        y += int(f.size * 1.28)
    y += 24
    if s.get("big_label"):
        y = big(d, s["big_label"], y + 10, s.get("big_label_size", 52), SUB, "Bold")
    if s.get("big"):
        y = big(d, s["big"], y - 10, s.get("big_size", 168), ORANGE)
    if s.get("line"):
        y += 14
        f2, l2 = fit(d, s["line"], W - 2 * M, 52, max_lines=1, weight="Bold")
        for ln in l2:
            draw_marked_line(d, M, y, ln, f2, width=W - 2 * M)
            y += int(f2.size * 1.3)
    if s.get("sub"):
        y = body(d, s["sub"], y + 18, 34)
    ip = resolve(s.get("image"))
    if ip:
        p = Image.open(ip).convert("RGB")
        box_w = int(s.get("image_width", 300))
        box_h = int(box_w * p.height / p.width)
        max_h = int(s.get("image_max_h", 620))
        if box_h > max_h:
            box_h = max_h
            box_w = int(box_h * p.width / p.height)
        p = p.resize((box_w, box_h), Image.LANCZOS)
        paste_rounded(img, p, W - M - p.width, 300, radius=28)
    if s.get("note"):
        f3 = F(32, "Medium")
        lines3 = wrap(d, s["note"].replace("[", "").replace("]", "").replace("{", "").replace("}", ""), f3, W - 2 * M - 60)
        nh = 34 + len(lines3) * 46
        ny = H - 140 - nh
        card(d, M, ny, W - 2 * M, nh)
        yy = ny + 20
        for ln in lines3:
            draw_marked_line(d, M + 30, yy, ln, f3)
            yy += 46


def s_claim(img, d, s):
    y = kicker(d, s.get("kicker", ""), 150) if s.get("kicker") else 150
    f, lines = fit(d, s.get("headline", ""), W - 2 * M, s.get("headline_size", 86), max_lines=2)
    for ln in lines:
        draw_marked_line(d, M, y, ln, f)
        y += int(f.size * 1.26)
    y += 40
    if s.get("badge"):
        f2 = F(30, "Black")
        t = s["badge"]
        d.rectangle([M, y, M + tw(d, t, f2) + 40, y + 62], fill=MARK)
        d.text((M + 20, y + 12), t, font=f2, fill=INK)
        y += 92
    for b in s.get("bullets", []):
        f3, ls = fit(d, b, W - 2 * M - 20, 48, weight="Bold", max_lines=1)
        for ln in ls:
            draw_marked_line(d, M + 20, y, ln, f3)
        d.ellipse([M - 6, y + int(f3.size * 0.42), M + 8, y + int(f3.size * 0.42) + 14], fill=ORANGE)
        y += int(f3.size * 1.9)
    if s.get("result"):
        f4, ls4 = fit(d, s["result"], W - 2 * M, 66, max_lines=1)
        for ln in ls4:
            draw_marked_line(d, M, y + 26, ln, f4, width=W - 2 * M, align="center")


def s_proof(img, d, s):
    y = kicker(d, s.get("kicker", "증거 화면"), 150)
    f, lines = fit(d, s.get("headline", ""), W - 2 * M, s.get("headline_size", 74), max_lines=2)
    for ln in lines:
        draw_marked_line(d, M, y, ln, f)
        y += int(f.size * 1.24)
    y += 30
    shot = resolve(s.get("screenshot"))
    if shot:
        p = Image.open(shot).convert("RGB")
        box_w = int(s.get("shot_width", 860))
        box_h = int(box_w * p.height / p.width)
        if box_h > s.get("shot_max_h", 700):
            box_h = s["shot_max_h"] if "shot_max_h" in s else 700
            box_w = int(box_h * p.width / p.height)
        p = p.resize((box_w, box_h), Image.LANCZOS)
        px = (W - box_w) / 2
        paste_rounded(img, p, px, y + 10)
        y = y + 10 + box_h + 34
    if s.get("stamp"):
        f2 = F(32, "Bold")
        t = s["stamp"]
        w = tw(d, t, f2)
        d.rounded_rectangle([(W - w) / 2 - 26, y, (W + w) / 2 + 26, y + 62], radius=31, fill=WHITE, outline=MARK, width=3)
        d.text(((W - w) / 2, y + 12), t, font=f2, fill=INK)
        y += 80
    if s.get("caption"):
        body(d, s["caption"], y + 6, 30, MUTED, 1.5, "Medium")


def s_compare(img, d, s):
    y = kicker(d, s.get("kicker", "평소가 비교"), 150)
    f, lines = fit(d, s.get("headline", ""), W - 2 * M, s.get("headline_size", 78), max_lines=2)
    for ln in lines:
        draw_marked_line(d, M, y, ln, f)
        y += int(f.size * 1.24)
    y += 40
    rows = s.get("rows", [])
    rh = 132
    for i, r in enumerate(rows):
        hi = r.get("highlight", False)
        card(d, M, y, W - 2 * M, rh, fill=(255, 249, 240) if hi else CARD, line=MARK if hi else None)
        f1 = F(34, "Bold" if hi else "Medium")
        d.text((M + 36, y + 34), r.get("label", ""), font=f1, fill=INK if hi else SUB)
        if r.get("note"):
            d.text((M + 36, y + 82), r["note"], font=F(26, "Medium"), fill=MUTED)
        fv = F(44, "Black")
        v = r.get("value", "")
        d.text((W - M - 36 - tw(d, v, fv), y + 28), v, font=fv, fill=ORANGE if hi else INK)
        if r.get("unit"):
            fu = F(26, "Medium")
            d.text((W - M - 36 - tw(d, r["unit"], fu), y + 88), r["unit"], font=fu, fill=MUTED)
        y += rh + 18
    if s.get("caption"):
        body(d, s["caption"], y + 10, 30, MUTED)


def s_cards3(img, d, s):
    y = kicker(d, s.get("kicker", "조건"), 150)
    f, lines = fit(d, s.get("headline", ""), W - 2 * M, s.get("headline_size", 80), max_lines=2)
    for ln in lines:
        draw_marked_line(d, M, ln is not None and y, ln, f)
        y += int(f.size * 1.24)
    y += 30
    if s.get("sub"):
        y = body(d, s["sub"], y, 32, SUB) + 10
    ch = 176
    for i, c in enumerate(s.get("cards", [])[:3]):
        yy = y + i * (ch + 26)
        card(d, M, yy, W - 2 * M, ch)
        num = c.get("num", f"{i+1:02d}")
        fn = F(30, "Black")
        d.ellipse([M + 34, yy + (ch - 68) / 2, M + 34 + 68, yy + (ch - 68) / 2 + 68], fill=MARK)
        d.text((M + 34 + (68 - tw(d, num, fn)) / 2, yy + (ch - 68) / 2 + 17), num, font=fn, fill=INK)
        tx = M + 128
        ft, lt = fit(d, c.get("title", ""), W - M - tx - 30, 40, weight="Bold", max_lines=1)
        d.text((tx, yy + 40), c.get("title", ""), font=ft, fill=INK)
        if c.get("body"):
            fl = F(29, "Medium")
            for j, ln in enumerate(wrap(d, c["body"], fl, W - M - tx - 30)[:2]):
                d.text((tx, yy + 96 + j * 40), ln, font=fl, fill=SUB)


def s_diagram(img, d, s):
    y = kicker(d, s.get("kicker", "원리"), 150)
    f, lines = fit(d, s.get("headline", ""), W - 2 * M, s.get("headline_size", 78), max_lines=2)
    for ln in lines:
        draw_marked_line(d, M, y, ln, f)
        y += int(f.size * 1.24)
    if s.get("sub"):
        y = body(d, s["sub"], y + 16, 32, SUB) + 20
    else:
        y += 40
    # 재료 3개
    fchip = F(30, "Bold")
    chip_h = 104
    chip_w = (W - 2 * M - 2 * 62) // 3
    for i, c in enumerate(s.get("chips", [])[:3]):
        x = M + i * (chip_w + 62)
        d.rounded_rectangle([x, y, x + chip_w, y + chip_h], radius=52,
                            fill=(255, 249, 240) if i % 2 == 0 else CARD, outline=INK, width=2)
        ls = wrap(d, c, fchip, chip_w - 36)
        ty = y + (chip_h - len(ls) * 40) / 2
        for ln in ls:
            d.text((x + (chip_w - tw(d, ln, fchip)) / 2, ty), ln, font=fchip, fill=INK)
            ty += 40
        if i < 2:
            d.text((x + chip_w + 16, y + 24), "+", font=F(44, "Black"), fill=SUB)
    mid = W // 2
    ay = y + chip_h + 30
    d.line([(mid, ay), (mid, ay + 44)], fill=INK, width=5)
    d.polygon([(mid - 14, ay + 44), (mid + 14, ay + 44), (mid, ay + 74)], fill=INK)
    eng = s.get("engine", "혼살랩 확인값 조합")
    fe = F(36, "Black")
    bw = tw(d, eng, fe) + 130
    by = ay + 100
    d.rounded_rectangle([(W - bw) / 2, by, (W + bw) / 2, by + 112], radius=56, fill=MARK, outline=INK, width=2)
    d.text(((W - tw(d, eng, fe)) / 2, by + 32), eng, font=fe, fill=INK)
    ay2 = by + 140
    d.line([(mid, ay2), (mid, ay2 + 44)], fill=INK, width=5)
    d.polygon([(mid - 14, ay2 + 44), (mid + 14, ay2 + 44), (mid, ay2 + 74)], fill=INK)
    out = s.get("output", "완성된 콘텐츠")
    fo = F(44, "Black")
    ow = tw(d, out, fo) + 130
    oy = ay2 + 94
    d.rounded_rectangle([(W - ow) / 2, oy, (W + ow) / 2, oy + 122], radius=24, fill=WHITE, outline=ORANGE, width=3)
    d.text(((W - tw(d, out, fo)) / 2, oy + 34), out, font=fo, fill=ORANGE)
    if s.get("caption"):
        body(d, s["caption"], oy + 160, 30, MUTED)


def s_cta(img, d, s):
    y = kicker(d, s.get("kicker", "확인 시각 · 안내"), 150)
    f, lines = fit(d, s.get("headline", ""), W - 2 * M, s.get("headline_size", 78), max_lines=2)
    for ln in lines:
        draw_marked_line(d, M, y, ln, f)
        y += int(f.size * 1.24)
    y += 30
    for b in s.get("bullets", []):
        f2, ls = fit(d, b, W - 2 * M - 20, 42, weight="Bold", max_lines=1)
        for ln in ls:
            draw_marked_line(d, M, y, ln, f2)
        y += int(f2.size * 1.75)
    if s.get("link"):
        fl = F(34, "Bold")
        d.text((M, y + 14), s["link"].get("text", ""), font=fl, fill=ORANGE)
        if s["link"].get("note"):
            body(d, s["link"]["note"], y + 62, 30, SUB)
            y += 40
        y += 80
    if s.get("disclosure"):
        fd = F(27, "Medium")
        ls = wrap(d, s["disclosure"], fd, W - 2 * M - 60)
        dh = 40 + len(ls) * 40
        dy = y + 16
        card(d, M, dy, W - 2 * M, dh)
        yy = dy + 20
        for ln in ls:
            d.text((M + 30, yy), ln, font=fd, fill=SUB)
            yy += 40
        y = dy + dh
    if s.get("ending"):
        fe = F(38, "Bold")
        els = wrap(d, s["ending"], fe, W - 2 * M)
        ey = H - 118 - len(els) * 52
        for j, ln in enumerate(els):
            draw_marked_line(d, M, ey + j * 52, ln, fe)
    else:
        print("  ! 경고: CTA 장에 ending(엔딩 멘트)이 없습니다 — 반려 코드 V11", file=sys.stderr)


TYPES = {
    "cover": s_cover, "claim": s_claim, "proof": s_proof, "compare": s_compare,
    "cards3": s_cards3, "diagram": s_diagram, "cta": s_cta,
}


def build(spec, outdir, only=None):
    os.makedirs(outdir, exist_ok=True)
    slides = spec["slides"]
    paths = []
    for i, s in enumerate(slides, 1):
        if only and i not in only:
            continue
        img, d = base_canvas()
        fn = TYPES.get(s.get("type", "claim"))
        if not fn:
            raise SystemExit(f"unknown slide type: {s.get('type')}")
        fn(img, d, s)
        chrome(img, d, i, len(slides), spec.get("footer", "20%대 자취템 추천"))
        p = os.path.join(outdir, f"{i:02d}_{s.get('type','claim')}.png")
        img.save(p, optimize=True)
        paths.append(p)
        print("  saved", p)
    return paths


BANNED = ["내돈내산", "써봤", "인생템", "N년차", "역대 최저", "최저가 보장", "품절 임박", "오늘만", "반값", "무조건 싸"]


def validate(spec):
    txt = json.dumps(spec, ensure_ascii=False)
    probs = [f"금지 표현 '{b}' (3.2절)" for b in BANNED if b in txt]
    last = json.dumps(spec["slides"][-1], ensure_ascii=False) if spec.get("slides") else ""
    if "ending" not in last:
        probs.append("마지막 장에 엔딩 멘트 없음 (3.6 / V11)")
    if "다음에도 저렴한 상품" not in txt:
        probs.append("엔딩 멘트 문구 '다음에도 저렴한 상품 …' 누락 (V11)")
    if "확인" not in txt:
        probs.append("확인 시각 문구 없음 (3.1)")
    return probs


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--spec", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--only", default="")
    ap.add_argument("--no-validate", action="store_true")
    a = ap.parse_args()
    spec = json.load(open(a.spec, encoding="utf-8"))
    probs = validate(spec)
    if probs and not a.no_validate:
        print("검수 경고:")
        for p in probs:
            print("  -", p)
    only = {int(x) for x in a.only.split(",") if x.strip()} if a.only else None
    build(spec, a.out, only)


if __name__ == "__main__":
    main()
