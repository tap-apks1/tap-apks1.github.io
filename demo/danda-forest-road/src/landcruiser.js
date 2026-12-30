// J250 First Edition. Coordinate origin lies midway between axles.
// Toyota UK 2024 Land Cruiser press pack, technical specifications, in metres.
// https://media.toyota.co.uk/wp-content/uploads/sites/5/pdf/241127-Land-Cruiser-Press-Pack.pdf#page=17
// The body sections and trim are hand modelled against Toyota's public photos.
// https://media.toyota.co.uk/images/land-cruiser-european-spec-2024-current/
import * as T from 'three';
import {
  Part,node,tyre,spring,decal,weather,PI,H,TAU,sides,v,black,dark,trim,alloy,steel,white,red,amber
} from './vehicles.js';

const axle=1.425, radius=.414, overhangFront=.935, overhangRear=1.14;
const nose=-axle-overhangFront, tail=axle+overhangRear;
const paint=0x6d9799, roof=0xd9dcd6, edge=0x202d30;
const backGlass=0x324045, frontGlass=0x435557;

// Skin width profiles into a smooth surface with consistent outward normals.
// Adjacent grids share the seam coordinates but may have different materials.
function skin(p,col,rows,axis,finish='paint'){
  const n=rows[0].length,points=rows.flat(),triangles=[];
  const forward=v(axis);
  for(let j=1;j<rows.length;j++)for(let i=1;i<n;i++){
    const d=j*n+i,c=d-1,b=d-n,a=b-1;
    const normal=v(points[b]).sub(v(points[a])).cross(v(points[c]).sub(v(points[a])));
    if(normal.dot(forward)>=0)triangles.push(a,b,c,c,b,d);
    else triangles.push(a,c,b,c,d,b);
  }
  p.patch(col,points,triangles,finish);
}
function panel(p,col,coords,axis,finish='paint'){
  const projection=coords.map(([x,y,z])=>new T.Vector2(axis[0]?z:x,y));
  const tris=T.ShapeUtils.triangulateShape(projection,[]),normal=v(axis);
  const idx=[];
  for(const [a,b,c] of tris){
    const face=v(coords[b]).sub(v(coords[a])).cross(v(coords[c]).sub(v(coords[a])));
    if(face.dot(normal)>=0)idx.push(a,b,c);else idx.push(a,c,b);
  }
  p.patch(col,coords,idx,finish);
}
// Chamfered corners on the bumper appliques and light units.
function relief(p,color,z0,z1,coords,finish,bevel=.002){
  const shape=new T.Shape(coords.map(([x,y])=>new T.Vector2(x,y)));
  const g=new T.ExtrudeGeometry(shape,{depth:Math.abs(z1-z0),bevelEnabled:bevel>0,
    bevelThickness:bevel,bevelSize:bevel,bevelSegments:2});
  p.add(g,color,[0,0,Math.min(z0,z1)],null,null,finish);
}

function alloyWheel(ctx){
  const wheel=new T.Group(),p=new Part(ctx,1);
  tyre(p,radius,.265,.229,false);
  // Deep satin barrel, floating rotors and six twin machined spokes.
  p.rod(0x212529,[-.1,0,0],[.056,0,0],.231,'metal',48);
  p.rod(0x5a5b58,[.054,0,0],[.068,0,0],.17,'metal',48);
  p.rod(trim,[.065,0,0],[.079,0,0],.126,'metal',28);
  for(const [x,r,t,col] of [[.072,.212,.017,0x242628],[.093,.213,.018,trim],
    [.113,.22,.011,0x55595b],[.122,.221,.003,0x838889],[.073,.151,.002,steel]]){
    p.ring(col,[x,0,0],r,t,undefined,'metal',48);
  }
  for(let i=0;i<6;i++){
    const a=i*TAU/6,pt=(x,r,offset=0)=>[x,r*Math.cos(a+offset),r*Math.sin(a+offset)];
    for(const s of sides){
      const fl=s*.074;
      p.beam(0x292c30,pt(.084,.06,fl),pt(.116,.212,fl*2.3),.029,.049,'metal',.006);
      p.beam(0x494c4f,pt(.099,.071,fl),pt(.128,.207,fl*2.31),.011,.034,'metal',.004);
    }
    p.rod(0x15191b,pt(.089,.058,.519),pt(.111,.058,.519),.015,'metal');
    p.rod(0x959790,pt(.111,.058,.519),pt(.116,.058,.519),.01,'metal',6);
  }
  p.rod(0x363a3e,[.079,0,0],[.102,0,0],.081,'metal',18);
  p.rod(black,[.102,0,0],[.119,0,0],.041,'metal',24);
  p.ring(0x797d7e,[.12,0,0],.036,.002,undefined,'metal',20);
  for(const [y,rY,rZ] of [[0,.016,.024],[0,.014,.006],[.007,.005,.02]]){
    const coords=[];
    for(let i=0;i<=16;i++)coords.push([.122,y+rY*Math.cos(i*PI/8),rZ*Math.sin(i*PI/8)]);
    p.pipe(0xadb2b0,coords,.0014,'metal');
  }
  p.finish(wheel); return wheel;
}

