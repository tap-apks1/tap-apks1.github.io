import{D as e,E as t,G as n,N as r,O as i,_ as a,u as o}from"./core-BnValYRQ.js";import{d as s,g as c,s as l}from"./filmCache-BsxGelTR.js";import{Mt as u,U as d,X as f,Zn as p,hr as m,w as h}from"./three.core-C_RNi_yL.js";import{F as g,L as _}from"./index-CjgEwQlO.js";var v=(()=>{let v=null,y=null,b=null,x=[],S=null;function C(){if(typeof document>`u`)return null;let e=document.getElementById(`sw-credits-card`);if(e&&e.querySelector(`#sw-credits-rings`)){let t=e.querySelector(`#sw-credits-rings`),n=e.querySelector(`#sw-credits-enemies`),r=e.querySelector(`#sw-credits-parries`);return t&&(t.textContent=String(s.ringsFlownThrough)),n&&(n.textContent=String(s.enemiesDefeated)),r&&(r.textContent=String(s.parriesLanded)),e.hidden=!1,e}if(!e){let t=document.getElementById(`ui`);if(!t)return null;e=document.createElement(`div`),e.id=`sw-credits-card`,e.className=`sw-credits-card`,e.setAttribute(`data-ui-interactive`,`true`),t.appendChild(e)}return e.innerHTML=`
      <div class="sw-credits-stamp">The Great Ring is mended</div>
      <h2 class="sw-credits-word">SKYWAKE</h2>
      <p class="sw-credits-quote">
        “And the sky held together for another year. Because not one voice was missing.”
      </p>

      <div class="sw-eyecatch-stats">
        <div class="sw-stat-box">
          <div id="sw-cred-rings" class="sw-stat-val">${s.ringsFlownThrough}</div>
          <div class="sw-stat-lbl">Rings flown</div>
        </div>
        <div class="sw-stat-box">
          <div id="sw-cred-foes" class="sw-stat-val">${s.enemiesDefeated}</div>
          <div class="sw-stat-lbl">Foes cleared</div>
        </div>
        <div class="sw-stat-box">
          <div id="sw-cred-parries" class="sw-stat-val">${s.parriesLanded}</div>
          <div class="sw-stat-lbl">Parries</div>
        </div>
      </div>

      <div class="sw-credits-cast">
        <div><strong>KITE &amp; MO</strong><span>The late voices</span></div>
        <div><strong>GRAN</strong><span>Storyteller of Dawn Reef</span></div>
        <div><strong>THE TALLWALKERS &amp; STORM SERPENT</strong><span>Guardians of the sky</span></div>
      </div>

      <div class="sw-credits-byline">Every line of code by Gemini 4 Argon</div>

      <button id="sw-fly-again-btn" data-ui-interactive="true" class="sw-primary-btn" type="button">
        FLY AGAIN
      </button>
    `,e.hidden=!1,e.querySelector(`#sw-fly-again-btn`)?.addEventListener(`click`,t=>{t.stopPropagation(),e.hidden=!0,c.emit(`sfx:play`,{name:`ui_click`,intensity:.9}),c.emit(`sfx:play`,{name:`manta_wake`,intensity:1}),o.loadAct(1)}),e}function w(t,r){let a=n[4],o=e({color:a.rockColor}),c=e({color:a.rockCapColor}),l=s.isLite?14:24,d=i(new h(6.5,11.5,78,16,8),1.8,.16,51.3),g=i(new p(9,14,10),1.2,.22,19.7);g.scale(1.3,.45,1.3);let _=new f(d,o,l),v=new f(g,c,l),y=new u,b=new m;for(let e=0;e<l;e++){let t=e/l*r.totalLength,n=(e%2==0?-1:1)*(42+e%4*18);r.localToWorld(t,n,-26,b);let i=.85+e%3*.28;y.position.copy(b),y.rotation.set(0,e*1.1,0),y.scale.set(i,i,i),y.updateMatrix(),_.setMatrixAt(e,y.matrix),y.position.set(b.x,b.y+39*i,b.z),y.scale.setScalar(i*.95),y.updateMatrix(),v.setMatrixAt(e,y.matrix)}_.instanceMatrix.needsUpdate=!0,v.instanceMatrix.needsUpdate=!0,t.add(_,v)}return{actId:4,enter(e){x=[];let i=r(4);s.babyMantaRescued=!0,s.bossActive=!1,s.song=100,s.ringMendProgress=1,a.sky?.applyActPalette(4,n[4],1),a.sky?.setRingMendProgress(1),c.emit(`babyManta:rescued`,{s:0}),l.playMusicCue(`finale`,!1),l.playAmbienceCue(`ring`),l.playVoice(`gran_12`);let o=a.getEnvironmentFactory(4)??a.getEnvironmentFactory(3);o?v=o(e.scene,e.actGroup):(v=null,w(e.actGroup,i)),e.actGroup.add(i.createWindRibbonMesh(20,i.totalLength-40,-5,-1.5,3.2,16773832),i.createWindRibbonMesh(20,i.totalLength-40,5,-1,2.8,7336658));for(let n=1;n<=8;n++){let r=i.totalLength/9*n,a=Math.sin(n*1.4)*9,o=2+Math.cos(n*1.1)*3,s=t(5,.15,!0),c=i.getFrameAt(r);i.localToWorld(r,a,o,s.position),s.lookAt(s.position.clone().add(c.tangent)),e.actGroup.add(s),x.push({s:r,mesh:s,collected:!1,cooldown:0})}let u=s.isLite?64:120;if(a.herdFactory)y=a.herdFactory(u),e.actGroup.add(y.group);else{let t=new d,n=s.isLite?10:18,r=[];for(let e=0;e<n;e++){let n=g();n.group.scale.setScalar(1.2+e%3*.3),t.add(n.group),r.push(n)}e.actGroup.add(t),y={group:t,update(e,t){r.forEach((n,r)=>{let a=(s.s+r*28+20)%i.totalLength,o=(r%2==0?-1:1)*(10+r%5*4.5),c=-2+r%4*3.5+Math.sin(t*2+r)*1.2,l=i.getFrameAt(a);i.localToWorld(a,o,c,n.group.position),n.group.lookAt(n.group.position.clone().add(l.tangent)),n.update(e,t+r*.4)})}}}a.stormSerpentFactory&&(b=a.stormSerpentFactory(),b.setCalm?.(!0),i.localToWorld(120,-24,10,b.group.position),e.actGroup.add(b.group)),S=C()},update(e,t,n){if(v?.update(e,t),y?.update(e,t),b){let n=r(4),i=(s.s+45)%n.totalLength,a=n.getFrameAt(i);n.localToWorld(i,-24+Math.sin(t*.6)*8,8+Math.cos(t*.5)*4,b.group.position),b.group.lookAt(b.group.position.clone().add(a.tangent)),b.update(e,t)}s.song<100&&s.addSong(100);for(let n=0;n<x.length;n++){let r=x[n];if(r.mesh.rotation.z=t*(n%2==0?1.4:-1.4),r.cooldown>0)r.cooldown-=e,r.cooldown<=0&&(r.collected=!1,r.mesh.visible=!0);else if(!r.collected&&r.mesh.position.distanceTo(s.position)<8.5){r.collected=!0,r.cooldown=6,r.mesh.visible=!1,s.ringsFlownThrough+=1,s.boostEnergy=100,c.emit(`player:ringGate`,{s:r.s,index:n}),c.emit(`sfx:play`,{name:`ring_gate`,intensity:.9,detune:n%5*100});let e=document.getElementById(`sw-credits-rings`)??document.getElementById(`sw-cred-rings`);e&&(e.textContent=String(s.ringsFlownThrough))}}},dispose(e){S&&(S.hidden=!0);let t=typeof document<`u`?document.getElementById(`sw-credits-card`):null;t&&(t.hidden=!0),v?.dispose?.(),v=null,y?.dispose?.(),y=null,b?.dispose?.(),b=null,x=[],_(e.actGroup),e.actGroup.clear()}}})();function y(){a.registerAct(4,v)}export{y as register};