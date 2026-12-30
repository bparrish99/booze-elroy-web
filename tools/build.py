"""Bundle src/ + assets/ into one self-contained page: public/index.html.  Needs Python 3 and Node (esbuild via npx)."""
import base64, glob, json, os, re, subprocess
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); A = f"{ROOT}/assets"
b64 = lambda b: base64.b64encode(b).decode()
rd = lambda p: open(p, "rb").read()
uri = lambda b, mime: f"data:{mime};base64," + b64(b)
stem = lambda f: os.path.splitext(os.path.basename(f))[0]
assets = {
    "video": uri(rd(f"{A}/video/mina.mp4"), "video/mp4"),
    "videoWebm": uri(rd(f"{A}/video/mina.webm"), "video/webm"),
    "data": json.load(open(f"{A}/data.json")),
    "images": {**{stem(f): uri(rd(f), "image/png") for f in sorted(glob.glob(f"{A}/sprites/*.png"))},
               **{stem(f): uri(rd(f), "image/png") for f in sorted(glob.glob(f"{A}/images/*.png"))}},
    "sounds": {stem(f): b64(rd(f)) for f in sorted(glob.glob(f"{A}/sounds/*.flac") + glob.glob(f"{A}/sounds/*.mp3"))},
    "backgrounds": {stem(f): uri(rd(f), "image/jpeg") for f in sorted(glob.glob(f"{A}/backgrounds/*.jpg"))},
}
os.makedirs(f"{ROOT}/build", exist_ok=True); os.makedirs(f"{ROOT}/public", exist_ok=True)
open(f"{ROOT}/build/bundle.js", "w").write("\n".join(open(f"{ROOT}/src/{n}.js").read() for n in ("freeform", "core", "scorekey", "leaderboard", "achievements", "account", "rewind", "audio", "rave", "living", "elroids", "invaders", "lastcall", "render", "tips", "replay", "main")))
subprocess.run(["npx", "--yes", "esbuild@0.25.0", f"{ROOT}/build/bundle.js", "--minify", f"--outfile={ROOT}/build/bundle.min.js"], check=True, capture_output=True)
code = open(f"{ROOT}/build/bundle.min.js").read().replace("</script", "<\\/script")
html = open(f"{ROOT}/template/index.html").read().replace("/*ASSETS*/", json.dumps(assets, separators=(",", ":")), 1).replace("/*CODE*/", code, 1)
# the opening (template/index.html OPENING): told to the front door too (netlify/lib/door.mjs); and once the game has its own address, its link preview says so
opening = re.search(r'OPENING = window\.__testOpening \|\| "(\w+)"', html).group(1)
open(f"{ROOT}/netlify/lib/opening.mjs", "w").write(f'// written by tools/build.py from template/index.html\'s OPENING: change it there\nexport default "{opening}";\n')
if opening == "motel": html = html.replace('content="https://booze-elroy.com/', 'content="https://game.booze-elroy.com/')
open(f"{ROOT}/public/index.html", "w").write(html)
print(f"public/index.html  {len(html)//1024} KB")
# the author's secret activity page (template/activity.html), with the achievement names (id -> name) baked in
ach = subprocess.run(["node", "-e", "console.log(JSON.stringify(require('./src/achievements.js').LIST.map((a) => [a.id, a.name])))"], cwd=ROOT, check=True, capture_output=True, text=True).stdout.strip()
open(f"{ROOT}/public/activity.html", "w").write(open(f"{ROOT}/template/activity.html").read().replace("/*ACHIEVEMENTS*/", ach, 1))
