# The kart lounge's and closet's furniture, packed small: python3 -I pluto/scripts/kart-models.py <folder of downloads> -> src/karts/models.bin (shapes, as bargeo.js readModels reads them) and src/karts/*.webp (surfaces).
# All from Poly Haven (polyhaven.com), CC0: sofa_02 (Kirill Sannikov), mid_century_lounge_chair and all_purpose_cleaner (Kuutti Siitonen), Ottoman_01 (Caspian Fortune), coffee_table_round_01 (Ulan Cabanilla),
# wine_bottles_01 (Rico Cilliers, Jurita Burger), potted_plant_02 and brass_vase_02 (Rico Cilliers), modern_ceiling_lamp_01, wooden_bucket_02, multi_cleaner_5_litre and bleach_bottle (James Ray Cock),
# worn_metal_rack (Luca B), plastic_broom (L), wooden_ladder_02 (JN_3DPRINTINGNERD). The 1k glTF of each, a folder each, as the site hands them out.
import json, os, struct, sys
from PIL import Image
SRC, OUT = sys.argv[1], os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "src", "karts")
os.makedirs(OUT, exist_ok=True)
KIND = {5120: ("b", 1), 5121: ("B", 1), 5122: ("h", 2), 5123: ("H", 2), 5125: ("I", 4), 5126: ("f", 4)}; WIDE = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4}

def read(d, blob, i):
    a = d["accessors"][i]; v = d["bufferViews"][a["bufferView"]]; f, s = KIND[a["componentType"]]; n = WIDE[a["type"]]; step = v.get("byteStride") or s * n; at = v.get("byteOffset", 0) + a.get("byteOffset", 0)
    return [struct.unpack_from("<" + f * n, blob, at + k * step) for k in range(a["count"])]

# (what each is called, its download, the size of its pictures, how its materials are named: a material's name -> a part's; None leaves it out)
LIST = [("sofa", "sofa_02", 1024, {"sofa_02": ""}), ("chair", "mid_century_lounge_chair", 1024, {"mid_century_lounge_chair": ""}), ("ottoman", "Ottoman_01", 512, {"Ottoman_01": ""}), ("table", "coffee_table_round_01", 1024, {"coffee_table_round_01": ""}),
  ("plant", "potted_plant_02", 1024, {"potted_plant_02_pot": "pot", "potted_plant_02_leaves": "leaf"}), ("vase", "brass_vase_02", 512, {"brass_vase_02": ""}), ("lamp", "modern_ceiling_lamp_01", 512, {"modern_ceiling_lamp_01": "", "modern_ceiling_lamp_01_glass": "globe", "modern_ceiling_globe": None}),
  ("rack", "worn_metal_rack", 1024, {"worn_metal_rack": ""}), ("broom", "plastic_broom", 512, {"plastic_broom": "", "plastic_broom_bristles": "hair"}), ("bucket", "wooden_bucket_02", 512, {"wooden_bucket_02": ""}), ("ladder", "wooden_ladder_02", 1024, {"wooden_ladder_02": ""}),
  ("jug", "multi_cleaner_5_litre", 512, {"multi_cleaner_5_litre": ""}), ("cleaner", "all_purpose_cleaner", 512, {"all_purpose_cleaner": ""}), ("bleach", "bleach_bottle", 512, {"bleach_bottle": ""}), ("wine", "wine_bottles_01", 512, None)]
heads, body = [], bytearray()
def put(k, pos, nor, uv, idx):
    assert len(pos) < 65536, (k, len(pos)); lo = [min(p[a] for p in pos) for a in range(3)]; hi = [max(p[a] for p in pos) for a in range(3)]; u = [min(q[0] for q in uv), min(q[1] for q in uv), max(q[0] for q in uv), max(q[1] for q in uv)]
    def sec(b):
        while len(body) % 4: body.append(0)
        at = len(body); body.extend(b); return at
    sq = lambda v, a, b: max(0, min(65535, round((v - a) / ((b - a) or 1) * 65535)))
    h = dict(k=k, lo=lo, hi=hi, uv=u, n=len(pos), m=len(idx)); h["p"] = sec(struct.pack("<%dH" % (3 * len(pos)), *[sq(p[a], lo[a], hi[a]) for p in pos for a in range(3)])); h["nn"] = sec(struct.pack("<%db" % (3 * len(nor)), *[max(-127, min(127, round(v * 127))) for n in nor for v in n]))
    h["u"] = sec(struct.pack("<%dH" % (2 * len(uv)), *[sq(q[a], u[a], u[a + 2]) for q in uv for a in range(2)])); h["i"] = sec(struct.pack("<%dH" % len(idx), *idx)); heads.append(h); print(k, len(pos), "points", [round(hi[a] - lo[a], 3) for a in range(3)], "from", [round(v, 3) for v in lo])
