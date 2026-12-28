import{j as e,u as t}from"./core-BnValYRQ.js";import{c as n,d as r,g as i}from"./filmCache-BsxGelTR.js";import{_t as a,hr as o}from"./three.core-C_RNi_yL.js";import{a as s,i as c}from"./index-CjgEwQlO.js";var l={1:[`ACT I`,`DAWN REEF`],2:[`ACT II`,`UNDER THE CLOUDS`],3:[`ACT III`,`STORM PEAKS`]},u={S:`SONG OF THE DEEP`,A:`TRUE SKY RIDER`,B:`WIND-TOSSED`,C:`STILL LEARNING THE SONG`},d=2e4,f=e=>`url('${n(`ui/kit6/${e}`)}')`,p=`skywake-rank-card-styles`;function m(){if(document.getElementById(p))return;let e=document.createElement(`style`);e.id=p,e.textContent=`
    .sw-rank-up .sw-hud-left, .sw-rank-up .sw-hud-right, .sw-rank-up .sw-touch-left-dock, .sw-rank-up .sw-objective, .sw-rank-up .sw-top-right-dock, .sw-rank-up .sw-toast, .sw-rank-up .sw-lock-reticle, .sw-rank-up .sw-telegraph-layer, .sw-rank-up .sw-duet-strip, .sw-rank-up .sw-subtitle {
      opacity: 0 !important; pointer-events: none !important;
    }
    .sw-rank-card {
      position: absolute; z-index: 30; left: calc(var(--sw-edge) + 14px); top: 0; bottom: 0; margin: auto 0; height: fit-content;
      width: min(372px, 36vw); padding: 0 8px 0; text-align: center;
      border-style: solid; border-color: transparent;
      border-width: 64px 30px 84px;
      border-image: ${f(`scroll.webp`)} 200 100 150 fill / 128px 64px 96px stretch;
      filter: drop-shadow(0 14px 22px rgba(10, 14, 26, 0.45));
    }
    .sw-rank-card[hidden] { display: none; }
    .sw-rank-card .sw-card-head { margin: -96px -40px 0; height: 60px; }
    .sw-rank-card .sw-corner { top: -14px; }
    .sw-rank-card .sw-ribbon-banner { font-size: 23px; min-height: 42px; }
    .sw-rank-card.is-in { animation: sw-rank-card-in 0.45s ease-out both, sw-rank-thud 0.22s ease-out 0.47s; }
    @keyframes sw-rank-card-in { from { opacity: 0; margin-left: -18px; } to { opacity: 1; margin-left: 0; } }
    @keyframes sw-rank-thud { 0% { translate: 0 0; } 35% { translate: 0 3px; } 100% { translate: 0 0; } }
    .sw-rank-row { display: flex; align-items: center; justify-content: center; gap: 14px; margin: 0; }
    .sw-rank-stamp {
      position: relative; width: 96px; height: 96px; flex: none;
      background: ${f(`seal.webp`)} center / contain no-repeat;
      filter: drop-shadow(0 3px 3px rgba(60, 14, 6, 0.4));
      display: flex; align-items: center; justify-content: center;
      transform: rotate(-8deg);
    }
    .sw-rank-stamp span {
      font: 400 60px/1 var(--sw-font-display); margin-top: 6px;
      color: #ffd978; text-shadow: 0 2px 0 rgba(90, 20, 8, 0.95), 0 -1px 0 rgba(255, 240, 200, 0.4), 0 0 8px rgba(90, 20, 8, 0.5);
    }
    .sw-rank-card .sw-eyebrow { display: none; }
    .sw-rank-card.is-in .sw-rank-stamp { animation: sw-rank-stamp 0.32s cubic-bezier(0.5, 0, 0.75, 0) both 0.15s; }
    @keyframes sw-rank-stamp {
      0% { transform: scale(2.6) rotate(-24deg); opacity: 0; }
      70% { opacity: 1; }
      100% { transform: scale(1) rotate(-8deg); opacity: 1; }
    }
    .sw-rank-words { text-align: left; }
    .sw-rank-label { font: 400 18px/1 var(--sw-font-display); letter-spacing: 0.1em; color: var(--sw-parch-soft); }
    .sw-rank-verdict { font: 400 31px/0.98 var(--sw-font-display); letter-spacing: 0.03em; color: var(--sw-parch-ink); max-width: 7.5em; margin-top: 3px; }
    .sw-rank-card .sw-beads { margin: 8px 0 4px; }
    .sw-rank-stats { display: grid; grid-template-columns: 1fr; gap: 0; margin: 2px 4px 14px; text-align: left; }
    .sw-rank-stats .sw-stat-box {
      flex-direction: row; justify-content: flex-start; align-items: center; gap: 10px;
      padding: 4px 2px 3px; border-bottom: 1px dashed rgba(122, 87, 52, 0.35);
    }
    .sw-rank-stats .sw-stat-txt { display: flex; flex: 1; min-width: 0; align-items: baseline; justify-content: space-between; gap: 8px; }
    .sw-rank-stats .sw-stat-lbl { font: 400 19px/1 var(--sw-font-display); letter-spacing: 0.04em; color: var(--sw-parch-soft); white-space: nowrap; }
    .sw-rank-stats .sw-stat-val { font: 400 24px/1 var(--sw-font-display); color: var(--sw-parch-ink); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .sw-rank-stats .sw-stat-ico { width: 38px; height: 36px; }
    .sw-rank-actions { justify-content: center; flex-wrap: nowrap; }
    .sw-rank-actions .sw-primary-btn { flex: 1 1 150px; min-width: 0; padding: 4px 14px 0; font-size: 25px; }
    .sw-rank-actions .sw-secondary-btn { flex: 0 1 auto; font-size: 20px; }
    .sw-share-preview {
      position: absolute; inset: 0; z-index: 40; display: flex; flex-direction: column; align-items: center; justify-content: center;
      gap: 14px; padding: var(--sw-top) var(--sw-edge-r) var(--sw-bottom) var(--sw-edge);
      background: radial-gradient(ellipse at 50% 45%, rgba(10, 16, 30, 0.78) 0%, rgba(10, 16, 30, 0.94) 100%);
    }
    .sw-share-preview[hidden] { display: none; }
    .sw-share-preview img { max-width: min(900px, 94vw); max-height: 62vh; border: 4px solid #f3e2bc; box-shadow: 0 12px 40px rgba(0, 0, 0, 0.6); }
    .sw-share-hint { margin: 0; font: 500 17px/1.4 var(--sw-font-body); color: var(--sw-bone-dim); text-align: center; }
    .sw-share-actions { display: flex; flex-wrap: wrap; gap: 10px; justify-content: center; }
    .sw-share-actions a { text-decoration: none; display: inline-flex; align-items: center; }
    @media (max-width: 640px) {
      .sw-rank-card {
        top: calc(var(--sw-top) + 30px); bottom: auto; left: 10px; right: 10px; width: auto; height: auto; margin: 0; transform: none;
        border-width: 52px 22px 66px; border-image-width: 112px 56px 84px; padding: 0 2px;
      }
      .sw-rank-card .sw-card-head { margin: -74px -30px -2px; height: 54px; }
      .sw-rank-card .sw-corner { width: 64px; height: 51px; top: -10px; }
      .sw-rank-card .sw-corner-l { left: -6px; }
      .sw-rank-card .sw-corner-r { right: -6px; }
      .sw-rank-card .sw-ribbon-banner { font-size: 21px; min-height: 38px; }
      .sw-rank-row { gap: 10px; }
      .sw-rank-stamp { width: 70px; height: 70px; }
      .sw-rank-stamp span { font-size: 44px; }
      .sw-rank-label { font-size: 16px; }
      .sw-rank-verdict { font-size: 25px; max-width: none; }
      .sw-rank-card .sw-beads { margin: 4px 0 2px; }
      .sw-rank-stats { grid-template-columns: 1fr 1fr; gap: 0 10px; margin: 0 0 8px; }
      .sw-rank-stats .sw-stat-box { padding: 2px 0; gap: 5px; }
      .sw-rank-stats .sw-stat-txt { flex-direction: column; align-items: flex-start; gap: 1px; }
      .sw-rank-stats .sw-stat-ico { width: 26px; height: 25px; }
      .sw-rank-stats .sw-stat-lbl { font-size: 13.5px; }
      .sw-rank-stats .sw-stat-val { font-size: 18px; }
      .sw-rank-actions .sw-primary-btn { font-size: 23px; padding: 4px 8px 0; }
      .sw-rank-actions .sw-secondary-btn { font-size: 18px; padding: 4px 8px 0; }
    }
    @media (max-height: 460px) {
      .sw-rank-card {
        top: 0; bottom: 0; margin: auto 0; height: fit-content; left: calc(var(--sw-edge) + 6px); right: auto; width: min(380px, 46vw); transform: none;
        max-height: calc(100% - 12px);
        border-width: 42px 20px 44px; border-image-width: 88px 46px 66px; padding: 0 2px;
      }
      .sw-rank-card .sw-card-head { margin: -54px -26px -4px; height: 46px; }
      .sw-rank-card .sw-corner { width: 56px; height: 45px; top: -8px; }
      .sw-rank-card .sw-ribbon-banner { font-size: 19px; min-height: 34px; }
      .sw-rank-row { gap: 10px; justify-content: flex-start; }
      .sw-rank-stamp { width: 52px; height: 52px; }
      .sw-rank-stamp span { font-size: 32px; margin-top: 3px; }
      .sw-rank-label { font-size: 14px; }
      .sw-rank-verdict { font-size: 21px; margin-top: 1px; max-width: none; }
      .sw-rank-card .sw-beads { display: none; }
      .sw-rank-stats { grid-template-columns: 1fr 1fr; margin: 4px 0 6px; gap: 0 10px; }
      .sw-rank-stats .sw-stat-box { padding: 1px 0; gap: 5px; }
      .sw-rank-stats .sw-stat-ico { width: 20px; height: 19px; }
      .sw-rank-stats .sw-stat-txt { flex-direction: row; justify-content: space-between; align-items: baseline; flex: 1; gap: 4px; }
      .sw-rank-card { width: min(400px, 47vw); }
      .sw-rank-stats .sw-stat-lbl { font-size: 13px; }
      .sw-rank-stats .sw-stat-val { font-size: 15px; }
      .sw-rank-actions .sw-primary-btn, .sw-rank-actions .sw-secondary-btn { min-height: 44px; font-size: 19px; padding: 3px 8px 0; }
    }
    @media (max-height: 460px) and (max-width: 640px) {
      .sw-rank-card { left: 8px; right: 8px; width: auto; top: 4px; bottom: auto; margin: 0; height: auto; transform: none; max-height: none;
        border-width: 36px 16px 34px; border-image-width: 70px 36px 52px; }
      .sw-rank-card .sw-card-head { margin: -44px -20px -6px; height: 40px; }
      .sw-rank-card .sw-corner { display: none; }
      .sw-rank-card .sw-ribbon-banner { font-size: 17px; min-height: 30px; }
      .sw-rank-stamp { width: 44px; height: 44px; }
      .sw-rank-stamp span { font-size: 27px; }
      .sw-rank-verdict { font-size: 19px; }
      .sw-rank-stats { grid-template-columns: 1fr 1fr 1fr; gap: 0 8px; margin: 2px 0 4px; }
      .sw-rank-stats .sw-stat-ico { display: none; }
      .sw-rank-stats .sw-stat-txt { flex-direction: column; align-items: flex-start; gap: 0; }
      .sw-rank-stats .sw-stat-lbl { font-size: 11.5px; }
      .sw-rank-stats .sw-stat-val { font-size: 14px; }
    }
    @media (min-width: 1680px) and (min-height: 940px) {
      .sw-rank-card { zoom: 1.15; }
    }
    @media (prefers-reduced-motion: reduce) {
      .sw-rank-card.is-in, .sw-rank-card.is-in .sw-rank-stamp { animation: none !important; }
    }
  `,document.head.appendChild(e)}function h(){return`https://app.usecrayon.ai/play/992c2130-43da-416b-a577-aed9514d3057`}function g(e){let[t,n]=l[e.actId]??[``,``],r=e.stats.slice(0,3).map(e=>`${e.label.toLowerCase()} ${e.value}`).join(` · `);return`I flew SKYWAKE ${t}: ${n.toLowerCase()} and ranked ${e.rank} (${r}).`}function _(e){m();let n=document.createElement(`div`);n.id=`sw-rank-card`,n.className=`sw-rank-card sw-parch`,n.dataset.uiInteractive=`true`,n.hidden=!0,n.innerHTML=`
    <div class="sw-card-head"><span class="sw-corner sw-corner-l"></span><div class="sw-ribbon-banner"><span id="sw-rank-eyebrow"></span></div><span class="sw-corner sw-corner-r"></span></div>
    <div class="sw-rank-row">
      <div id="sw-rank-stamp" class="sw-rank-stamp"><span>A</span></div>
      <div class="sw-rank-words">
        <div class="sw-rank-label">RANK</div>
        <div id="sw-rank-verdict" class="sw-rank-verdict"></div>
      </div>
    </div>
    <div class="sw-beads" aria-hidden="true"></div>
    <div id="sw-rank-stats" class="sw-eyecatch-stats sw-rank-stats"></div>
    <div class="sw-end-actions sw-rank-actions">
      <button id="sw-rank-continue" class="sw-primary-btn" type="button"><span>CONTINUE</span></button>
      <button id="sw-rank-share" class="sw-secondary-btn" type="button">SHARE CARD</button>
    </div>`,e.appendChild(n);let r=document.createElement(`div`);r.className=`sw-share-preview`,r.dataset.uiInteractive=`true`,r.hidden=!0,r.innerHTML=`
    <img id="sw-share-img" alt="SKYWAKE rank card" />
    <p class="sw-share-hint">Hold the image to save it, then post it with the link.</p>
    <div class="sw-share-actions">
      <a id="sw-share-save" class="sw-secondary-btn" download="skywake-rank.png">SAVE IMAGE</a>
      <button id="sw-share-copy" class="sw-secondary-btn" type="button">COPY POST</button>
      <button id="sw-share-close" class="sw-primary-btn" type="button"><span>DONE</span></button>
    </div>`,e.appendChild(r);let a=(e,t=n)=>t.querySelector(e),o=null,c=null,f=null,p=null,_=0,b=``,S=()=>{window.clearTimeout(_),n.hidden=!0,r.hidden=!0,e.classList.remove(`sw-rank-up`);let t=p;p=null,t?.()};i.on(`act:rank`,r=>{o=r,c=v(),f=y();let[m,h]=l[r.actId]??[``,``];a(`#sw-rank-eyebrow`).textContent=m?`${m} · ${h}`:`SKYWAKE`;let g=a(`#sw-rank-stamp`);g.dataset.rank=r.rank,g.querySelector(`span`).textContent=r.rank,a(`#sw-rank-verdict`).textContent=u[r.rank],a(`#sw-rank-stats`).innerHTML=r.stats.slice(0,6).map(e=>`<div class="sw-stat-box">${s(e.label)}<div class="sw-stat-txt"><div class="sw-stat-lbl">${e.label}</div><div class="sw-stat-val">${e.value}</div></div></div>`).join(``),n.hidden=!1,e.classList.add(`sw-rank-up`),n.classList.remove(`is-in`),n.offsetWidth,n.classList.add(`is-in`),b&&URL.revokeObjectURL(b),b=``,t.hold(new Promise(e=>{p=e,_=window.setTimeout(S,d)})),window.setTimeout(()=>i.emit(`sfx:play`,{name:`ring_gate`,intensity:1,detune:r.rank===`S`?900:500}),450)}),i.on(`act:change`,()=>{n.hidden&&r.hidden||S()}),a(`#sw-rank-continue`).addEventListener(`click`,e=>{e.stopPropagation(),i.emit(`sfx:play`,{name:`ui_click`,intensity:1}),S()});let C=a(`#sw-rank-share`);C.addEventListener(`click`,async e=>{if(e.stopPropagation(),o){i.emit(`sfx:play`,{name:`ui_click`,intensity:.8}),window.clearTimeout(_),C.disabled=!0;try{let e=await x(o,c,f);if(!e)return;let t=new File([e],`skywake-act${o.actId}-rank-${o.rank}.png`,{type:`image/png`}),n=g(o),i=navigator;if(typeof i.share==`function`&&i.canShare?.({files:[t]}))try{await i.share({files:[t],text:`${n} ${h()}`});return}catch(e){if(e?.name===`AbortError`)return}b=URL.createObjectURL(e),a(`#sw-share-img`,r).src=b,a(`#sw-share-save`,r).href=b,r.hidden=!1}finally{C.disabled=!1}}}),a(`#sw-share-copy`,r).addEventListener(`click`,e=>{if(e.stopPropagation(),!o)return;let t=e.currentTarget;navigator.clipboard?.writeText(`${g(o)} ${h()}`).then(()=>{t.textContent=`COPIED`,window.setTimeout(()=>t.textContent=`COPY POST`,1600)}).catch(()=>{})}),a(`#sw-share-close`,r).addEventListener(`click`,e=>{e.stopPropagation(),r.hidden=!0,_=window.setTimeout(S,d)})}function v(){try{e.render();let t=e.renderer.domElement,n=document.createElement(`canvas`),r=Math.min(1,1600/Math.max(1,t.width,t.height));return n.width=Math.round(t.width*r),n.height=Math.round(t.height*r),n.getContext(`2d`)?.drawImage(t,0,0,n.width,n.height),n}catch{return null}}function y(){try{let t=e.camera,n=new o().copy(r.position).project(t);return n.z<=-1||n.z>=1?null:[a.clamp(n.x*.5+.5,0,1),a.clamp(-n.y*.5+.5,0,1)]}catch{return null}}function b(e){return new Promise(t=>{let n=new Image;n.onload=()=>t(n),n.onerror=()=>t(null),n.src=e})}async function x(e,t,r){let i=1200,a=document.createElement(`canvas`);a.width=i,a.height=675;let o=a.getContext(`2d`);if(!o)return null;let s=e=>b(n(`ui/kit6/${e}`)),d=e.stats.slice(0,6),[f,p,m,g,_,v,y,x,...T]=await Promise.all([s(`scroll.webp`),s(`ribbon.webp`),s(`corner-l.webp`),s(`corner-r.webp`),s(`seal.webp`),s(`logo.webp`),s(`beads-l.webp`),s(`beads-r.webp`),...d.map(e=>{let t=c(e.label);return t?s(`${t}.webp`):Promise.resolve(null)}),document.fonts.load(`400 40px "Mouse Memoirs"`).catch(()=>null),document.fonts.load(`500 20px "Alegreya Sans"`).catch(()=>null)]),E=`#4a2f1a`,D=`#7a5734`,O=`#ffd978`,k=e=>`400 ${e}px "Mouse Memoirs", "Arial Narrow", sans-serif`;if(o.fillStyle=`#0f1c33`,o.fillRect(0,0,i,675),t&&t.width>0){let e=t.width,n=t.height,a=(r?.[0]??.5)*e,s=(r?.[1]??.55)*n,c=document.createElement(`canvas`);c.width=48,c.height=Math.max(1,Math.round(48*n/e)),c.getContext(`2d`)?.drawImage(t,0,0,c.width,c.height);let l=Math.max(i/e,675/n);o.imageSmoothingEnabled=!0,o.drawImage(c,(i-e*l)/2,(675-n*l)/2,e*l,n*l),o.fillStyle=`rgba(12,20,38,0.45)`,o.fillRect(0,0,i,675);let u=Math.max(700/e,675/n)*1.08,d=850-a*u,f=364.5-s*u;d=Math.min(500,Math.max(i-e*u,d)),f=Math.min(0,Math.max(675-n*u,f)),o.save(),o.beginPath(),o.rect(460,0,740,675),o.clip(),o.drawImage(t,d,f,e*u,n*u),o.restore();let p=o.createLinearGradient(460,0,580,0);p.addColorStop(0,`rgba(15,28,51,0.95)`),p.addColorStop(1,`rgba(15,28,51,0)`),o.fillStyle=p,o.fillRect(460,0,120,675)}let A=o.createRadialGradient(i*.72,337.5,675*.35,i*.72,337.5,641.25);if(A.addColorStop(0,`rgba(0,0,0,0)`),A.addColorStop(1,`rgba(8,12,24,0.4)`),o.fillStyle=A,o.fillRect(0,0,i,675),f){let e=document.createElement(`canvas`);e.width=452,e.height=645;let t=e.getContext(`2d`);t&&S(t,f,[200,100,150,100],0,0,452,645,.729),o.save(),o.shadowColor=`rgba(8,12,24,0.55)`,o.shadowBlur=26,o.shadowOffsetY=10,o.drawImage(e,34,22),o.restore()}else o.fillStyle=`#ecd5a3`,o.fillRect(34,22,452,645);let[j,M]=l[e.actId]??[``,``];if(p&&C(o,p,72,64,28,392,58),o.textAlign=`center`,o.textBaseline=`middle`,o.fillStyle=O,o.font=k(31),o.fillText(j?`${j} · ${M}`:`SKYWAKE`,260,59),m&&o.drawImage(m,14,10,96,77),g&&o.drawImage(g,410,10,96,77),v){let e=196*v.height/v.width;o.drawImage(v,162,96,196,e)}_&&(o.save(),o.translate(152,290),o.rotate(-.14),o.shadowColor=`rgba(60,14,6,0.4)`,o.shadowBlur=8,o.shadowOffsetY=3,o.drawImage(_,-54,-54,108,108),o.font=k(70),o.shadowColor=`rgba(90,20,8,0.95)`,o.shadowBlur=2,o.shadowOffsetY=2,o.fillStyle=O,o.fillText(e.rank,0,6),o.restore()),o.textAlign=`left`,o.textBaseline=`alphabetic`,o.fillStyle=D,o.font=k(22),o.fillText(`RANK`,224,270),o.fillStyle=E,o.font=k(36),w(o,u[e.rank],224,304,232,34),y&&x&&(o.drawImage(y,70,352,180,14),o.drawImage(x,270,352,180,14)),d.forEach((e,t)=>{let n=t%2,r=Math.floor(t/2),i=78+n*186,a=382+r*56,s=T[t],c=s?i+46:i;s&&o.drawImage(s,i,a,40,40*s.height/s.width),o.textAlign=`left`,o.fillStyle=D,o.font=k(19),o.fillText(e.label.toUpperCase(),c,a+16);let l=28;for(o.font=k(l);l>16&&o.measureText(e.value).width>178-(c-i);)o.font=k(--l);o.fillStyle=E,o.fillText(e.value,c,a+42)}),o.textAlign=`right`,o.fillStyle=`rgba(248,236,210,0.95)`,o.shadowColor=`rgba(8,12,24,0.8)`,o.shadowBlur=6,o.font=k(26);let N=h().replace(/^https?:\/\//,``).replace(/\/$/,``);return o.fillText(`PLAY  ·  ${N.toUpperCase()}`,1170,649),o.shadowColor=`transparent`,new Promise(e=>a.toBlob(t=>e(t),`image/png`))}function S(e,t,n,r,i,a,o,s){let[c,l,u,d]=n,f=t.width,p=t.height,m=[Math.round(r),Math.round(r+d*s),Math.round(r+a-l*s),Math.round(r+a)],h=[Math.round(i),Math.round(i+c*s),Math.round(i+o-u*s),Math.round(i+o)],g=[0,d,f-l],_=[d,f-d-l,l],v=[0,c,p-u],y=[c,p-c-u,u];for(let n=0;n<3;n++)for(let r=0;r<3;r++){let i=+(r<2),a=+(n<2);e.drawImage(t,g[r],v[n],_[r],y[n],m[r],h[n],m[r+1]-m[r]+i,h[n+1]-h[n]+a)}}function C(e,t,n,r,i,a,o){let s=Math.round(n*o/t.height),c=Math.round(r),l=Math.round(a),u=Math.round(i),d=Math.round(o);e.drawImage(t,0,0,n,t.height,c,u,s+1,d),e.drawImage(t,n,0,t.width-2*n,t.height,c+s,u,l-2*s+1,d),e.drawImage(t,t.width-n,0,n,t.height,c+l-s,u,s,d)}function w(e,t,n,r,i,a){let o=t.split(` `),s=``;for(let t of o){let o=s?`${s} ${t}`:t;e.measureText(o).width>i&&s?(e.fillText(s,n,r),s=t,r+=a):s=o}s&&e.fillText(s,n,r)}export{_ as initRankCard};