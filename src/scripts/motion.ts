import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { ankleHeight, approach, clamp, eye, lens, mix, portrait, poseAt, rest, smooth, toeLength } from './gait';
import { character } from './character';

gsap.registerPlugin(ScrollTrigger);

const find = <T extends HTMLElement = HTMLElement>(selector: string) =>
  document.querySelector<T>(selector)!;

function navigation() {
  const links = Array.from(document.querySelectorAll<HTMLAnchorElement>('[data-nav-link]'));
  const sections = links.map(link => document.querySelector<HTMLElement>(link.hash)!);
  const contact = find('#contact');
  let activeIndex = -2;
  function highlight() {
    const band = innerHeight * .38;
    const atEnd = window.scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
    const index = atEnd || contact.getBoundingClientRect().top <= band ? -1 :
      sections.reduce((active, section, i) => section.getBoundingClientRect().top <= band ? i : active, -1);
    if (activeIndex === index) return;
    activeIndex = index;
    links.forEach((link, i) => {
      if (index === i) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }
  highlight();
  window.addEventListener('scroll',highlight,{passive:true});
  window.addEventListener('resize',highlight);
}

function timeline() {
  const list = find('.timeline');
  const year = find('[data-year]');
  const markers = find('.markers').children;
  const items = Array.from(list.querySelectorAll<HTMLElement>('[data-milestone]'));
  let current = -1;
  function update(progress: number) {
    list.style.setProperty('--progress',String(progress));
    const active = items.reduce((index,item,i) => item.getBoundingClientRect().top <= innerHeight*.5 ? i : index, 0);
    if (active === current) return;
    current = active;
    items.forEach((item,i) => {
      item.classList.toggle('current', i === active);
      markers[i].classList.toggle('current', i === active);
    });
    year.textContent = items[active].dataset.milestone!;
  }
  const trigger = ScrollTrigger.create({
    trigger: list, start: 'top center', end: 'bottom center',
    onUpdate: self => update(self.progress),
  });
  update(trigger.progress);
  return () => {
    list.style.removeProperty('--progress');
    items.forEach(item => item.classList.remove('current'));
  };
}

function projectStack(lenis: Lenis) {
  const list = find('.work-grid');
  const cards = Array.from(list.querySelectorAll<HTMLElement>('.project'));
  const header = find('#site-header');
  // Work backwards so a long result scrolls into view before its card
  // sticks, and never protrudes beneath a shorter card in front of it.
  function measure() {
    const headerHeight = header.offsetHeight;
    const sizes = cards.map(card => ({
      inset: parseFloat(getComputedStyle(card).scrollMarginTop),
      height: card.offsetHeight,
    }));
    let bottom = innerHeight - 20;
    for (let i = cards.length-1; i >= 0; i--) {
      const { inset, height } = sizes[i];
      bottom = Math.min(bottom, headerHeight+inset+height);
      cards[i].style.setProperty('--stack-top', (bottom-height)+'px');
    }
  }
  function showControl(event: Event) {
    const control = event.target;
    if (!(control instanceof HTMLElement)) return;
    if (!control.matches('details[open], :focus-visible')) return;
    const rect = control.getBoundingClientRect();
    if (rect.top < header.offsetHeight || rect.bottom > innerHeight - 12) {
      const delta = rect.top < header.offsetHeight
        ? rect.top-header.offsetHeight-24
        : rect.bottom-innerHeight+20;
      lenis.scrollTo(window.scrollY+delta, { immediate: event.type === 'focusin' });
    }
  }
  const observer = new ResizeObserver(measure);
  cards.forEach(card => observer.observe(card));
  window.addEventListener('resize', measure);
  list.addEventListener('focusin',showControl);
  list.addEventListener('toggle',showControl,true);
  return () => {
    observer.disconnect();
    window.removeEventListener('resize',measure);
    list.removeEventListener('focusin',showControl);
    list.removeEventListener('toggle',showControl,true);
    cards.forEach(card => card.style.removeProperty('--stack-top'));
  };
}

function heroWalk(lenis: Lenis) {
  const art = find<HTMLImageElement>('.stand');
  const frame = find('.photo-window');
  const target = find('.portrait-image');
  const stage = find('.stage');
  const hero = find('.hero');
  const wrapper = find('.walker');
  const canvas = find<HTMLCanvasElement>('.walker canvas');
  const floor = find('.floor');
  const contacts = floor.querySelectorAll<HTMLElement>('.contact-shadow');
  const blackout = find('.blackout');
  const pool = find('.pool');
  const replay = find<HTMLButtonElement>('.replay');
  const root = document.documentElement;
  const entranceEnd = approach.pelvis.length - 1 + .42;
  const portraitEnd = portrait.pelvis.length - 1 + .42;
  const state = { beat: entranceEnd };
  let actor: ReturnType<typeof character>;
  let intro: gsap.core.Tween | undefined;
  let disposed = false;
  let lastPosition = -1;
  let lastBeat = -1;

  const bounds = (el: HTMLElement) => {
    const {left,top,width,height} = el.getBoundingClientRect();
    return { x: left+width/2, y: top+window.scrollY, width, height };
  };
  const place = (x: number, y: number, scale: number) =>
    'translate3d('+x+'px,'+y+'px,0) scale('+scale+')';

  let start: ReturnType<typeof bounds>;
  let finish: ReturnType<typeof bounds>;
  let end: number;
  let onwardStart = 0;
  function render() {
    if (!actor) return;
    // Account for fractional CSS pixels after device scaling or anchoring.
    const p = window.scrollY >= end-1 ? 1 : clamp(window.scrollY / end);
    if (lastPosition === p && lastBeat === state.beat) return;
    lastPosition = p;
    lastBeat = state.beat;
    const entering = state.beat < entranceEnd;
    // A scroll during the entrance moves the camera immediately, without
    // speeding up the steps or switching the support foot mid-stride.
    if (entering) onwardStart = p;
    // If the feet have already passed out of view by the last step, let
    // the camera finish the move instead of starting another rushed walk.
    const onward = onwardStart > .54 ? 0 : clamp((p-onwardStart)/(.94-onwardStart));
    const pose = entering
      ? poseAt(approach,state.beat,1-smooth(.56,.94,p))
      : poseAt(portrait,portraitEnd*onward);
    const u = smooth(0,1,p);
    // Track the waist at a constant horizon while the feet approach the
    // camera. As the frame takes over, match its exact position and scale.
    const track = end*(p-u + p**10*(1-p));
    const center = mix(start.x,finish.x,u);
    const top = mix(start.y,finish.y,u) + track;
    const standScale = start.height/1024;
    const strideScale = standScale*lens/pose.distance;
    const zoom = smooth(.19,1,p);
    const finalScale = finish.height/1024;
    const scale = mix(strideScale,finalScale,zoom);
    const offset = (standScale-strideScale)*(1-zoom);
    const transform = place(center-341*scale+(eye.x-341)*offset,top+eye.y*offset,scale);
    canvas.style.transform = transform;
    // Light the floor before the face comes out of shadow. Scrubbing
    // straight into About always brings the portrait into full light.
    const progress = Math.max(smooth(.02,.72,p),state.beat/entranceEnd);
    const key = smooth(.08,.81,progress);
    const exposure = smooth(0,.105,progress);
    canvas.style.opacity = String(exposure);

    floor.style.transform = transform;
    floor.style.opacity = String(exposure*(1-smooth(.49,.74,p)));
    const ground = pose.legs.map(({ankle,pitch,clearance},i) => {
      const roll = Math.max(0,pitch);
      const z = ankle.z - ankleHeight*Math.sin(roll) + toeLength*(Math.cos(roll)-1);
      const k = pose.distance/(pose.distance-z);
      const shadow = contacts[i];
      const y = eye.y+(rest.sole-eye.y)*k;
      shadow.style.transform = place(eye.x+(ankle.x-eye.x+(i ? 12 : -8))*k,y,k);
      shadow.style.opacity = String(1-.8*clamp(clearance/30));
      return y;
    });
    actor.draw(pose,key,ground);

    blackout.style.opacity = String(1-smooth(.05,.76,progress));
    pool.style.opacity = String(smooth(.02,.53,progress));
    hero.style.setProperty('--dissolve', String(smooth(.06,.52,p)));
    frame.style.opacity = String(smooth(.48,.94,p));
    stage.classList.toggle('passing',p>.1);
  }
  function measure() {
    start = bounds(art);
    finish = bounds(target);
    const crop = bounds(frame);
    end = Math.max(1, Math.round(bounds(find('#about')).y - find('.header-inner').offsetHeight));
    wrapper.style.height = (crop.y+crop.height-1)+'px';
    lastPosition = -1;
    render();
  }
  function play() {
    intro?.kill();
    lenis.scrollTo(0,{immediate:true});
    state.beat = 0;
    onwardStart = 0;
    measure();
    intro = gsap.to(state,{
      beat: entranceEnd, duration: 4.95, ease: 'none', onUpdate: render,
    });
  }
  function scroll() {
    if (window.scrollY <= 0) onwardStart = 0;
    if (window.scrollY >= end-1) {
      if (state.beat < entranceEnd) intro?.progress(1);
      onwardStart = 0;
    }
    render();
  }
  const resize = new ResizeObserver(measure);
  function stop() {
    disposed = true;
    intro?.kill();
    resize.disconnect();
    lenis.off('scroll',scroll);
    replay.removeEventListener('click',play);
    canvas.removeEventListener('webglcontextlost',stop);
    actor?.dispose();
    replay.hidden = true;
    root.classList.remove('walking');
    stage.classList.remove('passing');
    hero.style.removeProperty('--dissolve');
    [blackout,pool].forEach(el => el.removeAttribute('style'));
    frame.style.removeProperty('opacity');
    wrapper.style.removeProperty('height');
  }
  art.decode().then(() => {
    if (disposed) return;
    actor = character(canvas,art);
    if (!actor) return;
    root.classList.add('walking');
    replay.hidden = false;
    if (window.scrollY <= 2 && (!location.hash || location.hash === '#top')) play();
    else measure();
    replay.addEventListener('click',play);
    lenis.on('scroll',scroll);
    canvas.addEventListener('webglcontextlost',stop);
    [stage,frame,find('#about'),hero,find('.header-inner')].forEach(el => resize.observe(el));
  }).catch(stop).finally(() => root.classList.add('ready'));
  return stop;
}

export function initMotion() {
  navigation();
  const mm = gsap.matchMedia();
  mm.add('(prefers-reduced-motion: no-preference)',() => {
    const lenis = new Lenis({
      autoRaf: true, lerp: .09,
      anchors: { duration: 1.6, easing: (t) => t*t*(3-2*t) },
    });
    lenis.on('scroll',ScrollTrigger.update);
    const stopWalk = heroWalk(lenis);
    const stopTimeline = timeline();
    const stopStack = projectStack(lenis);
    const projects = find('#projects');
    const refresh = () => ScrollTrigger.refresh();
    projects.addEventListener('toggle', refresh, true);
    gsap.to('.scroll-progress', {scaleX:1, ease:'none', scrollTrigger:{start:0,end:'max',scrub:true}});
    gsap.utils.toArray<HTMLElement>('[data-reveal]').forEach(item => {
      gsap.from(item, {
        y:22,duration:.6,ease:'power3.out',clearProps:'transform',
        scrollTrigger:{trigger:item,start:'top 92%',once:true},
      });
    });
    return () => {
      stopWalk?.();
      stopTimeline();
      stopStack();
      projects.removeEventListener('toggle', refresh, true);
      lenis.destroy();
    };
  });
}
