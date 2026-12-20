// Usage: node tools/prepare-hero.mjs <studio clip> [--portrait]
// FFmpeg decodes and encodes the footage. Both codecs store an RGB plane
// beside an opacity plane so the two are always decoded in lockstep.
import { spawn,execFileSync } from 'node:child_process';
import { once } from 'node:events';
import { mkdir,writeFile } from 'node:fs/promises';
import sharp from 'sharp';

const input = process.argv[2];
if (!input) throw new Error('Supply the 720 x 1280 white studio walk as the first argument');
const dir = 'public/film';
await mkdir(dir, {recursive:true});
const portrait=process.argv.includes('--portrait');
const name=portrait?'portrait':'walk';
const w=portrait?648:576, h=portrait?900:1280, bytes=w*h*3, fps=24;
// Keep the first blink, before the generated face changes. The bottom
// 540 pixels of the scaled studio take are below the viewport on every layout.
const count=portrait?96:202, overlap=portrait?8:0, head=[];
const common=['-hide_banner','-loglevel','error','-y','-threads','2','-filter_threads','1'];
const filters=portrait?[
  '-f','rawvideo','-pixel_format','rgba','-video_size','232x288','-framerate','24','-i','.astro/detail-7a.rgba',
  '-filter_complex_threads','2','-filter_complex',
  '[0:v]fps=24,crop=324:450:478:0,scale=648:900:flags=lanczos,cas=strength=0.45[hi];[hi][1:v]overlay=208:72:format=yuv420:shortest=1'
]:['-vf','fps=24,crop=576:1280:72:0'];
const source=spawn('ffmpeg',[...common,'-i',input,'-an',...filters,
  '-frames:v',String(count),'-pix_fmt','rgb24','-f','rawvideo','pipe:1'],{stdio:['ignore','pipe','inherit']});
const outputs = [spawn('ffmpeg',[...common,'-f','rawvideo','-s',w*2+'x'+h,'-r',String(fps),
  '-pix_fmt','rgb24','-i','pipe:0','-an','-pix_fmt','yuv420p','-threads','2',
  '-c:v','libx264','-crf','14','-preset','veryfast','-tune','zerolatency','-movflags','+faststart',dir+'/'+name+'.mp4'],
  {stdio:['pipe','ignore','inherit']})];
const done=[source,...outputs].map(p=>once(p,'close'));
const clip=n=>Math.min(1,Math.max(0,n));
const smooth=x=>x*x*(3-2*x);
const track=[];
const frame=Buffer.alloc(bytes);
let filled=0,decoded=0;
async function render(n) {
  const packed=Buffer.alloc(bytes*2);
  if(n<overlap){
    head.push(Buffer.from(frame));
    return;
  }
  if(n>=count-overlap){
    const next=head[n-count+overlap];
    const fade=smooth((n-count+overlap+1)/(overlap+1));
    for(let i=0;i<bytes;i++)frame[i]=Math.round(frame[i]+fade*(next[i]-frame[i]));
  }
  const still=n===(portrait?overlap:count-1)?Buffer.alloc(w*h*4):null;
  let bottom=0, top=h;
  for(let y=portrait?52:40;y<h-(portrait?0:18);y++) {
    const floor=portrait?0:smooth(clip((y-970)/110));
    for(let x=4;x<w-4;x++) {
      const k=y*w+x, index=k*3, p=index+y*w*3, mask=p+w*3;
      const r=frame[index],g=frame[index+1],b=frame[index+2];
      // The warm skin tones in specular highlights are distinguishable
      // from the neutral sweep even when their luminance is similar.
      const shade=Math.min(r,g,b)-Math.max(0,r-b-15)*.87;
      const alpha=smooth(clip((204-52*floor-shade)/(114-21*floor)));
      if(!alpha) continue;
      const a=Math.round(alpha*255);
      packed.fill(a,mask,mask+3);
      if(alpha>.72){top=Math.min(top,y);bottom=Math.max(bottom,y)}
      for(let c=0;c<3;c++){
        // Decontaminate light spill before compression. Keep RGB straight.
        const val=Math.max(0,Math.min(255,frame[index+c]-(1-alpha)*(155-36*floor)));
        packed[p+c]=val;
        if(still)still[k*4+c]=val;
      }
      if(still)still[k*4+3]=a;
    }
  }
  track.push([top,bottom]);
  if(still)await sharp(still,{raw:{width:w,height:h,channels:4}}).webp({quality:95,alphaQuality:100}).toFile(dir+(portrait?'/portrait.webp':'/stand.webp'));
  for(const output of outputs)if(!output.stdin.write(packed)) await once(output.stdin,'drain');
}
for await(const data of source.stdout) {
  let start=0;
  while(start<data.length) {
    const size=Math.min(data.length-start,bytes-filled);
    data.copy(frame,filled,start,start+size);
    start+=size;
    filled+=size;
    if(filled===bytes){await render(decoded++);filled=0}
  }
}
outputs.forEach(p=>p.stdin.end());
for(const [code] of await Promise.all(done))if(code)throw new Error('Video encoder failed');
if(track.length!==count-overlap)throw new Error('Clip ended before the resting pose');
execFileSync('ffmpeg',[...common,'-i',dir+'/'+name+'.mp4','-an','-c:v','libvpx-vp9',
  '-b:v','0','-crf','17','-row-mt','1','-threads','2','-deadline','realtime','-cpu-used','5',dir+'/'+name+'.webm'],{stdio:'inherit'});
console.log('Subject bounds (every half-second)',track.filter((_,i)=>i%12===0));
if(!portrait)await writeFile('src/data/walk.json',JSON.stringify({fps,track}));
