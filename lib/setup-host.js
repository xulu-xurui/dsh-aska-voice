// Only a local Windows dialog can supply a folder or approve downloads.
// The browser never supplies a command, program path, URL or script.
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawn,execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {createHash,randomUUID} from 'node:crypto';
import {existsSync,createReadStream,statfsSync,statSync} from 'node:fs';
import {mkdir,mkdtemp,rename,unlink} from 'node:fs/promises';
import {powershell} from './voices.js';
import {installDir,managedPython,interpreter,resources,hasGsv,hasWeights,hasTranslation,hasWhisper,models,configure,usable,missing} from './runtime.js';

const exec=promisify(execFile);
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const sys=path.join(process.env.SystemRoot||'C:\\Windows','System32');
const pythonURL='https://api.nuget.org/v3-flatcontainer/python/3.12.10/python.3.12.10.nupkg';
const pythonHash='u9pNz2iKlCEbYtUJaKkbOPMF0LjR7NkCafdKhvigpPzrt8oWKgdTpHaR6z3wyWQAm9PYGUxv0Zr66NX9AeHMDw==';
const titles={gsv:'GPT-SoVITS v2',translate:'中译日',listen:'Whisper 听写'};
const kinds=Object.keys(titles);
function cleanEnv(){
  const env={PYTHONNOUSERSITE:'1',PYTHONDONTWRITEBYTECODE:'1',PYTHONUTF8:'1'};
  for(const k of ['PATH','SystemRoot','SystemDrive','ComSpec','TEMP','TMP','USERPROFILE','APPDATA','LOCALAPPDATA','ProgramData','ProgramFiles','ProgramW6432','ProgramFiles(x86)','CUDA_PATH','WINDIR','PATHEXT','PROCESSOR_ARCHITECTURE','NUMBER_OF_PROCESSORS','HTTPS_PROXY','HTTP_PROXY','NO_PROXY'])
    if(process.env[k])env[k]=process.env[k];
  return env;
}
function freeSpace(){
  let dir=installDir;
  while(!existsSync(dir)&&path.dirname(dir)!==dir)dir=path.dirname(dir);
  try{const fs=statfsSync(dir);return Math.floor(fs.bavail*fs.bsize/1073741824*10)/10;}catch{return null;}
}
async function digest(file,algo='sha256',encoding='hex'){
  const hash=createHash(algo);
  for await(const chunk of createReadStream(file))hash.update(chunk);
  return hash.digest(encoding);
}
const windowScript=`
$ErrorActionPreference='Stop'
[Console]::OutputEncoding=[Text.UTF8Encoding]::new($false)
Add-Type -AssemblyName System.Windows.Forms
$top=New-Object System.Windows.Forms.Form
$top.TopMost=$true
$top.ShowInTaskbar=$false
$top.Opacity=0
$top.Show()
try{
  if($env:VOICE_ACTION -eq 'confirm'){
    $r=[Windows.Forms.MessageBox]::Show($top,$env:VOICE_NOTICE,'DSH Voice','YesNo','Question','Button2')
    if($r -eq 'Yes'){[Console]::Write('yes')}
  }else{
    $f=New-Object System.Windows.Forms.FolderBrowserDialog
    $f.Description=$env:VOICE_NOTICE
    $f.ShowNewFolderButton=($env:VOICE_ACTION -eq 'folder')
    if($f.ShowDialog($top) -eq 'OK'){
      $p=$f.SelectedPath
      $msg=$env:VOICE_NOTICE+[Environment]::NewLine+$p
      if([Windows.Forms.MessageBox]::Show($top,$msg,'DSH Voice','YesNo','Question','Button2') -eq 'Yes'){[Console]::Write($p)}
    }
    $f.Dispose()
  }
}finally{$top.Dispose()}
`;
const extractScript=`
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.IO.Compression.FileSystem
[IO.Compression.ZipFile]::ExtractToDirectory($env:VOICE_ARCHIVE,$env:VOICE_TEMP)
`;
async function native(script,env,timeout=120000){
  const {stdout}=await exec(powershell,['-NoProfile','-NonInteractive','-STA','-EncodedCommand',Buffer.from(script,'utf16le').toString('base64')],
    {env:{...cleanEnv(),...env},timeout,windowsHide:true,encoding:'utf8'});
  return stdout.trim();
}
async function prompt(action,text){
  try{return await native(windowScript,{VOICE_ACTION:action,VOICE_NOTICE:text});}
  catch{throw Error('请在运行 DSH 的 Windows 桌面操作。确认窗口可能已超时。');}
}
async function hardware(){
  try{
    const {stdout}=await exec(path.join(sys,'nvidia-smi.exe'),['--query-gpu=name,driver_version,memory.total','--format=csv,noheader,nounits'],{windowsHide:true,timeout:4500});
    const [name,driver,memory]=stdout.split(/\r?\n/)[0].split(',').map(s=>s.trim());
    return {name,driver,memory:Number(memory),cuda:parseFloat(driver)>=576.02&&Number(memory)>=4096};
  }catch{return {name:'未检测到 NVIDIA 显卡',cuda:false};}
}
export async function linkFolder(folder){
  const sub=(...parts)=>path.join(folder,...parts);
  const changes={},items=[];
  const app=[folder,sub('app')].find(dir=>existsSync(path.join(dir,'quality/voice.json'))&&existsSync(path.join(dir,'runtime/python/python.exe'))&&existsSync(path.join(dir,'quality/voice-288/adapter_model.safetensors')));
  if(app&&!process.env.ASKA_APP){changes.app=app;items.push('ASKA');}
  const gsv=[folder,sub('gsv')].find(hasGsv);
  const weights=[folder,sub('models'),sub('gsv/models'),sub('GPT_SoVITS/pretrained_models'),sub('pretrained_models')].find(hasWeights);
  if(weights&&!process.env.DSH_VOICE_GSV_MODELS){
    for(const [file,hash] of Object.entries(models))
      if(await digest(path.join(weights,file))!==hash)throw Error('预训练文件与本版清单不符，未关联。请安装标准 v2 组件。');
    changes.weights=weights;items.push('v2 预训练模型');
  }
  if(gsv&&!process.env.DSH_VOICE_GSV){changes.gsv=gsv;items.push('GPT-SoVITS 引擎');}
  const exe=[sub('python.exe'),sub('Scripts/python.exe'),sub('runtime/python.exe'),managedPython(folder),sub('runtime/python/python.exe')].find(f=>kinds.some(k=>usable(f,k)));
  if(exe&&!process.env.DSH_VOICE_PYTHON){
    const check='import sys,struct; assert sys.version_info[:2]==(3,12) and struct.calcsize("P")==8';
    try{await exec(exe,['-I','-S','-c',check],{env:cleanEnv(),windowsHide:true,timeout:8000});
      changes.python=exe;items.push('Python 3.12');}
    catch{if(!items.length)throw Error('所选环境需要 Windows x64 Python 3.12');}
  }
  if(hasTranslation(folder)){changes.data=folder;items.push('翻译模型');}
  const whisper=[folder,sub('whisper'),sub('models/asr/faster-whisper-small')].find(hasWhisper);
  if(whisper&&!process.env.DSH_VOICE_WHISPER){changes.whisper=whisper;items.push('Whisper');}
  if(!items.length)throw Error('未找到兼容组件，或路径已由环境变量指定。角色权重请用「导入本地模型」。');
  configure(changes);
  return '已关联 '+items.join('、')+'。请查看仍缺少的组件。';
}
export class SetupHost{
  constructor(dialog=prompt){
    this.dialog=dialog;
    this.failed=new Set();
    this.status={state:'idle'};
    this.busy=false;
  }
  async info(scan=false){
    if(scan)this.gpu=null;
    const gpu=await(this.gpu??=hardware());
    return {gpu,space:freeSpace(),folder:installDir.replace(process.env.USERPROFILE||'\0','%USERPROFILE%'),
      platform:process.platform==='win32'&&process.arch==='x64',
      python:kinds.some(k=>interpreter(k)),status:this.status};
  }
  snapshot(){return {...this.status,space:freeSpace()};}
  start(action,selection=[],device='auto'){
    if(this.busy)throw Error('已有配置任务正在进行');
    if(!['folder','link','install','reset'].includes(action)||!Array.isArray(selection)||selection.some(k=>!kinds.includes(k))||
       !['auto','cpu'].includes(device))throw Error('配置选项无效');
    if(process.platform!=='win32'||process.arch!=='x64')throw Error('自动配置仅支持 Windows x64');
    const components=kinds.filter(k=>selection.includes(k)&&(missing(k)||this.failed.has(k)));
    if(action==='install'&&!components.length)throw Error('所选组件已就绪或尚未选择，请重新检测');
    this.busy=true;
    this.status={state:'running',action,components,step:0,total:1,message:'请在 DSH 主机窗口确认',speed:0};
    this.done=this.execute(action,components,device).then(message=>{
      Object.assign(this.status,{state:message?'done':'cancelled',message:message||'已取消配置',speed:0});
    }).catch(err=>{
      const message=err.publicMessage||(!err.code&&!err.cmd?err.message:'操作失败，请检查网络、目录权限和可用空间后重试');
      Object.assign(this.status,{state:'failed',message,speed:0});
    }).finally(()=>{this.busy=false;});
    return this.snapshot();
  }
  async execute(action,components,device){
    if(action==='folder'||action==='link'){
      const dir=await this.dialog(action,action==='folder'?'选择安装位置，将在下方创建 DSH-Voice-Data 子目录':'请选择可信的组件目录。关联后可能运行该目录内的 Python 和引擎代码。');
      if(!dir)return;
      if(!/^[a-z]:\\/i.test(dir)||!statSync(dir).isDirectory())throw Error('请选择本机磁盘目录');
      if(action==='folder'){
        const target=path.join(dir,'DSH-Voice-Data');
        if(existsSync(target)&&!existsSync(path.join(target,'.dsh-managed')))throw Error('目标目录已有其他文件，请选择其他位置');
        configure({root:target});
        return '已更改新组件的安装位置，已有文件保持原位。';
      }
      this.status.message='正在检查兼容性和预训练文件…';
      const message=await linkFolder(dir);
      this.failed.clear();
      return message;
    }
    if(action==='reset'){
      if(!await this.dialog('confirm','恢复自动检测及默认安装位置？已安装的文件和声线不会被删除。'))return;
      this.failed.clear();
      configure({root:null,cpu:false,python:null,app:null,weights:null,gsv:null,whisper:null,data:null});
      return '已恢复默认路径，请查看检测结果。';
    }
    const info=await this.info(),cuda=info.gpu.cuda&&device==='auto';
    const reserve=(components.includes('gsv')?(cuda?12:6):0)+(components.includes('translate')?3:0)+(components.includes('listen')?2:0);
    if(info.space!==null&&info.space<reserve)throw Error('空间不足，建议至少预留 '+reserve+' GiB，请更改安装位置。');
    const names=components.map(k=>titles[k]).join('、');
    if(!await this.dialog('confirm','安装 '+names+'？\n\n位置  '+installDir+'\n预计需预留 '+reserve+' GiB。将通过 HTTPS 下载所需 Python、依赖和公共模型，并执行本地自检。不会下载角色声线。'))return;
    await mkdir(installDir,{recursive:true});
    const {writeFile}=await import('node:fs/promises');
    await writeFile(path.join(installDir,'.dsh-managed'),'DSH Voice\n',{flag:'wx'}).catch(e=>{if(e.code!=='EEXIST')throw e;});
    this.status.total=1+components.length*2;
    this.advance('检查 Python 3.12');
    const need=components.some(k=>!interpreter(k));
    if(need&&process.env.DSH_VOICE_PYTHON)throw Error('指定的 DSH_VOICE_PYTHON 缺少依赖，请先取消该变量再安装。');
    const base=need?await this.bootstrap():null;
    for(const kind of components){
      this.advance('正在配置 '+titles[kind]);
      try{
        if(missing(kind))await this.install(kind,base,cuda);
        if(kind==='gsv')configure({cpu:device==='cpu'});
        this.advance('本地自检 · '+titles[kind]);
        await this.verify(kind);
        if(missing(kind))throw Error(titles[kind]+' 文件检查未通过，请检查路径覆盖设置。');
        this.failed.delete(kind);
      }catch(e){this.failed.add(kind);throw e;}
    }
    return names+' 已通过自检。'+(components.includes('gsv')?'可以导入自己的角色声线了。':'');
  }
  advance(message){
    Object.assign(this.status,{step:this.status.step+1,message,speed:0,downloaded:0});
  }
  async bootstrap(){
    const existing=managedPython(installDir);
    if(existsSync(existing)&&existsSync(path.join(installDir,'runtime/pyvenv.cfg')))return existing;
    const dir=path.join(installDir,'cpython-3.12.10');
    const base=path.join(dir,'tools/python.exe');
    if(existsSync(base))return base;
    const launcher=path.join(process.env.SystemRoot,'py.exe');
    if(existsSync(launcher)){
      try{
        const {stdout}=await exec(launcher,['-3.12','-I','-c','import sys,venv,ensurepip; assert sys.maxsize>2**32; print(sys.executable)'],{env:cleanEnv(),windowsHide:true,timeout:6000});
        if(existsSync(stdout.trim()))return stdout.trim();
      }catch{}
    }
    const dest=path.join(installDir,'cpython-'+randomUUID()+'.nupkg');
    try{
      this.status.message='下载 Python 3.12.10';
      let prior=0,then=Date.now();
      const timer=setInterval(()=>{
        try{
          const size=statSync(dest).size,now=Date.now();
          Object.assign(this.status,{speed:(size-prior)*1000/(now-then),downloaded:size});
          prior=size;then=now;
        }catch{}
      },800);
      try{
        await exec(path.join(sys,'curl.exe'),['-q','-fsSL','--proto','=https','--proto-redir','=https','--connect-timeout','20','--retry','2','--max-time','1200','-o',dest,pythonURL],
          {env:cleanEnv(),windowsHide:true,timeout:3800000});
      }finally{clearInterval(timer);}
      this.status.message='校验并解压 Python';this.status.speed=0;
      if(await digest(dest,'sha512','base64')!==pythonHash)throw Error('Python 文件校验失败，已停止安装，请重试。');
      const temp=await mkdtemp(path.join(installDir,'.python-'));
      await native(extractScript,{VOICE_ARCHIVE:dest,VOICE_TEMP:temp});
      if(!existsSync(path.join(temp,'tools/python.exe')))throw Error('Python 包不完整');
      await rename(temp,dir);
      return base;
    }finally{await unlink(dest).catch(()=>{});}
  }
  async install(kind,base,cuda){
    const current=interpreter(kind),r=resources();
    if(!current&&!base)throw Error('Python 环境已改变，请重新检测。');
    const env={...cleanEnv(),ASKA_VOICE_DATA:installDir,DSH_SETUP_EVENTS:'1'};
    if(kind==='gsv'){
      if(hasWeights(r.DSH_VOICE_GSV_MODELS))env.DSH_VOICE_GSV_MODELS=r.DSH_VOICE_GSV_MODELS;
      if(process.env.DSH_VOICE_GSV&&!hasGsv(r.DSH_VOICE_GSV))throw Error('指定的外部引擎不完整，请先取消 DSH_VOICE_GSV。');
    }
    if(kind==='listen'&&hasWhisper(r.DSH_VOICE_WHISPER))env.DSH_VOICE_WHISPER=r.DSH_VOICE_WHISPER;
    const args=[path.join(root,'setup-runtime.py'),kind==='listen'?'whisper':kind];
    if(current)args.push('--reuse');
    if(kind==='gsv'&&cuda&&!current)args.push('--cuda');
    if((kind==='gsv'&&hasGsv(r.DSH_VOICE_GSV)&&hasWeights(r.DSH_VOICE_GSV_MODELS))||
       (kind==='translate'&&hasTranslation(r.ASKA_VOICE_DATA)&&existsSync(path.join(r.ASKA_VOICE_DATA,'python/sentencepiece'))))args.push('--dependencies-only');
    await this.run(current||base,args,env,'安装 '+titles[kind]);
  }
  async verify(kind){
    const exe=interpreter(kind);
    if(!exe)throw Error('Python 依赖未就绪，请重试。');
    await this.run(exe,[path.join(root,'lib/setup_check.py'),kind],{...cleanEnv(),...resources()},titles[kind]+' 自检');
  }
  run(exe,args,env,label){
    return new Promise((resolve,reject)=>{
      const child=spawn(exe,['-I','-B','-X','utf8','-u',...args],{env,cwd:root,windowsHide:true,stdio:['ignore','pipe','pipe']});
      const timer=label.endsWith('自检')?setTimeout(()=>child.kill(),600000):null;
      let line='',tail='';
      child.stdout.setEncoding('utf8').on('data',data=>{
        line+=data;
        const lines=line.split(/\r?\n/);line=lines.pop().slice(-4096);
        for(const s of lines){
          if(!s.startsWith('DSH_SETUP '))continue;
          try{
            const v=JSON.parse(s.slice(10));
            if(typeof v.message==='string')Object.assign(this.status,{message:v.message.slice(0,110),speed:Number(v.speed)||0,downloaded:Number(v.downloaded)||0});
          }catch{}
        }
      });
      child.stderr.on('data',b=>{tail=(tail+b.toString()).slice(-5000);});
      child.once('error',()=>reject(Error('无法启动 Python 3.12，请重新选择环境')));
      child.once('close',code=>{
        clearTimeout(timer);
        if(code===0)return resolve();
        const reason=/空间不足|No space|not enough space/i.test(tail)?'磁盘空间不足':
          /校验失败|hash mismatch/i.test(tail)?'文件校验失败，请检查本地缓存':
          /out of memory/i.test(tail)?'显存或内存不足，请释放资源后重试':
          /ModuleNotFoundError|ImportError|DLL load/i.test(tail)?'依赖不完整，请检查 Python 和 VC++ 运行库':
          /No matching distribution|Could not find a version/i.test(tail)?'依赖版本不可用，请检查网络和 Python 版本':
          /curl|timed out|connection|certificate/i.test(tail)?'下载中断，请检查网络后重试':'请检查组件兼容性、磁盘空间及网络';
        reject(Error(label+'失败，'+reason+'（'+code+'）'));
      });
    });
  }
}
