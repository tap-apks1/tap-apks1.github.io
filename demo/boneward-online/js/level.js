'use strict';
// =====================================================================
//  Seeded floor generator. A floor is a 5x5 grid of 22x22m cells.
//  Each used cell is one room (20x20m interior, 2m walls between rooms, 4m doorways).
//  Special-room furniture was laid out on a 16m cell; SP_OFF re-centres it.
// =====================================================================
const T_FLOOR = 0, T_WALL = 1, T_DOOR = 2, T_PILLAR = 3, T_CRATE = 4;
const SP_OFF = (CFG.cell - 16) / 2;

// opts: { lift: bool, boss: bool } — whether this floor has a lift / a boss exit
function genFloor(seedStr, floor, opts) {
  opts = opts || { lift: floor < CFG.floors, boss: floor % 5 === 0 };
  const rng = makeRng(hashStr(seedStr + '#F' + floor));
  const N = CFG.gridN, C = CFG.cell, W = N * C, H = C / 2;
  const specials = ['armory', 'bench', 'merchant']; if (floor >= 2) specials.push('shrine');
  const nRooms = 2 + CFG.combatRooms + specials.length;
  const occ = new Int16Array(N * N).fill(-1);
  const rooms = [];
  const add = (gx, gy, parent) => {
    const r = { id: rooms.length, gx, gy, links: [], doors: [], type: 'combat', state: 'idle', visited: false, stations: [], queue: [], spawned: 0, waveCap: 0, wave: 1, spawnT: 0, total: 0 };
    r.x0 = gx * C + 1; r.z0 = gy * C + 1; r.x1 = gx * C + C - 1; r.z1 = gy * C + C - 1; r.cx = gx * C + C / 2; r.cz = gy * C + C / 2;
    rooms.push(r); occ[gy * N + gx] = r.id;
    if (parent) { r.links.push(parent.id); parent.links.push(r.id); }
    return r;
  };
  add(rng.int(N), rng.int(N), null);
  const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  let guard = 0;
  while (rooms.length < nRooms && guard++ < 5000) {
    // bias toward recently added rooms so the floor snakes outward
    const r = rooms[rooms.length - 1 - Math.min(rooms.length - 1, Math.floor(Math.pow(rng(), 2) * rooms.length))];
    const d = rng.pick(DIRS), gx = r.gx + d[0], gy = r.gy + d[1];
    if (gx < 0 || gy < 0 || gx >= N || gy >= N || occ[gy * N + gx] >= 0) continue;
    add(gx, gy, r);
  }
  // a few loops
  for (const r of rooms) for (const d of [[1, 0], [0, 1]]) {
    const gx = r.gx + d[0], gy = r.gy + d[1]; if (gx >= N || gy >= N) continue;
    const o = occ[gy * N + gx]; if (o < 0 || r.links.includes(o)) continue;
    if (rng() < 0.18) { r.links.push(o); rooms[o].links.push(r.id); }
  }
  // distances from start
  const dist = new Array(rooms.length).fill(-1); dist[0] = 0; const q = [0];
  while (q.length) { const a = q.shift(); for (const b of rooms[a].links) if (dist[b] < 0) { dist[b] = dist[a] + 1; q.push(b); } }
  let exitId = 0; rooms.forEach((r, i) => { if (dist[i] > dist[exitId]) exitId = i; });
  rooms[0].type = 'start'; rooms[0].state = 'cleared';
  rooms[exitId].type = 'exit';
  const pool = rng.shuffle(rooms.filter(r => r.type === 'combat').map(r => r.id));
  specials.forEach((s, i) => { const r = rooms[pool[i]]; r.type = s; r.state = 'cleared'; });
  rooms.forEach(r => r.dist = dist[r.id]);

  // ---------------- tiles ----------------
  const tiles = new Uint8Array(W * W).fill(T_WALL), doorAt = new Int16Array(W * W).fill(-1);
  for (const r of rooms) for (let z = r.z0; z < r.z1; z++) for (let x = r.x0; x < r.x1; x++) tiles[z * W + x] = T_FLOOR;
  const doors = [];
  for (const r of rooms) for (const o of r.links) {
    if (o < r.id) continue; const b = rooms[o];
    const horiz = b.gy === r.gy; const a = horiz ? (r.gx < b.gx ? r : b) : (r.gy < b.gy ? r : b), c = a === r ? b : r;
    const door = { id: doors.length, a: a.id, b: c.id, horiz, closed: 0, target: 0, tiles: [] };
    if (horiz) { door.bx = a.gx * C + C; door.bz = a.gy * C + H; for (let z = a.gy * C + H - 2; z < a.gy * C + H + 2; z++) for (const x of [a.gx * C + C - 1, a.gx * C + C]) door.tiles.push(z * W + x); }
    else { door.bx = a.gx * C + H; door.bz = a.gy * C + C; for (let x = a.gx * C + H - 2; x < a.gx * C + H + 2; x++) for (const z of [a.gy * C + C - 1, a.gy * C + C]) door.tiles.push(z * W + x); }
    door.tiles.forEach(t => { tiles[t] = T_DOOR; doorAt[t] = door.id; });
    doors.push(door); r.doors.push(door.id); b.doors.push(door.id);
  }
  // ---------------- room contents ----------------
  const setT = (x, z, t) => { tiles[z * W + x] = t; };
  for (const r of rooms) {
    const rx = (l) => r.gx * C + l, rz = (l) => r.gy * C + l;           // raw local coords
    const lx = (l) => r.gx * C + l + SP_OFF, lz = (l) => r.gy * C + l + SP_OFF; // 16m-layout coords, centred
    if (r.type === 'combat' || r.type === 'exit') {
      // obstacles: an outer and an inner ring, one optional per quadrant each,
      // all outside the central 6m cross so every door reaches the centre
      const quads = [[3, 3], [C - 6, 3], [3, C - 6], [C - 6, C - 6], [6, 6], [C - 9, 6], [6, C - 9], [C - 9, C - 9]];
      for (let qi = 0; qi < quads.length; qi++) {
        const qd = quads[qi];
        if (r.type === 'exit' && opts.boss) break;
        if (rng() < (qi < 4 ? 0.3 : 0.5)) continue;
        const kind = rng() < 0.55 ? T_PILLAR : T_CRATE;
        const ox = qd[0] + rng.int(2), oz = qd[1] + rng.int(2);
        const w = kind === T_PILLAR ? 2 : 1 + rng.int(2), h = kind === T_PILLAR ? 2 : 1 + rng.int(2);
        for (let z = 0; z < h; z++) for (let x = 0; x < w; x++) setT(rx(ox + x), rz(oz + z), kind);
      }
    } else if (r.type === 'armory') {
      const ids = rng.shuffle(ARMORY_IDS.slice()).slice(0, CFG.armoryShown);
      [[3, 3], [12, 3], [3, 12], [12, 12]].forEach((p, i) => { setT(lx(p[0]), lz(p[1]), T_CRATE); r.stations.push({ kind: 'ped', wid: ids[i], x: lx(p[0]) + 0.5, z: lz(p[1]) + 0.5 }); });
    } else if (r.type === 'bench') {
      for (const p of [[7, 7], [8, 7]]) setT(lx(p[0]), lz(p[1]), T_CRATE);
      r.stations.push({ kind: 'bench', x: lx(8), z: lz(7.5) });
    } else if (r.type === 'merchant') {
      for (const p of [[6, 7], [7, 7], [8, 7], [9, 7]]) setT(lx(p[0]), lz(p[1]), T_CRATE);
      const stock = rng.shuffle(RARE_IDS.slice()).slice(0, CFG.merchant.rareShown);
      r.stations.push({ kind: 'merchant', x: lx(8), z: lz(7.5), stock: stock.map(id => ({ id, sold: false })), medkit: CFG.merchant.medkitStock, ammo: CFG.merchant.ammoStock, perk: CFG.merchant.perkStock });
    } else if (r.type === 'shrine') {
      for (const p of [[7, 7], [8, 7], [7, 8], [8, 8]]) setT(lx(p[0]), lz(p[1]), T_CRATE);
      r.stations.push({ kind: 'shrine', x: lx(8), z: lz(8) });
    } else if (r.type === 'exit') { /* handled above */ }
    if (r.type === 'exit' && opts.lift) r.stations.push({ kind: 'lift', x: r.cx, z: r.cz });
  }
  // ---------------- v1.3 room variants (seeded: same seed = same rules) ----------------
  const V = CFG.variant, vch = floor >= 2 ? V.chance : V.chance1;
  const vAllowed = floor >= 2 ? VARIANTS : ['blackout', 'hazards', 'hunt'];
  const doorNear = (r, x, z, d) => r.doors.some(id => Math.hypot(x - doors[id].bx, z - doors[id].bz) < d);
  // free floor spots inside a room: not blocked, away from doors and the centre lamp area
  const freeSpot = (r, margin, doorD, used, gap) => {
    for (let i = 0; i < 60; i++) {
      const x = r.x0 + margin + rng() * (r.x1 - r.x0 - margin * 2), z = r.z0 + margin + rng() * (r.z1 - r.z0 - margin * 2);
      const tx = Math.floor(x), tz = Math.floor(z);
      let ok = tiles[tz * W + tx] === T_FLOOR;
      for (let oz = -1; oz <= 1 && ok; oz++) for (let ox = -1; ox <= 1; ox++) if (tiles[(tz + oz) * W + tx + ox] !== T_FLOOR) { ok = false; break; }
      if (!ok || doorNear(r, x, z, doorD) || Math.hypot(x - r.cx, z - r.cz) < 2.5) continue;
      if (used.some(u => Math.hypot(u[0] - x, u[1] - z) < gap)) continue;
      return [tx + 0.5, tz + 0.5];
    }
    return null;
  };
  for (const r of rooms) {
    if (r.type !== 'combat' || rng() >= vch) continue;
    const v = r.variant = rng.pick(vAllowed);
    if (v === 'defend') {
      for (let z = -1; z <= 0; z++) for (let x = -1; x <= 0; x++) setT(r.cx + x, r.cz + z, T_CRATE);
      r.gen = { x: r.cx, z: r.cz, hp: 1, maxHp: 1 };
    } else if (v === 'toxic') {
      r.gas = []; const used = [];
      for (let i = 0; i < V.toxic.n; i++) { const p = freeSpot(r, 2.5, 3.5, used, 4); if (!p) continue; used.push(p); r.gas.push({ x: p[0], z: p[1], r: V.toxic.rMin + rng() * (V.toxic.rMax - V.toxic.rMin), a: rng() * 6 }); }
    } else if (v === 'hazards') {
      r.barrels = []; r.traps = []; const used = [];
      for (let i = 0; i < V.hazards.traps; i++) { const p = freeSpot(r, 4, 4, used, 7); if (!p) continue; used.push(p); r.traps.push({ x: p[0], z: p[1], on: 0, cd: 0 }); }
      for (let i = 0; i < V.hazards.barrels; i++) { const p = freeSpot(r, 2, 3.5, used, 3); if (!p) continue; used.push(p); r.barrels.push({ x: p[0], z: p[1], alive: true, fuse: -1 }); }
    }
  }
  const lvl = { seed: seedStr, floor, W, tiles, doorAt, doors, rooms, theme: THEMES[(floor - 1) % THEMES.length], exitId, rng, hasLift: !!opts.lift, bossFloor: !!opts.boss };
  return lvl;
}

