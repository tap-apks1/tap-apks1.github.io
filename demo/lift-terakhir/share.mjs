// The site and the game use the same short result codes. Only the outcome,
// count and character artwork are encoded. No screenshot or seed is sent.
const base='https://tesaguridesu.com/games/fiftieth-floor/';
const copy={
 ja:{
  title:'最後のエレベーター',locale:'ja_JP',tag:'#最後のエレベーター',
  perfect:'『最後のエレベーター』で全員生還。',
  escape:n=>'『最後のエレベーター』で脱出成功。'+n+'人救助できた。',
  loss:'『最後のエレベーター』で脱出失敗。襲われてしまった。',
  exit:'救助した人がエレベーターを降り、明かりの差す出口へ向かう。',
  empty:'誰もいない1階の出口に光が差している。',
  face:'襲ってきた化け物の顔が赤黒く浮かび上がる。'
 },
 en:{
  title:'The Last Elevator',locale:'en_US',tag:'#TheLastElevator',
  perfect:'Everyone made it out alive in The Last Elevator.',
  escape:n=>'I escaped in The Last Elevator and rescued '+n+(n===1?' person.':' people.'),
  loss:'I didn’t make it out of The Last Elevator. A monster got me.',
  exit:'The elevator doors open onto the survivors heading for daylight.',
  empty:'Daylight falls across the empty lobby.',
  face:'The face of the attacking monster emerges from the dark in deep red.'
 },
 ko:{
  title:'마지막 엘리베이터',locale:'ko_KR',tag:'#마지막엘리베이터',
  perfect:'『마지막 엘리베이터』에서 전원 생환.',
  escape:n=>'『마지막 엘리베이터』에서 탈출 성공. '+n+'명을 구했다.',
  loss:'『마지막 엘리베이터』에서 탈출 실패. 괴물에게 습격당했다.',
  exit:'구조된 사람들이 엘리베이터에서 내려 빛이 비치는 출구로 향한다.',
  empty:'아무도 없는 1층 출구에 빛이 비친다.',
  face:'덮쳐 온 괴물의 얼굴이 어둠 속에서 검붉게 떠오른다.'
 },
 'zh-Hans':{
  title:'最后一部电梯',locale:'zh_CN',tag:'#最后一部电梯',
  perfect:'《最后一部电梯》全员生还。',
  escape:n=>'《最后一部电梯》逃脱成功。救出了'+n+'人。',
  loss:'《最后一部电梯》逃脱失败。遭到了怪物袭击。',
  exit:'获救的人走出电梯，奔向透着光的出口。',empty:'光线照进空无一人的一楼大厅。',
  face:'袭击者的脸在黑暗中泛着暗红色的光。'
 },
 'zh-Hant':{
  title:'最後一部電梯',locale:'zh_TW',tag:'#最後一部電梯',
  perfect:'《最後一部電梯》全員生還。',
  escape:n=>'《最後一部電梯》逃脫成功。救出了'+n+'人。',
  loss:'《最後一部電梯》逃脫失敗。遭到了怪物襲擊。',
  exit:'獲救的人走出電梯，奔向透著光的出口。',empty:'光線照進空無一人的一樓大廳。',
  face:'襲擊者的臉在黑暗中泛著暗紅色的光。'
 }
};

const previews={
 ja:['50階から1階へ。逃げてくる人を乗せたら、背後の化け物が飛び込む前に「閉」を押そう。15人全員を救えるか。','閉まりかけたエレベーターの扉の隙間から、化け物が笑いかけている。'],
 en:['Ride from floor 50 to floor 1. Let the survivors in, then shut the doors before the monsters catch up. Can you save all 15?','A monster grins through the gap between the closing elevator doors.'],
 ko:['50층에서 1층까지. 도망쳐 오는 사람을 태우고 뒤쫓는 괴물이 들이닥치기 전에 문을 닫으세요. 15명 모두 구할 수 있을까요?','닫히는 엘리베이터 문틈으로 괴물이 웃고 있다.'],
 'zh-Hans':['从50楼降到1楼。等逃命的人进来，赶在怪物追上前关门。你能救出全部15人吗？','电梯门即将合上，门缝里露出怪物的笑脸。'],
 'zh-Hant':['從50樓降到1樓。等逃命的人進來，趕在怪物追上前關門。你能救出全部15人嗎？','電梯門即將關上，門縫裡露出怪物的笑臉。']
};
export function gameCard(lang){
 if(!Object.hasOwn(previews,lang))return null;
 const {title,locale}=copy[lang], [description,alt]=previews[lang];
 return {title,locale,description,alt,url:base+'?lang='+lang,
  image:base+'media/fiftieth-floor-'+lang+'-link-card.jpg'};
}

// The four office disguises have two distinct paintings each.
export const faces=[
 'hasshaku','zombie','red-woman','anomaly','sack-head','split-face',
 'mirror-face','many-eyes','long-arms','back-bent','moth-host','crawler',
 'runner','three-faces','boilerman','veil-8',
 ...['brain','spiral','mouth','neck'].flatMap(id=>[id+'-0',id+'-1'])
];
export function attackerId(v){
 return v.kind==='mimic'?v.anomaly+'-'+v.look:v.archetype||v.kind;
}
export function resultKey(sim){
 if(sim.attack)return 'loss-'+attackerId(sim.attack);
 const n=sim.rescued.length;
 if(!n)return 'escape-0';
 return (n===15?'perfect':'escape-'+n)+'-'+sim.rescued.at(-1).look;
}
export function cardFor(lang,key){
 if(!Object.hasOwn(copy,lang)||typeof key!=='string')return null;
 const t=copy[lang];
 let image,description,alt;
 const group=/^(perfect|escape-([1-9]|1[0-4]))-([0-9])$/.exec(key);
 if(group){
  const n=group[1]==='perfect'?15:Number(group[2]);
  image=(n===15?'perfect':n===1?'solo':n===2?'pair':'group')+'-'+group[3];
  description=n===15?t.perfect:t.escape(n);
  alt=t.exit;
 }else if(key==='escape-0'){
  image='empty';description=t.escape(0);alt=t.empty;
 }else if(key.startsWith('loss-')&&faces.includes(key.slice(5))){
  image=key;description=t.loss;alt=t.face;
 }else return null;
 return {title:t.title,locale:t.locale,description,alt,text:description+' '+t.tag,
  url:base+'?lang='+lang+'&result='+key,
  image:base+'cards/v1/'+lang+'/'+image+'.jpg'};
}

export function tweetIntent(sim,lang){
 const card=cardFor(lang,resultKey(sim));
 const url=new URL('https://twitter.com/intent/tweet');
 url.searchParams.set('text',card.text);
 url.searchParams.set('url',card.url);
 return url.href;
}
