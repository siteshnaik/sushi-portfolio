# Design page

**Idea:** a harbour-side sushi bar built like a glazed ceramic toy. Celadon walls, cobalt noren, persimmon roof. Clear sea air by day, one warm lantern-lit box in deep teal dark by night.

Colors are in `src/shared/palette.ts`, copy in `src/shared/{copy,projects,identity}.ts`, sizes in `src/shared/layout.ts`. If this page and `layout.ts` disagree, `layout.ts` wins.

## The visit
1. **Load:** name, role, one-line pitch, "Enter restaurant" and "Quick Menu" appear before any 3D loads.
2. **Street:** glowing shop, one clear cue. Click it: 1.8 s flight through the parting noren.
3. **Counter:** chef calls "Irasshaimase!" in a speech bubble.
4. **Menu:** he shows a board; a readable HTML panel lists projects. Project name leads, dish name is the subtitle.
5. **Order:** he slices (under 1.4 s), the plate slides out (0.6 s). Project title and "Open live project" show immediately.
6. **Dish:** ingredients pulse once. Lift one to read its note. Plain category label first ("Data storage"), always visible.
7. **Wall:** framed degree and achievements, each marked as a sample.
8. **Leave:** order ticket and receipt, chef waves goodbye.

## Must-haves from the recruiter review
- A persistent bar jumps straight to Projects, Wall, CV and Contact.
- Any click on empty space, or Esc, finishes the current animation. Back goes up exactly one level.
- Each project has its own link (`#/project/tasks`) that opens the finished card without the intro.
- Project card: problem, key decision, hardest part, "Built with" list, live link and code link.
- CV is a plain printable page; the receipt is a playful route to it.
- Contact ticket says "nothing is sent" before the button and never claims it was sent.
- Phones and weak devices: Quick Menu is the main button, 3D is opt-in with low quality.
- Every project app has a "Back to restaurant" link to its own dish.

## Chosen additions
Recipe card (ui/menu), chef's eyes follow the pointer (chef), slight camera parallax (camera), viewed projects leave stacked plates (dishes), counter bell (extras), "how this shop was built" frame (wall).

## Shape
- Chunky and squat. Corner radius 12% of the shortest side, 0.01 to 0.15 m, 2 bevel segments. Squash spheres to 0.9 in Y.
- Persimmon roof about 35% of the building height, overhang 0.6 m, eave ends lifted 0.15 m.
- Exaggerate clickable things: lantern 1.5x, noren 1.3x, sign 1.4x, food 1.6x. Shrink stools and bottles to 0.85x.
- One tilt of 2 to 4 degrees per prop. Leave 40% of any wall empty.
- Outline thickness: building 0.035, furniture 0.014, chef 0.012, food and plates 0.005. None on grains, stripes, faces or background props.

## Light
Three lights, always mounted, values lerped by `scene/street`:
- Hemisphere: day #E4F6FF / #B9D6B0 at 1.2, night #7FB9C0 / #4A5F4E at 1.4.
- Directional: day #FFF3D6 at 2.0 from (5, 8, 6), night #A9DCE6 at 0.9 from (-5, 7, 4).
- Point above the counter: day 0, night #FFB765 at 10, distance 8, decay 2.
- Lanterns and windows are unlit `glow` material. Contact shadows are flat dark-teal ellipses at 25% opacity.

## Type and UI
- **RocknRoll One:** sign, titles, dish names, chef's shouts. 28 px panel titles, 20 px dish names, never under 18.
- **Zen Maru Gothic** 500/700: everything else. 17 px (16 on phones), line height 1.6, labels 14 minimum.
- Panels: solid surface, 2.5 px ink border, 14 px radius, hard 4 px offset shadow, no blur. Buttons 48 px high, press drops 4 px.
- Japanese is a small companion to English, never the only label, marked `lang="ja"`.

## Motion
- Between shots 0.9 s `power2.inOut`. UI in 0.28 s `back.out(1.4)`, out 0.18 s. Ingredient lift 0.45 s, up 0.18 m.
- Idle loops 3 to 5 s, at most two besides the chef. Reduced motion: instant moves, no loops.

## Chef Daichi
1.65 m tall, 3.5 heads. Pear-shaped torso, broad shoulders, big mitten hands, no visible neck. Cobalt wrap jacket with rolled sleeves and white collar, marigold apron, soft persimmon flat cap. Tall dark-brown oval eyes with a white highlight, thick brows, swept-back dark hair with one loose tuft, lopsided grin, soft blush. Confident quick hands, unhurried body, like a craftsman hosting friends.

## Never
Purple or neon. Cream with red accents. Torii, Fuji, cherry-blossom storms or random kanji. Caricatured eyes, accents or bowing jokes. Bloom, blur, glass panels or photo textures.
