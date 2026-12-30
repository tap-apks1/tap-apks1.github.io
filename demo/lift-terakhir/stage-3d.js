// Fixed low-resolution lens. Z points down the corridor, Y points up.
export const F=310,CX=328,CY=134,EYE=1.57,DOOR=1.17,STOREY=3.65;
export function unproject(x,y,z){return [(x-CX)*z/F,EYE+(CY-y)*z/F,z];}
const lens=`
uniform vec3 camera;
uniform vec3 framing;
vec4 project(vec3 p){
 vec3 v=p-camera;
 vec2 centre=vec2(328.,134.)+vec2(camera.x,-camera.y)*310./1.17;
 vec2 pixel=centre*v.z+vec2(v.x,1.57-v.y)*310.*(1.-camera.z/1.17);
 vec2 clip=vec2(pixel.x/320.-v.z,v.z-pixel.y/180.);
 clip=clip*framing.z+framing.xy*v.z/vec2(320.,-180.);
 return vec4(clip,v.z*1.005-.1604,v.z);
}`;
const vertex=`
attribute vec3 point;
attribute vec3 tex;
attribute vec2 material;
uniform vec3 offset;
uniform float hinge;
varying vec3 uv;
varying vec2 mat;
varying vec3 world;
`+lens+`
void main(){
 uv=tex;mat=material;world=point;
  vec3 p=point;
 if(hinge!=0.)p.xz=mat2(cos(hinge),-sin(hinge),sin(hinge),cos(hinge))*point.xz;
 gl_Position=project(p+offset);
}`;
const fragment=`precision highp float;
uniform sampler2D picture;
uniform sampler2D reflected;
uniform float exposure;
uniform float reflection;
uniform float grain;
uniform vec3 camera;
varying vec3 uv;
varying vec2 mat;
varying vec3 world;
float noise(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711,.00584))));}
void main(){
 float kind=mat.x;
 vec2 v=uv.xy/uv.z;
 float alpha=1.;
 if(kind>4.5){
  float d=length(v*2.-1.);
  gl_FragColor=vec4(.009,.013,.022,mat.y*pow(max(0.,1.-d*d),2.));return;
 }
 if(kind>3.5){
  float g=0.011+pow(max(0.,1.-abs(v.x-.39-camera.x*.55)*16.),4.)*.045;
  gl_FragColor=vec4(.40,.51,.58,g+.023*noise(gl_FragCoord.xy));return;
 }
 vec2 st=v;
 if(kind<1.5){
  float m=clamp(v.y,0.,1.);
  float limitL=.218+m*.017,limitR=.657-m*.015;
  float inset=.056;
  if(v.x<limitL+inset)st.x=limitL+inset*exp((v.x-limitL-inset)/inset);
  if(v.x>limitR-inset)st.x=limitR-inset*exp((limitR-inset-v.x)/inset);
 }
 vec3 col=texture2D(picture,st).rgb;
 if(kind<1.5){
  float L=length(vec2((v.x-.514)*1.8,v.y-.37));
  col*=1.-.47*exp(-L*10.);
  col*=1.-.045*min(1.,max(0.,world.z-3.));
  float rim=clamp(max(-v.y,v.y-1.)*4.,0.,1.);
  col=mix(col,vec3(.034,.038,.048)+noise(gl_FragCoord.xy)*.017,rim);
  if(kind>.5 && reflection>0.){
   vec2 a=gl_FragCoord.xy/vec2(640.,360.);
   float n=noise(floor(gl_FragCoord.xy*.72))-.5;
   vec2 t=a+vec2(n*.006,n*.017);
   vec4 r=texture2D(reflected,t)*.52;
   r+=texture2D(reflected,t+vec2(.002,.012))*.24;
   r+=texture2D(reflected,t-vec2(.002,.012))*.24;
   col=mix(col,r.rgb,reflection*r.a*(.75+n*.42));
  }
 }else if(kind>2.5){
  float band=exp(-pow(abs(v.x-.485+camera.x*.55)*16.,2.));
  col+=vec3(.055,.051,.044)*band;
 }
 col=col*exposure*mat.y;
 col+=grain*(noise(gl_FragCoord.xy)-.5);
 gl_FragColor=vec4(col,alpha);
}`;
const bodyVertex=`
attribute vec3 point;
attribute vec3 tex;
attribute vec3 joints;
attribute vec3 radial;
uniform mat4 bones[17];
uniform vec3 base;
uniform float height;
uniform float posed;
uniform vec2 clothAxis;
uniform float mirror;
uniform float barrier;
varying vec2 skin;
varying vec3 shade;
`+lens+`
void main(){
 vec3 p=point;
 mat4 a=bones[int(joints.x)],b=bones[int(joints.y)];
 vec4 pos=mix(a*vec4(p,1.),b*vec4(p,1.),joints.z);
 vec3 n=mix(mat3(a)*vec3(radial.x,.06,-radial.y),mat3(b)*vec3(radial.x,.06,-radial.y),joints.z);
 float cloth=radial.z;
 float light=tex.z;
 if(cloth>0.){
  // Ease the hem over both knees. Each fold follows the nearer shin while
  // the cloth between the legs bridges the two support points.
  float atKnee=smoothstep(.22,.33,p.y);
  vec4 l=vec4(-.045,p.y,0.,1.),r=vec4(.045,p.y,0.,1.);
  vec4 left=mix(bones[4]*l,bones[3]*l,atKnee);
  vec4 right=mix(bones[7]*r,bones[6]*r,atKnee);
  float across=smoothstep(-.058,.058,p.x);
  vec4 knee=mix(left,right,across);
  // Measure the knees along the passenger's path, including the
  // sideways step out of a room. Both halves of the skirt must meet
  // at the rim, even when one leg is well ahead of the other.
  float lz=dot(left.xz,clothAxis),rz=dot(right.xz,clothAxis);
  float lead=min(lz,rz),trail=max(lz,rz),kz=dot(knee.xz,clothAxis);
  float shift=mix(min(kz,lead*.85),max(kz,trail*.85),smoothstep(-.65,.65,-radial.y));
  float side=smoothstep(.1,.6,abs(clothAxis.x));
  // Keep the folds between the legs under tension without stretching
  // the entire painted panel to the most distant points of the stride.
  float drape=(lead+trail)*.5+(trail-lead)*p.z*4.;
  shift=mix(shift,drape,side);
  pos.xz+=clothAxis*shift*cloth;
  pos.y+=cloth*(knee.y-pos.y)*.69;
 }
 // A portrait is painted from the central lens. Compensate for the
 // thickness at rest, keeping actual joint motion, stereo relief on eye
 // movement, and depth occlusion by the cabin. Avoid stretching a cheek
 // or a wrist across the screen as the passenger walks past the lens.
 vec3 scene=base+height*pos.xyz*vec3(1.,mirror,1.);
 // During a lunge, compress the last few centimetres continuously.
 // Flattening both sides of the head at one Z makes the back surface
 // flicker through the face. The closed door still clips at its plane.
 if(barrier<.3&&scene.z<.43)scene.z=.28+.0225/(.58-scene.z);
 else scene.z=max(scene.z,barrier);
 float nearLens=1.-smoothstep(.8,2.,base.z);
 float sculpt=mix(p.z*height,scene.z-base.z,max(posed,nearLens*smoothstep(.55,.82,p.y)));
 vec3 origin=base-vec3(0.,1.57,0.)-camera*(.35+.62*nearLens);
 float bias=mix(.89,.99,max(nearLens,posed));
 scene.xy+=sculpt*(origin.xy+pos.xy*height)*bias/max(.36,origin.z)*vec2(1.,mirror);
 gl_Position=project(scene);
 skin=tex.xy;

 float pool=.77+.23*cos((scene.z-3.4)*1.81);
 float edge=pow(1.-abs(n.z),2.);
 shade=vec3(light*(.94-.10*n.x+.06*n.y)*pool)+edge*vec3(.027,.047,.072);
 shade*=.80+.20*smoothstep(0.,.25,pos.y);
}`;
const bodyFragment=`precision highp float;
uniform sampler2D picture;
uniform float exposure;
uniform float opacity;
varying vec2 skin;
varying vec3 shade;
void main(){
 vec4 sampleColor=texture2D(picture,skin);
 if(sampleColor.a<.40)discard;
 vec3 col=sampleColor.rgb*shade*exposure;
 gl_FragColor=vec4(col,opacity);
}`;
function program(gl,vs,fs,attributes){
 const p=gl.createProgram();
 for(const [type,source] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
  const sh=gl.createShader(type);gl.shaderSource(sh,source);gl.compileShader(sh);
  if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
  gl.attachShader(p,sh);gl.deleteShader(sh);
 }
 attributes.forEach((s,i)=>gl.bindAttribLocation(p,i,s));gl.linkProgram(p);
 if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
 const u={};
 for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){
  const name=gl.getActiveUniform(p,i).name;
  u[name.split('[')[0]]=gl.getUniformLocation(p,name);
 }
 return {p,u};
}
export function surface(gl,image,w,h){
 const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
 if(image)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
 else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
 for(const key of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,key,gl.CLAMP_TO_EDGE);
 for(const key of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,key,gl.LINEAR);
 return tex;
}
function buffer(gl,mode,data){
 const b=gl.createBuffer();gl.bindBuffer(mode,b);gl.bufferData(mode,data,gl.STATIC_DRAW);return b;
}
function attr(gl,id,n,stride,offset){
 gl.enableVertexAttribArray(id);gl.vertexAttribPointer(id,n,gl.FLOAT,false,stride*4,offset*4);
}
export function stage(gl){
 const scenery=program(gl,vertex,fragment,['point','tex','material']);
 const actors=program(gl,bodyVertex,bodyFragment,['point','tex','joints','radial']);
 const overlay=program(gl,`attribute vec3 point;varying vec2 uv;
 void main(){gl_Position=vec4(point.xy,0.,1.);uv=vec2(.5+.5*point.x,.5-.5*point.y);}`,
 `precision mediump float;uniform sampler2D picture;uniform float fade;varying vec2 uv;
 void main(){vec4 c=texture2D(picture,uv);gl_FragColor=vec4(mix(c.rgb,vec3(.007,.009,.012),fade),max(c.a,fade));}`,['point']);
 const screen=buffer(gl,gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]));
 const reflection=surface(gl,null,320,180),frame=gl.createFramebuffer(),depth=gl.createRenderbuffer();
 gl.bindFramebuffer(gl.FRAMEBUFFER,frame);gl.bindRenderbuffer(gl.RENDERBUFFER,depth);
 gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,320,180);
 gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,reflection,0);
 gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);
 if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Reflection target incomplete');
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
 gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
 const hud=surface(gl,null,640,360);
 const fixed={x:0,y:0,scale:1};
 let camera=[0,0,0],view=fixed;
 return {
  upload({vertices,indices}){
   return {v:buffer(gl,gl.ARRAY_BUFFER,new Float32Array(vertices)),i:buffer(gl,gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices)),count:indices.length};
  },
  begin(eye,mirrored=false,framing=fixed){
   camera=eye;view=framing;
   gl.bindFramebuffer(gl.FRAMEBUFFER,mirrored?frame:null);
   gl.viewport(0,0,mirrored?320:gl.canvas.width,mirrored?180:gl.canvas.height);
   gl.clearColor(.018,.023,.032,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
   gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,mirrored?null:reflection);
   gl.activeTexture(gl.TEXTURE0);
  },
  transparent(on){
   gl.depthMask(!on);if(on)gl.enable(gl.BLEND);else gl.disable(gl.BLEND);
  },
  scene(mesh,picture,offset,exposure=1,gloss=0,hinge=0){
   const {p,u}=scenery;gl.useProgram(p);
   gl.uniform3f(u.framing,view.x,view.y,view.scale);
   gl.bindTexture(gl.TEXTURE_2D,picture);gl.uniform1i(u.reflected,1);gl.uniform1f(u.reflection,gloss);
   gl.uniform3fv(u.camera,camera);gl.uniform1f(u.hinge,hinge);gl.uniform3fv(u.offset,offset);gl.uniform1f(u.exposure,exposure);gl.uniform1f(u.grain,.009);
   gl.bindBuffer(gl.ARRAY_BUFFER,mesh.v);attr(gl,0,3,8,0);attr(gl,1,3,8,3);attr(gl,2,2,8,6);
   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,mesh.i);gl.drawElements(gl.TRIANGLES,mesh.count,gl.UNSIGNED_SHORT,0);
  },
  dress({vertices,indices,skin,continuous,feature},reuse){
   if(!reuse){
    const mesh={...this.upload({vertices,indices}),picture:surface(gl,skin)};
    if(!continuous)gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
    if(feature){
     const v=buffer(gl,gl.ARRAY_BUFFER,feature.vertices),i=buffer(gl,gl.ELEMENT_ARRAY_BUFFER,feature.indices);
     mesh.feature={...feature,v,i,count:feature.indices.length,picture:surface(gl,feature.skin)};
    }
    return mesh;
   }
   gl.bindTexture(gl.TEXTURE_2D,reuse.picture);
   gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,skin);
   gl.bindBuffer(gl.ARRAY_BUFFER,reuse.v);
   gl.bufferSubData(gl.ARRAY_BUFFER,0,vertices);
   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,reuse.i);
   gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.DYNAMIC_DRAW);
   reuse.count=indices.length;
   return reuse;
  },
  character(actor,mesh,mirror=1){
   const {p,u}=actors;gl.useProgram(p);gl.bindTexture(gl.TEXTURE_2D,mesh.picture);
   gl.uniform3f(u.framing,view.x,view.y,view.scale);
   const turn=actor.sideTurn||0;
   gl.uniform2f(u.clothAxis,Math.sin(turn),Math.cos(turn));
   gl.uniform1f(u.posed,actor.pose?1:actor.perspective??0);
   gl.uniformMatrix4fv(u.bones,false,actor.bones);gl.uniform3fv(u.base,actor.base);gl.uniform3fv(u.camera,camera);
   for(const key of ['height','exposure','opacity','barrier'])gl.uniform1f(u[key],actor[key]);
   gl.uniform1f(u.mirror,mirror);
   gl.bindBuffer(gl.ARRAY_BUFFER,mesh.v);attr(gl,0,3,12,0);attr(gl,1,3,12,3);attr(gl,2,3,12,6);attr(gl,3,3,12,9);
   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,mesh.i);gl.drawElements(gl.TRIANGLES,mesh.count,gl.UNSIGNED_SHORT,0);
   // Draw the articulated features against the same depth buffer as the
   // clothing and face. Reuse the posed vertices for the reflected pass.
   const part=mesh.feature;
   if(part&&actor.change>0){
    gl.bindBuffer(gl.ARRAY_BUFFER,part.v);
    if(part.time!==actor.elapsed){
     part.update(actor.change,actor.elapsed);
     gl.bufferSubData(gl.ARRAY_BUFFER,0,part.vertices);
     part.time=actor.elapsed;
    }
    gl.bindTexture(gl.TEXTURE_2D,part.picture);
    for(let i=0;i<4;i++)attr(gl,i,3,12,i*3);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,part.i);
    gl.drawElements(gl.TRIANGLES,part.count,gl.UNSIGNED_SHORT,0);
   }
  },
  ui(canvas,dirty,fade){
   const {p,u}=overlay;gl.useProgram(p);gl.bindTexture(gl.TEXTURE_2D,hud);
   if(dirty)gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,canvas);
   gl.uniform1f(u.fade,fade);gl.disable(gl.DEPTH_TEST);gl.enable(gl.BLEND);
   gl.bindBuffer(gl.ARRAY_BUFFER,screen);attr(gl,0,2,2,0);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
   gl.disable(gl.BLEND);gl.enable(gl.DEPTH_TEST);
  }
 };
}
