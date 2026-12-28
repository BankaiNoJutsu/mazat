import { jawline } from "./jawline.js";
import { texture } from "./texture.js";
import { fades } from "./fade.js";
import { parted } from "./parted.js";
import { pixie } from "./pixie.js";
import { shags } from "./shags.js";
import { mullet } from "./mullet.js";
import { twin } from "./twin.js";
import { low } from "./low.js";
import { tails } from "./tails.js";
import { buns } from "./buns.js";
import { braids } from "./braids.js";
import { swept } from "./swept.js";
import { long } from "./long.js";
export const artists = { 37: long, 38: long, 39: long, 40: long };
Object.assign(artists, Object.fromEntries([27, 29, 31, 34].map((i) => [i, jawline])));

Object.assign(artists, Object.fromEntries([28, 33, 35, 36].map((i) => [i, swept])));

Object.assign(artists, Object.fromEntries([21, 30, 52, 53, 54].map((i) => [i, braids])));

Object.assign(artists, Object.fromEntries([55, 56, 58, 59].map((i) => [i, buns])));

Object.assign(artists, Object.fromEntries([32, 42, 47].map((i) => [i, tails])));

Object.assign(artists, Object.fromEntries([43, 44, 46].map((i) => [i, low])));

Object.assign(artists, Object.fromEntries([45, 48, 49, 50, 51].map((i) => [i, twin])));

Object.assign(artists, Object.fromEntries([23, 24, 25, 26].map((i) => [i, mullet])));

Object.assign(artists, Object.fromEntries([18, 19, 20, 22].map((i) => [i, shags])));

Object.assign(artists, Object.fromEntries([11, 12, 13, 14, 15].map((i) => [i, pixie])));

Object.assign(artists, Object.fromEntries([2, 3, 8, 16].map((i) => [i, parted])));

Object.assign(artists, Object.fromEntries([1, 7, 9].map((i) => [i, fades])));

Object.assign(artists, Object.fromEntries([0, 6, 10, 17].map((i) => [i, texture])));
