"""Fashion styles and colour recommendations.

Pure functions over wardrobe rows: no network, no model. Everything works from
the tags CLIP already stored at upload (type, colour, material, graphic), so
scoring is instant, free, repeatable and easy to explain.
"""

# ---------------------------------------------------------------------------
# Vocabulary: how the CLIP labels stored in the database map to short keys.
# ---------------------------------------------------------------------------

# key: (text that identifies the CLIP label, display name, swatch, neutral?)
# Order matters: "burgundy" must be found before "red", "mint" before "green".
COLORS = {
    "multi": ("multicolor", "multicolor", None, False),
    "metallic": ("metallic", "metallic", "#b8b8bc", False),
    "charcoal": ("charcoal", "charcoal", "#3b3d42", True),
    "denim": ("denim", "light denim", "#8fa9c4", True),
    "navy": ("navy", "navy", "#1f2a44", True),
    "black": ("black", "black", "#17171a", True),
    "white": ("white", "white", "#f5f4f0", True),
    "grey": ("light grey", "light grey", "#b9bbbf", True),
    "beige": ("beige", "beige", "#d3bd98", True),
    "brown": ("brown", "dark brown", "#4e3524", True),
    "olive": ("olive", "olive", "#6b6b3a", True),
    "rust": ("rust", "rust", "#a8502d", False),
    "burgundy": ("burgundy", "burgundy", "#6b1f2e", False),
    "hotpink": ("hot pink", "hot pink", "#e0408a", False),
    "pink": ("pink", "pastel pink", "#f0c4cc", False),
    "forest": ("forest", "forest green", "#24452f", False),
    "mint": ("mint", "mint", "#b5dfc6", False),
    "mustard": ("mustard", "mustard", "#c8972e", False),
    "yellow": ("yellow", "yellow", "#f2dc3c", False),
    "lavender": ("lavender", "lavender", "#c0afdc", False),
    "purple": ("purple", "plum", "#50294f", False),
    "orange": ("orange", "orange", "#ef8a45", False),
    "royal": ("royal", "royal blue", "#2b50c8", False),
    "lightblue": ("light blue", "light blue", "#a9c8e4", False),
    "red": ("red", "red", "#c42b2b", False),
}

# key: (text that identifies the CLIP label, category, display name)
TYPES = {
    "hoodie": ("hoodie", "top", "hoodie"),
    "sweater": ("sweater", "top", "sweater"),
    "shirt": ("button-up", "top", "button-up shirt"),
    "tee": ("t-shirt", "top", "t-shirt"),
    "jacket": ("jacket", "outer", "jacket"),
    "jeans": ("jeans", "bottom", "jeans"),
    "pants": ("pants", "bottom", "trousers"),
    "shorts": ("shorts", "bottom", "shorts"),
    "skirt": ("skirt", "bottom", "skirt"),
    "shoes": ("shoes", "shoes", "shoes"),
}

MATERIALS = {
    "denim": "denim",
    "leather": "leather",
    "wool": "wool",
    "synthetic": "synthetic",
    "linen": "linen",
    "cotton": "cotton",
}

CATEGORIES = ("top", "bottom", "outer", "shoes")


def _find(text, table):
    text = (text or "").lower()
    for key, entry in table.items():
        needle = entry if isinstance(entry, str) else entry[0]
        if needle in text:
            return key
    return None


def describe(item):
    """The short keys for one wardrobe row."""
    kind = _find(item.get("clothing_type"), TYPES)
    color = _find(item.get("color"), COLORS)
    return {
        "id": item.get("id"),
        "type": kind,
        "category": TYPES[kind][1] if kind else None,
        "color": color,
        "neutral": COLORS[color][3] if color else False,
        "material": _find(item.get("material"), MATERIALS),
        "graphic": bool(item.get("has_graphic")),
    }


