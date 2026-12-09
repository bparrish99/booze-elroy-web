// the starship's name, as painted on it
export function SVG() { const c = document.createElement("canvas"); c.width = 512; c.height = 128; const x = c.getContext("2d"); x.fillStyle = "#1c2026"; x.textAlign = "center"; x.textBaseline = "middle"; x.font = "800 62px 'Arial Narrow',Arial,sans-serif"; x.fillText("PLUTO  1979", 256, 66); return c; }