function underbody(p){
  p.box(0x14171a,[0,.508,.105],[1.297,.367,4.395],.049);
  p.box(black,[0,.457,.003],[1.561,.171,1.804],.049);
  p.box(0x25282b,[0,.317,-1.579],[.912,.095,1.075],.038,null,'metal');
  p.rod(dark,[0,.412,2.002],[0,.595,2.002],.401,null,32);
  p.rod(black,[0,.397,2.002],[0,.424,2.002],.225,null,24);
  p.rod(trim,[-.54,.397,1.653],[-.54,.361,2.376],.046,'metal',16);
  p.rod(black,[-.54,.361,2.377],[-.54,.361,2.38],.04,null,16);
  for(const z of [-axle,axle]){
    p.rod(black,[-.81,.402,z],[.81,.402,z],.057);
    p.oval(0x252729,[0,.378,z],[.19,.162,.186],null,'metal');
    for(const s of sides){
      p.rod(steel,[s*.64,.421,z],[s*.528,.833,z],.026,'metal');
      spring(p,[s*.613,.438,z],[s*.613,.827,z],.06,7,.009,0x353433);
      p.beam(dark,[s*.661,.365,z],[s*.52,.345,z*.54],.078,.061,'metal');
      p.beam(trim,[s*.72,.442,z],[s*.38,.389,z-.1],.093,.039,'metal');
      p.box(black,[s*.841,.391,z+.491],[.258,.246,.032],.016,[.122,0,0]);
      p.box(trim,[s*.841,.286,z+.519],[.223,.01,.009]);
      p.box(trim,[s*.841,.307,z+.516],[.223,.01,.009]);
    }
  }
}

const cut=[[-.493,.432],[-.488,.561],[-.464,.649],[-.351,.867],[-.313,.912],[-.278,.933],
  [-.197,.945],[.197,.945],[.278,.933],[.313,.912],[.351,.867],[.464,.649],[.488,.561],[.493,.432]];
const shoulderZ=[[-2.212,.825],[-2.185,.865],[-2.134,.89],[-1.96,.902],[-1.42,.916],[-.788,.91],
  [-.47,.901],[.481,.901],[.751,.906],[1.22,.918],[1.99,.921],[2.245,.917],[2.345,.902],[2.404,.863],[2.427,.804]];
function width(z){
  let i=1;
  while(i<shoulderZ.length-1&&z>shoulderZ[i][0])i++;
  const [a,w]=shoulderZ[i-1],[b,f]=shoulderZ[i];
  return T.MathUtils.lerp(w,f,T.MathUtils.clamp((z-a)/(b-a),0,1));
}
function belt(z){
  return 1.182+.031*T.MathUtils.smoothstep(-z,.57,1.28)+.085*T.MathUtils.smoothstep(z,.649,.892);
}

