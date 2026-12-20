import Lenis from 'lenis';
import { entrance } from './film';
import { backgrounds } from './backgrounds';
import { gsap } from 'gsap';
import { railY } from '../data/dial';

const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const fine=matchMedia('(hover:hover) and (pointer:fine)');
const all=<T extends HTMLElement=HTMLElement>(selector:string)=>Array.from(document.querySelectorAll<T>(selector));
const clamp=(x:number)=>Math.min(1,Math.max(0,x));

function overlays(){
  all('[data-open]').forEach(button=>button.addEventListener('click',()=>{
    document.querySelector<HTMLDialogElement>('dialog[open]')?.close();
    const target=document.getElementById(button.dataset.open!) as HTMLDialogElement;
    target.toggleAttribute('data-timeline', button.hasAttribute('data-timeline'));
    if(target.hasAttribute('data-project-case')&&!reduce.matches){
      const rect=button.getBoundingClientRect();
      target.style.setProperty('--start-x',rect.left+rect.width/2-innerWidth/2+'px');
      target.style.setProperty('--start-y',rect.top+rect.height/2-innerHeight/2+'px');
    }
    target.showModal();
    target.scrollTop=0;
  }));
  all<HTMLDialogElement>('dialog').forEach(dialog=>dialog.addEventListener('click',event=>{
    const source=event.target as Element;
    if(source.closest('a:not([target="_blank"]):not([download])'))dialog.close();
    if(source===dialog){
      const {left,top,right,bottom}=dialog.getBoundingClientRect();
      if(event.clientX<left||event.clientX>right||event.clientY<top||event.clientY>bottom)dialog.close();
    }
  }));
}

function clock(){
  const scene=document.querySelector<HTMLElement>('.chrono')!;
  const dial=scene.querySelector<SVGSVGElement>('.dial')!;
  const track=scene.querySelector<HTMLElement>('.events')!;
  const hands=dial.querySelector<SVGGElement>('.hands')!;
  const needle=dial.querySelector<SVGGElement>('.needle')!;
  const tip=dial.querySelector<SVGCircleElement>('.tip')!;
  const hub=dial.querySelector<SVGGElement>('.hub')!;
  const {e:cx,f:cy}=hub.transform.baseVal.getItem(0).matrix;
  let scaleX=1,scaleY=1;
  const events=all<HTMLButtonElement>('.event');
  const stops=events.map(button=>Number(button.dataset.x));
  const first=stops[0],last=stops[stops.length-1];
  let current=events.length-1;
  let x=last,target=last,velocity=0;
  let frame=0,previous=0;
  let sweepStart:number|undefined;
  let rows:number[]=[];

  function draw(){
    const dx=(x-cx)/scaleX,dy=(railY(x)-cy)/scaleY;
    const length=Math.hypot(dx,dy);
    hands.setAttribute('transform',`rotate(${-Math.atan2(dx,dy)*180/Math.PI})`);
    needle.setAttribute('transform',`scale(1 ${length/330})`);
    tip.setAttribute('cy',String(length));

    let i=0;
    while(i<stops.length-2 && x>stops[i+1])i++;
    const t=clamp((x-stops[i])/(stops[i+1]-stops[i]));
    const nearest=i+Math.round(t);
    if(current!==nearest){
      events[current].classList.remove('active');
      current=nearest;
      events[current].classList.add('active');
    }
    if(rows.length)track.style.setProperty('--pointer-y',rows[i]+t*(rows[i+1]-rows[i])+'px');
  }
  // Keep the pivot and tip round even when the SVG stretches to fit a tablet.
  const measure=new ResizeObserver(()=>{
    if(dial.clientWidth && dial.clientHeight){
      const aspect=(dial.clientWidth/1600)/(dial.clientHeight/900);
      scaleY=Math.sqrt(aspect);
      scaleX=1/scaleY;
      hub.setAttribute('transform',`translate(${cx} ${cy}) scale(${scaleX} ${scaleY})`);
      rows=[];
    }else{
      // Phone cards may wrap onto different numbers of lines.
      rows=events.map(el=>el.offsetTop+el.offsetHeight/2);
    }
    draw();
  });
  measure.observe(track);
  events.forEach(el=>measure.observe(el));

  function tick(now:number){
    frame=0;
    const dt=Math.min(.064,Math.max(0,now-previous)/1000);
    previous=now;
    if(reduce.matches){
      sweepStart=undefined;
      x=target;
      velocity=0;
    }else if(sweepStart!==undefined){
      const duration=2.8;
      const t=clamp((now-sweepStart)/(duration*1000));
      x=first+(last-first)*(.5-.5*Math.cos(Math.PI*t));
      velocity=(last-first)*Math.PI*Math.sin(Math.PI*t)/(2*duration);
      if(t===1)sweepStart=undefined;
    }else{
      // Exact critically damped motion keeps velocity continuous on direction changes.
      const rate=15,offset=x-target,decay=Math.exp(-rate*dt);
      const slope=velocity+rate*offset;
      x=target+(offset+slope*dt)*decay;
      velocity=(velocity-rate*slope*dt)*decay;
    }
    if(sweepStart!==undefined || Math.abs(x-target)>.05 || Math.abs(velocity)>.5){
      frame=requestAnimationFrame(tick);
    }else{
      x=target;
      velocity=0;
    }
    draw();
  }
  let settle:number|undefined;
  function aim(value:number){
    clearTimeout(settle);
    sweepStart=undefined;
    target=Math.max(first,Math.min(last,value));
    if(!frame){
      previous=performance.now();
      frame=requestAnimationFrame(tick);
    }
  }
  events.forEach((button,i)=>{
    for(const evt of ['focus','click'])button.addEventListener(evt,()=>aim(stops[i]));
  });
  scene.addEventListener('pointermove',e=>{
    if(!fine.matches||e.pointerType==='touch')return;
    const hover=(e.target as Element).closest<HTMLButtonElement>('.event');
    if(hover){aim(Number(hover.dataset.x));return}
    if(reduce.matches || sweepStart!==undefined)return;
    const bounds=dial.getBoundingClientRect();
    if(bounds.width){
      aim((e.clientX-bounds.left)*1600/bounds.width);
      const nearest=stops.reduce((a,b)=>Math.abs(a-target)<=Math.abs(b-target)?a:b);
      settle=window.setTimeout(()=>aim(nearest),180);
    }
  });
  scene.addEventListener('pointerleave',()=>{
    if(sweepStart===undefined)aim(stops[current]);
  });
  reduce.addEventListener('change',()=>{if(reduce.matches)aim(stops[current])});
  draw();
  return ()=>{
    if(reduce.matches || frame)return;
    previous=performance.now();
    sweepStart=previous+(dial.getClientRects().length?1600:650);
    x=first;
    target=last;
    draw();
    frame=requestAnimationFrame(tick);
  };
}

