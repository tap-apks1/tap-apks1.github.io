// Where the face is on each fighter's card (assets/cards), for the round portraits:
// the middle, across and down, and how wide a square to show, all as shares of the
// card's width. A new card needs a line here; without one the usual place is used.
const FACES = {
  amadioha: [0.450, 0.380, 0.40],
  anansi: [0.418, 0.425, 0.39],
  anubis: [0.580, 0.450, 0.45],
  apollo: [0.413, 0.380, 0.40],
  ares: [0.595, 0.430, 0.43],
  artemis: [0.405, 0.399, 0.40],
  athena: [0.453, 0.407, 0.42],
  atlas: [0.410, 0.431, 0.40],
  babaluaye: [0.439, 0.385, 0.40],
  chiyou: [0.439, 0.407, 0.42],
  crius: [0.458, 0.380, 0.43],
  erlang: [0.423, 0.417, 0.41],
  freya: [0.431, 0.385, 0.40],
  hades: [0.605, 0.410, 0.41],
  horus: [0.585, 0.440, 0.43],
  hyperion: [0.439, 0.399, 0.43],
  iapetus: [0.378, 0.417, 0.40],
  ikenga: [0.455, 0.385, 0.43],
  kronos: [0.439, 0.407, 0.43],
  loki: [0.402, 0.372, 0.40],
  medusa: [0.458, 0.407, 0.43],
  nezha: [0.450, 0.385, 0.40],
  oceanus: [0.429, 0.399, 0.43],
  ochosi: [0.458, 0.372, 0.40],
  odin: [0.431, 0.391, 0.42],
  ogun: [0.538, 0.407, 0.40],
  oshun: [0.450, 0.404, 0.40],
  oya: [0.548, 0.407, 0.35],
  poseidon: [0.445, 0.396, 0.43],
  sango: [0.426, 0.407, 0.40],
  sasabonsam: [0.439, 0.396, 0.41],
  sekhmet: [0.455, 0.412, 0.43],
  set: [0.434, 0.417, 0.47],
  surtr: [0.439, 0.396, 0.44],
  thor: [0.410, 0.433, 0.40],
  tyr: [0.445, 0.380, 0.40],
  wukong: [0.455, 0.433, 0.40],
  zeus: [0.447, 0.375, 0.41],
};
const USUAL = [0.44, 0.39, 0.42];

/** Style for an <img> of the card inside a round frame, so the face sits in the middle. */
export function faceStyle(id) {
  const [x, y, d] = FACES[id] ?? USUAL, pc = (v) => `${(v * 100).toFixed(2)}%`;
  return `width:${pc(1 / d)};left:${pc(0.5 - x / d)};top:${pc(0.5 - y / d)}`;
}
/** How far across a tall crop of the card should lean to keep the face in it. */
export const faceAcross = (id) => `${Math.round((FACES[id] ?? USUAL)[0] * 100)}%`;
