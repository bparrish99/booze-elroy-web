import { patch } from "./charon.js";
self.onmessage = ({ data: [id, f, l, i, j, S] }) => { const p = patch(f, l, i, j, S); self.postMessage([id, p], [p.pos.buffer, p.nor.buffer, p.col.buffer]); };
