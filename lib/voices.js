import {execFile} from 'node:child_process';
import {readdir,readFile,stat} from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';

export const powershell=path.join(process.env.SystemRoot||'Windows','System32/WindowsPowerShell/v1.0/powershell.exe');
const init=`
$ErrorActionPreference='Stop'
[Console]::OutputEncoding=[Text.UTF8Encoding]::new($false)
Add-Type -AssemblyName System.Speech
$s=[System.Speech.Synthesis.SpeechSynthesizer]::new()
`;
const list=init+`
foreach($v in $s.GetInstalledVoices()){
  if ($v.Enabled) { @{name=$v.VoiceInfo.Name;lang=$v.VoiceInfo.Culture.Name} | ConvertTo-Json -Compress }
}
$s.Dispose()
`;
// All user input goes through JSON on stdin, never through the shell command.
const synth=init+`
[Console]::InputEncoding=[Text.UTF8Encoding]::new($false)
$fmt=[System.Speech.AudioFormat.SpeechAudioFormatInfo]::new(24000,16,1)
[Console]::WriteLine('{"type":"ready"}')
while ($null -ne ($line=[Console]::ReadLine())) {
  $req=$line | ConvertFrom-Json
  $mem=[IO.MemoryStream]::new()
  try {
    $s.SelectVoice($req.voiceName)
    $s.SetOutputToAudioStream($mem,$fmt)
    $s.Speak([string]$req.text)
    $bytes=$mem.ToArray()
    if (!$bytes.Length){throw 'silent'}
    for ($i=0;$i -lt $bytes.Length;$i+=24000){
      $audio=[Convert]::ToBase64String($bytes,$i,[Math]::Min(24000,($bytes.Length-$i)))
      [Console]::WriteLine((@{type='pcm';audio=$audio;id=$req.id} | ConvertTo-Json -Compress))
    }
    [Console]::WriteLine((@{type='end';id=$req.id} | ConvertTo-Json -Compress))
  } catch {
    [Console]::WriteLine((@{type='fail';id=$req.id} | ConvertTo-Json -Compress))
  } finally {
    $s.SetOutputToNull()
    $mem.Dispose()
  }
}
$s.Dispose()
`;
const args=script=>['-NoProfile','-NonInteractive','-Command',script];
export const systemArgs=args(synth);

function run(exe,argv,opts={}){
  return new Promise((resolve,reject)=>{
    execFile(exe,argv,{windowsHide:true,timeout:7000,maxBuffer:128*1024,...opts},(err,out)=>{
      if(err&&!out.trim())reject(Error('无法启动本机语音组件'));
      else resolve(out.trim());
    });
  });
}
export async function systemVoices(){
  if(process.platform!=='win32')return [];
  try{
    const out=await run(powershell,args(list));
    return out?out.split(/\r?\n/).map(row=>{
      const {name,lang}=JSON.parse(row);
      const id='win-'+createHash('sha256').update(name).digest('hex').slice(0,24);
      return {id,name,lang,engine:'windows'};
    }):[];
  }catch{return [];}
}
export async function localVoices(dataDir,root=path.join(dataDir,'voices')){
  const entries=await readdir(root,{withFileTypes:true}).catch(()=>[]);
  const items=[];
  for(const entry of entries){
    if(!entry.isDirectory()||!/^(?:gsv-)?[a-f0-9]{32}$/.test(entry.name))continue;
    try{
      const file=path.join(root,entry.name,'config.json');
      if((await stat(file)).size>524288)continue;
      const cfg=JSON.parse(await readFile(file,'utf8'));
      const pair=entry.name.startsWith('gsv-');
      const files=pair?['reference.wav','gpt.safetensors','sovits.safetensors']:
        ['adapter_config.json','adapter_model.safetensors','speaker_embedding.safetensors'];
      const parts=await Promise.all(files.map(name=>stat(path.join(root,entry.name,name))));
      if(parts.some(part=>!part.isFile()||!part.size))continue;
      if(pair){
        if(cfg.engine==='gsv' && ['zh','ja'].includes(cfg.lang))
          items.push({id:entry.name,name:'GPT-SoVITS · '+cfg.name.slice(0,48),lang:cfg.lang,engine:'gsv'});
        continue;
      }
      const name=Object.keys(cfg.talker_config.spk_id)[0];
      items.push({id:entry.name,name:name.slice(0,80)+' · '+entry.name.slice(0,5),engine:'qwen'});
    }catch{}
  }
  return items;
}
export async function pickVoice(python,here,env){
  const out=await run(python,['-B','-X','utf8',path.join(here,'voicebank.py')],{env,timeout:125000});
  return JSON.parse(out.split(/\r?\n/).at(-1));
}
