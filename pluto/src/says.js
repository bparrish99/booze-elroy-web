// the words of an on-screen instruction, each "key what it does" kept in one piece when a long line has to break (main.js, shore.js)
export const pieces = (html) => html.split(/\s*&emsp;\s*/).map((p) => `<span class="say">${p}</span>`).join(" ");
