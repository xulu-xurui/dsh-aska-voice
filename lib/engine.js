import {SetupHost} from './setup-host.js';
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { realpathSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import {powershell, systemArgs, systemVoices, localVoices, pickVoice} from './voices.js';

import {app,bank,dataDir,resources,interpreter,missing,describe} from './runtime.js';
const here=path.dirname(realpathSync(fileURLToPath(import.meta.url)));
const sleep=ms=>new Promise(ok=>setTimeout(ok,ms));
function environment(){
  const env={...resources(),PYTHONNOUSERSITE:'1',PYTHONDONTWRITEBYTECODE:'1'};
  for(const k of ['PATH','SystemRoot','SystemDrive','ComSpec','TEMP','TMP','USERPROFILE','APPDATA','LOCALAPPDATA','ProgramData','ProgramFiles','ProgramW6432','ProgramFiles(x86)','CUDA_PATH','WINDIR','PATHEXT','PROCESSOR_ARCHITECTURE','NUMBER_OF_PROCESSORS'])
    if(process.env[k]) env[k]=process.env[k];
  return env;
}

class Worker {
  constructor(mode) {
    this.mode=mode;
    this.profile='aska';
    this.queue=[];
    this.setIdle();
  }
  setIdle(){
    clearTimeout(this.release);
    this.release=setTimeout(()=>this.close(), 300000);
    this.release.unref();
  }
  launch(){
    if(this.child) return;
    const system=this.profile.startsWith('win-');
    const gsv=this.profile.startsWith('gsv-');
    const kind=gsv?'gsv':this.mode;
    const issue=system?'':missing(kind);
    if(issue)throw Error(issue+'，请查看「运行环境」');
    const python=system?null:interpreter(kind);
    if(this.draining)return;
    const env={...environment(),ASKA_PROFILE:this.profile};
    if(!system&&kind==='synth')env.ASKA_APP=app;
    const child=this.child=spawn(system?powershell:python,system?systemArgs:['-B','-X','utf8','-u',path.join(here,(gsv?'gsv':this.mode)+'.py')],
      {env,windowsHide:true,cwd:here,stdio:['pipe','pipe','pipe']});
    child.stderr.on('data',buf=>{
      if(/out of memory|OutOfMemoryError/i.test(buf.toString())) this.oom=true;
    });
    const failed=()=>{
      if(this.child!==child) return;
      const message=system?'Windows 语音不可用，请检查系统语音包':
        this.mode==='translate'?'离线翻译加载失败，请检查翻译模型和分词依赖':
        this.oom?'显存不足，请关闭桌面 ASKA 或占用显卡的软件后重试':
        gsv?'GPT-SoVITS 加载失败，请检查 v2 组件和声线文件':
        this.profile!=='aska'?'导入的模型加载失败，请检查文件兼容性或切回明日香':
        (this.mode==='synth'?'声线加载失败，请检查 CUDA、显存和原模型':'本地识别加载失败，请检查 Whisper 模型');
      this.close(message);
    };
    child.on('error',failed).on('exit',failed);
    child.stdin.on('error',failed);
    createInterface({input:child.stdout}).on('line',line=>{
      if(this.child!==child) return;
      let msg;
      try{ msg=JSON.parse(line); }catch{ return; }
      if(msg.type==='ready'){ this.ready=true;this.pump();return; }
      const task=this.current;
      if(!task || msg.id!==task.id) return;
      if(msg.type==='pcm' && !task.cancelled) task.chunks.push(msg.audio);
      if(msg.type==='fail'||msg.type==='end'){
        this.current=null;
        if(!task.cancelled && this.mode==='translate' && msg.type==='end' && msg.text){
          try{task.speakJapanese(msg.text);}
          catch(error){task.error=error.message;task.done=true;}
        }else {
          task.text=msg.text;
          task.done=true;
          if(msg.type==='fail') task.error=this.mode==='translate'?'这句话未能完整翻译，请缩短内容重试':
            gsv?'GPT-SoVITS 合成失败，请检查参考台词、语言或缩短输入':'模型处理失败，请重试或缩短输入';
        }
        this.pump();
      }
    });
  }
  add(task){
    const profile=task.data.voice||'aska';
    if(this.profile!==profile){
      if(this.busy())throw Error('另一声线正在合成，请稍后再试');
      this.close();
      this.profile=profile;
    }
    this.setIdle();
    this.launch();
    this.queue.push(task);
    this.pump();
  }
  busy(){return (this.current&&!this.current.cancelled)||this.queue.some(t=>!t.cancelled);}
  pump(){
    if(!this.ready||this.current) return;
    while(this.queue.length){
      const t=this.queue.shift();
      if(t.cancelled) continue;
      this.current=t;
      this.child.stdin.write(JSON.stringify({...t.data,id:t.id,type:'run'})+'\n');
      t.data=null;
      break;
    }
  }
  cancel(t){
    t.cancelled=true;
    t.done=true;
    t.chunks=[];
    if(this.current===t && this.mode==='synth' && this.child && !this.profile.startsWith('win-'))
      this.child.stdin.write(JSON.stringify({id:t.id,type:'cancel'})+'\n');
  }
  close(message='已释放模型'){
    clearTimeout(this.release);
    this.ready=false;
    this.oom=false;
    const old=this.child;
    this.child=null;
    if(old && old.exitCode===null && old.signalCode===null && old.pid){
      this.draining=true;
      old.once('close',()=>{
        this.draining=false;
        if(this.queue.length){
          try{this.launch();}catch(e){this.close(e.message);}
        }
      });
      old.kill();
    }
    for(const t of [this.current,...this.queue]) if(t){t.done=true;t.error=message;}
    this.current=null;
    this.queue=[];
  }
}

// Each browser owns a random capability for its utterance. Only one block per
// response crosses the DSH gateway, including when the browser falls behind.
export class Engine {
  constructor(){
    this.setup=new SetupHost();
    this.synth=new Worker('synth');
    this.listen=new Worker('listen');
    this.translator=new Worker('translate');
    this.jobs=new Map();
    this.windows=null;
    this.timer=setInterval(()=>{
      for(const t of this.jobs.values()) if(Date.now()-t.touch>25000) this.stop(t);
    },5000);
    this.timer.unref();
  }
  stop(t){t.worker.cancel(t);this.jobs.delete(t.id);}
  close(){clearInterval(this.timer);this.synth.close();this.listen.close();this.translator.close();this.jobs.clear();}
  async request(r){
    if(r.op==='setupStatus')return {text:JSON.stringify(this.setup.snapshot())};
    if(r.op==='setup'){
      if(this.importing||this.jobs.size||this.synth.busy()||this.listen.busy()||this.translator.busy())
        return {error:'请先停止语音并等待当前任务结束'};
      try{
        const status=this.setup.start(r.action,r.components,r.device);
        this.synth.close();this.listen.close();this.translator.close();
        return {text:JSON.stringify(status)};
      }catch(err){return {error:err.message};}
    }
    if(this.setup.busy&&['speak','hear','import'].includes(r.op))return {error:'正在配置语音环境，请稍后再试'};
    if(r.op==='voices'||r.op==='environment'){
      if(r.op==='environment'&&r.rescan)this.windows=null;
      const [system,models]=await Promise.all([this.windows??=systemVoices(),localVoices(dataDir,bank)]);
      const report=describe(system,models);
      for(const kind of this.setup.failed)report.issues[kind]='上次配置未通过，请重试';
      if(r.op==='environment')report.setup=await this.setup.info(r.rescan);
      return {text:JSON.stringify(r.op==='voices'?report.voices:report)};
    }
    if(r.op==='import'){
      if(this.importing)return {error:'已有导入窗口打开，请在 DSH 主机上选择文件夹'};
      this.importing=true;
      try{
        const options={kind:r.kind||'auto',prompt:r.prompt||'',promptLang:r.promptLang||'auto'};
        const qwen=!missing('synth'),gsv=!missing('gsv');
        if(!gsv&&(options.kind==='gsv'||!qwen))return {error:'请在「运行环境」中查看 GPT-SoVITS 的安装方式'};
        const python=interpreter(gsv?'gsv':'synth');
        const result=await pickVoice(python,here,{...environment(),...(qwen?{ASKA_APP:app}:{}),DSH_IMPORT_OPTIONS:JSON.stringify(options)});
        return result.error?{error:result.error}:{text:result.voice||''};
      }catch{return {error:'无法导入，需在 Windows 桌面运行 DSH 并配置对应的 Python 环境，选择窗口两分钟后超时'};}
      finally{this.importing=false;}
    }
    if(r.op==='release'){
      if(!this.synth.busy())this.synth.close();
      return {done:true};
    }
    const id=r.id;
    let t=this.jobs.get(id);
    if(r.op==='stop'){
      if(t) this.stop(t);
      return {done:true};
    }
    if(r.op==='speak'||r.op==='hear'){
      const voice=r.voice??'aska';
      let voiceName;
      if(r.op==='speak'&&!voice.startsWith('win-')){
        const issue=missing(voice.startsWith('gsv-')?'gsv':'synth');
        if(issue)return {error:issue+'，请查看「运行环境」'};
      }
      if(voice.startsWith('win-')){
        const system=await (this.windows??=systemVoices());
        voiceName=system.find(v=>v.id===voice)?.name;
        if(!voiceName)return {error:'该 Windows 声线不可用，请重新选择'};
      }else if(voice!=='aska'&&(!/^(?:gsv-)?[0-9a-f]{32}$/.test(voice)||!existsSync(path.join(bank,voice,'config.json'))))
        return {error:'找不到这条声线，请刷新列表或重新导入'};
      t=this.jobs.get(id);
      if(t || this.jobs.size>=4) return {error:'任务繁忙，请稍后重试'};
      const translate=r.op==='speak' && r.lang==='zh-ja';
      const worker=r.op==='hear'?this.listen:translate?this.translator:this.synth;
      const speech={voice,voiceName,text:r.text,lang:r.lang,tone:r.tone,strength:r.strength??2,position:r.position??'single'};
      const data=translate?{text:r.text,following:r.following}:worker===this.synth?speech:{audio:r.audio};
      t={worker,id,data,chunks:[],touch:Date.now()};
      if(translate)t.speakJapanese=text=>{
        t.translation=text;
        t.worker=this.synth;
        t.data={...speech,text,source:speech.text,lang:'ja'};
        t.speakJapanese=null;
        this.synth.add(t);
      };
      try{worker.add(t);}catch(e){return {error:e.message};}
      this.jobs.set(id,t);
      if(translate)return {phase:'translating'};
      return {phase:worker.ready?'working':'loading'};
    }
    if(!t) return {error:'语音任务已结束，请重试'};
    t.touch=Date.now();
    t.worker.setIdle();
    for(let i=0;i<32 && !t.done && !t.chunks.length;i++) await sleep(25);
    if(t.chunks.length){
      const translation=t.translation;
      t.translation=undefined;
      return {audio:t.chunks.shift(),translation};
    }
    if(t.done) {
      this.jobs.delete(id);
      return {done:true,text:t.text,error:t.error};
    }
    return {phase:t.worker===this.translator?'translating':t.worker.ready?'working':'loading'};
  }
}