# ---------------------------------------------------------------------------
# Styles
# ---------------------------------------------------------------------------
# colors/types/materials: what defines the look (scores 1) and `ok_*`: what
# sits comfortably in it (scores 0.5). `graphics` moves pieces with prints.
# `pieces` is what to shop for in each category, most typical first.

STYLES = {
    "old-money": {
        "label": "Old money",
        "description": "Quiet, well-made classics in cream, navy and brown.",
        "colors": ["navy", "beige", "white", "brown", "forest"],
        "ok_colors": ["grey", "charcoal", "lightblue", "burgundy", "olive"],
        "shoe_colors": ["brown", "black"],
        "types": ["shirt", "sweater", "pants", "jacket"],
        "ok_types": ["skirt", "shoes"],
        "materials": ["wool", "linen", "leather"],
        "ok_materials": ["cotton"],
        "graphics": -0.4,
        "pieces": {
            "top": [("sweater", "cable-knit sweater"), ("shirt", "Oxford shirt")],
            "bottom": [("pants", "pleated trousers")],
            "outer": [("jacket", "tailored blazer")],
            "shoes": [("shoes", "leather loafers")],
        },
        "guide": "understated and tailored: no logos or graphics, natural fabrics, muted classic colours, polished rather than flashy",
    },
    "minimalist": {
        "label": "Minimalist",
        "description": "Clean shapes, solid neutrals, nothing extra.",
        "colors": ["black", "white", "grey", "charcoal"],
        "ok_colors": ["beige", "navy"],
        "shoe_colors": ["white", "black"],
        "types": ["tee", "pants", "shirt", "sweater"],
        "ok_types": ["jacket", "jeans", "shoes", "skirt"],
        "materials": ["cotton", "wool"],
        "ok_materials": ["linen", "leather"],
        "graphics": -0.4,
        "pieces": {
            "top": [("tee", "plain t-shirt"), ("sweater", "fine-knit sweater")],
            "bottom": [("pants", "straight-leg trousers")],
            "outer": [("jacket", "clean wool coat")],
            "shoes": [("shoes", "plain leather sneakers")],
        },
        "guide": "clean and pared back: solid neutral colours, simple shapes, as few pieces as the look needs, no graphics",
    },
    "streetwear": {
        "label": "Streetwear",
        "description": "Hoodies, graphics, denim and one loud piece.",
        "colors": ["black", "grey", "white", "red"],
        "ok_colors": ["denim", "olive", "royal", "orange", "charcoal", "multi", "metallic"],
        "shoe_colors": ["white", "black", "grey"],
        "types": ["hoodie", "tee", "jeans", "jacket"],
        "ok_types": ["shoes", "shorts", "pants"],
        "materials": ["denim", "cotton"],
        "ok_materials": ["synthetic", "leather"],
        "graphics": 0.15,
        "pieces": {
            "top": [("hoodie", "heavyweight hoodie"), ("tee", "boxy graphic t-shirt")],
            "bottom": [("jeans", "baggy jeans"), ("pants", "cargo trousers")],
            "outer": [("jacket", "bomber jacket")],
            "shoes": [("shoes", "chunky sneakers")],
        },
        "guide": "relaxed and bold: loose layers, graphics or one statement colour, denim or sporty pieces, sneakers",
    },
    "preppy": {
        "label": "Preppy",
        "description": "Collared shirts, knits and crisp campus colors.",
        "colors": ["navy", "white", "lightblue", "red", "forest"],
        "ok_colors": ["beige", "pink", "burgundy", "yellow", "grey"],
        "shoe_colors": ["brown", "navy"],
        "types": ["shirt", "sweater", "pants", "skirt"],
        "ok_types": ["jacket", "shorts", "shoes"],
        "materials": ["cotton", "wool"],
        "ok_materials": ["linen", "leather"],
        "graphics": -0.3,
        "pieces": {
            "top": [("shirt", "Oxford shirt"), ("sweater", "V-neck sweater")],
            "bottom": [("pants", "chinos")],
            "outer": [("jacket", "varsity-style blazer")],
            "shoes": [("shoes", "penny loafers")],
        },
        "guide": "neat and collegiate: collared shirts, knitwear, chinos, crisp colours with one bright accent",
    },
    "dark-academia": {
        "label": "Dark academia",
        "description": "Moody browns, wool layers and library evenings.",
        "colors": ["brown", "charcoal", "burgundy", "forest", "black"],
        "ok_colors": ["beige", "navy", "olive", "rust", "white"],
        "shoe_colors": ["brown", "black"],
        "types": ["sweater", "shirt", "pants", "jacket"],
        "ok_types": ["skirt", "shoes"],
        "materials": ["wool", "leather"],
        "ok_materials": ["cotton", "linen"],
        "graphics": -0.4,
        "pieces": {
            "top": [("sweater", "chunky knit sweater"), ("shirt", "collared shirt")],
            "bottom": [("pants", "wool trousers")],
            "outer": [("jacket", "tweed blazer")],
            "shoes": [("shoes", "leather brogues")],
        },
        "guide": "scholarly and moody: dark earthy tones, wool and tweed textures, layered knits over collared shirts",
    },
    "athleisure": {
        "label": "Athleisure",
        "description": "Sporty, stretchy and ready to move.",
        "colors": ["black", "grey", "white", "charcoal"],
        "ok_colors": ["navy", "red", "royal", "mint", "lavender", "olive", "metallic"],
        "shoe_colors": ["white", "black", "grey"],
        "types": ["hoodie", "tee", "shorts"],
        "ok_types": ["jacket", "shoes", "pants"],
        "materials": ["synthetic"],
        "ok_materials": ["cotton"],
        "graphics": 0.0,
        "pieces": {
            "top": [("tee", "performance t-shirt"), ("hoodie", "zip hoodie")],
            "bottom": [("shorts", "training shorts"), ("pants", "tapered joggers")],
            "outer": [("jacket", "light windbreaker")],
            "shoes": [("shoes", "running shoes")],
        },
        "guide": "sporty but put together: technical fabrics, simple colours, comfortable enough to train in",
    },
    "workwear": {
        "label": "Workwear",
        "description": "Rugged denim, canvas and earth tones.",
        "colors": ["olive", "brown", "beige", "denim", "rust"],
        "ok_colors": ["navy", "charcoal", "white", "mustard", "grey", "black"],
        "shoe_colors": ["brown", "beige", "black"],
        "types": ["jacket", "jeans", "shirt", "pants"],
        "ok_types": ["tee", "hoodie", "shoes"],
        "materials": ["denim", "leather"],
        "ok_materials": ["cotton", "wool"],
        "graphics": -0.2,
        "pieces": {
            "top": [("shirt", "flannel shirt"), ("tee", "heavy pocket t-shirt")],
            "bottom": [("jeans", "straight-leg jeans"), ("pants", "canvas trousers")],
            "outer": [("jacket", "chore jacket")],
            "shoes": [("shoes", "leather work boots")],
        },
        "guide": "rugged and practical: denim, canvas and leather in earth tones, sturdy layers",
    },
    "coastal": {
        "label": "Coastal",
        "description": "Breezy linen in white, sand and sea blue.",
        "colors": ["white", "beige", "lightblue", "denim"],
        "ok_colors": ["navy", "grey", "mint", "pink"],
        "shoe_colors": ["white", "beige", "navy"],
        "types": ["shirt", "shorts", "tee"],
        "ok_types": ["pants", "sweater", "skirt", "shoes"],
        "materials": ["linen"],
        "ok_materials": ["cotton", "denim"],
        "graphics": -0.2,
        "pieces": {
            "top": [("shirt", "linen shirt"), ("sweater", "light cotton sweater")],
            "bottom": [("pants", "linen trousers"), ("shorts", "tailored shorts")],
            "outer": [("jacket", "linen overshirt")],
            "shoes": [("shoes", "canvas slip-ons")],
        },
        "guide": "light and relaxed: airy fabrics, white, sand and pale blue, easy fits",
    },
}

