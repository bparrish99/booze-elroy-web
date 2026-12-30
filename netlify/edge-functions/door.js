import OPENING from "../lib/opening.mjs";
import { door } from "../lib/door.mjs";
export default (request) => door(request.url, OPENING);
export const config = { path: "/", onError: "bypass" }; // (if it ever breaks: the game's page, which finds the motel by itself)
