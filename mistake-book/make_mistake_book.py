#!/usr/bin/env python3
"""Builds mistake-book/index.html from ../index.html (engine) + KaTeX/chemfig/template packs embedded + mb-layer.js.
Run:  python3 mistake-book/make_mistake_book.py   (after any change in the generator, so the app gets the same fixes)"""
import re, json, hashlib, os
here = os.path.dirname(os.path.abspath(__file__)); up = os.path.dirname(here)
rd = lambda p: open(os.path.join(up, p), encoding="utf-8").read()
def grab(txt, i):
    m = re.search(r'<(?:style|script)[^>]*\bid="%s"[^>]*>(.*?)</(?:style|script)>' % i, txt, re.S)
    return m.group(1) if m else None
kx = rd("KaTeX-equation-file-v3.html"); cf = rd("chemfig-equation-file.html"); tp = rd("mock-template-file.html")
packs = {
 "kxpack_v1": {"css": grab(kx, "kxcss"), "js": grab(kx, "kxjs"), "mh": grab(kx, "kxmh"), "fx": grab(kx, "kxfix") or ""},
 "cfpack_v1": {"css": grab(cf, "cfcss"), "js": grab(cf, "cfjs")},
 "tplpack_v1": {"js": grab(tp, "tpljs")}}
for k, v in packs.items():
    for kk, vv in v.items():
        assert vv is not None and (vv or kk == "fx"), (k, kk)
data = json.dumps(packs).replace("</", "<\\/")
ver = hashlib.md5(data.encode()).hexdigest()[:10]
boot = ('<script>/* Mistake Book bootstrap: own copy of KaTeX + Chemfig + Mock template, no uploads needed; autosave/restore off */\n'
 '(function(){window.__IDB=window.indexedDB;try{Object.defineProperty(window,"indexedDB",{value:undefined,configurable:true})}catch(e){}'
 'var P=' + data + ';try{if(localStorage.getItem("om_mb_packver")!=="' + ver + '"){for(var k in P)localStorage.setItem(k,JSON.stringify(P[k]));localStorage.setItem("om_mb_packver","' + ver + '")}}catch(e){window.__mbNoLS=1}})();</script>\n')
html = rd("index.html")
html = re.sub(r"<title>.*?</title>", "<title>Mistake Book</title>", html, count=1, flags=re.S)
i = html.index("<head>") + 6
html = html[:i] + "\n" + boot + html[i:]
old_u = '"/releases/latest",{headers:{Accept:"application/vnd.github+json"}}).then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(r){'
new_u = '"/releases?per_page=30",{headers:{Accept:"application/vnd.github+json"}}).then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(a){var r=a.filter(function(x){return /^mistake-book-/.test(x.tag_name)&&!x.draft})[0];if(!r)throw 0;'
assert old_u in html, "update JS changed in generator"
html = html.replace(old_u, new_u, 1)
layer = "<script>\n" + open(os.path.join(here, "mb-layer.js"), encoding="utf-8").read() + "\n</script>\n"
j = html.rindex("</body>")
html = html[:j] + layer + html[j:]
open(os.path.join(here, "index.html"), "w", encoding="utf-8").write(html)
print("index.html", len(html), "bytes; packs", ver)