function coachwork(p,body){
  const outline=[[-2.212,.437],[-2.185,.437],[-2.134,.435],[-2.073,.432],
    ...cut.map(([d,y])=>[d-axle,y]),[-.833,.429],[-.77,.429],[-.695,.429],[-.35,.429],[.208,.429],
    [.585,.429],[.643,.429],[.704,.429],[.831,.429],[.893,.429],
    ...cut.map(([d,y])=>[d+axle,y]),[2.001,.462],[2.18,.515],[2.245,.533],[2.345,.552],[2.404,.555],[2.427,.562]];
  p.side(0x232627,-.781,.781,[...outline,[2.427,1.179],[-2.212,1.179]]);
  for(const s of sides){
    // Progressive wheel bulges, fluted lower door and the stepped window ledge.
    const shoulder=[],points=[];
    for(const [z,y] of outline){
      const center=Math.abs(Math.abs(z)-axle);
      const bulge=1-T.MathUtils.smoothstep(center,.53,.771);
      const w=width(z),h=belt(z),fender=w+.059*bulge;
      const mix=(a,b,t)=>a+(b-a)*t;
      const zRidge=1.124;
      const crease=mix(Math.min(y+.226,1),Math.min(y+.073,1.017),bulge);
      const row=[
        [.766,y],[fender-.019,y],[fender-.005,y+.015],[fender,crease-.021],
        [fender-.002,crease],[mix(fender-.022,w+.009,bulge),crease+.031],
        [mix(w+.002,w+.01,bulge),mix(crease,zRidge,.59)],[w+.009,zRidge-.016],
        [w+.011,zRidge],[w-.002,zRidge+.021],[w-.031,h-.011],[w-.041,h],[w-.115,h]
      ];
      points.push(row.map(([x,y])=>[s*x,y,z]));
      shoulder.push([s*(w+.011),zRidge,z]);
    }
    skin(p,paint,points,[s,.2,0]);
    p.pipe(0x435e62,shoulder,.0028,'paint');
    const path=(line,r=.004,col=edge)=>p.pipe(col,line.map(([z,y,x])=>[s*x,y,z]),r);
    for(const z of [-axle,axle]){
      // Two-step wheel lips wrap over the shoulder and return into the liner.
      const profile=cut.map(([d,y])=>[z+d,y]);
      const outer=cut.map(([d,y])=>[z+d*1.121,y+.085*(y-.432)/.513]);
      const inner=cut.map(([d,y])=>[z+d*.967,y-.026]);
      const side=(col,a,b,points,finish)=>p.side(col,s*a,s*b,points,finish);
      side(black,.589,.05,[...profile,[z+.493,.336],[z-.493,.336]]);
      side(black,.618,.331,[...profile,...inner.reverse()]);
      side(0x282b2e,.888,.978,[...profile,...outer.slice().reverse()]);
      skin(p,0x272a2c,profile.map(([zz,y],j)=>{
        const [ox,oy]=outer[j],pair=(x,k)=>[s*x,y+(oy-y)*k,zz+(ox-zz)*k];
        return [pair(.973,0),pair(.987,.13),pair(.99,.46),pair(.989,.81),pair(.974,1)];
      }),[s,0,0],'matte');
      p.pipe(trim,outer.map(([zz,y])=>[s*.974,y,zz]),.0045,'matte');
      p.pipe(black,profile.map(([zz,y])=>[s*.977,y,zz]),.005,'matte');
    }
    // Deep rocker moulding, sill guard, and ribbed steel running board.
    p.box(dark,[s*.87,.46,.006],[.129,.104,1.766],.026);
    p.box(trim,[s*.879,.414,.008],[.111,.039,1.761],.016);
    p.box(black,[s*.914,.366,.022],[.149,.043,1.716],.016,null,'metal');
    p.box(0x484d51,[s*.984,.361,.022],[.012,.025,1.656],.005,null,'metal');
    for(let j=0;j<22;j++)p.box(trim,[s*.944,.389,-.743+j*.073],[.079,.008,.023]);
    // Four door shut lines continue from the glass into the curved lower door.
    path([[-.719,1.183,.874],[-.724,1.146,.916],[-.73,1.102,.928],[-.731,.914,.916],
      [-.735,.729,.913],[-.741,.685,.927],[-.749,.532,.929],[-.708,.514,.929]]);
    path([[.23,1.182,.862],[.229,1.138,.905],[.229,1.121,.915],[.228,.888,.899],
      [.231,.687,.881],[.23,.648,.902],[.229,.513,.904]]);
    path([[1.238,1.269,.89],[1.234,1.145,.923],[1.216,1.116,.932],[1.176,1.07,.939],
      [1.124,1.015,.973],[1.088,.963,.988]]);
    for(const [z,x] of [[.061,.898],[1.032,.932]]){
      p.oval(0x3f595e,[s*x,1.042,z],[.012,.048,.081],null,'paint');
      for(const d of sides)p.box(black,[s*(x+.017),1.046,z+d*.074],[.053,.049,.041],.013);
      p.box(0x171b1e,[s*(x+.041),1.047,z],[.033,.039,.185],.015,null,'paint');
      p.box(trim,[s*(x+.054),1.057,z],[.01,.007,.161],.003,null,'metal');
      p.box(steel,[s*(x+.06),1.043,z+.062],[.004,.01,.019]);
    }
    // Flank edition badge and tricolour heritage divider.
    decal(body,'LAND CRUISER',[s*.942,1.077,2.04],.323,.052,s*H,'#111b23');
    for(let i=0;i<3;i++)p.box([0xfaae2f,0xff6225,0xdf281a][i],[s*.938,1.049,2.04+s*(i-1)*.072],[.007,.013,.072],0,null,'paint');
    if(s>0)p.box(edge,[s*.932,1.109,1.577],[.011,.118,.172],.005);
    if(s>0)p.box(paint,[s*.939,1.109,1.577],[.009,.109,.163],.004,null,'paint');
  }
}

function bonnet(p){
  // A dropped center channel between prominent, raised wings. The blend
  // terminates in two crisp ridges directly above the ends of the grille.
  const stations=[
    [-2.279,1.182,.83,.005],[-2.271,1.203,.846,.012],[-2.252,1.218,.861,.018],
    [-2.184,1.235,.878,.029],[-2.117,1.24,.884,.035],[-1.894,1.247,.89,.047],
    [-1.25,1.258,.895,.044],[-1.053,1.261,.895,.027],[-.908,1.258,.889,.015],
    [-.855,1.253,.887,.01],[-.8,1.238,.884,.001]
  ];
  const rows=[];
  for(const [z,h,w,bump] of stations){
    const half=[[.236,.001,0],[.471,.001,0],[.543,.002,0],[.578,.003,bump*.17],
      [.618,.003,bump*.85],[.659,.002,bump],[w-.112,.001,bump*.98],
      [w-.054,.002,bump*.69],[w-.026,.019,bump*.41],[w-.007,.049,bump*.18],[w,.071,0]];
    const slope=(x,k,t,s)=>[s*x,h-k+t,z+Math.max(0,x-.585)*.063];
    rows.push([...half.slice().reverse().map(args=>slope(...args,-1)),[0,h,z],...half.map(args=>slope(...args,1))]);
  }
  skin(p,paint,rows,[0,1,-.03]);
  p.box(black,[0,1.16,-1.516],[1.69,.031,1.41],.014);
  p.box(paint,[0,1.167,-2.194],[1.702,.033,.099],.016,null,'paint');
  for(const s of sides){
    p.pipe(0x1d2728,stations.slice(3).map(([z,h,w])=>[s*(w+.001),h-.067,z+.016]),.0045);
    p.rod(0x25292b,[s*.583,1.258,-1.044],[s*.583,1.268,-1.044],.014);
    p.box(black,[s*.404,1.252,-.82],[.704,.027,.088],.009);
    p.rod(dark,[s*.444,1.254,-.889],[s*.444-.157,1.313,-.867],.012);
    p.rod(black,[s*.444-.371,1.301,-.876],[s*.444+.063,1.339,-.853],.016);
    p.rod(trim,[s*.444-.341,1.31,-.882],[s*.444+.044,1.346,-.86],.005);
  }
}

