# Design rules

These rules keep every case study and the card-based homepage looking like one site.
They apply to the homepage (`portfolio-home.html`) and `portfolio-level-1…4.html`. The
original 8-bit homepage (`portfolio-site.html`, at `/8bit`) and the game itself are older
and sit outside them.

Check the site against these rules at any time:

```bash
python3 check-site.py
```

It only reads files. Rules it checks automatically are marked ✔.

## 1. The look

1. **Seattle backdrop, one paper panel.** Every page is the fixed Seattle skyline with a
   single light brown paper panel on top. Content never sits directly on the skyline.
2. **Boxes, not blobs.** Square corners, solid borders, hard offset shadows. No rounded
   corners, no soft shadows, no gradients. ✔
3. **One palette.** Colours come only from the token list at the top of
   `case-study.css`. No colour is ever written in a page. ✔
   - Red means the accent, a problem, or "before". Green means a good result or "after".
   - Gold is only for labels on dark boxes.
   - A dark box is for the one thing in a section that must not be missed. Use one per
     section at most.
4. **Two typefaces.** Press Start 2P (pixel) and Source Sans Pro (reading). Nothing else. ✔
   - Pixel type is for **labels** (tags, badges, buttons, the small line above a heading)
     and, in the 8-bit view, **headings**.
   - Anything read as a sentence is Source Sans: body text, statements, pull-out lines.
   - A pixel label is 32 characters or fewer. ✔
   - A heading is 90 characters or fewer. A longer line is a statement (`cs-statement`),
     not a heading. ✔
5. **One spacing scale.** 8, 16, 24, 32, 48, 64 pixels (`--s-1` to `--s-6`). Sections are
   separated by a dotted rule.
6. **Reading width.** Body text never runs wider than about 75 characters. Text is
   left-aligned; only a `cs-statement is-centered` is centred.

## 2. The two views

7. **Clean view and 8-bit view are the same page.** The clean view is the default. The
   game and the 8-bit homepage open case studies with `?view=8bit`, which changes one
   thing only: headings switch from Source Sans to pixel type. Paper, boxes, backdrop, labels and layout are identical. `clean.css`
   may only set heading tokens. ✔
8. **Two titles per case study.** The top bar holds a game title (`title-game`, shown in
   the 8-bit view) and a plain title (`title-plain`, shown by default). The plain
   title says what the work was, in words a recruiter would search for. ✔

## 3. How a case study is built

9. **Same skeleton every time.** ✔
   - Top bar: title, "Case Study", Back to Portfolio, Back to Game.
   - Hero (dark): tags or a label, the title, one or two sentences, a meta line, and the
     case study's pixel-art picture on the right.
   - Sections: each starts with a heading (optionally a small pixel label above it).
   - Footer.
10. **Built only from shared blocks.** Pages use the `cs-…` classes in `case-study.css`
    and nothing else: no `<style>` blocks, no `style="…"` attributes. The only exceptions
    are pin positions and the slider's starting point. ✔
11. **A new look needs a new block.** If a page needs something the blocks can't do, add
    a block to `case-study.css` using the tokens, then use it. Don't style one page.
12. **One idea per section.** A section is a heading plus one block (a grid of cards, a
    picture with notes, a slider…). If it needs two headings it is two sections.

## 4. Pictures

13. **Pixel-art pictures share a style:** saturated colours, dark outlines, a scene rather
    than an icon, 16:9. Each case study has one, used on its homepage card and in its hero.
14. **Every picture has alt text, a width and a height.** ✔ Screenshots get a 3px dark
    frame; pixel art in the hero gets a light frame.
15. **Annotated screenshots use arrows.** Each note points at one exact spot.
    - The spot is a `cs-pin` placed with `left` / `top` percentages of the picture
      (0% 0% is the top-left corner). Pins and notes pair up in order.
    - One pin per note. ✔ Three or four notes per picture at most.
    - On a wide screen an arrow runs from each note to its spot. On a phone the notes
      stack under the picture and numbered pins take over, so it still reads.
    - "Before" is red, "After" is green.

## 5. Words

16. **Copy is not rewritten to fit a layout.** Change the block, not the sentence.
17. **Numbers are never invented.** A results tile only appears when there is a real
    figure to put in it. A stand-in number must carry the class `is-placeholder`, which
    marks it on the page with a red "Placeholder" tag; the checker fails until it is
    replaced with a real one. ✔

## 6. Files and links (so the site works once it is live)

18. **Links start from the top of the site:** `/Portfolio-Website/…` or
    `/Portfolio-Game/…`. Never `../` and never a bare filename. ✔
19. **Capital letters matter.** The live site treats `Photo.png` and `photo.png` as
    different files. New files are lowercase with hyphens. ✔
20. **Pictures are files, not text pasted into the page.** Keep them in the case study's
    own `images/` folder (or `thumbs/` for the card pictures), sized for the web: about
    1800px wide at most.
21. **Every page has a `<title>`, a description, exactly one `<h1>`, the site icon, and
    share-preview tags** (the picture and text shown when the link is pasted into
    LinkedIn or Slack). The tab title is the plain title, not the level name. ✔
22. **Test over a local server, not by opening the file.** Then run the checker.

## Where things live

| File | What it is |
| --- | --- |
| `Portfolio-Website/case-study.css` | The design system: tokens, then every block |
| `Portfolio-Website/clean.css` | The clean view's heading tokens (and nothing else) |
| `Portfolio-Website/case-study.js` | Footer year, the before/after slider, the arrows |
| `Portfolio-Website/skin.js` | Switches a case study to the 8-bit view when the address ends `?view=8bit` |
| `Portfolio-Website/style.css` | The older shared styles the game-style homepage uses |
| `check-site.py` | Checks the rules marked ✔ |
