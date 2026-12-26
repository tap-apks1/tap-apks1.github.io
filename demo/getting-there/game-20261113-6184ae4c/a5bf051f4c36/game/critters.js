// Painted animals brought to life: each is one painted sprite bent at a few soft joints (see Warp in vfx.js).
// Pivots are in sprite space: u from the left, v from the bottom. All sprites face right as painted.
const sin = Math.sin, cos = Math.cos, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t;

export const RIGS = {
  stagGraze: { neck: { p: [0.61, 0.72], d: [1, 0.3], f0: 0, fw: 0.14 }, hind: { p: [0.115, 0.55], d: [0, -1], f0: 0.02, fw: 0.12, lat: 0.2 }, front: { p: [0.5, 0.52], d: [0, -1], f0: 0.02, fw: 0.1, lat: 0.15 }, tail: { p: [0.045, 0.8], d: [-0.3, -1], f0: 0, fw: 0.05, lat: 0.08 } },
  doeGraze: { neck: { p: [0.66, 0.7], d: [1, 0.3], f0: 0, fw: 0.12 }, hind: { p: [0.17, 0.55], d: [0, -1], f0: 0.02, fw: 0.12, lat: 0.2 }, front: { p: [0.58, 0.52], d: [0, -1], f0: 0.02, fw: 0.1, lat: 0.16 }, tail: { p: [0.04, 0.88], d: [-0.2, -1], f0: 0, fw: 0.05, lat: 0.07 } },
  doeAlert: { neck: { p: [0.6, 0.64], d: [0.5, 1], f0: 0, fw: 0.1 }, head: { p: [0.74, 0.84], d: [1, 0.1], f0: 0, fw: 0.06, parent: 'neck' }, ears: { p: [0.74, 0.925], d: [0, 1], f0: 0, fw: 0.03, parent: 'neck' },
    hind: { p: [0.15, 0.48], d: [0, -1], f0: 0.02, fw: 0.1, lat: 0.16 }, front: { p: [0.58, 0.45], d: [0, -1], f0: 0.02, fw: 0.1, lat: 0.1 }, tail: { p: [0.03, 0.62], d: [-0.3, -1], f0: 0, fw: 0.04, lat: 0.06 } },
  stagAlert: { neck: { p: [0.62, 0.6], d: [0.45, 1], f0: 0, fw: 0.1 }, head: { p: [0.8, 0.74], d: [1, 0.1], f0: 0, fw: 0.06, parent: 'neck' }, ears: { p: [0.7, 0.77], d: [-0.3, 1], f0: 0, fw: 0.03, parent: 'neck' },
    hind: { p: [0.15, 0.45], d: [0, -1], f0: 0.02, fw: 0.1, lat: 0.16 }, front: { p: [0.6, 0.4], d: [0, -1], f0: 0.02, fw: 0.1, lat: 0.1 }, tail: { p: [0.05, 0.62], d: [-0.3, -1], f0: 0, fw: 0.04, lat: 0.06 } },
  sheepGraze: { neck: { p: [0.77, 0.3], d: [1, 0], f0: 0, fw: 0.08, lat: 0.22 }, hind: { p: [0.14, 0.3], d: [0, -1], f0: 0.02, fw: 0.08, lat: 0.1 }, front: { p: [0.59, 0.3], d: [0, -1], f0: 0.02, fw: 0.08, lat: 0.13 } },
  sheepStand: { neck: { p: [0.7, 0.74], d: [1, 0.2], f0: 0, fw: 0.08, lat: 0.3 }, hind: { p: [0.09, 0.3], d: [0, -1], f0: 0.02, fw: 0.08, lat: 0.08 }, front: { p: [0.645, 0.3], d: [0, -1], f0: 0.02, fw: 0.08, lat: 0.1 } },
  heron: { neck: { p: [0.62, 0.6], d: [0, 1], f0: 0, fw: 0.1 }, head: { p: [0.66, 0.9], d: [1, 0], f0: 0, fw: 0.05, parent: 'neck' }, legs: { p: [0.42, 0.3], d: [0, -1], f0: 0, fw: 0.08, lat: 0.12 } },
  coyote: { neck: { p: [0.62, 0.66], d: [0.4, 1], f0: 0, fw: 0.12 }, tail: { p: [0.45, 0.08], d: [-1, 0], f0: 0, fw: 0.1, lat: 0.1 } },
  // the small ones (art/common): sitting poses with a head, ears and tail to twitch; leaping poses stay rigid
  none: {},
  rabSit: { neck: { p: [0.62, 0.5], d: [0.5, 1], f0: 0, fw: 0.1 }, ears: { p: [0.68, 0.74], d: [-0.1, 1], f0: 0, fw: 0.05, parent: 'neck' }, tail: { p: [0.1, 0.13], d: [-1, 0.3], f0: 0, fw: 0.04, lat: 0.12 } },
  rabCrouch: { neck: { p: [0.7, 0.5], d: [1, 0.35], f0: 0, fw: 0.1 }, ears: { p: [0.66, 0.72], d: [-0.8, 0.6], f0: 0, fw: 0.05, lat: 0.2, parent: 'neck' }, tail: { p: [0.08, 0.25], d: [-1, 0.1], f0: 0, fw: 0.04, lat: 0.12 } },
  hareSit: { neck: { p: [0.64, 0.5], d: [0.5, 1], f0: 0, fw: 0.1 }, ears: { p: [0.72, 0.72], d: [0, 1], f0: 0, fw: 0.05, parent: 'neck' }, tail: { p: [0.1, 0.1], d: [-1, 0.3], f0: 0, fw: 0.04, lat: 0.12 } },
  sqSit: { neck: { p: [0.68, 0.5], d: [0.4, 1], f0: 0, fw: 0.1 }, ears: { p: [0.76, 0.82], d: [0, 1], f0: 0, fw: 0.04, parent: 'neck' }, tail: { p: [0.25, 0.2], d: [-0.15, 1], f0: 0.05, fw: 0.3, lat: 0.2 } },
  foxSit: { neck: { p: [0.62, 0.62], d: [0.4, 1], f0: 0, fw: 0.1 }, ears: { p: [0.75, 0.9], d: [0, 1], f0: 0, fw: 0.03, parent: 'neck' }, tail: { p: [0.5, 0.1], d: [-1, 0], f0: 0, fw: 0.1, lat: 0.16 } },
  foxStand: { neck: { p: [0.74, 0.62], d: [1, 0.5], f0: 0, fw: 0.1 }, tail: { p: [0.3, 0.58], d: [-1, -0.8], f0: 0, fw: 0.08, lat: 0.2 }, hind: { p: [0.385, 0.42], d: [0, -1], f0: 0.02, fw: 0.1, lat: 0.19 }, front: { p: [0.71, 0.45], d: [0, -1], f0: 0.02, fw: 0.1, lat: 0.15 } },
  owl: { neck: { p: [0.75, 0.62], d: [0, 1], f0: 0, fw: 0.08 } },
  swan: { neck: { p: [0.8, 0.42], d: [0.25, 1], f0: 0.02, fw: 0.3, lat: 0.22 }, head: { p: [0.85, 0.85], d: [1, -0.2], f0: 0, fw: 0.04, lat: 0.15, parent: 'neck' } },
  lizard: { neck: { p: [0.8, 0.55], d: [1, 0.6], f0: 0, fw: 0.1 }, tail: { p: [0.45, 0.42], d: [-1, -0.25], f0: 0.05, fw: 0.4, lat: 0.25 } },
};