function cabin(p){
  // The upper cabin narrows toward the white roof. Glass, seals and painted
  // pillars share that taper to preserve the thin section at each intersection.
  const pane=(y)=>.864-(y-1.182)*.158;
  const topOutline=[[-.883,1.188],[-.452,1.797],[-.341,1.842],[2.224,1.842],
    [2.248,1.784],[2.381,1.285],[2.423,1.176]];
  p.side(0x172023,-.73,.73,topOutline);
  const sidesOutline=[[-.886,1.17],[-.483,1.772],[-.44,1.805],[-.357,1.824],
    [2.183,1.824],[2.287,1.779],[2.415,1.252],[2.4,1.171]];
  for(const s of sides){
    const pt=(z,y,x=0)=>[s*(pane(y)+x),y,z];
    const section=(c,x,points,finish)=>panel(p,c,points.map(([z,y])=>pt(z,y,x)),[s,0,0],finish);
    const seal=(x,points,c,r)=>p.pipe(c,points.map(([z,y])=>pt(z,y,x)),r,'matte');
    section(paint,0,sidesOutline);
    section(0x121719,.005,[[-.782,1.184],[-.443,1.757],[-.384,1.792],[1.981,1.792],
      [2.059,1.766],[2.092,1.695],[2.08,1.371],[2.046,1.316],[1.98,1.287],
      [.927,1.287],[.853,1.278],[.662,1.192],[.602,1.184]],'matte');
    const windows=[
      [[-.736,1.212],[-.432,1.713],[-.377,1.752],[-.307,1.763],[.161,1.763],[.167,1.211]],
      [[.292,1.211],[.288,1.763],[1.15,1.763],[1.142,1.302],[.924,1.302],
        [.85,1.296],[.654,1.219],[.599,1.212]],
      [[1.251,1.304],[1.257,1.763],[1.959,1.763],[2.029,1.745],[2.064,1.698],
        [2.058,1.376],[2.033,1.33],[1.978,1.304]]
    ];
    windows.forEach((window,i)=>{
      section(i===0?frontGlass:backGlass,.012,window,'window');
      seal(.013,[...window,window[0]],0x262d30,.006);
    });
    // Exposed leading edge on A-pillar and slim shadow gap along roofline.
    seal(.014,[[-.785,1.2],[-.443,1.762],[-.393,1.789],[-.298,1.796],[1.968,1.796],
      [2.044,1.775],[2.08,1.721]],black,.011);
    seal(.015,[[.228,1.19],[.222,1.802]],0x313537,.004);
    seal(.015,[[1.201,1.268],[1.205,1.802]],0x34393a,.005);
    seal(.014,[[1.004,1.309],[1.009,1.764]],black,.013);
    seal(.013,[[-.785,1.186],[.608,1.186],[.662,1.195],[.854,1.278],[.928,1.286],[1.995,1.286]],trim,.008);
    seal(.012,[[-.873,1.208],[-.477,1.777]],paint,.022);
    section(black,.007,[[2.037,1.711],[2.278,1.707],[2.268,1.791],[1.994,1.796]]);
    section(roof,.019,[[-.493,1.755],[-.425,1.823],[-.321,1.855],[2.187,1.86],[2.255,1.828],
      [2.282,1.783],[2.08,1.78],[1.943,1.805],[-.309,1.805],[-.418,1.789]]);
    // Door-mounted mirrors with dark chrome face and indicator bars.
    p.rod(black,[s*.877,1.146,-.599],[s*.973,1.212,-.597],.047,'matte',12,.038);
    p.box(dark,[s*.974,1.241,-.599],[.084,.128,.075],.023,[0,0,.17*s]);
    p.box(0x181d20,[s*.959,1.315,-.608],[.187,.194,.129],.035,[0,-.11*s,-.048*s],'paint');
    p.box(0x434b50,[s*.962,1.319,-.548],[.168,.168,.021],.01,[0,-.11*s,0],'glass');
    p.box(0x66777b,[s*.964,1.317,-.535],[.152,.144,.011],.005,[0,-.11*s,0],'window');
    p.box(0x99a6a6,[s*.987,1.34,-.676],[.113,.018,.009],.004,[0,-.11*s,0],'glass');
    p.rod(black,[s*.982,1.235,-.612],[s*.982,1.205,-.612],.018);
    p.rod(steel,[s*.982,1.205,-.612],[s*.982,1.201,-.612],.009,'glass');
  }
  // Swept windscreen and rear screen, both slightly bowed.
  for(const front of [true,false]){
    const sign=front?-1:1;
    const glazing=(t,f)=>{
      const y=front?1.196+.6*t:1.239+.568*t;
      const z=front?-.895+.411*t:2.438-.153*t;
      return [f*(pane(y)+.002),y,z+sign*(1-f*f)*.023];
    };
    const rows=(min,max,margin,offset)=>Array.from({length:6},(_,i)=>{
      const t=T.MathUtils.lerp(min,max,i/5), inset=i===0||i===5?.016:0;
      return Array.from({length:17},(_,k)=>{
        const q=glazing(t,(k/8-1)*(1-margin-inset));
        q[2]+=sign*offset;return q;
      });
    });
    skin(p,0x13191c,rows(0,1,0,0),[0,.18,sign],'matte');
    skin(p,front?frontGlass:backGlass,rows(.058,.95,.047,.007),[0,.18,sign],'window');
    for(const s of sides){
      const side=[0,.25,.5,.75,1].map(t=>glazing(t,s));
      p.pipe(black,side,.012);
    }
  }
  p.box(0x18242a,[0,1.737,-.556],[.185,.069,.011],.005,[.598,0,0],'glass');
  p.box(roof,[0,1.822,.919],[1.562,.096,2.733],.045,null,'paint');
  p.box(0x1c2529,[0,1.868,.477],[1.182,.019,1.624],.009,null,'glass');
  p.box(0x354248,[0,1.879,.455],[1.121,.01,1.562],.004,null,'window');
  p.box(0x161d22,[0,1.887,.737],[1.164,.007,.04],.003);
  // Flush low-profile rails, satin feet, rear lip and shark fin.
  for(const s of sides){
    const rail=(c,x,d,line,finish)=>p.side(c,s*x,s*(x+d),line,finish);
    rail(dark,.659,.057,[[-.195,1.868],[-.13,1.914],[.028,1.924],[1.951,1.924],
      [2.024,1.902],[2.068,1.869],[1.862,1.868],[1.79,1.898],[.093,1.898],[.05,1.868]],'metal');
    for(const z of [-.037,1.874])p.box(0x777a78,[s*.718,1.897,z],[.012,.043,.166],.006,null,'metal');
    p.box(black,[s*.683,1.886,.985],[.054,.049,.115],.016);
    p.box(trim,[s*.614,1.87,.839],[.012,.004,2.498]);
  }
  p.side(roof,-.023,.023,[[1.659,1.867],[1.766,1.925],[1.793,1.925],[1.818,1.867]],'paint');
  p.box(0x171b1c,[0,1.801,2.342],[1.505,.066,.217],.028,[-.053,0,0]);
  p.box(roof,[0,1.835,2.321],[1.539,.047,.244],.022,[.082,0,0],'paint');
  p.box(0xb0191b,[0,1.801,2.451],[.43,.018,.012],.005,null,'tail');
}

