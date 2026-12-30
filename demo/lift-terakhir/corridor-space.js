// Measured against each scenery plate. Lateral distance is a world-space lane,
// projected with depth, so distant bodies cannot stand on a wall or wheelchair.
export const CORRIDOR_SPACE={
 office:{key:'office',horizonX:.524,horizonY:.382,frontLeft:.232,frontRight:.666,scale:1.48},
 ward:{key:'ward',horizonX:.516,horizonY:.370,frontLeft:.230,frontRight:.666,scale:1.48},
 service:{key:'service',horizonX:.505,horizonY:.374,frontLeft:.235,frontRight:.663,scale:1.42},
 apartment:{key:'apartment',horizonX:.518,horizonY:.376,frontLeft:.232,frontRight:.666,scale:1.48},
 hotel:{key:'hotel',horizonX:.520,horizonY:.377,frontLeft:.232,frontRight:.666,scale:1.48},
 plant:{key:'plant',horizonX:.520,horizonY:.374,frontLeft:.232,frontRight:.666,scale:1.48},
 archive:{key:'archive',horizonX:.520,horizonY:.379,frontLeft:.232,frontRight:.666,scale:1.48},
 exitLobby:{key:'exitLobby',horizonX:.505,horizonY:.370,frontLeft:.235,frontRight:.660,scale:1.48}
};
// Spread the seven usable apartment entrances along the descent. Keep the
// same floor plan for passing windows, ordinary stops and room encounters.
const hallways=[
 /*  2– 7 */ 'plant','hotel','ward','apartment','office','office',
 /*  8–13 */ 'archive','archive','archive','apartment','ward','ward',
 /* 14–19 */ 'hotel','hotel','hotel','apartment','plant','plant',
 /* 20–25 */ 'service','service','service','apartment','archive','office',
 /* 26–31 */ 'office','office','office','apartment','archive','archive',
 /* 32–37 */ 'ward','ward','ward','apartment','hotel','hotel',
 /* 38–43 */ 'plant','plant','apartment','office','service','service',
 /* 44–50 */ 'plant','apartment','apartment','office','office','office','archive'
];
export function corridorKey(floor,deep=false){
 if(floor===1)return 'exitLobby';
 const key=hallways[floor-2];
 return deep&&key==='service'?'plant':key;
}
export function corridorSpace(floor,deep=false){return CORRIDOR_SPACE[corridorKey(floor,deep)];}
export function floorBounds(space,y){
 const t=Math.max(0,(y-space.horizonY)/(1-space.horizonY));
 let left=space.horizonX+(space.frontLeft-space.horizonX)*t,right=space.horizonX+(space.frontRight-space.horizonX)*t;
 // The hospital chair occupies the left edge of the middle ground.
 if(space.key==='ward'&&y>=.485&&y<=.585)left=Math.max(left,.453);
 if(space.key==='service'&&y>=.50&&y<=.68){left=Math.max(left,.425);right=Math.min(right,.565);}
 return {left,right};
}
export function projectOnFloor(space,depth,lane=0){
 const height=space.scale/depth,foot=space.horizonY+.95*height,bounds=floorBounds(space,foot),margin=height*.062+.004;
 const x=space.horizonX+lane/1.7*height*(360/640);
 return {height,foot,x:Math.max(bounds.left+margin,Math.min(bounds.right-margin,x)),depth,bounds};
}
