// File probes never execute a model or open a network connection.
import {existsSync,readFileSync,realpathSync,mkdirSync,writeFileSync,renameSync} from 'node:fs';
import {createHash,randomUUID} from 'node:crypto';
import {homedir} from 'node:os';
import {fileURLToPath} from 'node:url';
import path from 'node:path';

const here=path.dirname(realpathSync(fileURLToPath(import.meta.url)));
const assets=readFileSync(path.join(here,'../gsv-assets.json'));
export const revision='v2-'+createHash('sha256').update(assets).digest('hex').slice(0,12);
export const models=JSON.parse(assets).models;
const has=(root,...files)=>!!root&&files.every(f=>existsSync(path.join(root,f)));
const e=process.env;
const config=path.join(e.DSH_HOME||path.join(homedir(),'.dsh'),'voice-settings.json');
const keys=['root','app','gsv','weights','python','whisper','data'];
let prefs={};
try{
  const saved=JSON.parse(readFileSync(config,'utf8'));
  if(saved.cpu===true)prefs.cpu=true;
  if(Array.isArray(saved.previous))prefs.previous=saved.previous.filter(p=>typeof p==='string'&&/^[a-z]:\\/i.test(p)).slice(0,8);
  for(const k of keys)if(typeof saved[k]==='string'&&/^[a-z]:\\/i.test(saved[k]))prefs[k]=saved[k];
}catch{}
export let app,bank,dataDir,installDir;
let portable,legacy,base;
function resolvePaths(){
  app=path.resolve(e.ASKA_APP||prefs.app||path.join(here,'../../../app'));
  portable=path.join(app,'runtime/python/python.exe');
  legacy=path.resolve(app,'../ASKA-DSH/local');
  base=path.resolve(e.ASKA_VOICE_DATA||(has(app,'quality/voice.json','runtime/python/python.exe')?legacy:path.join(homedir(),'.dsh-voice')));
  installDir=prefs.root||base;
  bank=path.resolve(e.DSH_VOICE_BANK||path.join([base,...(prefs.previous||[])].find(d=>has(d,'voices'))||installDir,'voices'));
  dataDir=base;
}
resolvePaths();
export function configure(changes){
  const next={...prefs};
  if(changes.root===null)delete next.previous;
  else if(changes.root||changes.app)next.previous=[...new Set([...(prefs.previous||[]),installDir,base])].slice(-8);
  for(const [k,v] of Object.entries(changes)){
    if(k==='cpu'){next.cpu=v===true;continue;}
    if(!keys.includes(k)||v&&!/^[a-z]:\\/i.test(v))throw Error('无效的本地组件目录');
    if(v)next[k]=path.resolve(v);else delete next[k];
  }
  mkdirSync(path.dirname(config),{recursive:true});
  const tmp=config+'.'+randomUUID()+'.tmp';
  writeFileSync(tmp,JSON.stringify(next,null,2),{flag:'wx'});
  renameSync(tmp,config);
  prefs=next;
  resolvePaths();
}
export const managedPython=root=>path.join(root,'runtime/Scripts/python.exe');
const requirements={
  gsv:['torch','transformers','soxr','safetensors','soundfile.py','librosa','numpy'],
  translate:['ctranslate2','numpy'],
  listen:['faster_whisper','soxr','numpy']
};
function packages(exe){
  const dir=path.dirname(exe);
  return path.resolve(dir,path.basename(dir).toLowerCase()==='scripts'?'..':'.','Lib/site-packages');
}
export const usable=(exe,kind)=>!!exe&&existsSync(exe)&&has(packages(exe),...requirements[kind]);
function roots(){return [...new Set([installDir,prefs.data,base,...(prefs.previous||[])].filter(Boolean))];}
export function interpreter(kind){
  if(kind==='synth')return portable;
  const candidates=e.DSH_VOICE_PYTHON?[path.resolve(e.DSH_VOICE_PYTHON)]:
    [prefs.python,...roots().map(managedPython),portable];
  // Whisper supplies CTranslate2, but converting a new OPUS model also needs Torch.
  const converting=kind==='translate'&&!roots().some(hasTranslation);
  return candidates.find(exe=>usable(exe,kind)&&(!converting||has(packages(exe),'torch','transformers')));
}
export const hasGsv=root=>has(root,revision+'/core/module/models.py',revision+'/core/AR/models/t2s_model.py',revision+'/deps/torchmetrics',revision+'/deps/jieba');
export const hasWeights=root=>has(root,...Object.keys(models));
export const hasWhisper=root=>has(root,'model.bin','config.json','tokenizer.json','vocabulary.txt');
export const hasTranslation=root=>has(root,'zh-ja/model.bin','zh-ja/config.json','zh-ja/source.spm','zh-ja/target.spm','zh-ja/shared_vocabulary.json');
export function resources(){
  const dirs=roots();
  const gsv=path.resolve(e.DSH_VOICE_GSV||prefs.gsv||dirs.map(d=>path.join(d,'gsv')).find(hasGsv)||path.join(installDir,'gsv'));
  const weights=path.resolve(e.DSH_VOICE_GSV_MODELS||prefs.weights||path.join(gsv,'models'));
  const whisper=path.resolve(e.DSH_VOICE_WHISPER||prefs.whisper||dirs.map(d=>path.join(d,'whisper')).find(hasWhisper)||
    path.join(app,'models/asr/faster-whisper-small'));
  return {DSH_GSV_FORCE_CPU:prefs.cpu?'1':'0',ASKA_VOICE_DATA:dirs.find(hasTranslation)||installDir,DSH_VOICE_BANK:bank,DSH_VOICE_GSV:gsv,
    DSH_VOICE_GSV_MODELS:weights,DSH_VOICE_WHISPER:whisper};
}
export function missing(kind){
  const python=interpreter(kind);
  if(kind==='synth'){
    const module=f=>has(app,f+'.py')||has(app,f+'.pyc');
    if(!existsSync(python)||!module('voice/tts/engine_backend')||!module('client/core/local_voice_assets')||
       !has(app,'quality/voice.json','quality/qwen-base/model.safetensors','quality/voice-288/adapter_model.safetensors'))
      return '需要 ASKA 便携版及明日香模型';
    return '';
  }
  if(!python)return '缺少 Python 或对应依赖';
  const r=resources();
  if(kind==='gsv'&&(!hasGsv(r.DSH_VOICE_GSV)||!hasWeights(r.DSH_VOICE_GSV_MODELS)))return '缺少 v2 引擎或预训练文件';
  if(kind==='translate'&&(!hasTranslation(r.ASKA_VOICE_DATA)||
      !(has(r.ASKA_VOICE_DATA,'python/sentencepiece')||has(packages(python),'sentencepiece'))))return '缺少中译日模型或分词器';
  if(kind==='listen'&&!hasWhisper(r.DSH_VOICE_WHISPER))return '缺少 Whisper 模型';
  return '';
}
export function describe(system,stored){
  const issues={windows:system.length?'':'未检测到桌面语音包'};
  const source={windows:'系统自带'};
  for(const kind of ['synth','gsv','translate','listen']){
    issues[kind]=missing(kind);
    const exe=interpreter(kind);
    source[kind]=exe===portable?'复用 ASKA 环境':roots().some(r=>managedPython(r)===exe)?'独立环境':'指定环境';
  }
  const voices=[...(!issues.synth?[{id:'aska',name:'明日香',engine:'qwen'}]:[]),
    ...stored.filter(v=>!issues[v.engine==='gsv'?'gsv':'synth']),
    ...system.sort((a,b)=>Number(b.lang.startsWith('zh'))-Number(a.lang.startsWith('zh')))];
  return {voices,issues,source,stored:stored.length,
    hidden:stored.length+system.length+Number(!issues.synth)-voices.length,
    bankType:e.DSH_VOICE_BANK?'自定义目录':bank===path.join(legacy,'voices')?'原有本地目录':'独立数据目录'};
}