# What to suggest when no style is chosen.
EVERYDAY_PIECES = {
    "top": [("tee", "t-shirt"), ("shirt", "button-up shirt"), ("sweater", "sweater")],
    "bottom": [("pants", "trousers"), ("jeans", "jeans")],
    "outer": [("jacket", "jacket")],
    "shoes": [("shoes", "shoes")],
}


def _level(key, strong, ok, other=0.0):
    if key in strong:
        return 1.0
    return 0.5 if key in ok else other


def style_fit(piece, style):
    """How well one described piece suits a style, from 0 to 1."""
    # Material counts least: it is the hardest thing to read from a photo.
    score = (
        0.45 * _level(piece["color"], style["colors"], style["ok_colors"], 0.2 if piece["neutral"] else 0.0)
        + 0.35 * _level(piece["type"], style["types"], style["ok_types"])
        + 0.20 * _level(piece["material"], style["materials"], style["ok_materials"])
    )
    if piece["graphic"]:
        score += style["graphics"]
    return round(max(0.0, min(1.0, score)), 3)


def style_profile(items):
    """Every style with how much of the wardrobe suits it, best match first."""
    pieces = [describe(i) for i in items]
    result = []
    for style_id, style in STYLES.items():
        fits = {str(p["id"]): style_fit(p, style) for p in pieces}
        result.append({
            "id": style_id,
            "label": style["label"],
            "description": style["description"],
            "match": round(100 * sum(fits.values()) / len(fits)) if fits else 0,
            "palette": [{"name": COLORS[c][1], "hex": COLORS[c][2]} for c in style["colors"]],
            "item_fit": fits,
        })
    result.sort(key=lambda s: -s["match"])
    return result