// Raised six-letter grille and tailgate emblems. The letters are extruded, so
// they catch the same grazing light as the grille bars and remain sharp up close.
function emblem(p,z,y,width,front){
  const sign=front?-1:1,step=width/6,scale=step*.81;
  const fill=front?0xeeeeec:0xdadcd8;
  const glyphs={
    T:[[-.51,.47],[.51,.47],[.51,.262],[.116,.262],[.116,-.473],[-.116,-.473],[-.116,.262],[-.51,.262]],
    Y:[[-.574,.47],[-.282,.47],[0,.063],[.282,.47],[.574,.47],[.116,-.123],[.116,-.473],[-.116,-.473],[-.116,-.123]],
    A:[[-.562,-.473],[-.143,.47],[.142,.47],[.562,-.473],[.301,-.473],[.226,-.287],
      [-.226,-.287],[-.301,-.473]]
  };
  [...'TOYOTA'].forEach((c,i)=>{
    const mid=(i-2.5)*step,shape=new T.Shape();
    if(c==='O'){
      shape.absellipse(0,0,.516,.494,0,TAU,false);
      const hole=new T.Path();hole.absellipse(0,0,.274,.286,0,TAU,true);shape.holes.push(hole);
    }else{
      shape.setFromPoints(glyphs[c].map(([u,v])=>new T.Vector2(u,v)));
      if(c==='A')shape.holes.push(new T.Path([new T.Vector2(-.153,-.105),new T.Vector2(.153,-.105),new T.Vector2(0,.252)]));
    }
    const g=new T.ExtrudeGeometry(shape,{depth:.005,bevelEnabled:false});
    p.add(g,fill,[sign*mid,y,z],[0,front?PI:0,0],[scale,scale,1],'badge');
  });
}

function plate(p,body,z,y,front){
  const sign=front?-1:1;
  p.box(black,[0,y,z],[.423,.147,.025],.011);
  p.box(white,[0,y,z+sign*.013],[.397,.122,.007],.003,null,'paint');
  decal(body,'LC - 0250',[0,y,z+sign*.018],.387,.108,front?PI:0,'#142126','#ebede9');
  for(const s of sides)p.rod(trim,[s*.145,y+.049,z+sign*.016],[s*.145,y+.049,z+sign*.02],.006,'metal',8);
}

