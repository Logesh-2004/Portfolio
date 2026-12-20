import { compositor } from './film';

// A poster is always available. Keep the video sources detached until
// their scene approaches the viewport, especially on the first screen.
function shot(el:HTMLElement) {
  const video=el.querySelector('video')!;
  const canvas=el.querySelector('canvas');
  const base=el.dataset.film!;
  let loaded=false, failed=false, active=false;
  let expiry:number|undefined;
  let render:(()=>void)|undefined;
  let callback:number|undefined;
  const nativeFrames=typeof video.requestVideoFrameCallback==='function';

  function stop(){
    video.pause();
    if(callback===undefined)return;
    if(nativeFrames)video.cancelVideoFrameCallback(callback);
    else cancelAnimationFrame(callback);
    callback=undefined;
  }
  function poster(){
    failed=true;
    stop();
    el.classList.remove('running');
  }
  function prepare(){
    clearTimeout(expiry);
    if(loaded)return;
    loaded=true;
    video.muted=true;
    for(const type of ['mp4','webm']){
      const src=document.createElement('source');
      src.type='video/'+type;
      src.src=base+'.'+type;
      if(type==='webm')src.addEventListener('error',()=>{if(src.parentNode===video)poster()});
      video.append(src);
    }
    video.preload='metadata';
    video.load();
  }
  // Pause immediately, then free decoders for distant scenes. The short grace
  // period avoids fetching the same film twice during a quick scroll reversal.
  function releaseLater(){
    clearTimeout(expiry);
    if(!loaded)return;
    expiry=window.setTimeout(()=>{
      if(active)return;
      stop();
      loaded=false;
      failed=false;
      el.classList.remove('running');
      video.replaceChildren();
      video.preload='none';
      video.load();
    },1300);
  }
  function paint(){
    callback=undefined;
    if(!active||video.paused||!canvas||failed)return;
    try{
      if(video.readyState>=2){
        render??=compositor(canvas,video,true);
        render();
        el.classList.add('running');
      }
      callback=nativeFrames?video.requestVideoFrameCallback(paint):requestAnimationFrame(paint);
    }catch{poster()}
  }

  video.addEventListener('playing',()=>{
    if(!active){stop();return}
    if(!canvas)el.classList.add('running');
    else if(callback===undefined)paint();
  });
  video.addEventListener('error',poster);
  canvas?.addEventListener('webglcontextlost',poster);
  return {
    prepare,releaseLater,
    show(shouldPlay:boolean,still:boolean){
      if(still)el.classList.remove('running');
      if(active===shouldPlay)return;
      active=shouldPlay;
      if(!active||failed){stop();return}
      prepare();
      video.play().catch(err=>{
        // A rapid scroll past the scene can cancel a pending play request.
        if(active&&err.name!=='AbortError')el.classList.remove('running');
      });
    }
  };
}

export function backgrounds(reduce:MediaQueryList){
  const controls=document.querySelector<HTMLButtonElement>('.film-toggle')!;
  const entries=Array.from(document.querySelectorAll<HTMLElement>('[data-film]'));
  const players=new Map(entries.map(el=>[el,shot(el)] as const));
  const visible=new Set<HTMLElement>();
  let paused=false,covered=false;

  function sync(){
    const still=reduce.matches;
    const enabled=!paused&&!still&&!document.hidden&&!document.querySelector('dialog[open]');
    controls.hidden=still;
    for(const [el,player] of players){
      const behindCar=covered&&el.classList.contains('closeup');
      player.show(enabled&&visible.has(el)&&!behindCar,still);
    }
  }
  const nearby=new IntersectionObserver(changes=>{
    for(const entry of changes){
      const player=players.get(entry.target as HTMLElement)!;
      if(!entry.isIntersecting)player.releaseLater();
      else if(!reduce.matches&&!paused&&!document.hidden)player.prepare();
    }
  },{rootMargin:'38% 15%'});
  const observer=new IntersectionObserver(changes=>{
    for(const {target,isIntersecting,intersectionRatio} of changes){
      const el=target as HTMLElement;
      if(isIntersecting&&intersectionRatio>=.065)visible.add(el);
      else visible.delete(el);
    }
    sync();
  },{threshold:[0,.065]});
  entries.forEach(el=>{nearby.observe(el);observer.observe(el)});
  controls.addEventListener('click',()=>{
    paused=!paused;
    const label=(paused?'Play':'Pause')+' background videos';
    controls.setAttribute('aria-label',label);
    controls.title=label;
    document.documentElement.classList.toggle('film-paused',paused);
    sync();
  });
  const modalObserver=new MutationObserver(sync);
  document.querySelectorAll('dialog').forEach(d=>modalObserver.observe(d,{attributeFilter:['open']}));
  document.addEventListener('visibilitychange',sync);
  reduce.addEventListener('change',sync);
  window.addEventListener('pageshow',sync);
  sync();
  return (carCoversPortrait:boolean)=>{
    if(covered!==carCoversPortrait){covered=carCoversPortrait;sync()}
  };
}
