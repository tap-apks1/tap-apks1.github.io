// Axle spacing and track in metres. Tune the drivetrains separately for gravel.
export const models={
  lc300:{wb:2.85,track:1.667,radius:.995,accel:5.18,top:23.2,turn:8.23,eye:1.74,hood:.99,grip:1.19},
  ranger:{wb:3.27,track:1.710,radius:1.014,accel:5.42,top:24.3,turn:8.63,eye:1.70,hood:1.14,grip:1.12},
  gs:{wb:1.534,track:0,radius:.505,accel:7.18,top:25.8,turn:9.28,eye:1.56,grip:.82},
  defender:{wb:3.022,track:1.704,radius:1.003,accel:4.84,top:22.6,turn:8.36,eye:1.78,hood:1.05,grip:1.23},
  lc:   {wb:2.85,track:1.666,radius:.99,accel:4.54,top:22.2,turn:7.85,eye:1.736},
  crf:  {wb:1.455,track:0,radius:.325,accel:5.94,top:23.8,turn:9.9,eye:1.46},
  truck:{wb:2.56,track:1.61,radius:.93,accel:4.98,top:21.5,turn:8.4,eye:1.741},
  bike: {wb:1.49,track:0,radius:.32,accel:6.65,top:25.2,turn:9.65,eye:1.52}
}
export const isBike=type=>models[type].track===0