def style_candidates(items, style_id, base_id, per_category=3):
    """The pieces that best suit a style, a few from each category.

    The base piece's own category is left out, except that a jacket can go
    over any top: nobody needs a second pair of trousers.
    """
    style = STYLES[style_id]
    pieces = [(describe(i), i) for i in items]
    base_category = next((p["category"] for p, _ in pieces if p["id"] == base_id), None)
    chosen = []
    for category in CATEGORIES:
        if category == base_category:
            continue
        group = [(style_fit(p, style), i) for p, i in pieces if p["category"] == category]
        group.sort(key=lambda pair: -pair[0])
        chosen += [i for _, i in group[:per_category]]
    return chosen


# ---------------------------------------------------------------------------
# Colour recommendations
# ---------------------------------------------------------------------------

def harmony(a, b):
    """How well two colours go together, from -1 (clash) to 1 (great)."""
    if a == b:
        return 0.2 if COLORS[a][3] else 0.3
    if "multi" in (a, b):
        other = b if a == "multi" else a
        return 0.5 if COLORS[other][3] else -1.0
    neutral_a, neutral_b = COLORS[a][3], COLORS[b][3]
    if neutral_a and neutral_b:
        # Near-identical darks look like a failed match, not a choice.
        if {a, b} in ({"navy", "black"}, {"charcoal", "black"}, {"navy", "charcoal"}, {"brown", "black"}):
            return 0.3
        return 1.0
    return 0.9 if neutral_a or neutral_b else -0.6


GOES_WITH = 0.8  # harmony from which two pieces count as a good pairing

# Rough share of a wardrobe each category needs to make plenty of outfits.
TARGET_SHARE = {"top": 0.45, "bottom": 0.27, "outer": 0.12, "shoes": 0.16}
# How much an empty category holds outfits back: a jacket is optional.
NEED_WEIGHT = {"top": 2.5, "bottom": 2.5, "outer": 1.5, "shoes": 2.5}
CATEGORY_NAME = {"top": "tops", "bottom": "bottoms", "outer": "jackets", "shoes": "shoes"}