def pic(src, name, size, q, alpha=False):
    im = Image.open(src).convert("RGBA" if alpha else "RGB"); im = im.resize((size, size), Image.LANCZOS) if im.size != (size, size) else im; im.save(os.path.join(OUT, name + ".webp"), quality=q, method=6)
for name, f, size, mats in LIST:
    D = os.path.join(SRC, f); d = json.load(open(os.path.join(D, f + ".gltf"))); blob = open(os.path.join(D, d["buffers"][0]["uri"]), "rb").read(); parts = {}; tex = lambda t: os.path.join(D, d["images"][d["textures"][t["index"]]["source"]]["uri"])
    for node in d["nodes"]:
        if "mesh" not in node or node["name"].endswith("_dirt"): continue  # (the pot's soil was 54,000 triangles of crumbs: kartgeo.js lays a plain bed)
        assert not node.get("children") and "rotation" not in node and "scale" not in node, node; t = node.get("translation", [0, 0, 0]); wine = f.startswith("wine"); t = [0, 0, 0] if wine else t
        for p in d["meshes"][node["mesh"]]["primitives"]:
            m = d["materials"][p["material"]]["name"]
            if wine:
                if "_wine_" in m: continue  # (the wine inside: the glass is dark)
                key = "wine_" + node["name"].split("_")[-1] + ("_glass" if "glass" in m else "_cork" if "cork" in m else "_label")
            else:
                if mats[m] is None: continue
                key = name + ("_" + mats[m] if mats[m] else "")
            P = parts.setdefault(key, ([], [], [], [])); b = len(P[0]); P[0].extend([tuple(v[a] + t[a] for a in range(3)) for v in read(d, blob, p["attributes"]["POSITION"])]); P[1].extend(read(d, blob, p["attributes"]["NORMAL"])); P[2].extend(read(d, blob, p["attributes"]["TEXCOORD_0"])); P[3].extend(b + i[0] for i in read(d, blob, p["indices"]))
    for k, P in parts.items(): put(k, *P)
    for m in d["materials"]:
        if f.startswith("wine"):
            if "glass" in m["name"] or "_wine_" in m["name"]: continue
            k = "wine_cork" if "cork" in m["name"] else "wine_" + {"ftero_vinea_02": "bordeaux", "clearwater": "alsace", "intertwine": "burgundy", "ftero_vinea_01": "champagne"}[m["name"][len("wine_bottles_01_"):]]
        else:
            if mats.get(m["name"]) is None: continue
            k = name + ("_" + mats[m["name"]] if mats[m["name"]] else "")
        if k in ("broom_hair", "lamp_globe"): continue  # (the same pictures as the rest of it)
        q = m.get("pbrMetallicRoughness", {}); wood = f.startswith("wine"); z = 256 if k == "wine_cork" else size
        if "baseColorTexture" in q: pic(tex(q["baseColorTexture"]), k + "-c", z, 80)
        if "normalTexture" in m and not (wood and k != "wine_cork"): pic(tex(m["normalTexture"]), k + "-n", z, 84)
        if "metallicRoughnessTexture" in q: pic(tex(q["metallicRoughnessTexture"]), k + "-r", z // 2, 78)
        print("   ", k, m.get("alphaMode", ""), {a: b for a, b in q.items() if "Texture" not in a})
H = json.dumps(heads, separators=(",", ":")).encode(); H += b" " * (-(len(H) + 4) % 4); open(os.path.join(OUT, "models.bin"), "wb").write(struct.pack("<I", len(H)) + H + body); print("models.bin", 4 + len(H) + len(body), "pictures", sum(os.path.getsize(os.path.join(OUT, x)) for x in os.listdir(OUT) if x.endswith("webp")))