function frontEnd(p,body){
  // Front edge reaches -2.360 m, 935 mm ahead of the front axle.
  p.box(0x191c20,[0,.929,-2.214],[1.756,.519,.088],.036);
  p.box(black,[0,1.023,-2.259],[1.05,.287,.055],.023);
  p.box(0x686c6e,[0,1.025,-2.286],[1.028,.24,.028],.013,null,'metal');
  p.box(0x0d1012,[0,1.019,-2.302],[.932,.176,.013],.006);
  for(let j=-12;j<=12;j++)
    p.box(0x555960,[j*.037,1.019,-2.311],[.006,.171,.013],.002,null,'metal');
  for(let j=-2;j<=2;j++)
    p.box(0x24282a,[0,1.019+j*.04,-2.317],[.926,.005,.015],0,null,'metal');
  p.box(0x101417,[0,1.021,-2.326],[.454,.088,.011],.004);
  emblem(p,-2.332,1.023,.426,true);
  p.box(0x929599,[0,1.129,-2.304],[.983,.041,.035],.008,null,'metal');
  for(let k=-10;k<=10;k++)p.box(0x101519,[k*.044,1.129,-2.322],[.024,.014,.006],.002);
  p.rod(0x35393a,[0,.927,-2.306],[0,.927,-2.33],.019,'metal',14);
  p.rod(0x171e24,[0,.927,-2.33],[0,.927,-2.335],.012,'glass',14);
  p.box(black,[0,.673,-2.239],[1.712,.458,.16],.052);
  p.box(0x25282c,[0,.78,-2.304],[1.098,.186,.069],.031);
  plate(p,body,nose+.022,.779,true);
  p.box(0x101315,[0,.56,-2.271],[1.011,.259,.1],.023);
  for(let j=-8;j<=8;j++)p.box(0x2e3336,[j*.052,.579,-2.327],[.009,.2,.019]);
  for(let j=-1;j<=1;j++)p.box(0x242729,[0,.583+j*.061,-2.33],[.871,.009,.013]);
  p.box(0x151b20,[0,.576,-2.332],[.144,.09,.019],.009,null,'glass');
  // Folded metal under-run guard with four ribs and a skid plate below.
  p.box(0x929593,[0,.446,-2.28],[.859,.091,.101],.03,[-.177,0,0],'metal');
  p.box(0x616561,[0,.389,-2.204],[.862,.069,.248],.033,[-.46,0,0],'metal');
  for(let j=-1;j<=1;j++){
    p.box(0x626565,[j*.21,.437,-2.327],[.081,.053,.017],.008,[-.142,0,0],'metal');
    p.box(0x444947,[j*.21,.387,-2.275],[.081,.022,.142],.009,[-.55,0,0],'metal');
  }
  for(const s of sides){
    const poly=(color,z0,z1,coords,finish,b)=>relief(p,color,z0,z1,coords.map(([x,y])=>[s*x,y]),finish,b);
    // Satin-black wraparound valance. The painted central corners are separate
    // replaceable bumper caps with independent inset fog light pockets.
    p.box(0x222629,[s*.725,.542,-2.112],[.465,.237,.343],.076);
    p.box(0x25292b,[s*.905,.575,-2.069],[.084,.235,.263],.036);
    poly(0x1c2023,-2.264,-2.308,[[.44,.421],[.854,.42],[.914,.449],[.954,.548],[.96,.652],
      [.832,.669],[.44,.568]],'matte',.009);
    poly(paint,-2.243,-2.329,[[.511,.561],[.551,.505],[.765,.503],[.824,.528],[.889,.589],
      [.889,.861],[.849,.879],[.558,.876],[.51,.836]],'paint',.012);
    p.box(0x24282c,[s*.496,.592,-2.299],[.117,.311,.086],.019);
    p.box(0x171d21,[s*.731,.609,-2.345],[.161,.085,.014],.007);
    p.box(0x465057,[s*.731,.609,-2.352],[.123,.062,.006],.003,null,'glass');
    p.rod(alloy,[s*.731,.609,-2.353],[s*.731,.609,-2.355],.031,'metal',20);
    p.rod(white,[s*.731,.609,-2.355],[s*.731,.609,-2.358],.022,'head',16);
    p.rod(edge,[s*.849,.721,-2.34],[s*.849,.721,-2.345],.012,'metal',12);
    p.rod(paint,[s*.849,.721,-2.345],[s*.849,.721,-2.347],.009,'paint',12);
    for(let k=0;k<3;k++)p.box(0x111618,[s*(.916-k*.013),.637-k*.031,-2.324],[.052,.013,.015]);
    // Projector, concentric reflector, annular bi-LED signature and amber unit.
    const x=s*.652,y=1.02;
    p.box(0x181e22,[s*.682,y,-2.262],[.365,.274,.072],.026);
    p.box(0x525c61,[x,y,-2.294],[.276,.241,.021],.01,null,'glass');
    p.rod(0x17191a,[x,y,-2.298],[x,y,-2.309],.122,'glass',48);
    p.rod(0x868e8d,[x,y,-2.31],[x,y,-2.316],.113,'metal',48);
    p.rod(0x344047,[x,y,-2.316],[x,y,-2.319],.086,'glass',40);
    p.ring(0xe5eae4,[x,y,-2.321],.102,.01,[0,0,0],'head',48);
    p.ring(0x939e9a,[x,y,-2.323],.073,.006,[0,0,0],'metal',40);
    p.rod(0x282e31,[x,y,-2.318],[x,y,-2.324],.058,'glass',36);
    p.oval(0x88919a,[x,y,-2.326],[.046,.037,.008],null,'glass');
    p.box(0x828d91,[x,y+.005,-2.335],[.064,.019,.006],.003,null,'badge');
    p.rod(white,[x,y,-2.332],[x,y,-2.344],.023,'head',24);
    p.box(0x202529,[x,y+.106,-2.331],[.081,.029,.023],.006);
    p.box(0x48392a,[s*.827,y,-2.3],[.085,.219,.031],.012,null,'glass');
    for(const d of sides){
      p.box(0xb46022,[s*.826,y+d*.071,-2.32],[.057,.057,.015],.006,null,'glass');
      for(let k=0;k<3;k++)p.box(0xc87032,[s*.826,y+d*.071+(k-1)*.015,-2.328],[.049,.006,.003]);
    }
    p.box(amber,[s*.826,y,-2.323],[.064,.042,.009],.004,null,'lens');
    p.box(amber,[s*.86,y,-2.31],[.012,.172,.041],.005,null,'lens');
    p.box(0x181f21,[s*.871,1.016,-2.233],[.018,.253,.103],.006);
    p.box(paint,[s*.881,1.001,-2.221],[.034,.277,.074],.016,null,'paint');
    p.box(paint,[s*.858,.959,-2.181],[.075,.378,.087],.019,null,'paint');
    p.box(paint,[s*.874,.734,-2.253],[.056,.292,.185],.022,null,'paint');
    p.box(0x272c30,[s*.912,.58,-2.202],[.059,.142,.092],.023);
    p.box(0x1e2325,[s*.936,.618,-2.187],[.013,.023,.135],.006);
  }
}

