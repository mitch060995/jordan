"""Builds the homepage video options (home-video-1.html ... home-video-5.html) from index.html.

Run after changing index.html:   python tools/make-video-previews.py
(then python tools/stamp-assets.py)

Each option is the real homepage with a full-screen video header added on top.
They are marked noindex so Google ignores them while the client chooses.
Once one is picked, it replaces index.html and the rest can be deleted.
"""
import pathlib, re

root = pathlib.Path(__file__).resolve().parent.parent

OPTIONS = [
    # n, video, lock, short name
    (1, "portrait", "1", "Portrait video, plays through before scrolling"),
    (2, "landscape", "1", "Landscape video, plays through before scrolling"),
    (3, "portrait", "0", "Portrait video, scroll any time"),
    (4, "landscape", "0", "Landscape video, scroll any time"),
    (5, "auto", "0", "Landscape on computers, portrait on phones, scroll any time"),
]

PHONE_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/></svg>'


def vhero(video, lock):
    poster = "" if video == "auto" else f' poster="videos/hero-{video}.jpg"'
    backdrop = "" if video == "auto" else f' style="background-image:url(videos/hero-{video}.jpg)"'
    return f'''    <!-- Full-screen video header ({video}, {"plays through before scrolling" if lock == "1" else "scroll any time"}) -->
    <section class="vhero" data-video="{video}" data-lock="{lock}" aria-label="Align Tiling">
      <div class="vhero-media" aria-hidden="true">
        <div class="vhero-backdrop"{backdrop}></div>
        <video class="vhero-video"{poster} muted playsinline preload="auto" disablepictureinpicture disableremoteplayback tabindex="-1"></video>
      </div>
      <div class="vhero-shade" aria-hidden="true"></div>
      <div class="wrap vhero-copy">
        <p class="eyebrow" data-c="hero.eyebrow">Bathrooms · Pools · Floors · Outdoor</p>
        <h1><span data-c="hero.heading">Tiling that</span> <em class="serif" data-c="hero.accent">lines up</em></h1>
        <div class="vhero-cta hero-cta">
          <a class="btn light" href="contact.html"><span class="cta-pre">Get a&nbsp;</span>free quote</a>
          <a class="btn glass" data-tel href="tel:0400000000">Call&nbsp;<span class="cta-num" data-site="phone">0400 000 000</span></a>
        </div>
      </div>
      <div class="vhero-rail" aria-hidden="true"><span class="vhero-progress"></span></div>
      <div class="vhero-ctrl">
        <button class="vhero-btn vhero-skip" type="button">Skip intro <span class="vhero-time"></span></button>
        <button class="vhero-btn round vhero-pause" type="button" aria-label="Pause video"></button>
      </div>
      <a class="vhero-down" href="#work" aria-label="Scroll to our work"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 9l6 6 6-6"/></svg></a>
    </section>

'''


src = (root / "index.html").read_text(encoding="utf8")

# The projects section no longer carries the page's main headline: it becomes "Recent projects".
head_re = re.compile(r'<div class="hero-head">.*?</div>', re.S)
assert head_re.search(src), "hero-head not found in index.html"
projects_head = ('<div class="hero-head">\n'
                 '            <p class="eyebrow">Our work</p>\n'
                 '            <h2>Recent <em class="serif">projects</em></h2>\n'
                 '          </div>')

for n, video, lock, name in OPTIONS:
    page = src
    page = page.replace("<title>", f"<title>Option {n} · ", 1)
    page = page.replace('<meta name="viewport" content="width=device-width, initial-scale=1" />',
                        '<meta name="viewport" content="width=device-width, initial-scale=1" />\n  <meta name="robots" content="noindex" />', 1)
    page = re.sub(r'(<link rel="stylesheet" href="css/styles\.css[^"]*" />)',
                  r'\1\n  <link rel="stylesheet" href="css/video-hero.css" />', page, count=1)
    if video == "auto":
        pre = ('<link rel="preload" as="image" href="videos/hero-landscape.jpg" media="(min-aspect-ratio: 1/1)" />\n'
               '  <link rel="preload" as="image" href="videos/hero-portrait.jpg" media="(max-aspect-ratio: 1/1)" />')
    else:
        pre = f'<link rel="preload" as="image" href="videos/hero-{video}.jpg" />'
    page = page.replace('<meta name="robots" content="noindex" />',
                        '<meta name="robots" content="noindex" />\n  <script>document.documentElement.classList.add("js")</script>\n  ' + pre, 1)
    page = page.replace('<body data-page="home">', '<body data-page="home" class="over-video">', 1)
    page = page.replace("<main>\n", "<main>\n" + vhero(video, lock), 1)
    page = head_re.sub(projects_head, page, count=1)
    page = re.sub(r'(<script src="js/main\.js[^"]*"></script>)',
                  r'\1\n  <script src="js/video-hero.js"></script>', page, count=1)
    assert 'class="vhero"' in page and "video-hero.js" in page and "video-hero.css" in page
    out = root / f"home-video-{n}.html"
    out.write_text(page, encoding="utf8")
    print("built", out.name, "-", name)
