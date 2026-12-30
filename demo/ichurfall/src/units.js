// The game's rules run in the pixel units they were balanced in: x along the
// field, y down from the floor (negative is up), z into the field toward the
// viewer. Drawing is in metres. A god is 432 px, or 1.9 m, tall.
export const PX = 1.9 / 432;      // metres per pixel
export const FIELD_W = 1920;
export const FIELD_DEPTH = 220;
const Z = 2.6 / FIELD_DEPTH;      // the floor was drawn foreshortened, so depth is stretched

export const toMetres = (x, y, z) => [(x - FIELD_W / 2) * PX, -y * PX, (z - 110) * Z];
export const pixelX = (m) => m / PX + FIELD_W / 2;
export const pixelY = (m) => -m / PX;
