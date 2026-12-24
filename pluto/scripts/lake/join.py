# the lake's rocks, made in parts (rocks.py), into one file: join.py <work folder> <parts>
import sys, json, struct
W, N = sys.argv[1], int(sys.argv[2]); head, blob = [], bytearray()
for k in range(N):
    b = open(f"{W}/lake-{k}.bin", "rb").read(); n = struct.unpack("<I", b[:4])[0]; at = len(blob)
    for h in json.loads(b[4:4 + n]):
        for q in ("pos", "nrm"): h[q] = [v + at for v in h[q]]
        for q in ("ao", "idx", "g3", "g2"): h[q] += at
        head.append(h)
    blob += b[4 + n:]
j = json.dumps(head, separators=(",", ":")).encode(); j += b" " * (-len(j) % 4); open(f"{W}/lake.bin", "wb").write(struct.pack("<I", len(j)) + j + bytes(blob)); print(len(head), "rocks", sum(h["nt"] for h in head), "faces")
