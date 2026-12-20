// One-time *video* preprocessing for the two 720p closing takes.
// npm install --prefix .astro/upscale --ignore-scripts --no-save onnxruntime-node@1.17.3
// Model and digest: https://huggingface.co/Danielmm78/realesrgan-general-x4v3
// Put realesr-general-x4v3-dn50.onnx at .astro/video-sr.onnx. No model is sent to visitors.
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { readFileSync, openSync, closeSync, writeSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { join } from 'node:path';

const folder=process.argv[2];
const ort=createRequire(import.meta.url)('../.astro/upscale/node_modules/onnxruntime-node');
const path='.astro/video-sr.onnx';
const expected='152a44621a7906878d0a580c0347e8bcce78bafeb949af99383fba13e81f253a';
if(createHash('sha256').update(readFileSync(path)).digest('hex')!==expected)throw Error('Invalid model');
const model=await ort.InferenceSession.create(path,{intraOpNumThreads:4,interOpNumThreads:1});
const clamp=v=>Math.max(0,Math.min(1,v));
const smooth=v=>v*v*(3-2*v);
for(const [id,x,y,w,h] of [['7a',582,36,116,144],['7b',740,52,116,136]]){
  const source=spawn('ffmpeg',['-v','error','-i',join(folder,id+'.mp4'),'-an','-vf',
    'fps=24,crop='+[w,h,x,y].join(':')+',hqdn3d=0.6:0.6:1.2:1.2',
    '-frames:v','240','-f','rawvideo','-pix_fmt','rgb24','pipe:1'],{stdio:['ignore','pipe','inherit']});
  const done=once(source,'close');
  const n=w*h,src=Buffer.alloc(n*3);
  const planes=new Float32Array(n*3);
  const tensor=new ort.Tensor('float32',planes,[1,3,h,w]);
  const output=openSync('.astro/detail-'+id+'.rgba','w');
  const layer=Buffer.alloc(n*16);
  const history=new Float32Array(n*12);
  let count=0,filled=0;
  for await(const chunk of source.stdout){
    let off=0;
    while(off<chunk.length){
      const next=Math.min(chunk.length-off,src.length-filled);
      chunk.copy(src,filled,off,off+next);
      filled+=next;off+=next;
      if(filled!==src.length)continue;
      filled=0;
      for(let i=0;i<n;i++)for(let c=0;c<3;c++)planes[c*n+i]=src[3*i+c]/255;
      const {output:prediction}=await model.run({input:tensor});
      const sr=prediction.data;
      // Supersample the detail plane. Feather the boundaries and retain most
      // of the filmed texture. Reuse history only where the subject is still.
      for(let j=0;j<h*2;j++)for(let i=0;i<w*2;i++){
        const k=j*w*2+i,base=j*w*8+2*i;
        const feather=smooth(clamp(Math.min(i,j,w*2-i-1,h*2-j-1)/28));
        let difference=0;
        for(let c=0;c<3;c++){
          const t=base+16*n*c;
          const value=clamp((sr[t]+sr[t+1]+sr[t+4*w]+sr[t+4*w+1])*.25)*255;
          const prev=history[k*3+c];
          const weight=count ? .56*(1-smooth(clamp(Math.abs(value-prev)/21))):0;
          history[k*3+c]=value+(prev-value)*weight;
          layer[4*k+c]=Math.round(history[k*3+c]);
          difference=Math.max(difference,Math.abs(value-src[3*((j>>1)*w+(i>>1))+c]));
        }
        const strength=(id==='7a' ? .44:.56)*(1-.55*smooth(clamp((difference-25)/60)));
        layer[4*k+3]=Math.round(255*strength*feather);
      }
      writeSync(output,layer);
      count++;
      if(count%60===0)console.log(id,count);
    }
  }
  closeSync(output);
  const [code]=await done;
  if(count!==240||code)throw Error('Incomplete clip '+id);
}
