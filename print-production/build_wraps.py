from PIL import Image, ImageChops

DPI = 300
MM_TO_PX = DPI / 25.4
TRIM_W_MM = 178
TRIM_H_MM = 254
BLEED_MM = 3
PAGE_CALIPER_MM = 0.05  # ESTIMATE pending printer's confirmed paper caliper

def mm(v):
    return round(v * MM_TO_PX)

TRIM_W = mm(TRIM_W_MM)
TRIM_H = mm(TRIM_H_MM)
BLEED = mm(BLEED_MM)
PANEL_H = TRIM_H + 2 * BLEED

def fit_cover(img_path, w, h):
    im = Image.open(img_path).convert("RGB")
    src_w, src_h = im.size
    scale = max(w / src_w, h / src_h)
    new_w, new_h = round(src_w * scale), round(src_h * scale)
    im = im.resize((new_w, new_h), Image.LANCZOS)
    left = (new_w - w) // 2
    top = (new_h - h) // 2
    return im.crop((left, top, left + w, top + h))

def autocrop_spine(im, pad=6):
    bg = im.getpixel((2, 2))
    bgimg = Image.new("RGB", im.size, bg)
    diff = ImageChops.difference(im, bgimg).convert("L")
    diff = diff.point(lambda p: 255 if p > 25 else 0)
    bbox = diff.getbbox()
    if not bbox:
        return im
    left, top, right, bottom = bbox
    left = max(0, left - pad)
    top = max(0, top - pad)
    right = min(im.size[0], right + pad)
    bottom = min(im.size[1], bottom + pad)
    return im.crop((left, top, right, bottom))

def fit_spine(img_path, w, h):
    im = Image.open(img_path).convert("RGB")
    im = autocrop_spine(im)
    src_w, src_h = im.size
    # fit to width exactly so spine text is never clipped left/right;
    # letterbox top/bottom instead, filled with a sampled edge color.
    scale = w / src_w
    new_w, new_h = w, round(src_h * scale)
    im = im.resize((new_w, new_h), Image.LANCZOS)
    fill = im.getpixel((2, 2))
    canvas = Image.new("RGB", (w, h), fill)
    top = (h - new_h) // 2
    if new_h >= h:
        top_crop = (new_h - h) // 2
        canvas.paste(im.crop((0, top_crop, w, top_crop + h)), (0, 0))
    else:
        canvas.paste(im, (0, top))
    return canvas

def build(name, back_path, spine_path, front_path, pages):
    spine_mm = round(pages * PAGE_CALIPER_MM, 1)
    spine_w = mm(spine_mm)
    back_panel_w = TRIM_W + BLEED
    front_panel_w = TRIM_W + BLEED
    total_w = back_panel_w + spine_w + front_panel_w

    canvas = Image.new("RGB", (total_w, PANEL_H), "white")

    back = fit_cover(back_path, back_panel_w, PANEL_H)
    canvas.paste(back, (0, 0))

    spine = fit_spine(spine_path, spine_w, PANEL_H)
    canvas.paste(spine, (back_panel_w, 0))

    front = fit_cover(front_path, front_panel_w, PANEL_H)
    canvas.paste(front, (back_panel_w + spine_w, 0))

    out = f"/tmp/claude-0/s/444776274084/scratchpad/covers/WRAP_{name}.pdf"
    canvas.save(out, "PDF", resolution=DPI)
    print(name, "pages=", pages, "spine_mm=", spine_mm, "size_px=", canvas.size, "->", out)

build("brown_torah", "brown_torah_back.png", "brown_torah_spine.png", "brown_torah_front.png", 504)
build("navy_torah", "navy_torah_back.jpg", "navy_torah_spine.png", "navy_torah_front.jpg", 504)
build("brown_acr2", "brown_acr2_back.png", "brown_acr2_spine.png", "brown_acr2_front.png", 406)
build("navy_acr2", "navy_acr2_back.jpg", "navy_acr2_spine.png", "navy_acr2_front.jpg", 406)
