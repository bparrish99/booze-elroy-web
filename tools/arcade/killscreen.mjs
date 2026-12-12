// The arcade game's 256th board, the real one: the ROM started there (pacman-machine.mjs startLevel), its screen drawn from video RAM with the
// board's own tiles, sprites and colors, and saved as a picture for the museum's BOARD 256 placard (dev tool; the ROMs are the player's own and
// are never copied here): node tools/arcade/killscreen.mjs [frames after the start] [out.png] -> pluto/src/museum/board256.png
import { writeFileSync } from "node:fs";
import { deflateSync, crc32 } from "node:zlib";
import { PacmanMachine, loadProgram, unzip } from "./pacman-machine.mjs";
const [after = "420", out = new URL("../../pluto/src/museum/board256.png", import.meta.url).pathname] = process.argv.slice(2);
const m = new PacmanMachine(loadProgram("pacman")), z = unzip(`${process.env.MAME_ROMS || "/mnt/c/mame/roms"}/pacman.zip`);
for (let f = 0; f < 440 + Number(after); f++) {
  if (f === 300) m.setInputs({ coin: true }); else if (f === 306) m.setInputs({}); else if (f === 400) { m.startLevel(256); m.setInputs({ start: true }); } else if (f === 406) m.setInputs({});
  m.runFrame();
}
const chars = z["pacman.5e"], sprites = z["pacman.5f"], pal = z["82s123.7f"], look = z["82s126.4a"];
const rgb = [...pal].map((b) => [0x21 * (b & 1) + 0x47 * (b >> 1 & 1) + 0x97 * (b >> 2 & 1), 0x21 * (b >> 3 & 1) + 0x47 * (b >> 4 & 1) + 0x97 * (b >> 5 & 1), 0x51 * (b >> 6 & 1) + 0xae * (b >> 7 & 1)]);
const W = 288, H = 224, pic = new Uint8Array(W * H); // (the board's own way round, lying on its side; turned at the end)
const bit = (rom, n) => (rom[n >> 3] >> (7 - (n & 7))) & 1, XS = [64, 65, 66, 67, 128, 129, 130, 131, 192, 193, 194, 195, 0, 1, 2, 3];
for (let row = 0; row < 28; row++) for (let col = 0; col < 36; col++) {
  const r = row + 2, c = col - 2, o = c & 0x20 ? r + ((c & 0x1f) << 5) : c + (r << 5), code = m.ram[o], color = m.ram[0x400 + o] & 0x1f;
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const b = code * 128 + y * 8 + (x < 4 ? 64 + x : x - 4); pic[(row * 8 + y) * W + col * 8 + x] = look[color * 4 + (bit(chars, b) << 1 | bit(chars, b + 4))] & 15; }
}
for (let s = 7; s >= 0; s--) {
  const a = m.ram[0xff0 + s * 2], color = m.ram[0xff1 + s * 2] & 0x1f, sx = 272 - m.io[0x61 + s * 2], sy = m.io[0x60 + s * 2] - 31;
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const u = a & 1 ? 15 - x : x, v = a & 2 ? 15 - y : y, b = (a >> 2) * 512 + (v < 8 ? v : v + 24) * 8 + XS[u], p = look[color * 4 + (bit(sprites, b) << 1 | bit(sprites, b + 4))] & 15, X = sx + x, Y = sy + y; if (p && X >= 16 && X < W - 16 && Y >= 0 && Y < H) pic[Y * W + X] = p; }
}
const TOP = 16, TALL = W - TOP; // (without the two rows of scores: a game begun at board 256 has none to speak of; the owner)
const raw = Buffer.alloc(TALL * (H * 3 + 1)); for (let y = 0; y < TALL; y++) for (let x = 0; x < H; x++) raw.set(rgb[pic[(H - 1 - x) * W + y + TOP]], y * (H * 3 + 1) + 1 + x * 3);
const chunk = (t, d) => { const b = Buffer.concat([Buffer.from(t), d]), l = Buffer.alloc(4), c = Buffer.alloc(4); l.writeUInt32BE(d.length); c.writeUInt32BE(crc32(b)); return Buffer.concat([l, b, c]); }, head = Buffer.alloc(13); head.writeUInt32BE(H, 0); head.writeUInt32BE(TALL, 4); head.set([8, 2, 0, 0, 0], 8);
writeFileSync(out, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", head), chunk("IDAT", deflateSync(raw, { level: 9 })), chunk("IEND", Buffer.alloc(0))]));
console.log("level byte", m.ram[0xe13], "dots eaten", m.ram[0xe0e], out);
