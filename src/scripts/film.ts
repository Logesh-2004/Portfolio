import {fps,track} from '../data/walk.json';

// The two halves of the movie are a synchronized pair: colour and matte.
// The entire body, including the head, moves in the same take.
const vertex = `#version 300 es
out vec2 uv;
void main() {
  vec2 p=vec2(gl_VertexID==1 ? 2. : 0.,gl_VertexID==2 ? 2. : 0.);
  gl_Position=vec4(p*2.-1.,0.,1.);
  uv=vec2(p.x,1.-p.y);
}`;

const fragment = `#version 300 es
precision highp float;
in vec2 uv;
uniform sampler2D shot;
uniform float power;
out vec4 result;
float mask(vec2 at) {
  return texture(shot, vec2(.5+.5*at.x,at.y)).r;
}
void main(){
  float alpha=smoothstep(.055,.955,mask(uv));
  vec3 rgb=texture(shot,vec2(uv.x*.5,uv.y)).rgb;
  // Side illumination wraps the jacket where it crosses the red lettering.
  vec2 side=vec2(.006,0.);
  float edge=1.-min(mask(uv-side),mask(uv+side));
  float soft=1.-min(mask(uv-3.*side),mask(uv+3.*side));
  float rim=(edge*.30+soft*.08)*smoothstep(.045,.29,uv.y)*(1.-smoothstep(.62,.91,uv.y));
  vec3 light=vec3(1.,.066,.035)*rim*power;
  rgb=max(vec3(0.),(rgb-vec3(.064))*1.105);
  rgb*=1.-.35*(1.-smoothstep(.10,.82,mask(uv)));
  result=vec4((rgb+light)*alpha,alpha);
}`;

export function compositor(canvas:HTMLCanvasElement, video:HTMLVideoElement, portrait=false) {
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:false,depth:false,preserveDrawingBuffer:true});
  if(!gl){
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    if(!ctx) throw new Error('Canvas unavailable');
    const {width:w,height:h}=canvas;
    return ()=>{
      ctx.drawImage(video,w,0,w,h,0,0,w,h);
      const alpha=ctx.getImageData(0,0,w,h).data;
      ctx.drawImage(video,0,0,w,h,0,0,w,h);
      const rgb=ctx.getImageData(0,0,w,h);
      for(let i=0;i<alpha.length;i+=4)rgb.data[i+3]=(alpha[i]-10)*1.09;
      ctx.putImageData(rgb,0,0);
    };
  }
  const program=gl.createProgram()!;
  for (const [type,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]] as const) {
    const shader=gl.createShader(type)!;
    gl.shaderSource(shader,src);
    gl.compileShader(shader);
    gl.attachShader(program,shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw new Error('Compositor unavailable');
  gl.useProgram(program);
  const power=gl.getUniformLocation(program,'power');
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  return ()=>{
    gl.uniform1f(power,portrait ? .34 : Math.max(0,Math.min(1,(video.currentTime-1.7)*.55)));
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,video);
    gl.drawArrays(gl.TRIANGLES,0,3);
  };
}

export function entrance(reduced:MediaQueryList){
  const opening=document.querySelector<HTMLElement>('.opening')!;
  const actor=opening.querySelector<HTMLElement>('.performer')!;
  const video=opening.querySelector('video')!;
  const canvas=opening.querySelector('canvas')!;
  const replay=opening.querySelector<HTMLButtonElement>('.replay')!;
  const root=document.documentElement;
  let draw:(()=>void)|undefined;
  let running=false, first=true, visible=true;
  let pending:number|undefined;
  let playId=0;
  let previous=-1;
  let timeout=0;
  const finish=(fallback=false)=>{
    clearTimeout(timeout);
    running=false;
    playId++;
    if(pending!==undefined){
      if(typeof video.cancelVideoFrameCallback==='function')video.cancelVideoFrameCallback(pending);
      else cancelAnimationFrame(pending);
      pending=undefined;
    }
    video.pause();
    root.classList.remove('waiting');
    opening.classList.remove('playing');
    actor.style.removeProperty('transform');
    actor.style.removeProperty('filter');
    actor.style.removeProperty('opacity');
    actor.style.removeProperty('--sole');
    if(fallback) opening.classList.remove('projecting');
    replay.textContent='';
    replay.append(replayIcon,'Replay intro');
  };
  const replayIcon=replay.querySelector('svg')!;
  function frame(){
    pending=undefined;
    if(!running || !visible || video.paused)return;
    const t=video.currentTime;
    if(video.readyState>=2 && t!==previous){
      try {
        draw??=compositor(canvas,video);
        draw();
      }catch{finish(true);return}
      previous=t;
      if(first){
        clearTimeout(timeout);
        first=false;
        opening.classList.add('projecting','playing');
        root.classList.remove('waiting');
      }
      const travel=Math.min(t/5.9,1);
      const sole=track[Math.min(track.length-1,Math.floor(t*fps))][1];
      actor.style.setProperty('--sole',100*(1-sole/canvas.height)+'%');
      const zoom=.62+.38*travel*travel*(3-2*travel);
      actor.style.transform='translateY('+(-28*(1-zoom))+'%) scale('+zoom+')';
      actor.style.opacity=String(Math.min(1,t*2.3));
      actor.style.filter='brightness('+Math.min(1,.18+.32*t)+')';
    }
    schedule();
  }
  function schedule(){
    if(pending!==undefined || !running)return;
    pending=typeof video.requestVideoFrameCallback==='function'
      ? video.requestVideoFrameCallback(frame) : requestAnimationFrame(frame);
  }
  function play(){
    if(reduced.matches)return;
    const id=++playId;
    if(video.networkState===video.NETWORK_NO_SOURCE || video.error)video.load();
    running=true;
    first=true;
    previous=-1;
    video.currentTime=0;
    video.muted=true;
    video.playbackRate=1.18;
    actor.style.opacity='0';
    replay.textContent='Skip intro';
    timeout=window.setTimeout(()=>finish(true),3500);
    video.play().then(()=>{if(id===playId)schedule()}).catch(()=>{if(id===playId)finish(true)});
  }
  const skip=()=>finish(true);
  video.addEventListener('ended',()=>finish());
  video.addEventListener('error',skip);
  // With multiple source elements, a failed last source can leave play()
  // pending indefinitely without an error event on the video itself.
  video.querySelector('source:last-child')?.addEventListener('error',skip);
  canvas.addEventListener('webglcontextlost',skip);
  replay.addEventListener('click',()=>running?skip():play());
  reduced.addEventListener('change',()=>{skip();replay.hidden=reduced.matches});
  replay.hidden=reduced.matches;
  new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting&&entry.intersectionRatio>=.025;
    if(!visible && running)skip();
  },{threshold:[0,.025]}).observe(opening);
  if(!reduced.matches && (!location.hash||location.hash==='#top') && window.scrollY<8) play();
  else skip();
}