// ---------------------------------------------------------------------
function tileAt(L, x, z) { if (x < 0 || z < 0 || x >= L.W || z >= L.W) return T_WALL; return L.tiles[z * L.W + x]; }
function blocks(L, x, z) {
  const t = tileAt(L, x, z);
  if (t === T_FLOOR) return false;
  if (t === T_DOOR) return L.doors[L.doorAt[z * L.W + x]].closed > 0.5;
  return true;
}
function tileHeight(L, x, z) {
  const t = tileAt(L, x, z);
  if (t === T_CRATE) return 1.2; if (t === T_DOOR) return 3; return CFG.wallH;
}
function roomAt(L, x, z) {
  const gx = Math.floor(x / CFG.cell), gy = Math.floor(z / CFG.cell);
  for (const r of L.rooms) if (r.gx === gx && r.gy === gy) return r; return null;
}

// ---------------------------------------------------------------------
//  Static mesh for a floor + list of lamp lights
// ---------------------------------------------------------------------
// The mesh is split into one static batch per room (cell) so only the rooms the
// player can actually see are drawn. Surfaces are tessellated (1m floor quads,
// 2m ceiling quads, walls in 1x2m panels) so per-vertex lighting looks right.
function buildLevelMesh(L, gl) {
  const N = CFG.gridN, C = CFG.cell, H = CFG.wallH;
  const chunks = [], cellChunk = new Array(N * N).fill(null);
  const misc = new Batch(gl, 1024); misc.static = true;
  for (const r of L.rooms) { const b = new Batch(gl, 24000); b.static = true; chunks[r.id] = b; cellChunk[r.gy * N + r.gx] = b; }
  const at = (x, z) => { const gx = Math.floor(x / C), gy = Math.floor(z / C); return (gx >= 0 && gy >= 0 && gx < N && gy < N && cellChunk[gy * N + gx]) || misc; };
  const th = L.theme, W = L.W, rng = makeRng(hashStr(L.seed + 'mesh' + L.floor));
  const lights = [];
  const isOpen = (x, z) => { const t = tileAt(L, x, z); return t === T_FLOOR || t === T_DOOR; };
  const shade = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
  const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  // vertical faces of a solid tile that face open space, in 1 x 2m panels
  const wallFaces = (B, x, z, col, tile, onlyOpen) => {
    for (const s of SIDES) {
      const nt = tileAt(L, x + s[0], z + s[1]);
      if (onlyOpen ? !isOpen(x + s[0], z + s[1]) : (nt === T_WALL || nt === T_PILLAR)) continue;
      const fx = x + 0.5 + s[0] * 0.5, fz = z + 0.5 + s[1] * 0.5, n = [s[0], 0, s[1]];
      const U = s[0] ? [0, 0, 0.5] : [0.5, 0, 0];
      for (let y = 0; y < H; y += 2) B.face(fx, y + 1, fz, U, [0, 1, 0], n, col, 0, tile, 2);
      if (th.stripe && onlyOpen) B.face(fx + s[0] * 0.012, 0.175, fz + s[1] * 0.012, U, [0, 0.175, 0], n, [0.9, 0.8, 0.5], 0, TX.hazard, 1);
    }
  };
  // walls & pillars
  for (let z = 0; z < W; z++) for (let x = 0; x < W; x++) {
    const t = L.tiles[z * W + x];
    const B = at(x + 0.5, z + 0.5);
    if (t === T_WALL) {
      let vis = false; for (const s of SIDES) if (isOpen(x + s[0], z + s[1])) { vis = true; break; }
      if (!vis) continue;
      const k = 0.92 + rng() * 0.12;
      wallFaces(B, x, z, shade(th.wallC, k), th.wall, true);
    } else if (t === T_PILLAR) {
      wallFaces(B, x, z, shade(th.wallC, 0.85), th.pillar, false);
    } else if (t === T_CRATE) {
      // crates in combat rooms; special rooms draw their own furniture over these tiles
      const r = roomAt(L, x + 0.5, z + 0.5);
      if (r && (r.type === 'combat' || r.type === 'exit') && !(r.gen && Math.abs(x + 0.5 - r.gen.x) < 1.1 && Math.abs(z + 0.5 - r.gen.z) < 1.1)) {
        const k = 0.8 + rng() * 0.3;
        B.aabb(x + 0.03, 0, z + 0.03, x + 0.97, 1.2, z + 0.97, [k, k, k], 0, TX.crate, 1);
      }
    } else if (t === T_DOOR) {
      B.gridY(x, z, x + 1, z + 1, 0, true, th.floorC, 0, th.floor, 2, 1);
      B.aabb(x, CFG.doorH, z, x + 1, CFG.wallH, z + 1, shade(th.wallC, 0.8), 0, th.wall, 2);
    }
  }
  // floors, ceilings, lamps, decor
  for (const r of L.rooms) {
    const B = chunks[r.id];
    B.gridY(r.x0, r.z0, r.x1, r.z1, 0, true, th.floorC, 0, th.floor, 2, 1);
    B.gridY(r.x0, r.z0, r.x1, r.z1, CFG.wallH, false, th.ceilC, 0, th.ceil, 3, 2);
    // ceiling beams
    for (let i = 0; i < 4; i++) { const z = r.z0 + 4 + i * 4; B.aabbT(r.x0, CFG.wallH - 0.3, z - 0.15, r.x1, CFG.wallH, z + 0.15, shade(th.wallC, 0.5), 0, TX.metal, 1, 2); }
    let lc = th.lamp;
    const tc = { armory: [0.4, 0.9, 1.1], bench: [1.2, 0.6, 0.2], merchant: [0.8, 0.45, 1.2], shrine: [0.85, 0.7, 0.4], exit: [1.1, 0.3, 0.25] }[r.type];
    if (tc) lc = tc;
    // Blackout rooms: lamp fixtures are drawn each frame (dead until the room is cleared) and their lights are flagged
    const bo = r.variant === 'blackout' ? r.id : null; if (bo != null) r.lampBoxes = [];
    const lamp = (x0, y0, z0, x1, y1, z1, col, em) => { if (bo != null) r.lampBoxes.push([x0, y0, z0, x1, y1, z1, col, em]); else B.aabb(x0, y0, z0, x1, y1, z1, col, em, TX.glow, 0); };
    lamp(r.cx - 0.6, CFG.wallH - 0.45, r.cz - 0.25, r.cx + 0.6, CFG.wallH - 0.3, r.cz + 0.25, lc, 0.9);
    lights.push({ x: r.cx, y: 3.2, z: r.cz, r: lc[0] * 1.3, g: lc[1] * 1.3, b: lc[2] * 1.3, rad: 19, room: r.id, bo });
    // corner wall lamps (dim) to keep corners readable — two opposite corners
    if (r.type === 'combat' || r.type === 'exit' || r.type === 'start') {
      const pairs = [[[r.x0 + 0.5, r.z0 + 0.5], [r.x1 - 0.5, r.z1 - 0.5]], [[r.x1 - 0.5, r.z0 + 0.5], [r.x0 + 0.5, r.z1 - 0.5]]][rng.int(2)];
      for (const c of pairs) {
        lamp(c[0] - 0.15, 2.4, c[1] - 0.15, c[0] + 0.15, 2.7, c[1] + 0.15, [1, 0.7, 0.4], 1);
        lights.push({ x: c[0], y: 2.5, z: c[1], r: 0.7, g: 0.45, b: 0.25, rad: 9, room: r.id, bo });
      }
    }
    // pipes along a wall
    if (rng() < 0.7) {
      const side = rng.int(4), y = 3.3 + rng() * 0.3, pc = shade([0.5, 0.45, 0.4], 0.8 + rng() * 0.3);
      if (side === 0) B.aabbT(r.x0, y, r.z0 + 0.1, r.x1, y + 0.22, r.z0 + 0.32, pc, 0, TX.metal, 1, 2);
      if (side === 1) B.aabbT(r.x0, y, r.z1 - 0.32, r.x1, y + 0.22, r.z1 - 0.1, pc, 0, TX.metal, 1, 2);
      if (side === 2) B.aabbT(r.x0 + 0.1, y, r.z0, r.x0 + 0.32, y + 0.22, r.z1, pc, 0, TX.metal, 1, 2);
      if (side === 3) B.aabbT(r.x1 - 0.32, y, r.z0, r.x1 - 0.1, y + 0.22, r.z1, pc, 0, TX.metal, 1, 2);
    }
    // debris + stains
    const nd = r.type === 'combat' || r.type === 'exit' ? 10 : 3;
    for (let i = 0; i < nd; i++) {
      const x = r.x0 + 0.5 + rng() * (r.x1 - r.x0 - 1), z = r.z0 + 0.5 + rng() * (r.z1 - r.z0 - 1); if (blocks(L, Math.floor(x), Math.floor(z))) continue;
      if (rng() < 0.5) { const s = 0.35 + rng() * 0.6; B.aabb(x - s, 0.001, z - s * 0.7, x + s, 0.012, z + s * 0.7, [0.24, 0.04, 0.03], 0, TX.blood, 2); }
      else { const s = 0.08 + rng() * 0.15; B.ybox(x, s, z, s * 1.5, s, s, rng() * 6, shade(th.wallC, 0.6), 0, th.wall); }
    }
    // special room furniture
    const lx = (l) => r.gx * CFG.cell + l + SP_OFF, lz = (l) => r.gy * CFG.cell + l + SP_OFF;
    // v1.4: wall decor must never cover a doorway (it looked like a wall you could walk through).
    // Pick the wall with no door for it; if every wall has one, the decor skips the doorway span.
    const wallDoors = (side) => r.doors.map(id => L.doors[id]).filter(d =>
      side === 0 ? !d.horiz && Math.abs(d.bz - r.gy * C) < 0.5 : side === 1 ? !d.horiz && Math.abs(d.bz - (r.gy + 1) * C) < 0.5 :
      side === 2 ? d.horiz && Math.abs(d.bx - r.gx * C) < 0.5 : d.horiz && Math.abs(d.bx - (r.gx + 1) * C) < 0.5).map(d => d.horiz ? d.bz : d.bx);
    const freeWall = () => { for (const s of [0, 1, 2, 3]) if (!wallDoors(s).length) return s; return 0; };
    const clearOfDoors = (side, a0, a1) => wallDoors(side).every(c => a1 < c - 2.4 || a0 > c + 2.4);
    // box against wall `side` (0 north z0, 1 south z1, 2 west x0, 3 east x1): a0..a1 along the wall, depth d0..d1 out from it
    const wallBox = (side, a0, a1, y0, y1, d0, d1, col, em, tile, tsc) => {
      if (side === 0) B.aabb(a0, y0, r.z0 + d0, a1, y1, r.z0 + d1, col, em, tile, tsc);
      else if (side === 1) B.aabb(a0, y0, r.z1 - d1, a1, y1, r.z1 - d0, col, em, tile, tsc);
      else if (side === 2) B.aabb(r.x0 + d0, y0, a0, r.x0 + d1, y1, a1, col, em, tile, tsc);
      else B.aabb(r.x1 - d1, y0, a0, r.x1 - d0, y1, a1, col, em, tile, tsc);
    };
    const along0 = (side) => side < 2 ? r.x0 : r.z0, along1 = (side) => side < 2 ? r.x1 : r.z1;
    if (r.type === 'armory') {
      for (const s of r.stations) {
        B.aabb(s.x - 0.42, 0, s.z - 0.42, s.x + 0.42, 1.0, s.z + 0.42, [0.45, 0.48, 0.5], 0, TX.metal, 1);
        B.aabb(s.x - 0.46, 1.0, s.z - 0.46, s.x + 0.46, 1.08, s.z + 0.46, [0.3, 0.8, 0.95], 0.7, TX.glow, 0);
      }
      // weapon racks on a wall without a door
      const ws = freeWall(), w0 = along0(ws), w1 = along1(ws);
      for (let i = 0; i < 9; i++) {
        const a = w0 + 3 + i * 1.6; if (!clearOfDoors(ws, a, a + 0.9)) continue;
        wallBox(ws, a, a + 0.9, 1.2, 2.6, 0, 0.12, [0.55, 0.58, 0.62], 0, TX.metal, 1);
        wallBox(ws, a + 0.35, a + 0.55, 1.35, 2.45, 0.12, 0.22, [0.2, 0.2, 0.22], 0, TX.gunmetal, 1);
      }
      if (clearOfDoors(ws, w0 + 4, w1 - 4)) wallBox(ws, w0 + 4, w1 - 4, 2.9, 3.1, 0, 0.05, [0.3, 0.9, 1.0], 1, TX.glow, 0);
    } else if (r.type === 'bench') {
      B.aabb(lx(7) + 0.02, 0.85, lz(7) + 0.05, lx(9) - 0.02, 1.0, lz(8) - 0.05, [0.55, 0.4, 0.25], 0, TX.wood, 1);
      for (const p of [[7.1, 7.1], [8.8, 7.1], [7.1, 7.85], [8.8, 7.85]]) B.aabb(lx(p[0]), 0, lz(p[1]), lx(p[0]) + 0.1, 0.85, lz(p[1]) + 0.1, [0.3, 0.3, 0.3], 0, TX.metal, 1);
      B.aabb(lx(7.3), 1.0, lz(7.3), lx(7.8), 1.3, lz(7.7), [0.35, 0.35, 0.38], 0, TX.gunmetal, 1); // vice
      B.aabb(lx(8.2), 1.0, lz(7.2), lx(8.8), 1.25, lz(7.6), [0.25, 0.25, 0.27], 0, TX.gunmetal, 1); // anvil
      B.aabb(lx(8.1), 1.25, lz(7.25), lx(8.95), 1.35, lz(7.55), [0.3, 0.3, 0.32], 0, TX.gunmetal, 1);
      { const ws = freeWall(), m = ws < 2 ? r.cx : r.cz; if (clearOfDoors(ws, m - 4, m - 2)) wallBox(ws, m - 4, m - 2, 1.4, 2.8, 0, 0.1, [0.4, 0.3, 0.2], 0, TX.wood, 1); } // tool board
    } else if (r.type === 'merchant') {
      B.aabb(lx(6) + 0.02, 0, lz(7) + 0.05, lx(10) - 0.02, 1.05, lz(8) - 0.05, [0.45, 0.3, 0.22], 0, TX.wood, 1);
      B.aabb(lx(6) - 0.05, 1.05, lz(7), lx(10) + 0.05, 1.12, lz(8), [0.3, 0.2, 0.15], 0, TX.wood, 1);
      for (const cx of [6.3, 9.7]) { B.aabb(lx(cx) - 0.05, 1.12, lz(7.5) - 0.05, lx(cx) + 0.05, 1.35, lz(7.5) + 0.05, [1, 0.85, 0.6], 0.6, TX.white, 0); B.aabb(lx(cx) - 0.02, 1.35, lz(7.5) - 0.02, lx(cx) + 0.02, 1.42, lz(7.5) + 0.02, [1, 0.7, 0.2], 1, TX.glow, 0); }
      // curtains: on a wall without a door; otherwise split around each doorway
      { const ws = freeWall(), cuts = wallDoors(ws).sort((a, b) => a - b); let a = along0(ws) + 3; const end = along1(ws) - 3;
        for (const c of cuts) { if (c - 2.4 > a) wallBox(ws, a, c - 2.4, 0, 3.6, 0, 0.15, [0.35, 0.12, 0.4], 0, TX.cloth, 1); a = Math.max(a, c + 2.4); }
        if (end > a) wallBox(ws, a, end, 0, 3.6, 0, 0.15, [0.35, 0.12, 0.4], 0, TX.cloth, 1); }
    } else if (r.type === 'shrine') {
      B.aabb(lx(6.5), 0, lz(6.5), lx(9.5), 0.25, lz(9.5), [0.5, 0.45, 0.4], 0, TX.stone, 1);
      B.aabb(lx(7), 0.25, lz(7), lx(9), 0.9, lz(9), [0.55, 0.5, 0.45], 0, TX.stone, 1);
      B.aabb(lx(7.05), 0.9, lz(7.05), lx(8.95), 1.0, lz(8.95), [0.5, 0.46, 0.42], 0, TX.bone, 1);
      for (const e of [[7.0, 7.0, 9.0, 7.12], [7.0, 8.88, 9.0, 9.0], [7.0, 7.0, 7.12, 9.0], [8.88, 7.0, 9.0, 9.0]]) B.aabb(lx(e[0]), 0.9, lz(e[1]), lx(e[2]), 1.04, lz(e[3]), [0.7, 0.55, 0.25], 0.15, TX.gold, 1);
      for (const p of [[3, 3], [12, 3], [3, 12], [12, 12]]) {
        B.aabb(lx(p[0]), 0, lz(p[1]), lx(p[0]) + 1, 3.0, lz(p[1]) + 1, [0.75, 0.7, 0.6], 0, TX.bone, 1);
        B.aabb(lx(p[0]) + 0.3, 3.0, lz(p[1]) + 0.3, lx(p[0]) + 0.7, 3.4, lz(p[1]) + 0.7, [1, 0.8, 0.3], 1, TX.glow, 0);
      }
      lights.push({ x: lx(8), y: 2.8, z: lz(8), r: 0.7, g: 0.5, b: 0.2, rad: 8, room: r.id });
    } else if (r.type === 'exit' && L.hasLift) {
      B.aabb(r.cx - 2, 0.0, r.cz - 2, r.cx + 2, 0.06, r.cz + 2, [0.8, 0.8, 0.8], 0, TX.hazard, 1);
      B.aabb(r.cx - 1.8, 0.06, r.cz - 1.8, r.cx + 1.8, 0.08, r.cz + 1.8, [0.6, 0.6, 0.6], 0, TX.grate, 1);
      for (const p of [[-2, -2], [1.8, -2], [-2, 1.8], [1.8, 1.8]]) B.aabb(r.cx + p[0], 0, r.cz + p[1], r.cx + p[0] + 0.2, CFG.wallH, r.cz + p[1] + 0.2, [0.7, 0.6, 0.2], 0, TX.hazard, 1);
    } else if (r.type === 'start') {
      for (let i = 0; i < 3; i++) { const x = r.x0 + 1 + i * 0.9; B.aabb(x, 0, r.z1 - 1.2, x + 0.8, 0.5, r.z1 - 0.4, [0.55, 0.5, 0.35], 0, TX.cloth, 1); }
    }
  }
  // door frames
  for (const d of L.doors) {
    const fc = shade(th.wallC, 0.55), B = chunks[d.a];
    if (d.horiz) { for (const z of [d.bz - 2.15, d.bz + 2.0]) B.aabbT(d.bx - 1.05, 0, z, d.bx + 1.05, CFG.doorH, z + 0.15, fc, 0, TX.metal, 1, 1.5); }
    else { for (const x of [d.bx - 2.15, d.bx + 2.0]) B.aabbT(x, 0, d.bz - 1.05, x + 0.15, CFG.doorH, d.bz + 1.05, fc, 0, TX.metal, 1, 1.5); }
  }
  return { mesh: { chunks, misc }, lights };
}
function freeLevelMesh(M, gl) { if (!M) return; for (const b of M.chunks) if (b) gl.deleteBuffer(b.buf); gl.deleteBuffer(M.misc.buf); }
// Rooms the camera can plausibly see from (x,z): the current room, every linked room,
// rooms straight through a second door in the same direction, and — when standing
// near a doorway — every room linked to the room beyond it. null = draw everything.
function visibleRooms(L, x, z) {
  const r = roomAt(L, x, z); if (!r) return null;
  const vis = new Set([r.id]);
  for (const bId of r.links) {
    vis.add(bId); const b = L.rooms[bId], dx = b.gx - r.gx, dy = b.gy - r.gy;
    for (const cId of b.links) { const c = L.rooms[cId]; if (c.gx - b.gx === dx && c.gy - b.gy === dy) vis.add(cId); }
  }
  for (const di of r.doors) {
    const d = L.doors[di]; if (Math.abs(d.bx - x) > 4 || Math.abs(d.bz - z) > 4) continue;
    const o = L.rooms[d.a === r.id ? d.b : d.a]; for (const cId of o.links) vis.add(cId);
  }
  return vis;
}
function drawLevel(M, vis) {
  R.draw(M.misc, true);
  for (let i = 0; i < M.chunks.length; i++) if (M.chunks[i] && (!vis || vis.has(i))) R.draw(M.chunks[i], true);
}
