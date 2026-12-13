#!/usr/bin/env python3
"""Checks the site against DESIGN-RULES.md.

Run from the repo root:   python3 check-site.py
It reads files only; it never changes anything. Exit code 0 means every rule passed.
"""
import os
import re
import sys
from html.parser import HTMLParser

ROOT = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.join(ROOT, "Portfolio-Website")
CASE_PAGES = ["portfolio-level-1.html", "portfolio-level-2.html", "portfolio-level-3.html",
              "portfolio-level-4.html"]
SYSTEM_PAGES = CASE_PAGES + ["portfolio-home.html"]          # pages built on the design system
ALL_PAGES = SYSTEM_PAGES + ["portfolio-site.html"]
ROUTES = {"/", "/game", "/8bit"}
SITE_URL = "https://dylanromero.com"                              # addresses set up in netlify.toml
PIXEL_LABELS = {"cs-eyebrow", "cs-stamp", "cs-when", "cs-badge", "cs-num", "nav-btn", "cs-btn"}
LABEL_MAX = 32      # characters in a pixel label
HEADING_MAX = 90    # characters in a heading (headings are pixel type in the 8-bit view)

problems = []


def fail(page, message):
    problems.append("%s: %s" % (page, message))


class Page(HTMLParser):
    """Collects just enough of a page's structure to check the rules."""

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.tags = []          # (tag, attrs dict)
        self.stack = []         # open elements: [tag, attrs, text parts]
        self.texts = []         # (tag, attrs, text) for closed elements
        self.title = ""
        self.ids = set()

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        self.tags.append((tag, attrs))
        if "id" in attrs:
            self.ids.add(attrs["id"])
        if tag not in ("img", "br", "meta", "link", "input", "hr"):
            self.stack.append([tag, attrs, []])

    def handle_endtag(self, tag):
        for i in range(len(self.stack) - 1, -1, -1):
            if self.stack[i][0] == tag:
                name, attrs, parts = self.stack.pop(i)
                text = re.sub(r"\s+", " ", "".join(parts)).strip()
                self.texts.append((name, attrs, text))
                if name == "title":
                    self.title = text
                break

    def handle_data(self, data):
        for item in self.stack:
            item[2].append(data)


def classes(attrs):
    return set((attrs.get("class") or "").split())


def exists_exact(path):
    """True only if the file exists with exactly this upper/lower case (Netlify is case-sensitive)."""
    current = ROOT
    for part in path.strip("/").split("/"):
        try:
            if part not in os.listdir(current):
                return False
        except OSError:
            return False
        current = os.path.join(current, part)
    return True


def check_links(name, page):
    for tag, attrs in page.tags:
        for key in ("src", "href"):
            url = attrs.get(key)
            if not url or url.startswith(("http://", "https://", "#", "mailto:", "data:")):
                continue
            path = url.split("?")[0].split("#")[0]
            if path in ROUTES:
                continue
            if not path.startswith(("/Portfolio-Website/", "/Portfolio-Game/")):
                fail(name, "link is not root-relative from /Portfolio-Website/ or /Portfolio-Game/: %s" % url)
            elif not exists_exact(path):
                fail(name, "file not found (check spelling and capital letters): %s" % url)


def check_images(name, page, strict):
    for tag, attrs in page.tags:
        if tag != "img":
            continue
        src = attrs.get("src", "")
        if not (attrs.get("alt") or "").strip():
            fail(name, "picture has no alt text: %s" % src)
        if strict and not (attrs.get("width") and attrs.get("height")):
            fail(name, "picture has no width/height (the page jumps while it loads): %s" % src)


def check_system_page(name, page, source):
    tags = page.tags
    body = [a for t, a in tags if t == "body"]
    if not body or "cs-page" not in classes(body[0]):
        fail(name, '<body> must have class="cs-page"')
    mains = [a for t, a in tags if t == "main"]
    if len(mains) != 1 or "cs" not in classes(mains[0]):
        fail(name, 'the page needs exactly one <main class="cs">')
    sheets = [a.get("href", "") for t, a in tags if t == "link" and a.get("rel") == "stylesheet"]
    local = [s for s in sheets if s.startswith("/")]
    if local[:2] != ["/Portfolio-Website/style.css", "/Portfolio-Website/case-study.css"]:
        fail(name, "stylesheets must be style.css then case-study.css, in that order")
    scripts = [a.get("src", "") for t, a in tags if t == "script" and a.get("src")]
    if "/Portfolio-Website/case-study.js" not in scripts:
        fail(name, "case-study.js is not loaded")
    if any(t == "style" for t, a in tags):
        fail(name, "has a <style> block: styles belong in case-study.css")
    for tag, attrs in tags:
        style = attrs.get("style")
        if not style:
            continue
        cls = classes(attrs)
        allowed = ("cs-pin" in cls and re.fullmatch(r"\s*left:\s*[\d.]+%;\s*top:\s*[\d.]+%;?\s*", style)) or \
                  ("cs-compare" in cls and re.fullmatch(r"\s*--reveal:\s*[\d.]+%;?\s*", style))
        if not allowed:
            fail(name, 'inline style="%s" on <%s>: only pin positions and the slider start are allowed' % (style, tag))
    if len([1 for t, a in tags if t == "h1"]) != 1:
        fail(name, "the page needs exactly one <h1>")
    if not page.title:
        fail(name, "missing <title>")
    if not any(t == "meta" and a.get("name") == "description" and a.get("content") for t, a in tags):
        fail(name, "missing meta description")
    if not any(t == "link" and a.get("rel") == "icon" for t, a in tags):
        fail(name, "missing site icon (favicon)")
    og = {a.get("property"): a.get("content", "") for t, a in tags if t == "meta" and a.get("property")}
    for key in ("og:title", "og:description", "og:url", "og:image"):
        if not og.get(key):
            fail(name, "missing share-preview tag %s" % key)
    image = og.get("og:image", "")
    if image:
        if not image.startswith(SITE_URL + "/"):
            fail(name, "og:image must be a full %s address" % SITE_URL)
        elif not exists_exact(image[len(SITE_URL):]):
            fail(name, "share-preview picture not found: %s" % image)
    held = len(re.findall(r'class="[^"]*\bis-placeholder\b', source))
    if held:
        fail(name, "%d placeholder number(s) still on the page: replace with real figures (rule 17)" % held)
    for tag, attrs in tags:
        if tag == "section":
            label = attrs.get("aria-labelledby")
            if label and label not in page.ids:
                fail(name, 'section points at a heading id that does not exist: "%s"' % label)
            if not label and not attrs.get("aria-label"):
                fail(name, "a <section> has no aria-labelledby or aria-label")
    for tag, attrs, text in page.texts:
        cls = classes(attrs)
        if cls & PIXEL_LABELS and len(text) > LABEL_MAX:
            fail(name, 'pixel label is over %d characters: "%s"' % (LABEL_MAX, text))
        if tag in ("h2", "h3") and "cs-statement" not in cls and len(text) > HEADING_MAX:
            fail(name, 'heading is over %d characters (use cs-statement for a sentence): "%s"' % (HEADING_MAX, text))