function rearEnd(p,body){
  // The top-hinged tailgate steps out below the separately opening rear glass.
  p.box(paint,[0,.927,2.409],[1.718,.615,.094],.041,null,'paint');
  p.box(paint,[0,1.224,2.422],[1.683,.089,.083],.033,null,'paint');
  p.box(black,[0,1.264,2.453],[1.656,.019,.025],.008);
  const rows=[];
  for(const [y,z,recess] of [[.611,2.437,0],[.643,2.473,0],[.708,2.48,0],
    [.811,2.483,0],[.843,2.488,.011],[.89,2.493,.019],[1.019,2.492,.021],
    [1.073,2.496,.019],[1.106,2.492,.004],[1.16,2.487,0],[1.175,2.468,0]]){
    const half=[[.245,0],[.301,0],[.325,.11],[.348,.91],[.372,1],[.583,1],[.636,.96],[.647,.78]];
    const pts=half.map(([x,f])=>[x,y,z-recess*(1-f)-Math.max(0,x-.58)*.11]);
    rows.push([...pts.slice().reverse().map(([x,y,z])=>[-x,y,z]),[0,y,z-recess],...pts]);
  }
  skin(p,paint,rows,[0,0,1]);
  p.box(black,[0,1.08,2.503],[.736,.078,.029],.013);
  p.box(0x262f34,[0,1.08,2.519],[.691,.064,.009],.004,null,'glass');
  emblem(p,2.524,1.081,.366,false);
  p.box(0x151b1d,[0,1.027,2.49],[.064,.027,.048],.009);
  p.rod(0x696f72,[0,1.029,2.507],[0,1.029,2.517],.009,'glass',12);
  plate(p,body,2.481,.938,false);
  decal(body,'LAND CRUISER',[-.489,1.087,2.499],.247,.048,0,'#e4e6df');
  decal(body,'FIRST EDITION',[-.474,1.038,2.499],.189,.035,0,'#d7d9d2','#151b1c');
  decal(body,'4WD',[.523,1.085,2.499],.14,.043,0,'#e4e6df');
  p.box(black,[0,.678,2.484],[1.197,.043,.019],.008);
  p.box(0x44494b,[0,.694,2.494],[1.129,.012,.006],.003,null,'metal');
  // Rear window demister, washer nozzle, wiper pivot and blade.
  for(let j=0;j<8;j++){
    const y=1.327+.047*j,z=2.468-.27*(y-1.239);
    p.pipe(0x343d3d,[[-.705,y,z-.016],[-.352,y,z-.002],[0,y,z+.003],[.352,y,z-.002],[.705,y,z-.016]],.0013,'glass');
  }
  p.rod(0x22292c,[-.068,1.313,2.437],[-.068,1.313,2.47],.026);
  p.rod(black,[-.068,1.313,2.462],[.171,1.353,2.457],.014);
  p.rod(trim,[-.015,1.351,2.453],[.429,1.355,2.44],.013);
  p.rod(black,[.018,1.36,2.45],[.434,1.362,2.438],.008);

  // A single moulded valance with an embossed scuff guard and skid insert.
  p.box(0x22282b,[0,.565,2.36],[1.894,.117,.209],.052);
  p.box(0x30363b,[0,.565,2.502],[1.37,.111,.122],.018);
  p.box(0x191d20,[0,.617,2.492],[1.342,.036,.121],.011);
  for(let k=-15;k<=15;k++)p.box(0x41474a,[.042*k,.634,2.515],[.028,.006,.069]);
  p.box(0x363b3e,[0,.493,tail-.014],[1.365,.011,.014],.005);
  p.box(0x8c908d,[0,.509,2.456],[1.179,.105,.123],.023,[.249,0,0],'metal');
  p.box(0x666c6d,[0,.47,2.332],[1.161,.068,.253],.022,[.38,0,0],'metal');
  for(let k=-2;k<=2;k++){
    p.box(0x6e7273,[k*.216,.505,2.512],[.087,.092,.017],.008,[.249,0,0],'metal');
    p.box(0x5a5e61,[k*.216,.462,2.393],[.087,.021,.181],.008,[.38,0,0],'metal');
  }
  for(const s of sides){
    p.box(0x292d30,[s*.879,.599,2.204],[.167,.19,.508],.042,[.09,0,0]);
    p.box(paint,[s*.795,.76,2.422],[.247,.243,.105],.024,null,'paint');
    p.box(0x421d1d,[s*.819,.691,2.478],[.093,.053,.017],.008,null,'glass');
    p.box(0xaa1717,[s*.819,.689,2.488],[.081,.036,.006],.003,null,'paint');
    p.box(edge,[s*.65,.915,2.462],[.011,.545,.021]);
    p.box(dark,[s*.517,.565,tail-.004],[.039,.039,.008],.004);
    p.rod(black,[s*.517,.565,tail-.002],[s*.517,.565,tail],.012,'metal',16);

    // Three-tier rear lamps with continuous red outline and a clear central lens.
    const unit=(col,z0,z1,line,finish,r=.004)=>relief(p,col,z0,z1,
      line.map(([x,y])=>[x*s,y]),finish,r);
    unit(0x301a1c,2.402,2.481,[[.65,.801],[.685,.754],[.874,.754],[.898,.778],
      [.898,1.094],[.874,1.132],[.802,1.163],[.65,1.163]],'glass',.008);
    unit(0x7f111d,2.475,2.49,[[.664,.811],[.691,.765],[.869,.765],[.888,.785],
      [.888,1.088],[.866,1.123],[.798,1.149],[.664,1.149]],'glass',.005);
    const upper=[[.687,1.031],[.864,1.031],[.864,1.079],[.852,1.103],[.795,1.126],[.687,1.126]];
    const lower=[[.688,.896],[.688,.812],[.703,.798],[.853,.798],[.865,.809],[.865,.896]];
    for(const outline of [upper,lower]){
      unit(0x88101b,2.49,2.496,outline,'glass');
      p.pipe(red,[...outline,outline[0]].map(([x,y])=>[s*x,y,2.499]),.008,'tail');
    }
    for(let k=0;k<9;k++)p.box(0xc13133,[s*(.706+.017*k),1.068,2.498],[.007,.039,.004],0,null,'paint');
    p.box(0x46171c,[s*.777,.961,2.497],[.205,.073,.016],.008,null,'glass');
    p.box(0xc0bbb2,[s*.777,.96,2.508],[.156,.041,.009],.004,null,'glass');
    p.box(0xb42827,[s*.777,.976,2.516],[.161,.008,.009],.004,null,'glass');
    p.box(0x501719,[s*.901,.963,2.386],[.028,.339,.135],.013,null,'glass');
    p.box(0x8b141e,[s*.913,.974,2.417],[.017,.306,.102],.008,null,'paint');
    for(const y of [.815,1.101])p.box(red,[s*.921,y,2.421],[.008,.017,.096],.004,null,'tail');
  }
}

