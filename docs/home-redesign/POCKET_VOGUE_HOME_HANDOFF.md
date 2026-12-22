# Pocket Vogue: home screen redesign handoff

## Task

Build the new home screen in the existing React frontend: one responsive page, phone and desktop, in Catppuccin Mocha.

Build **variant B ("Loose take")**. Variant A was only for comparison. Do not build it unless asked.

Before writing code:

1. Read the frontend's routing, styling approach, API client and existing wardrobe rack, outfit result and upload screens.
2. Reuse those components where they fit. Do not add a new styling library.
3. Post a short plan, including which existing endpoint each section will call, then implement.

## Project context

- Frontend: React, on Vercel
- Backend: FastAPI, on Railway
- Data: Supabase with pgvector, CLIP embeddings
- Outfit generation: Supabase pgvector RPC, Gemini 2.5 Flash, `format_item` helper
- Already built: outfit generation, multi-image upload, wardrobe view endpoint, rack with swipe animation, outfit result screen, upload screen
- Planned: outfits for a chosen number of days, matched to an occasion

Listed as open in earlier notes. Check whether each still applies:

- Vercel 404 (Root Directory setting)
- CORS in `main.py`
- Near-duplicate detection: move from SHA pixel hashing to cosine similarity

Keep these separate from the home screen change.

## Reference files

- `pocket-vogue-phone.dc.html`: phone mockup. Variant B is inside `<sc-if value="{{ isB }}">`.
- `pocket-vogue-web.dc.html`: desktop mockup.

Read them as source for exact sizes and SVG paths. They use a design tool's template syntax (`sc-if`, `sc-for`, `{{ }}`) and a `support.js` that is not included, so they will not run on their own. Do not copy that syntax into React.

## Color tokens (Catppuccin Mocha)

```css
:root {
  --ctp-crust: #11111B;
  --ctp-mantle: #181825;
  --ctp-base: #1E1E2E;
  --ctp-surface0: #313244;
  --ctp-surface1: #45475A;
  --ctp-subtext0: #A6ADC8;
  --ctp-subtext1: #BAC2DE;
  --ctp-text: #CDD6F4;
  --ctp-mauve: #CBA6F7;
  --ctp-green: #A6E3A1;
}
```

| Use | Token |
|---|---|
| Page background | Base |
| Bottom nav, sidebar | Mantle |
| Cards, search bar, rack tiles | Surface0 |
| Clothing tiles inside Today's look | Base |
| Borders | Surface1 (nav and sidebar divider: Surface0) |
| Headings, body, icons | Text |
| Item labels | Subtext1 |
| Secondary text, inactive nav | Subtext0 |
| Primary buttons, active nav, links, Plan ahead card | Mauve |
| Text on Mauve | Crust |
| Plan button, selected occasion chip | Crust background, Text color |
| Style tag ("Smart casual") | Green on Surface1 |

## Type and shape

- Headings: Fraunces 600. Everything else: Inter 400/500/600.
- Phone: title 30px, card headings 22px, rack heading 20px, body 13 to 16px, nav labels 11px
- Desktop: headline 40px, card headings 26px, rack heading 24px, body 14 to 18px
- Card radius 24px. Tile radius 16px phone, 18px desktop. Buttons, chips and search are pills.

## Phone layout (designed at 390 x 844)

20px side padding, 18px between sections, content scrolls above a fixed bottom nav.

1. **Header:** weekday, "Pocket Vogue", round account button
2. **Today's look:** style tag, 3 tiles in a row (120px high), "Swap a piece" (outline) and "Wear this" (mauve)
3. **Stylist search:** 52px pill, placeholder "Ask your stylist anything"
4. **Plan ahead:** mauve card, day stepper, "Plan" button, occasion chips
5. **The rack:** heading, "See all", horizontal scroll of 96 x 120px tiles
6. **Bottom nav (84px):** Today, Rack, + (add items), Plans, Stylist

## Desktop layout (designed at 1440 x 960)

- **Sidebar (about 220px, max 260px):** wordmark, Today, Rack, Plans, Stylist, Account, "+ Add items"
- **Main:** max width 1120px, centered
  1. Weekday and "What are you wearing today?" on the left, stylist search on the right
  2. Today's look (about 2/3, tiles 200px high) next to Plan ahead (about 1/3, "Plan my outfits" button)
  3. The rack as a grid: `repeat(auto-fill, minmax(150px, 1fr))`, 14px gap, tiles 170px high

**Breakpoint:** on narrow screens, use the phone layout with its bottom nav. Do not copy the desktop mockup's behavior of wrapping the sidebar above the content. About 900px is a suggested starting point, not a tested value.

## Behavior

| Element | In the mockup | To build |
|---|---|---|
| Day stepper | Works, 1 to 14, starts at 3 | Same |
| Occasion chips | Work, single select: Work, Trip, Dinner, Weekend. Starts on Work | Same |
| Plan button | Visual only | Send days and occasion to the planner |
| Today's look | Hardcoded | Outfit generation result |
| Swap a piece | Visual only | Replace one item and keep the rest |
| Wear this | Visual only | Needs a product decision, see below |
| Stylist search | Visual only | Needs a chat endpoint |
| Rack | Hardcoded | Wardrobe view endpoint |
| Add items | Visual only | Existing upload screen |

If an endpoint does not exist, say so and stub it clearly. Do not present mock data as real.

## Details the mockup does not cover

- Replace line icons with the user's clothing photos. Keep the icons as a fallback.
- Add loading, error and empty states, especially an empty wardrobe and one too small to make an outfit.
- An outfit may not have exactly 3 items. The tile row must handle more or fewer.
- Use Subtext0 for the search placeholder. The mockup's color is too faint.
- Make occasion chips at least 44px high on phone (the mockup uses 36px).
- Use real buttons, links and labels, with visible keyboard focus. Label icon-only buttons.
- Respect `prefers-reduced-motion`, including the rack's swipe animation.

## Open questions for Araav

1. Does "Wear this" save to a history, mark items as worn, or only confirm?
2. Is Stylist a full chat, or a single prompt that returns an outfit?
3. Is the 14 day maximum right? It was a mockup choice.

## Done when

- Matches the mockups at 390px and 1440px, with no horizontal page scroll in between
- Today's look and the rack load real data
- Stepper and chips work by mouse, touch and keyboard
- Existing rack, outfit and upload screens still work
- Build and lint pass