def check_case_page(name, page, source):
    if "/Portfolio-Website/skin.js" not in [a.get("src", "") for t, a in page.tags if t == "script"]:
        fail(name, "skin.js is not loaded, so the 8-bit view (?view=8bit) will not work")
    html = [a for t, a in page.tags if t == "html"]
    if not html or "clean" not in classes(html[0]):
        fail(name, '<html> must have class="clean" (the clean view is the default)')
    if "/Portfolio-Website/clean.css" not in source:
        fail(name, "clean.css is not loaded")
    spans = [classes(a) for t, a in page.tags if t == "span"]
    if not any("title-game" in c for c in spans) or not any("title-plain" in c for c in spans):
        fail(name, "the <h1> needs both a title-game and a title-plain span")
    if len(re.findall(r'class="cs-hero"', source)) != 1:
        fail(name, "a case study opens with exactly one cs-hero")
    # Annotated screenshots: one pin per note, each placed inside the picture.
    for block in re.findall(r'<figure class="cs-shot[^"]*">(.*?)</figure>', source, re.S):
        pins = re.findall(r'class="cs-pin" style="left:\s*([\d.]+)%;\s*top:\s*([\d.]+)%', block)
        notes = re.findall(r"<li\b", block)
        if len(pins) != len(notes):
            fail(name, "annotated screenshot has %d pins but %d notes" % (len(pins), len(notes)))
        for left, top in pins:
            if not (0 <= float(left) <= 100 and 0 <= float(top) <= 100):
                fail(name, "pin is outside the picture: left %s%%, top %s%%" % (left, top))


def check_stylesheets():
    path = os.path.join(SITE, "case-study.css")
    css = open(path, encoding="utf-8").read()
    css = re.sub(r"/\*.*?\*/", "", css, flags=re.S)
    root = re.search(r":root\s*\{(.*?)\}", css, re.S)
    rest = css.replace(root.group(0), "") if root else css
    for colour in sorted(set(re.findall(r"#[0-9a-fA-F]{3,8}\b", rest))):
        if colour.lower() not in ("#000", "#fff"):
            fail("case-study.css", "colour %s is used outside the token list at the top" % colour)
    for family in re.findall(r"font-family:\s*([^;]+);", rest):
        if not re.fullmatch(r"var\(--(pixel|read|head-font)\)", family.strip()):
            fail("case-study.css", "font-family must be a token, found: %s" % family.strip())
    for radius in re.findall(r"border-radius:\s*([^;]+);", rest):
        if radius.strip() != "0":
            fail("case-study.css", "rounded corner found (border-radius: %s)" % radius.strip())
    for shadow in re.findall(r"box-shadow:\s*([^;]+);", rest):
        value = shadow.strip()
        if value == "none" or value.startswith("var("):
            continue
        lengths = re.findall(r"(?<![\w#(.,])-?\d+(?:\.\d+)?(?:px)?(?=\s|$)", re.sub(r"rgba?\([^)]*\)|var\([^)]*\)", "", value))
        if len(lengths) >= 3 and lengths[2] not in ("0", "0px"):
            fail("case-study.css", "soft (blurred) shadow found: %s" % value)

    clean = open(os.path.join(SITE, "clean.css"), encoding="utf-8").read()
    clean = re.sub(r"/\*.*?\*/", "", clean, flags=re.S)
    for prop in re.findall(r"(?m)^\s*([a-z-]+)\s*:", clean):
        if not prop.startswith("--") and prop != "display":
            fail("clean.css", 'sets "%s": the clean view may only change heading tokens' % prop)


def main():
    for name in ALL_PAGES:
        path = os.path.join(SITE, name)
        if not os.path.exists(path):
            fail(name, "page is missing")
            continue
        source = open(path, encoding="utf-8").read()
        page = Page()
        page.feed(source)
        check_links(name, page)
        check_images(name, page, strict=name in SYSTEM_PAGES)
        if name in SYSTEM_PAGES:
            check_system_page(name, page, source)
        if name in CASE_PAGES:
            check_case_page(name, page, source)
    check_stylesheets()

    if problems:
        print("%d problem(s) found:\n" % len(problems))
        for line in problems:
            print("  - " + line)
        return 1
    print("All checks passed: %d pages and both stylesheets follow DESIGN-RULES.md." % len(ALL_PAGES))
    return 0


if __name__ == "__main__":
    sys.exit(main())
