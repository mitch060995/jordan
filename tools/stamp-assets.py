"""Cache-busting: adds ?v=<content hash> to the CSS/JS links in every page.

Run after changing anything in css/ or js/:   python tools/stamp-assets.py
Browsers then always fetch the new file instead of a stale cached copy
(otherwise a phone can show new HTML with old styles for up to 10 minutes).
"""
import hashlib, pathlib, re

root = pathlib.Path(__file__).resolve().parent.parent
pages = ["index.html", "projects.html", "contact.html", "video-options.html"] + sorted(p.name for p in root.glob("home-video-*.html"))
pattern = re.compile(r'((?:href|src)=")((?:css|js)/[\w.-]+\.(?:css|js))(?:\?v=[0-9a-f]+)?(")')


def stamp(match):
    path = root / match.group(2)
    version = hashlib.sha1(path.read_bytes()).hexdigest()[:10]
    return f"{match.group(1)}{match.group(2)}?v={version}{match.group(3)}"


for name in pages:
    page = root / name
    text = page.read_text(encoding="utf8")
    new = pattern.sub(stamp, text)
    if new != text:
        page.write_text(new, encoding="utf8")
        print("stamped", name)
