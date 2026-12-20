// Restore the small translucent, stationary corner overlay in the supplied
// 24 fps video takes. Only the patch inside the 64x64 window is recomputed.
// Work in the same YUV range as the source to retain glints passing beneath it.
import {execFileSync} from 'node:child_process';
import {writeFileSync} from 'node:fs';
import {join} from 'node:path';
const size=64,frameBytes=6144,count=240;
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const box=id=>id==='2'||id==='gemini_generated_video_9a54ac45'?[568,1128]:[1128,568];
function region(folder,id){
  const [x,y]=box(id);
  return execFileSync('ffmpeg',['-v','error','-i',join(folder,id+'.mp4'),'-vf',
    'fps=24,crop=64:64:'+x+':'+y,'-frames:v',String(count),'-an','-pix_fmt','yuv420p','-f','rawvideo','pipe:1'],{maxBuffer:frameBytes*count*2});
}
function matte(folder){
  // Take a temporal average over the dark, evenly lit studio wall.
  const film=region(folder,'5'),a=new Float32Array(4096);
  for(let f=0;f<36;f++)for(let i=0;i<4096;i++)a[i]+=film[f*frameBytes+i]/36;
  const weights=new Float32Array(frameBytes);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const i=y*size+x;
    const level=(a[y*size+3]*(60-x)+a[y*size+60]*(x-3))/57;
    const coverage=clamp((a[i]-level)/((235-level)*.305));
    weights[i]=coverage<.075?0:coverage>.915?1:coverage;
    const index=(y>>1)*32+(x>>1);
    weights[4096+index]+=weights[i]/4;
    weights[5120+index]+=weights[i]/4;
  }
  return weights;
}
export function corrections(folder,shots){
  const shape=matte(folder);
  for(const id of shots){
    const source=region(folder,id);
    if(source.length!==frameBytes*count)throw Error('Unexpected frame count '+id);
    const result=Buffer.from(source);
    for(let f=0;f<count;f++){
      const offset=f*frameBytes;
      for(const [plane,width,neutral] of [[0,64,235],[4096,32,128],[5120,32,128]]){
        for(let y=0;y<width;y++){
          const start=offset+plane+y*width;
          // The car take has two coincident marks. Reconstruct the underlying
          // channel where possible, and interpolate across codec ringing.
          const alpha=id==='7b' ? .52:.305;
          let l=width-1,r=0;
          for(let x=0;x<width;x++){
            const i=plane+y*width+x;
            if(shape[i]>.1){l=Math.min(l,x);r=x}
          }
          if(l>r)continue;
          const margin=width===64?4:2;
          l=Math.max(0,l-margin);r=Math.min(width-1,r+margin);
          for(let x=l+1;x<r;x++){
            const index=start+x;
            const a=shape[index-offset]*alpha;
            const original=(source[index]-a*neutral)/(1-a);
            const across=source[start+l]+(source[start+r]-source[start+l])*(x-l)/(r-l);
            const feather=clamp(Math.min(x-l,r-x)/margin);
            const smooth=1-clamp((Math.abs(original-across)-8)/16);
            const blend=feather*(id==='7b' ? .98:(.26+.69*smooth));
            result[index]=Math.round(clamp(original+(across-original)*blend,16,240));
          }
        }
      }
    }
    writeFileSync('.astro/corner-'+id+'.yuv',result);
  }
}
export function patchFilter(id){
  const [x,y]=box(id);
  return '[0:v]fps=24[raw];[raw][1:v]overlay='+x+':'+y+':shortest=1:format=yuv420';
}