// Match the reference's camera easing in both directions.
function smoother(value:number){
  const t=clamp(value);
  return t*t*t*(t*(6*t-15)+10);
}

function wheel(paint:()=>void){
  let controller:Lenis|undefined;
  const modal=()=>{
    if(document.querySelector('dialog[open]'))controller?.stop();
    else controller?.start();
  };
  const configure=()=>{
    controller?.destroy();
    controller=undefined;
    if(reduce.matches||!fine.matches)return;
    controller=new Lenis({
      autoRaf:true,lerp:.105,smoothWheel:true,syncTouch:false,
      prevent:node=>node instanceof HTMLDialogElement
    });
    // Apply each wheel step and its blend during the same animation frame.
    controller.on('scroll',instance=>{
      if(instance.isScrolling==='smooth')paint();
    });
    modal();
  };
  const dialogObserver=new MutationObserver(modal);
  all('dialog').forEach(dialog=>dialogObserver.observe(dialog,{attributeFilter:['open']}));
  // Leave anchors, history, keyboard navigation and touch to the browser.
  document.addEventListener('click',event=>{
    if(controller?.isScrolling==='smooth'&&(event.target as Element).closest('a[href^="#"]')){
      controller.scrollTo(scrollY,{immediate:true});
    }
  });
  fine.addEventListener('change',configure);
  reduce.addEventListener('change',configure);
  configure();
}