# Hard to shop for as "a colour", so never recommended.
NOT_RECOMMENDED = {"multi", "metallic"}
SHOE_COLORS = ("black", "white", "brown", "beige", "grey", "navy")
DENIM_COLORS = {"denim", "navy", "black", "white", "grey"}


def _suggestions(style):
    """Every (colour, category, type, piece name) worth considering."""
    catalog = style["pieces"] if style else EVERYDAY_PIECES
    for category, options in catalog.items():
        for color in COLORS:
            if color in NOT_RECOMMENDED:
                continue
            if category == "shoes":
                if color not in (style or {}).get("shoe_colors", SHOE_COLORS):
                    continue
            elif style and color not in style["colors"] and color not in style["ok_colors"]:
                continue
            for rank, (kind, name) in enumerate(options):
                if kind == "jeans" and color not in DENIM_COLORS:
                    continue
                if color == "denim" and kind != "jeans":
                    continue
                yield color, category, rank, kind, name


def _pairs_with(color, category, pieces):
    return [
        p for p in pieces
        if p["category"] and p["category"] != category and p["color"] and harmony(color, p["color"]) >= GOES_WITH
    ]


def recommend(items, style_id=None, limit=4):
    """The colours, each as a concrete piece, that would help this wardrobe most.

    Greedy: after each pick the piece is treated as owned, so the next pick
    fills a different gap instead of repeating the first.
    """
    owned = [describe(i) for i in items]
    owned = [p for p in owned if p["category"]]
    if not owned:
        return []
    style = STYLES[style_id] if style_id else None
    closet = list(owned)
    picks = []

    while len(picks) < limit:
        best = None
        for color, category, rank, kind, name in _suggestions(style):
            if any(p["color"] == color for p in picks):
                continue
            others = [p for p in closet if p["category"] != category]
            reach = len(_pairs_with(color, category, closet)) / len(others) if others else 0
            in_category = [p for p in closet if p["category"] == category]
            share = len(in_category) / len(closet)
            need = max(0.0, 1 - share / TARGET_SHARE[category])
            score = (
                3.0 * reach
                + NEED_WEIGHT[category] * need
                - 1.2 * sum(p["color"] == color for p in in_category)
                - 0.4 * sum(p["color"] == color for p in others)
                - 0.3 * rank
                - 1.5 * sum(p["category"] == category for p in picks)  # keep the list varied
            )
            if style:
                score += 1.5 * _level(color, style["colors"], style["ok_colors"])
            if best is None or score > best[0]:
                best = (score, color, category, kind, name)
        if best is None:
            break
        _, color, category, kind, name = best
        # Report against what is really owned, not against earlier picks.
        matches = _pairs_with(color, category, owned)
        picks.append({
            "color": color,
            "category": category,
            "color_name": COLORS[color][1],
            "hex": COLORS[color][2],
            "piece": name,
            "works_with": [p["id"] for p in matches],
            "reason": _reason(color, category, owned, len(matches), style),
        })
        closet.append({"id": None, "type": kind, "category": category, "color": color,
                       "neutral": COLORS[color][3], "material": None, "graphic": False})
    return picks


def _reason(color, category, owned, match_count, style):
    in_category = sum(p["category"] == category for p in owned)
    total = len(owned)
    name = COLORS[color][1]
    if in_category == 0:
        first = f"There are no {CATEGORY_NAME[category]} in your rack yet."
    elif not any(p["color"] == color for p in owned):
        first = f"You don’t own anything in {name} yet."
    else:
        first = f"You have no {CATEGORY_NAME[category]} in {name}." if not any(
            p["color"] == color and p["category"] == category for p in owned
        ) else f"Another {name} piece would get plenty of wear."
    second = f"Pairs with {match_count} of your {total} {'piece' if total == 1 else 'pieces'}."
    third = f" A core {style['label'].lower()} color." if style and color in style["colors"] else ""
    return f"{first} {second}{third}"
