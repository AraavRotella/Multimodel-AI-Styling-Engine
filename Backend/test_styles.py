"""Run with: python -m unittest test_styles (from Backend/)."""
import ast
import pathlib
import unittest

from styles import COLORS, STYLES, TYPES, describe, harmony, recommend, style_candidates, style_profile


def item(id, kind, color, material="soft cotton fabric", graphic=False):
    return {"id": id, "clothing_type": f"a photo of {kind}", "color": f"{color} item of clothing",
            "material": f"clothing made of {material}", "has_graphic": graphic}


OLD_MONEY = [
    item(1, "a sweater or knitwear", "a beige, tan, or khaki", "heavy wool or thick knitwear"),
    item(2, "pants or trousers", "a navy blue or dark blue", "heavy wool or thick knitwear"),
    item(3, "a button-up collared shirt", "a pure white", "lightweight linen or silk fabric"),
]
STREET = [
    item(4, "a hoodie or sweatshirt", "a solid black", graphic=True),
    item(5, "denim jeans", "a solid black", "blue or black denim fabric"),
]


class Labels(unittest.TestCase):
    def test_every_upload_label_is_understood(self):
        """The labels main.py gives CLIP must all map to a distinct key."""
        tree = ast.parse(pathlib.Path(__file__).with_name("main.py").read_text())
        lists = {n.targets[0].id: ast.literal_eval(n.value) for n in ast.walk(tree)
                 if isinstance(n, ast.Assign) and getattr(n.targets[0], "id", "").startswith("apparel_")}
        colors = [describe({"color": c})["color"] for c in lists["apparel_colors"]]
        self.assertEqual(set(colors), set(COLORS))
        self.assertEqual(len(colors), len(set(colors)))
        types = [describe({"clothing_type": t})["type"] for t in lists["apparel_types"]]
        self.assertEqual(set(types), set(TYPES))
        materials = [describe({"material": m})["material"] for m in lists["apparel_materials"]]
        self.assertEqual(len(set(materials) - {None}), len(materials))

    def test_styles_only_use_known_keys(self):
        for style in STYLES.values():
            self.assertLessEqual(set(style["colors"] + style["ok_colors"] + style["shoe_colors"]), set(COLORS))
            self.assertLessEqual(set(style["types"] + style["ok_types"]), set(TYPES))
            for category, options in style["pieces"].items():
                for kind, _ in options:
                    self.assertEqual(TYPES[kind][1], category)


class Profile(unittest.TestCase):
    def test_closet_is_recognised(self):
        self.assertEqual(style_profile(OLD_MONEY)[0]["id"], "old-money")
        self.assertEqual(style_profile(STREET)[0]["id"], "streetwear")

    def test_empty_closet(self):
        self.assertTrue(all(s["match"] == 0 for s in style_profile([])))


class Candidates(unittest.TestCase):
    def test_best_pieces_from_other_categories(self):
        picked = [i["id"] for i in style_candidates(OLD_MONEY + STREET, "old-money", 2)]
        self.assertEqual(picked[:2], [1, 3])
        self.assertNotIn(5, picked)  # no second pair of trousers


class Recommend(unittest.TestCase):
    def test_fills_the_empty_category_first(self):
        self.assertEqual(recommend(OLD_MONEY + STREET)[0]["category"], "shoes")

    def test_distinct_colors_that_pair_with_owned_pieces(self):
        for style in [None, *STYLES]:
            picks = recommend(OLD_MONEY + STREET, style)
            self.assertEqual(len(picks), 4)
            self.assertEqual(len({p["color"] for p in picks}), 4)
            for p in picks:
                self.assertTrue(p["works_with"], p)
                self.assertTrue(p["hex"])

    def test_style_palette_is_respected(self):
        allowed = set(STYLES["old-money"]["colors"] + STYLES["old-money"]["ok_colors"] + STYLES["old-money"]["shoe_colors"])
        self.assertLessEqual({p["color"] for p in recommend(STREET, "old-money")}, allowed)

    def test_empty_and_unreadable_closets(self):
        self.assertEqual(recommend([]), [])
        self.assertEqual(recommend([{"id": 1, "clothing_type": None, "color": None, "material": None}]), [])

    def test_harmony_is_symmetric(self):
        for a in COLORS:
            for b in COLORS:
                self.assertEqual(harmony(a, b), harmony(b, a))


if __name__ == "__main__":
    unittest.main()