export function buildLandCruiser(root,ctx){
  const body=node(root),p=new Part(ctx),wheel=alloyWheel(ctx),wheels=[];
  body.name='J250 · First Edition';
  // Metallic Smoky Blue and an off-white roof, both with a low-roughness clear coat.
  ctx.mats.paint=weather(new T.MeshPhysicalMaterial({
    vertexColors:true,roughness:.249,metalness:.23,clearcoat:.83,clearcoatRoughness:.12,
  }));
  ctx.mats.badge=new T.MeshStandardMaterial({
    vertexColors:true,roughness:.31,metalness:.33,emissive:0x30312f,emissiveIntensity:.82,
  });
  ctx.mats.head.emissive.setHex(0xf5f5e3);
  ctx.mats.head.emissiveIntensity=1.39;
  ctx.mats.lens.emissiveIntensity=.39;
  ctx.mats.tail.emissive.setHex(0xff1c15);
  for(const z of [-axle,axle])for(const s of sides){
    const stub=node(root,s*(z<0?.832:.834),radius,z),hub=node(stub);
    const rim=wheel.clone();
    if(s<0)rim.rotation.y=PI;
    hub.add(rim);wheels.push({stub,hub,z,s});
  }
  underbody(p);coachwork(p,body);bonnet(p);cabin(p);frontEnd(p,body);rearEnd(p,body);
  p.finish(body);
  let pitch=0,roll=0,previous=0;
  return ({speed=0,steer=0,brake=false,dt=0,compressions=[]}={})=>{
    const acc=dt>.001?(speed-previous)/dt:0;
    previous=speed;
    const response=1-Math.exp(-dt*6.9);
    pitch+=(T.MathUtils.clamp(acc*.0029,-.032,.03)-pitch)*response;
    roll+=(T.MathUtils.clamp(speed*speed*Math.tan(steer)*.00143,-.048,.048)-roll)*response;
    body.rotation.set(pitch,0,roll);
    const tangent=Math.tan(steer);
    wheels.forEach(({stub,hub,z,s},i)=>{
      stub.position.y=radius+T.MathUtils.clamp(compressions[i]||0,-.101,.08);
      // Ackermann steering with a 2.85 m wheelbase.
      stub.rotation.y=z<0?-Math.atan(tangent/(1-s*tangent*.832/(2*axle))):0;
      hub.rotation.x-=speed*dt/radius;
    });
    ctx.mats.tail.emissiveIntensity=brake?4.35:.81;
  };
}
