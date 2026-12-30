// Nexora graphics presets: original models/textures at every preset,
// only render pixels/shadow/draw distance change. Default Rendah (safe Oppo).
const params=new URLSearchParams(location.search)
let gfx=params.get('safe')?'rendah':(localStorage.getItem('nxGfx')||'rendah')
if(params.get('quality')==='high')gfx='tinggi'
if(params.get('quality')==='light'&&!localStorage.getItem('nxGfx'))gfx='rendah'
export const light=gfx!=='tinggi'
export const limits=gfx==='tinggi'?{
  pixels:1550000,dpr:1.6,shadow:2048,draw:455,plants:[49,298,1710,1130],
  reach:[300,110,60,92],stone:47,lod:[42,99],pebbles:1080,aniso:6
}:gfx==='sedang'?{
  pixels:550000,dpr:1.32,shadow:1024,draw:274,plants:[49,205,850,460],
  reach:[188,74,45,70],stone:30,lod:[29,64],pebbles:465,aniso:2
}:{
  pixels:360000,dpr:1,shadow:512,draw:220,plants:[49,205,850,460],
  reach:[150,60,40,60],stone:24,lod:[24,52],pebbles:320,aniso:2
}
