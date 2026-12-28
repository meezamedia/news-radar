# -*- coding: utf-8 -*-
"""يشتغل على GitHub Actions: يجمع الأخبار مرة، ويجهّز الموقع في فولدر site."""
import hashlib, json, os, shutil, sys, time
import radar

E = radar.Engine()
with open(os.path.join(radar.HERE, "defaults.json"), encoding="utf-8") as f:
    E.cfg.d = json.load(f)
E.store.art = radar.matcher(E.cfg.d["art_words"])
E.scan()
bad = {n: h["error"] for n, h in E.health.items() if not h["ok"]}
print(f"شغال: {len(E.health) - len(bad)}   مش شغال: {len(bad)}")
for n, e in bad.items():
    print(" -", n, ":", e)
items = []
for r in E.store.stories("", 48)[:2500]:
    with E.store.lock:
        lead = E.store.db.execute("SELECT link FROM items WHERE story=? ORDER BY id LIMIT 1", (r["id"],)).fetchone()[0]
    r["id"] = int(hashlib.sha1(lead.encode()).hexdigest()[:12], 16)
    r["ts"] = round(r["ts"])
    for k in ("status", "seen"):
        r.pop(k)
    items.append(r)
if len(bad) == len(E.health) or not items:
    sys.exit("مفيش أخبار اتجمعت، فالموقع القديم هيفضل زي ما هو")
out = os.path.join(radar.HERE, "site")
shutil.rmtree(out, ignore_errors=True)
shutil.copytree(os.path.join(radar.HERE, "assets"), os.path.join(out, "assets"))
with open(os.path.join(radar.HERE, "index.html"), encoding="utf-8") as f:
    page = f.read()
page = page.replace("<!--cloud-->", '<script src="assets/cloud.js"></script>').replace("<head>", '<head><meta name="robots" content="noindex,nofollow"><meta name="referrer" content="no-referrer">', 1)
for name in ("cloud.js", "studio.js", "stick.js", "frames.js", "video.js"):  # عشان المتصفح ياخد آخر نسخة على طول
    with open(os.path.join(radar.HERE, "assets", name), "rb") as f:
        page = page.replace(f'src="assets/{name}"', f'src="assets/{name}?v={hashlib.sha1(f.read()).hexdigest()[:8]}"')
build = hashlib.sha1(page.encode()).hexdigest()[:10]
page = page.replace("<head>", f'<head><script>window.BUILD="{build}"</script>', 1)
with open(os.path.join(out, "index.html"), "w", encoding="utf-8") as f:
    f.write(page)
src = [{"name": s["name"], "section": s["section"], "home": s["home"], "health": E.health.get(s["name"])} for s in E.cfg.sources()]
with open(os.path.join(out, "news.json"), "w", encoding="utf-8") as f:
    json.dump({"at": time.time(), "build": build, "items": items, "sources": src, "sections": E.cfg.d["sections"],
               "watch": E.cfg.d["watch"], "urgent": E.cfg.d["urgent"]}, f, ensure_ascii=False, separators=(",", ":"))
print("أخبار:", len(items))
