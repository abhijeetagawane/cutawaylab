import {parseArgs} from 'node:util';
import {mkdir,mkdtemp,rm} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {resolve,dirname,join} from 'node:path';
import {spawn} from 'node:child_process';
import {withBrowser,load} from './browser.mjs';

const {values:v}=parseArgs({options:{
  mechanism:{type:'string',default:'gears'}, view:{type:'string',default:'iso'},
  width:{type:'string',default:'1080'},height:{type:'string',default:'1920'},
  seconds:{type:'string',default:'8'},fps:{type:'string',default:'30'},
  speed:{type:'string',default:'1'},explode:{type:'string',default:'0'},
  out:{type:'string',default:'renders/gears.mp4'},overwrite:{type:'boolean',default:false},
  help:{type:'boolean',default:false}
}});
if(v.help){console.log('npm run render -- --mechanism gears|piston|rack --view iso|front|side --width 1080 --height 1920 --seconds 8 --fps 30 --speed 1 --explode 0 --out renders/demo.mp4 [--overwrite]');process.exit(0);}
const integer=(key,min,max)=>{
  const n=Number(v[key]);if(!Number.isInteger(n)||n<min||n>max)throw Error(key+' must be integer '+min+'–'+max);return n;
};
const width=integer('width',160,3840),height=integer('height',160,3840),fps=integer('fps',1,60);
const seconds=Number(v.seconds),speed=Number(v.speed),explosion=Number(v.explode);
if(width%2||height%2)throw Error('Use even width and height for H.264');
if(!Number.isFinite(seconds)||seconds<=0||seconds*fps>3600||seconds*fps<1)throw Error('Duration must yield 1–3600 frames');
if(!['gears','piston','rack'].includes(v.mechanism)||!['iso','front','side'].includes(v.view))throw Error('Unknown mechanism or view');
if(!Number.isFinite(speed)||speed<.25||speed>2||!Number.isFinite(explosion)||explosion<0||explosion>1)throw Error('Speed or explosion out of range');
const out=resolve(v.out);
if(!out.toLowerCase().endsWith('.mp4'))throw Error('Output must use .mp4');
if(existsSync(out)&&!v.overwrite)throw Error('Output exists. Pass --overwrite to replace it.');
await mkdir(dirname(out),{recursive:true});
const scratch=await mkdtemp(join(tmpdir(),'cutawaylab-'));
const frames=Math.round(seconds*fps);
function run(command,args){
  return new Promise((res,rej)=>{const p=spawn(command,args,{stdio:'inherit'});p.on('error',rej);p.on('close',code=>code===0?res():rej(Error(command+' failed: '+code)));});
}
try{
  await withBrowser(async(browser,url)=>{
    const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await load(page,url+`?render=1&mechanism=${v.mechanism}&view=${v.view}`);
    await page.evaluate(({speed,explosion})=>window.cutawayLab.setOptions({speed,explosion}),{speed,explosion});
    for(let i=0;i<frames;i++){
      await page.evaluate(t=>window.cutawayLab.setFrame(t),i/fps);
      if(errors.length)throw Error(errors.join('; '));
      await page.screenshot({path:join(scratch,`frame-${String(i).padStart(6,'0')}.png`)});
      if(i%Math.max(1,fps)===0||i===frames-1)console.log(`Rendered ${i+1}/${frames}`);
    }
  });
  // Encode the deterministic frames; intentionally silent.
  await run(process.env.FFMPEG_PATH||'ffmpeg',[v.overwrite?'-y':'-n','-loglevel','error','-framerate',String(fps),'-i',join(scratch,'frame-%06d.png'),'-c:v','libx264','-pix_fmt','yuv420p','-movflags','+faststart','-an',out]);
  console.log('Wrote',out);
}finally{await rm(scratch,{recursive:true,force:true});}