export class Critter {
  // W: world; sprite: atlas frame name; rig: key of RIGS; o: {x, y, z, h, flip, fog, bright, ay}
  constructor(W, sprite, rig, o) {
    this.W = W; this.o = o; this.t = (o.x || 0) * 1.7; this.x = o.x; this.y = o.y; this.h = o.h; this.face = o.flip ? -1 : 1;
    this.setRig(rig);
    // a soft contact shadow on the ground under the animal (made first, so it draws beneath it); it thins as the animal leaves the ground
    if (o.shadow !== false) { this.sh = W.layer(o.z - 0.03, { cap: 1, dynamic: true }); this.shW = o.h * W.F(sprite).aspect * 0.72; this.far = Math.min(1, Math.max(0, (-o.z - 8) / 20)); this.sh.put('shadow', o.x, o.y + 0.02, Math.min(0.5, this.shW * (0.16 + 0.06 * this.far)), { w: this.shW, ay: 0.5, mode: 3, alpha: 0.5, root: 0 }); }   // far animals get a deeper shadow, or the haze eats it
    this.gy = o.y;
    this.w = W.warp(sprite, { ...o, bones: this.bl });
    this.a = {}; for (const n of this.names) this.a[n] = 0;
    this.mood = 0; this.next = 2 + Math.random() * 4; this.flick = 0;
  }
  setRig(rig) {
    const R = RIGS[rig]; this.names = Object.keys(R);
    this.bl = this.names.map((n) => ({ ...R[n], parent: R[n].parent !== undefined ? this.names.indexOf(R[n].parent) : undefined }));
    this.rig = rig;
  }
  // swap to another painted pose (and its rig) in place
  swap(sprite, rig, h) {
    this.setRig(rig); this.w.bones = this.bl; this.w.ang = this.bl.map(() => 0); this.w.frame(this.W.F(sprite));
    const old = this.a; this.a = {}; for (const n of this.names) this.a[n] = old[n] || 0;
    if (h) { this.h = h; this.w.height = h; }
  }
  push() { this.w.ang = this.names.map((n) => this.a[n]); this.w.pose(); this.w.place(this.x, this.y); this.w.flip = this.face < 0;
    if (this.sh) { const gy = this.gyFn ? this.gyFn(this.x) : this.gy, up = Math.max(0, this.y - gy); this.sh.s.move(0, this.x, gy + 0.02); this.sh.s.look(0, (0.5 + 0.25 * (this.far || 0)) * Math.max(0, 1 - up * 1.4) * (this.w.u.uAlpha.value)); } }
  // quiet life: nodding, chewing, a tail flick now and then, a slow shift of weight
  idle(dt, k = 1, lift = 0) {
    this.t += dt; const t = this.t, a = this.a;
    this.next -= dt; if (this.next < 0) { this.next = 2.5 + Math.random() * 5; this.flick = 1; }
    this.flick = Math.max(0, this.flick - dt * 2.2);
    const fl = sin(this.flick * 9.42) * this.flick;
    if ('neck' in a) a.neck = lift + k * (0.045 * sin(t * 0.7) + 0.02 * sin(t * 5.3) * (0.5 + 0.5 * sin(t * 0.31)));
    if ('head' in a) a.head = k * (0.06 * sin(t * 0.43 + 1) + 0.25 * fl * 0.3);
    if ('ears' in a) a.ears = 0.5 * fl;
    if ('tail' in a) a.tail = 0.1 * sin(t * 1.3) + 0.9 * fl;
    if ('hind' in a) a.hind = 0.015 * sin(t * 0.5); if ('front' in a) a.front = -0.012 * sin(t * 0.5 + 1);
    if ('legs' in a) a.legs = 0.02 * sin(t * 0.4);
    this.push();
  }
  // four-legged run: legs swing against each other, the body pitches and bounds
  gallop(dt, speed, y0, amp = 1) {
    this.gyFn = y0;
    if (this.ph === undefined) { this.ph = -0.4; this.gAmp = 0; } this.gAmp = Math.min(1, (this.gAmp || 0) + dt / 0.25); amp *= this.gAmp;
    this.t += dt; this.ph += dt * Math.min(13, 3 + speed * 1.1); const p = this.ph, a = this.a;
    this.x += dt * speed * this.face;
    if ('hind' in a) a.hind = 0.55 * sin(p) * amp; if ('front' in a) a.front = 0.5 * sin(p + 2.5) * amp;
    if ('tail' in a) a.tail = 0.5 + 0.3 * sin(p * 2);
    if ('ears' in a) a.ears = -0.3;
    // a bound, not a pogo: a long flat arc with the body pitching nose-down into each landing and a brief stretch in the air
    const air = Math.max(0, sin(p + 0.4)); this.w.rot = (0.14 * Math.cos(p + 0.4) - 0.03) * amp * this.face;
    this.y = y0(this.x) + Math.pow(air, 0.7) * 0.32 * amp;
    this.push();
  }
  // slow amble for grazers on the move
  amble(dt, speed, y0) {
    this.gyFn = y0;
    this.t += dt; this.ph = (this.ph || 0) + dt * Math.min(speed * 9, 15.7); const p = this.ph, a = this.a, la = speed > 1 ? 0.33 : 0.15;   // a quick animal trots with longer leg swings, not a faster scissor
    this.x += dt * speed * this.face;
    if ('hind' in a) a.hind = la * sin(p); if ('front' in a) a.front = la * sin(p + 3.14);
    if ('neck' in a) a.neck = 0.04 * sin(p * 2 + 0.6);
    this.y = y0(this.x) + Math.abs(sin(p)) * 0.025;   // the body bobs twice per stride
    this.push();
  }
}