function scenes(){
  const beginClock=clock();
  const coverPortrait=backgrounds(reduce);
  const shots=all('.scene').map(el=>({
    el,anchor:el.parentElement!,pinned:el.parentElement!.classList.contains('passage'),
    outro:el.classList.contains('outro'),active:false,presented:false
  }));
  let pending=0;
  let progress=0;
  let previousFrame=0;
  document.documentElement.classList.add('cinema-ready');

  function reveal(el:HTMLElement){
    el.classList.add('presented');
    if(el.matches('.chrono'))beginClock();
    const targets=el.querySelectorAll('.tile,.event,.screen,.study,.next-pair article');
    // Animate the entrance independently from perspective and pointer tracking.
    targets.forEach((target,i)=>{
      const mobile=matchMedia('(max-width:720px)').matches;
      const timing:KeyframeAnimationOptions={duration:990,delay:i*85,easing:'cubic-bezier(.2,.78,.25,1)',fill:'backwards'};
      if(target.matches('.tile'))timing.delay=460;
      if(target.matches('.event')){
        timing.delay=(mobile?230:1570)+110*i;
        timing.duration=750;
      }
      if(target.matches('.screen')){
        timing.delay=(mobile?245:880)+[0,130,970,1120,510,660][i];
        timing.duration=1030;
      }
      target.animate([
        {opacity:0,scale:'.91',filter:'blur(3px)'},
        {opacity:1,scale:'1',filter:'blur(0px)'}
      ],timing);
      if(target.matches('.screen,.tile,.study')){
        target.animate([
          {transform:'translateY(56px) rotate('+(i%2?6:-6)+'deg)'},
          {transform:'translateY(-3px)',offset:.72},
          {transform:'translateY(0)'}
        ],{...timing,composite:'add'});
      }
    });
  }

  function update(now:number){
    pending=0;
    const vh=innerHeight;
    document.documentElement.classList.toggle('past',scrollY>vh*.72);
    if(reduce.matches){coverPortrait(false);return}
    // Read neutral, untransformed anchors first. Sticky shots keep their extra
    // scroll room, and taller mobile shots only dissolve at the very ends.
    const bounds=shots.map(({anchor,el})=>({rect:anchor.getBoundingClientRect(),height:el.offsetHeight}));
    shots.forEach((shot,i)=>{
      const {el,pinned,outro}=shot;
      const {rect,height}=bounds[i];
      const distance=Math.min(vh,height);
      const incoming=clamp(rect.top/distance);
      const outgoing=clamp(1-rect.bottom/distance);
      const edge=Math.max(incoming,outgoing);
      // A fractional CSS pixel at a section boundary must not keep its
      // transformed video in view after navigation to the next anchor.
      const active=(1-edge)*distance>1;
      if(!active&&!shot.active)return;
      if(active!==shot.active){
        shot.active=active;
        el.classList.toggle('in-view',active);
      }
      if(!active){
        el.style.removeProperty('--lift');
        el.style.removeProperty('--blend');
        el.style.removeProperty('--crop');
        el.classList.remove('retiring');
        if(outro){progress=0;previousFrame=0;coverPortrait(false)}
        return;
      }

      const travel=clamp(-rect.top/Math.max(1,rect.height-height));
      // The two feathered edges follow exactly the same point on screen.
      // Only a narrow band of footage overlaps, keeping headings legible.
      const hold=.52;
      const lift=(outgoing-incoming)*distance*hold;
      const seam=edge*distance*hold;
      const feather=distance*.15*Math.sin(Math.PI*edge);
      const direction=incoming>0?'bottom':'top';
      el.style.setProperty('--lift',lift.toFixed(2)+'px');
      if(edge*distance>1){
        const cut=(seam-feather*.13).toFixed(2)+'px';
        el.style.setProperty('--blend','linear-gradient(to '+direction+',transparent '+
          cut+',black '+(seam+feather).toFixed(2)+'px)');
        // Keep invisible controls out of hit testing during a transition.
        el.style.setProperty('--crop',incoming?'inset('+cut+' 0 0)':'inset(0 0 '+cut+')');
      }else{
        el.style.removeProperty('--blend');
        el.style.removeProperty('--crop');
      }
      el.classList.toggle('retiring',edge>.5);
      el.style.setProperty('--drift',String((1+outgoing-incoming)/2));
      if(pinned)el.style.setProperty('--travel',String(travel));
      if(!shot.presented&&edge<.93){
        shot.presented=true;
        reveal(el);
      }
      if(outro){
        // Dampen raw distance before easing. The reveal can be scrubbed
        // backwards even while the camera is still settling.
        const dt=Math.min(.1,Math.max(0,(now-previousFrame)/1000));
        previousFrame=now;
        progress+=(travel-progress)*(1-Math.exp(-6*dt));
        if(Math.abs(travel-progress)>.0005)request();
        else progress=travel;
        const slide=smoother((progress-.08)/.78);
        coverPortrait(slide>=.995);
        el.style.setProperty('--slide',slide.toFixed(5));
      }
    });
  }
  function request(){
    if(!pending)pending=requestAnimationFrame(update);
  }
  wheel(()=>{
    cancelAnimationFrame(pending);
    update(performance.now());
  });
  shots.forEach(({el:scene,anchor})=>{
    scene.addEventListener('focusin',event=>{
      if(scene.classList.contains('retiring')&&(event.target as Element).matches(':focus-visible')){
        anchor.scrollIntoView({behavior:'instant'});
      }
      const button=(event.target as Element).closest('.tile,.event,.screen,.study');
      button?.getAnimations().forEach(a=>{if(a instanceof Animation&&a.playState!=='finished')a.finish()});
    });
    const vars={x:0,y:0};
    const point=(x:number,y:number)=>{
      gsap.to(vars,{x,y,duration:.62,ease:'power3.out',overwrite:true,onUpdate(){
        scene.style.setProperty('--px',String(vars.x));
        scene.style.setProperty('--py',String(vars.y));
      }});
    };
    scene.addEventListener('pointermove',e=>{
      if(!fine.matches || reduce.matches || e.pointerType==='touch')return;
      const r=scene.getBoundingClientRect();
      point(2*(e.clientX-r.left)/r.width-1,2*(e.clientY-r.top)/r.height-1);
    });
    scene.addEventListener('pointerleave',()=>point(0,0));
  });
  window.addEventListener('scroll',request,{passive:true});
  window.addEventListener('resize',request);
  const resize=new ResizeObserver(request);
  shots.forEach(({anchor})=>resize.observe(anchor));
  reduce.addEventListener('change',()=>{
    if(!reduce.matches){
      for(const shot of shots){
        if(!shot.active)continue;
        shot.presented=true;
        shot.el.classList.add('presented');
      }
    }
    request();
  });
  request();
}
export function initCinema(){
  overlays();
  entrance(reduce);
  scenes();
}
