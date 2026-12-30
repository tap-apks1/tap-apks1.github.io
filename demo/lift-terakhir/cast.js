export const HUMAN_TYPES=['office-man','cardigan-woman','courier','elderly-man','elderly-woman','student','maintenance','nurse','security','young-man'];
export const PAINTED_MIMICS=['spiral','brain','neck','mouth'];
export const OTHER_MIMICS={veil:8};
export const MIMIC_TYPES=[...PAINTED_MIMICS,...Object.keys(OTHER_MIMICS)];
export const mimicLooks=id=>id in OTHER_MIMICS?[OTHER_MIMICS[id]]:[0,1];
export const ENTITY_ART={
 hasshaku:{atlas:'motion-hasshaku',height:1.38},
 zombie:{atlas:'motion-zombie',height:.98},
 'red-woman':{atlas:'motion-red-woman',height:1.03},
 anomaly:{atlas:'motion-anomaly',height:1.2},
 'sack-head':{atlas:'motion-sack-head',height:1.04},
 'split-face':{atlas:'motion-split-face',height:1.02},
 'mirror-face':{atlas:'motion-mirror-face',height:1.05},
 'many-eyes':{atlas:'motion-many-eyes',height:.98},
 'long-arms':{atlas:'motion-long-arms',height:1.08,wide:true,attackLift:.08},
 'back-bent':{atlas:'motion-back-bent',height:.72,wide:true,attackLift:.54},
 'moth-host':{atlas:'motion-moth-host',height:1.08,wide:true,attackLift:.08},
 crawler:{atlas:'motion-crawler',height:.68,wide:true,attackLift:.70}
};
export const ENTITY_TYPES=Object.keys(ENTITY_ART);
export const CORE_ENTITY_TYPES=ENTITY_TYPES.slice(0,4);
export const NEW_ENTITY_TYPES=ENTITY_TYPES.slice(4);
export const ENTITY_HEIGHT=Object.fromEntries(ENTITY_TYPES.map(key=>[key,ENTITY_ART[key].height]));
export function castVariant(visitor){if(visitor.kind==='entity')return ENTITY_TYPES.indexOf(visitor.archetype);if(visitor.kind==='runner')return 0;return visitor.kind==='mimic'?(OTHER_MIMICS[visitor.anomaly]??visitor.look%2):visitor.look%HUMAN_TYPES.length;}
