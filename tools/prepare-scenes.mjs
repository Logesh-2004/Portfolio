// From the project root: node tools/prepare-scenes.mjs <folder with the seven MP4s>
// These cuts are for the supplied 10 s / 24 fps takes, including the black bars on 5, 6 and 7b.
import {execFileSync} from 'node:child_process';
import {corrections,patchFilter} from './clean-corners.mjs';
import {mkdirSync,statSync} from 'node:fs';
import {join} from 'node:path';

const folder=process.argv[2];
if(!folder)throw new Error('Specify the folder with 2.mp4 through 7b.mp4');
const dest='public/film/scenes';
mkdirSync(dest,{recursive:true});
const scenes=[
  ['2','universe',3.2],['3','journey',1.6],['4','gallery',2.1],
  ['5','upcoming',4.5],['6','research',4.5],['7b','car',.1]
];
const run=(...args)=>execFileSync('ffmpeg',['-nostdin','-v','error','-y',...args],{stdio:'inherit'});
const selection=scenes.filter(([id])=>!process.argv[3]||process.argv.slice(3).includes(id));
for(const [id,height] of [['7a',288],['7b',272]]){
  if(statSync('.astro/detail-'+id+'.rgba',{throwIfNoEntry:false})?.size!==232*height*4*240)
    throw Error('Run tools/restore-detail.mjs with the same folder first');
}
corrections(folder,selection.map(([id])=>id));
const stream=(path,size,format)=>['-f','rawvideo','-pixel_format',format,'-video_size',size,'-framerate','24','-i',path];
for(const [number,name,still] of selection){
  const input=join(folder,number+'.mp4'), base=join(dest,name);
  console.log('Preparing',name);
  const frame=['5','6','7b'].includes(number)?'crop=1280:648:0:40':'null';
  const inputs=['-i',input,...stream('.astro/corner-'+number+'.yuv','64x64','yuv420p')];
  let clean=patchFilter(number)+','+frame;
  if(number==='7b'){
    inputs.push(...stream('.astro/detail-7b.rgba','232x272','rgba'));
    // Supersample before the final resize. Limit the playback surface so
    // browsers can decode the portrait and the car at the same time.
    clean+=',scale=2560:1296:flags=lanczos,cas=strength=0.47[big];[big][2:v]overlay=1480:24:shortest=1:format=yuv420,scale=1920:972:flags=lanczos';
    // Read the head and tail separately to bound memory during the overlap.
    const master='.astro/car-master.mkv';
    run(...inputs,'-filter_complex_threads','2','-filter_complex',clean,
      '-an','-c:v','libx264','-threads','2','-preset','ultrafast','-crf','0',master);
    inputs.splice(0,inputs.length,'-threads','2','-i',master,'-threads','1','-i',master);
  }
  // Overlap the last and first 12 frames, including the light trail.
  const loop=(number==='7b'?'[0:v]fps=24[a];[1:v]fps=24[b];':clean+',trim=end_frame=240,split[a][b];')+
    '[a]trim=start_frame=12,setpts=PTS-STARTPTS[body];[b]trim=end_frame=12,setpts=PTS-STARTPTS[head];'+
    '[body][head]xfade=transition=fade:duration=0.5:offset=9';
  run(...inputs,'-filter_complex_threads','2','-filter_complex',loop+',format=yuv420p',
    '-an','-c:v','libx264','-preset','veryfast','-crf','15','-threads','3','-movflags','+faststart',base+'.mp4');
  run('-threads','2','-i',base+'.mp4','-an','-c:v','libvpx-vp9','-deadline','realtime',
    '-cpu-used','5','-row-mt','1','-threads','3','-b:v','0','-crf','18',base+'.webm');
  run('-ss',String(still),'-i',base+'.mp4','-frames:v','1','-quality','94',base+'.webp');
}
if(!process.argv[3]||process.argv.slice(3).includes('7a'))execFileSync(process.execPath,['tools/prepare-hero.mjs',join(folder,'7a.mp4'),'--portrait'],{stdio:'inherit'});
