window.__ModuleLoader__.load({
  id:'dsh-aska-voice',
  factory(require){
    const React=require('react'), h=React.createElement;
    const pkg='dsh-aska-voice', namespace='askaVoice';
    const version='2.3.0';
    const codec=name=>({mode:'strict',typeSymbol:pkg+'#'+name,create:()=>({
      parse:x=>x,safeParse:data=>({success:true,data})
    })});
    const mount={package:pkg,descriptors:[{
      id:pkg+'#askaVoice/exchange',service:namespace,namespace,method:'exchange',
      invocation:{kind:'direct'},parameters:[{name:'request',wire:'request',source:'json',codec:codec('Request')}],
      result:codec('Result')
    }]};
    const sleep=ms=>new Promise(ok=>setTimeout(ok,ms));
    const newId=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('');
    const style=[
      '.aska-row{display:inline-flex;gap:5px;align-items:center;max-width:100%;font:13px system-ui;color:var(--dsw-alias-label-secondary,#888)}',
      '.aska-btn{border:1px solid #99889952;color:inherit;background:transparent;display:inline-flex;align-items:center;justify-content:center;gap:5px;cursor:pointer;font:inherit;line-height:1.3;border-radius:9px;padding:5px 9px;white-space:nowrap}',
      '.aska-btn:hover,.aska-btn[data-on=true]{background:#ed716c21;color:#d45454;border-color:#eb898955}',
      '.aska-dialog{box-sizing:border-box;border:1px solid #988ca32b;border-radius:20px;background:var(--dsw-alias-bg-base,#fff);color:var(--dsw-alias-label-primary,#292432);font:14px/1.6 system-ui;padding:20px 22px;width:min(432px,94vw);max-height:94dvh;overflow-y:auto;box-shadow:0 12px 80px #22112230}',
      '.aska-dialog::backdrop{background:#18142355;backdrop-filter:blur(3px)}',
      '.aska-voice{border-radius:14px;border:1px solid #a9999955;padding:12px;background:#9e858509}.aska-voice .aska-between{margin:0}.aska-avatar{width:40px;height:40px;object-fit:cover;border-radius:50%;background:#bc51551a;display:grid;place-items:center;font-size:20px;flex:none}',
      '.aska-dialog .aska-voice select[aria-label]{width:100%;background:transparent;font-weight:600;border:none;padding:3px 0}.aska-voice .aska-btn{padding:6px 9px}.aska-dialog .aska-manage select{width:68%}.aska-voice input[type=text]{width:65%;font:inherit;color:inherit;background:#8881;border:1px solid #8885;border-radius:7px;padding:5px}.aska-voice input[type=file]{max-width:68%;font:12px system-ui}.aska-voice small{overflow-wrap:anywhere}.aska-voice .aska-manage{border-top:1px solid #8884;margin-top:10px;padding-top:8px}',
      '.aska-dialog label,.aska-between{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:10px 0}',
      '.aska-dialog .aska-head{margin:0 0 6px}.aska-head strong{font-size:19px}.aska-version{font:12px system-ui;opacity:.8;padding:3px 7px;border:1px solid #8885;border-radius:6px;margin-left:8px;vertical-align:middle}',
      '.aska-dialog select{font:inherit;color:inherit;padding:6px 8px;border-radius:8px;background:#8881;border:1px solid #8885;width:58%;min-width:0}',
      '.aska-dialog option{color:CanvasText;background:Canvas}.aska-dialog input{accent-color:#da5956}.aska-dialog input[type=range]{width:58%;margin:0}.aska-dialog input[type=checkbox]{width:16px;height:16px;cursor:pointer}',
      '.aska-dialog small{display:block;opacity:.74;line-height:1.65}.aska-dialog .aska-btn{padding:9px 12px}',
      '.aska-tabs{display:flex;gap:4px;background:#8881;border-radius:11px;padding:4px;margin:12px 0}.aska-dialog .aska-tabs button{flex:1;border:0;padding:7px}.aska-tabs .aska-btn[data-on=true]{font-weight:600;background:var(--dsw-alias-bg-base,#fff);color:inherit;box-shadow:0 1px 5px #0001}',
      '.aska-part{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:11px 2px;border-bottom:1px solid #8883}.aska-part b{font-weight:600}.aska-part span{font-size:12px;white-space:nowrap;color:#9b6b2e}.aska-part span[data-ready=true]{color:#229370}.aska-part span:before{content:"";display:inline-block;width:7px;height:7px;background:currentColor;border-radius:50%;margin-right:6px}.aska-dialog details{margin-top:12px}.aska-dialog summary{cursor:pointer}.aska-dialog code{user-select:all;display:block;overflow-wrap:anywhere;font-size:12px;margin:5px 0}',
      '.aska-env .aska-part{padding:8px 0}.aska-env .aska-part label{margin:0;flex:1;justify-content:flex-start;cursor:pointer}.aska-env .aska-part input{margin:0}.aska-setup{padding:11px 13px;margin:10px 0;background:#8881;border-radius:12px}.aska-setup .aska-between,.aska-setup label{margin:0 0 5px}.aska-setup small{overflow-wrap:anywhere}.aska-setup progress{width:100%;accent-color:#bd4248;height:9px}.aska-env .aska-btn{padding:7px 10px}.aska-env .aska-wide{width:100%;padding:11px}.aska-env .aska-btn:disabled{opacity:.55;cursor:default}.aska-env .aska-link{background:transparent;color:inherit;border:0;opacity:.8;font-size:12px;padding:2px;cursor:pointer}.aska-env .aska-link:hover{text-decoration:underline}.aska-env .aska-fail{color:#c15148}.aska-env .aska-compact{gap:3px;flex-wrap:wrap}.aska-env .aska-compact .aska-btn{flex:1}',
      '.aska-main{background:#bd4248;color:white;border-color:transparent}.aska-dialog .aska-main:hover{color:white;background:#a0353b}',
      '.aska-note{border-radius:12px;background:#bd424811;padding:10px 12px;margin:12px 0;overflow-wrap:anywhere}.aska-note .aska-between{margin:0 0 4px;font-size:12px}.aska-note span{opacity:.8}.aska-note small{font-size:13px}.aska-note .aska-ja{margin:4px 0 0}',
      '@media(max-width:420px){.aska-dialog{padding:14px;font-size:13px}.aska-dialog .aska-btn{padding:8px}.aska-dialog .aska-between{flex-wrap:wrap}}',
      '.aska-status{font-size:12px;overflow:hidden;white-space:nowrap;max-width:150px;text-overflow:ellipsis}',
      '.aska-tail{margin:3px 0;font-size:12px;opacity:.85;white-space:normal}.aska-tail .aska-btn{padding:3px 8px}',
      '.aska-ja{display:block;max-width:100%;font:14px/1.6 system-ui;overflow-wrap:anywhere;white-space:normal;margin:4px 0}'
    ].join('\n');

    // This text is used only for speech. Never change the DSH message or draft.
    function withoutFences(text){
      let fence='';
      return text.split(/\r?\n/).map(line=>{
        const match=line.match(/^\s*(?:>\s*)*(\x60{3,}|~{3,})(.*)$/);
        if(fence){
          if(match && match[1].startsWith(fence) && !match[2].trim())fence='';
          return '';
        }
        if(match && !match[2].includes(match[1])){fence=match[1];return '';}
        return line;
      }).join('\n');
    }
    function spokenLine(line,lang){
      const ja=lang==='ja'||(lang==='zh-ja' && /[ぁ-ヺ]/.test(line));
      const token=kind=>'\uE000'+kind+'\uE001';
      const words=ja?['このプラグイン','このパス','このファイル','このコマンド','このコード','このリンク']:
        ['这个插件','这个路径','这个文件','这条命令','这段代码','这个链接'];
      const command=/^(?:[$>]\s*)?(?:(?:npm|pnpm|yarn|pip3?|git|dsh|docker|conda|adb)\s+(?:--?[\w-]+|(?:add|remove|install|i|uninstall|init|ci|run|test|build|start|dev|pack|update|status|clone|push|pull|commit|checkout|diff|reset|log|plugin|exec|shell|devices|ps|create|activate|list)\b)|(?:node|python3?|powershell|pwsh)\s+(?:-|[^\s]+\.(?:[mc]?js|py|ps1)\b)|(?:npx|curl)\s+[-./\\\w])/i;
      const code=/^(?:(?:const|let|var|import|export|function|class|def)\s+[\w{$]+|(?:console\.\w+|print|require)\s*\(|[\w.$]+\s*=(?!=)|[{}[\]", ]*"[A-Za-z0-9_.-]+"\s*:)/;
      const technical=s=>command.test(s)||code.test(s);
      let s=line.replace(/[\uE000\uE001]/g,'').replace(/^\s*(?:>\s*)*(?:#{1,6}\s+|[-*+]\s+(?:\[[ xX]\]\s*)?)?/,'').trim();
      if(!s || /^\|.*\|$/.test(s) || /^[-:|\s]+$/.test(s))return '';
      if(technical(s)){
        const rest=s.search(/[，。；！？]/);
        if(rest<0)return '';
        s=s.slice(rest+1).trim();
      }
      s=s.replace(/\x60+([^\x60]+)\x60+/g,(_,inner)=>{
        const t=inner.trim();
        if(command.test(t))return token(3);
        if(/^(?:[a-z]:[\\/]|\\\\|\.{0,2}\/|~\/)/i.test(t))return token(1);
        if(code.test(t)||/[{}();=<>]|=>|::/.test(t))return token(4);
        return t;
      })
        .replace(/(?:https?:\/\/|www\.)[^\s，。！？、；：）】」』”’<>]+/gi,token(5))
        .replace(/@[\w.-]+\/[\w.-]+(?:@[\w.^~+-]+)?|\b[\w.-]+-dsh-plugin\b|\bdsh-[\w-]+-plugin\b/gi,token(0))
        .replace(/(?:[A-Za-z]:[\\/]|\\\\|~\/|\.\.?\/|\/(?:home|usr|tmp|opt|etc|var|Users|mnt|data)\/)[\w./\\@+-]+/g,token(1))
        .replace(/\b(?:[\w.-]+[\\/])*[\w.-]+\.(?:json|ya?ml|tsx?|jsx?|[mc]js|pyc?|exe|cmd|bat|ps1|dll|zip|tgz|log|md|txt|toml|html|css|sh|apk|whl|safetensors)\b/gi,token(2))
        .replace(/\b(?:process|window|document|console|ctx|this|os|sys|self)\.[\w$.]+/g,token(4))
        .replace(/\b(?:[a-f0-9]{16,}|[A-Za-z]\w*_\w+|[a-z]+(?:-[a-z0-9]+){3,})\b/gi,token(4))
        .replace(/\bpeer\s*(?=依赖)/gi,'同级')
        .replace(/<[/!]?[a-zA-Z][^<>]*>/g,' ')
        .replace(/[\x60*_#>|~]/g,'').trim();
      // Drop fragments made up of placeholders, even between two real sentences.
      s=s.replace(/[^。？！!?；]+[。？！!?；]*/gu,part=>
        /[\p{L}\p{N}]/u.test(part.replace(/\uE000\d\uE001/g,''))?part:'');
      return s.replace(/\uE000(\d)\uE001/g,(_,k)=>words[k])
        .replace(/([这该]个?)(?:这个)(插件|路径|文件|链接)/g,'$1$2')
        .replace(/(?<=[\u3400-\u9fffぁ-ヺ])\s+(?=[\u3400-\u9fffぁ-ヺ])/gu,'')
        .replace(/[ \t]+/g,' ').replace(/ +([，。？！；、])/g,'$1').trim();
    }
    function phrases(text,simplify=true,lang='zh-ja'){
      const plain=withoutFences(text)
        .replace(/!\[[^\]\n]*\]\([^\n)]*\)/g,'').replace(/\[([^\]\n]+)\]\([^\n)]*\)/g,'$1')
        .replace(/[\p{Extended_Pictographic}\uFE0F]/gu,'');
      const cleaned=simplify?plain.split('\n').map(s=>spokenLine(s,lang)).join('\n'):
        plain.replace(/https?:\/\/[^\s，。！？、；）]+/g,' ').replace(/[\x60*_#>|~]/g,'').trim();
      const list=[];
      // Keep emphatic punctuation and closing quotes with the spoken clause.
      for(const part of cleaned.match(/[^\n。？！!?；]+[。？！!?；]*[”’」』）)]*/gu)||[]){
        let s=part.trim();
        while(s.length>64){
          const cut=Math.max(s.lastIndexOf('，',62),s.lastIndexOf('、',62),s.lastIndexOf(' ',62));
          const n=cut>15?cut+1:60;
          if(/[\p{L}\p{N}]/u.test(s.slice(0,n)))list.push(s.slice(0,n));
          s=s.slice(n).trim();
        }
        if(/[\p{L}\p{N}]/u.test(s))list.push(s);
      }
      return list;
    }

    function pause(line){
      const s=line.replace(/[”’」』）)]+$/u,'');
      if(/…$|\.\.\.$/u.test(s))return .25;
      if(/[?？]$/u.test(s))return .18;
      if(/[!！]$/u.test(s))return .10;
      if(/[。；]$/u.test(s))return .12;
      return .045;
    }

    async function apply(ctx){
      const remote=ctx.get('remote');
      const unmount=await remote.$mount(mount);
      const css=document.createElement('style');css.textContent=style;document.head.append(css);
      const listeners=new Set();
      const defaults={tone:'auto',strength:2,lang:'zh-ja',rate:1,volume:1,alias:'',avatar:''};
      const prefs={...defaults,auto:false,simplify:true,translationV1:true,voice:'aska',profiles:{}};
      try{
        const old=JSON.parse(localStorage.getItem('aska.dsh.1')||'{}');
        Object.assign(prefs,old);
        if(old.strength==null && old.tone==='natural')prefs.tone='auto';
        if(!old.translationV1)prefs.lang='zh-ja';
        prefs.translationV1=true;
      }catch{}
      let report,panel=false,checking=false,voices=[],managing=false,importing=false,libraryNote='',scan=0;
      const choices=['gsv','translate','listen'];
      let wanted=new Set(choices),device='auto',setupState={state:'idle'},pollTimer,disposed=false,preparing=false,firstCheck=true;
      function enterVoices(manage=false){
        panel=false;managing=manage;
        try{localStorage.setItem('aska.setup.seen','1');}catch{}
        notify();
      }
      function watchSetup(){
        clearTimeout(pollTimer);
        if(disposed||setupState.state!=='running')return;
        pollTimer=setTimeout(async()=>{
          try{
            setupState=JSON.parse((await call({op:'setupStatus'})).text);
            if(disposed)return;
            libraryNote='';notify();
            if(setupState.state!=='running'){
              await refresh(true);
              if(setupState.state==='done'&&setupState.action==='install'&&setupState.components.includes('gsv'))importKind='gsv';
              return;
            }
          }catch{libraryNote='连接中断，正在重新获取安装进度…';notify();}
          watchSetup();
        },950);
      }
      async function setup(action){
        if(!report||preparing||setupState.state==='running')return;
        const components=choices.filter(k=>wanted.has(k)&&report.issues[k]);
        if(playing||mic){libraryNote='请先停止朗读并关闭麦克风';notify();return;}
        preparing=true;libraryNote='';notify();
        try{
          setupState=JSON.parse((await call({op:'setup',action,components,device})).text);
          watchSetup();
        }catch(err){libraryNote=err.message;}
        finally{preparing=false;notify();}
      }
      let importKind='auto',promptLang='auto',transcript='';
      const translated=()=>!report?.issues.translate;
      const voiceDefaults=v=>v.engine==='gsv'?{lang:v.lang==='ja'&&translated()?'zh-ja':'zh',tone:'natural'}:
        v.engine==='windows'?{lang:v.lang.startsWith('ja')?'ja':'zh',tone:'natural'}:{lang:translated()?'zh-ja':'zh'};
      const selected=()=>voices.find(v=>v.id===prefs.voice)||voices[0]||{id:'',name:'暂无声线',engine:'none'};
      const labelFor=v=>prefs.profiles[v.id]?.alias?.trim()||v.name;
      const birth=Date.now();
      let autoSince=birth, status='待机', ctxAudio, playing, mic, currentSession;
      const notify=()=>listeners.forEach(f=>f());
      const update=s=>{status=s;notify();};
      function persist(){
        prefs.profiles[prefs.voice]=Object.fromEntries(Object.keys(defaults).map(k=>[k,prefs[k]]));
        try{localStorage.setItem('aska.dsh.1', JSON.stringify(prefs));}
        catch{libraryNote='浏览器存储不足，偏好仅在本次会话生效';}
        notify();
      }
      const save=(key,value)=>{
        prefs[key]=value;
        if(key==='auto') autoSince=Date.now();
        persist();
      };
      function switchVoice(id){
        const v=voices.find(v=>v.id===id);
        if(!v||id===prefs.voice)return;
        silence();
        persist();
        Object.assign(prefs,defaults,voiceDefaults(v),
          prefs.profiles[id]||{},{voice:id});
        if(!translated()&&prefs.lang==='zh-ja')prefs.lang=v.engine==='windows'?'ja':'zh';
        libraryNote='';
        persist();
        call({op:'release'}).catch(()=>{});
      }
      async function refresh(rescan=false){
        const token=++scan;
        checking=true;notify();
        try{
          const data=JSON.parse((await call({op:'environment',rescan})).text);
          if(scan!==token)return;
          report=data;
          setupState=data.setup.status;
          if(firstCheck){
            firstCheck=false;
            try{if(!localStorage.getItem('aska.setup.seen')&&data.issues.synth&&data.issues.gsv)panel=true;}catch{}
          }
          if(setupState.state==='running'){panel=true;watchSetup();}
          voices=data.voices;
          libraryNote='';
          if(!voices.length){
            libraryNote='暂无可用声线，请查看「运行环境」或导入本地模型';
          }else if(!voices.some(v=>v.id===prefs.voice)){
            const first=voices.find(v=>v.id==='aska')||voices.find(v=>v.lang?.startsWith('zh'))||voices[0];
            switchVoice(first.id);
            libraryNote='已选择可用声线 · '+labelFor(first);
          }
          if(!translated()&&prefs.lang==='zh-ja'){
            prefs.lang=selected().engine==='windows'?'ja':'zh';
            libraryNote='未安装中译日，当前使用原文朗读';
          }
        }catch{if(scan===token)libraryNote='无法读取声线库，请重启 DSH 服务后刷新';}
        finally{if(scan===token){checking=false;notify();}}
      }
      async function addVoice(){
        if(importing)return;
        importing=true;
        libraryNote='请在运行 DSH 的 Windows 桌面选择模型文件夹…';
        notify();
        try{
          const result=await call(importKind==='gsv'?{op:'import',kind:importKind,promptLang,prompt:transcript.trim()}:{op:'import'});
          if(!result.text){libraryNote='已取消导入';return;}
          await refresh();
          if(!voices.some(v=>v.id===result.text))throw Error('请刷新声线列表');
          switchVoice(result.text);
          transcript='';promptLang='auto';
          libraryNote='已选中导入的声线，请点击试听确认效果';
        }catch(e){libraryNote=e.message;}
        finally{importing=false;notify();}
      }
      function chooseAvatar(file){
        if(!file)return;
        if(file.size>65536||!['image/png','image/jpeg','image/webp'].includes(file.type)){
          libraryNote='请选择不超过 64 KB 的 PNG、JPG 或 WebP 图片';notify();return;
        }
        const id=prefs.voice,reader=new FileReader();
        reader.onload=()=>{if(id===prefs.voice){libraryNote='';save('avatar',reader.result);}};
        reader.readAsDataURL(file);
      }
      function useState(){
        const [,force]=React.useReducer(x=>x+1,0);
        React.useEffect(()=>{listeners.add(force);return ()=>listeners.delete(force);},[]);
      }
      async function call(request){
        let timeout;
        try{
          const v=await Promise.race([ctx.get('remote.askaVoice').exchange(request),new Promise((_,fail)=>{
            timeout=setTimeout(()=>fail(Error('DSH 连接超时')),request.op==='import'?130000:15000);
          })]);
          if(v?.ok===false) throw Error(v.error?.message||'DSH 拒绝了请求');
          const r=v?.ok===true?v.value:v;
          if(!r || r.error) throw Error(r?.error||'语音服务未响应');
          return r;
        }finally{clearTimeout(timeout);}
      }
      async function unlock(){
        if(!ctxAudio||ctxAudio.state==='closed') ctxAudio=new AudioContext();
        if(ctxAudio.state!=='running') await ctxAudio.resume();
        return ctxAudio;
      }
      function cancel(task){
        if(!task)return;
        task.cancelled=true;
        if(task.id)call({op:'stop',id:task.id}).catch(()=>{});
        for(const timer of task.captions||[])clearTimeout(timer);
        for(const node of task.nodes||[])try{node.stop();}catch{}
      }
      function silence(){
        cancel(playing);playing=null;update(mic?'正在听':'待机');
      }
      async function exchange(task,request,receive){
        const id=task.id=newId();
        let r=await call({...request,id});
        while(!task.cancelled&&!r.done){
          if(r.phase==='loading')update(request.op==='hear'?'加载识别模型…':'正在加载声线…');
          if(r.phase==='translating' && !task.nodes?.size)update('本地中译日…');
          if(r.audio)receive(r.audio,r.translation);
          while(task.until && task.until-ctxAudio.currentTime>5 && !task.cancelled)await sleep(80);
          if(task.cancelled)break;
          r=await call({id,op:'next'});
        }
        task.id=null;
        return r.text;
      }
      async function say(text,key,tone=prefs.tone){
        if(!report||!voices.length){update(checking?'正在检测声线':'暂无可用声线，请查看运行环境');return;}
        const same=playing?.key===key;
        silence();
        if(same)return;
        const {strength,lang,rate,simplify,voice,volume}=prefs;
        const list=phrases(text,simplify,lang);
        if(!list.length){update(mic?'正在听':simplify?'已跳过代码或链接':'没有可朗读的文字');return;}
        const task=playing={key,nodes:new Set(),captions:new Set(),until:0,line:list[0],index:1,total:list.length};
        update('准备朗读…');
        try{
          const ac=await unlock();
          for(const [i,line] of list.entries()){
            if(task.cancelled)return;
            const position=list.length===1?'single':i===0?'first':i===list.length-1?'last':'middle';
            if(i>0 && tone!=='natural')task.until+=pause(list[i-1])/rate;
            const following=lang==='zh-ja'?list[i+1]:undefined;
            let firstChunk=true;
            await exchange(task,{op:'speak',voice,lang,tone,strength,position,text:line,following},(encoded,translation)=>{
              const raw=atob(encoded), count=raw.length>>1;
              const buf=ac.createBuffer(1,count,24000),dest=buf.getChannelData(0);
              for(let i=0;i<count;i++)dest[i]=((raw.charCodeAt(i*2)|(raw.charCodeAt(i*2+1)<<8))<<16>>16)/32768*volume;
              const source=ac.createBufferSource();
              source.buffer=buf;source.connect(ac.destination);source.playbackRate.value=rate;
              task.nodes.add(source);source.onended=()=>task.nodes.delete(source);
              const at=Math.max(ac.currentTime+.025,task.until);
              if(firstChunk){
                firstChunk=false;
                const timer=setTimeout(()=>{
                  task.captions.delete(timer);
                  if(playing===task){
                    task.line=line;task.index=i+1;
                    task.caption=translation===line?undefined:translation;
                    notify();
                  }
                },(at-ac.currentTime)*1000);
                task.captions.add(timer);
              }
              source.start(at);task.until=at+buf.duration/rate;
              update('正在朗读');
            });
          }
          while(!task.cancelled&&task.nodes.size)await sleep(75);
          if(playing===task)silence();
        }catch(e){if(playing===task){silence();update('朗读失败 · '+e.message);}}
      }
      function stopMic(){
        const m=mic;mic=null;
        if(m){
          cancel(m);
          m.stream?.getTracks().forEach(t=>t.stop());
          m.source?.disconnect();m.processor?.disconnect();
        }
        update(playing?'正在朗读':'待机');
      }
      function encode(frames,rate){
        const all=new Float32Array(frames.reduce((n,a)=>n+a.length,0));
        let offset=0;for(const f of frames){all.set(f,offset);offset+=f.length;}
        const pcm=new Int16Array(Math.floor(all.length*24000/rate));
        for(let i=0;i<pcm.length;i++){
          const pos=i*rate/24000,j=pos|0,frac=pos-j;
          const v=all[j]*(1-frac)+(all[j+1]||0)*frac;
          pcm[i]=Math.max(-32768,Math.min(32767,Math.round(v*32767)));
        }
        const bytes=new Uint8Array(pcm.buffer);
        let raw='';for(let i=0;i<bytes.length;i+=8192)raw+=String.fromCharCode(...bytes.subarray(i,i+8192));
        return btoa(raw);
      }
      async function record(props,live,editor){
        if(mic){stopMic();return;}
        if(live&&!voices.length){update('连续对话需要可用声线');return;}
        if(!report||report.issues.listen){update('听写未配置，请查看运行环境');return;}
        if(live && !window.confirm('连续对话会把识别出的语音自动发送给 DSH，可能触发电脑操作和模型费用。请在安静环境中使用，建议戴耳机。确定开启？'))return;
        silence();
        const m=mic={live};
        update('等待麦克风…');
        try{
          const ac=await unlock();
          if(m.cancelled)return;
          const stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}});
          if(m.cancelled){stream.getTracks().forEach(t=>t.stop());return;}
          m.stream=stream;
          const source=m.source=ac.createMediaStreamSource(stream);
          const proc=m.processor=ac.createScriptProcessor(2048,1,1);
          let voiced=false,held=0,quiet=0,busy=false,frames=[],ring=[],duration=0,span,noise=.004;
          const seconds=2048/ac.sampleRate;
          const finish=async()=>{
            busy=true;
            try{
              update('正在识别…');
              const text=await exchange(m,{op:'hear',audio:encode(frames,ac.sampleRate)});
              if(m.cancelled)return;
              if(!text?.trim()){update('未听清，请再说一次');return;}
              const allow=live && editor.current && !editor.current.draft.trim() &&
                !editor.current.attachmentIds.length && editor.current.phase==='plain' && !/^[!\/]/.test(text.trim());
              if(!props.inputActions.insertText(text,span)){
                stopMic();update('草稿已更改，未插入');return;
              }
              if(allow){props.inputActions.submit();update('已发送 · 正在听');}
              else {stopMic();update('已转写，请核对后发送');}
            }catch(e){if(!m.cancelled){stopMic();update('听写失败 · '+e.message);}}
            finally{frames=[];ring=[];held=quiet=duration=0;busy=voiced=false;}
          };
          proc.onaudioprocess=e=>{
            if(m.cancelled||busy)return;
            const x=e.inputBuffer.getChannelData(0).slice();
            let sum=0;for(const sample of x)sum+=sample*sample;
            const vol=Math.sqrt(sum/x.length);
            const loud=vol>Math.max(playing?.nodes.size ? .045 : .015,noise*3);
            if(!voiced){
              ring.push(x);if(ring.length>Math.ceil(.32/seconds))ring.shift();
              held=loud?held+seconds:0;
              if(!loud)noise=Math.min(.02,noise*.96+vol*.04);
              if(held<.115)return;
              silence();voiced=true;frames=ring;ring=[];
              span=props.inputActions.captureInsertion();update('说话中…');
            }else frames.push(x);
            duration+=seconds;quiet=loud?0:quiet+seconds;
            if(quiet>.72||duration>13.6)finish();
          };
          source.connect(proc);proc.connect(ac.destination);
          stream.getAudioTracks()[0].onended=()=>{if(mic===m)stopMic();};
          update('正在听');
        }catch(e){if(!m.cancelled){stopMic();update('麦克风不可用，请检查权限');}}
      }
      const button=(label,click,on=false,extra='',title=label)=>h('button',{type:'button',className:'aska-btn '+extra,
        'data-on':on,onClick:click,title,'aria-label':title},label);
      function environmentView(){
        if(!report)return h('div',{className:'aska-note'},checking?'正在检测本机组件…':libraryNote,button('重新检测',()=>refresh(true)));
        const {issues,source,stored,hidden,setup:env}=report;
        const {gpu,folder}=env,stage=setupState;
        const busy=preparing||stage.state==='running';
        const rows=[
          ['windows','Windows 系统语音','原文朗读'],
          ['synth','ASKA / Qwen3-TTS','明日香和兼容 LoRA'],
          ['gsv','GPT-SoVITS v2','导入 .ckpt 和 .pth 声线'],
          ['translate','中译日','中文回复，日语朗读'],
          ['listen','Whisper','听写和连续对话']
        ];
        const needs=choices.filter(k=>issues[k]);
        const count=needs.filter(k=>wanted.has(k)).length;
        const space=busy?stage.space??env.space:env.space;
        const size=n=>n>1048576?(n/1048576).toFixed(1)+' MB':Math.max(0,n/1024).toFixed(0)+' KB';
        const link=(text,fn)=>h('button',{type:'button',className:'aska-link',disabled:busy,onClick:fn},text);
        const action=(text,fn,disabled=false,cls='')=>h('button',{className:'aska-btn '+cls,type:'button',disabled:busy||disabled,onClick:fn},text);
        return h('div',{className:'aska-env'},
          h('div',{className:'aska-voice'},
            h('div',{className:'aska-between'},h('b',null,'可选声线 · '+voices.length),action(checking?'检测中…':'重新检测',()=>refresh(true),checking)),
            h('small',null,gpu.name+(gpu.memory?' · '+(gpu.memory/1024).toFixed(1)+' GB':'')),
            h('small',null,(env.python?'可复用现有 Python':'按需准备独立 Python 3.12')+' · 已导入 '+stored+' 条'),
            hidden?h('small',null,hidden+' 条声线暂不可用，补齐组件后可恢复。'):null),
          ...rows.map(([key,name,desc])=>{
            const selectable=needs.includes(key);
            const body=h('div',null,h('b',null,name),h('small',null,selectable?desc:issues[key]||desc+' · '+source[key]));
            return h('div',{key,className:'aska-part'},
              selectable?h('label',null,h('input',{type:'checkbox','aria-label':name,disabled:busy,checked:wanted.has(key),onChange:e=>{
                if(e.target.checked)wanted.add(key);else wanted.delete(key);notify();
              }}),body):body,
              h('span',{'data-ready':!issues[key]},selectable?'可安装':issues[key]?'可关联':'已检测到'));
          }),
          h('div',{className:'aska-setup'},
            needs.includes('gsv')?h('label',null,'推理设备',h('select',{value:device,disabled:busy,onChange:e=>{device=e.target.value;notify();}},
              h('option',{value:'auto'},gpu.cuda?'自动 · NVIDIA 优先':'自动 · CPU'),h('option',{value:'cpu'},'仅使用 CPU'))):null,
            h('div',{className:'aska-between'},h('b',null,'安装位置'),link('更改位置',()=>setup('folder'))),
            h('small',null,folder),h('small',null,space==null?'无法读取磁盘空间':'剩余空间 '+space+' GiB')),
          stage.state!=='idle'?h('div',{className:'aska-setup','aria-live':'polite'},
            h('b',{className:stage.state==='failed'?'aska-fail':''},stage.message),
            busy&&stage.action==='install'?h(React.Fragment,null,
              h('progress',{max:stage.total,value:stage.step?stage.step-.5:undefined}),
              h('small',null,(stage.step?'步骤 '+stage.step+' / '+stage.total:'等待本机确认')+
                (stage.downloaded?' · '+size(stage.downloaded)+' · '+size(stage.speed)+'/s':''))):null):null,
          libraryNote?h('small',{role:'status'},libraryNote):null,
          needs.length?action(busy?'配置中…':stage.state==='failed'&&stage.action==='install'?'重试安装':'一键安装所选组件'+(count?' · '+count:''),
            ()=>setup('install'),!env.platform||!count,'aska-main aska-wide'):null,
          h('div',{className:'aska-between aska-compact'},action('关联已有环境',()=>setup('link')),
            action('导入本地模型',()=>enterVoices(true),!!issues.synth&&!!issues.gsv)),
          h('div',{className:'aska-between'},link('恢复默认路径',()=>setup('reset')),
            needs.length&&!issues.windows?link('跳过，仅用系统语音',()=>{
              const list=voices.filter(v=>v.engine==='windows');
              switchVoice((list.find(v=>v.lang.startsWith('zh'))||list[0]).id);enterVoices();
            }):link('返回声音设置',()=>enterVoices())),
          h('small',null,needs.length?'在 DSH 主机确认后联网安装。只下载公共组件，角色声线需自行导入。':'模型按需加载，空闲 5 分钟后释放。'),
          h('details',null,h('summary',null,'组件与来源'),h('small',null,'可关联可信的 ASKA、DSH Voice 数据目录、Python 3.12 或匹配的 GPT-SoVITS 预训练文件。安装源包括 NuGet、PyPI、PyTorch、GitHub、魔搭和 Hugging Face。'),
            ...needs.map(k=>h('small',{key:k},rows.find(r=>r[0]===k)[1]+' · '+issues[k]))));
      }
      const seen=new Set();
      function Tail({turn,sessionId}){
        useState();
        const d=turn?.steps?.at(-1)?.data.get('assistant-step');
        const a=d?.finalNode;
        const text=d?.blocks?.filter(b=>b.kind==='text').map(b=>b.text).join('')||'';
        const valid=!!(a&&text.trim()&&!a.interrupted&&!d.blocks.some(b=>b.kind==='tool-call'));
        const key=sessionId+'-'+a?.seq;
        React.useEffect(()=>{
          if(!valid||!turn.end||seen.has(key))return;
          seen.add(key);
          if(seen.size>2000)seen.delete(seen.values().next().value);
          if((prefs.auto||mic?.live) && document.visibilityState==='visible' &&
             Number(a.time)>=autoSince && Date.now()-Number(a.time)<30000 && currentSession===sessionId)say(text,key);
        },[valid,key,!!turn?.end]);
        if(!valid)return null;
        const active=playing?.key===key;
        return h('div',{className:'aska-row aska-tail'},button(active?'停止':'▷ 朗读',()=>say(text,key),active,'','DSH Voice 朗读这条回复'),
          active && playing.caption?h('span',{className:'aska-ja',lang:'ja'},playing.caption):null);
      }
      function Dock(props){
        useState();
        const dlg=React.useRef(null),editor=React.useRef(null);
        editor.current=props.useInput(s=>s);
        React.useEffect(()=>{
          if(currentSession!=null && currentSession!==props.sessionId){stopMic();silence();}
          currentSession=props.sessionId;
          const token=Dock.owner={};
          return ()=>queueMicrotask(()=>{
            if(Dock.owner===token){currentSession=null;stopMic();silence();}
          });
        },[props.sessionId]);
        const choice=(label,key,options)=>h('label',null,label,h('select',{value:prefs[key],onChange:e=>save(key,e.target.value)},
          ...options.filter(([k])=>k!=='zh-ja'||translated()).map(([value,label])=>h('option',{key:value,value},label))));
        const current=selected(),windows=current.engine==='windows',gsv=current.engine==='gsv';
        const sample=windows && current.lang.startsWith('en')?'Hello! This is a local voice preview.':
          ['shy','angry'].includes(prefs.tone)?
          (prefs.lang==='ja'?'もう、どうしてそんなこと言うの？':'你为什么要说这种话？'):
          prefs.lang!=='ja'?'哇，你真的做到了！你是怎么想到的？今天辛苦了，早点休息吧。':
          'やったね！どうやって思いついたの？今日はお疲れさま、ゆっくり休んでね。';
        const test=()=>say(sample,'preview');
        const heading=!playing?'试听文本':playing.key==='preview'?'声线试听':playing.key==='baseline'?'平稳语气试听':'回复朗读';
        const listen=live=>{dlg.current?.close();record(props,live,editor);};
        return h('div',{className:'aska-row','data-aska':'voice'},
          button('◖ DSH Voice',()=>{dlg.current.showModal();refresh();},!!playing||!!mic,'','DSH Voice 语音设置'),
          button(mic?'关麦':'听写',()=>listen(false),!!mic),
          playing?button('停止',silence,true):null,
          status==='待机'?null:h('span',{className:'aska-status',role:'status',title:status},status),
          h('dialog',{className:'aska-dialog',ref:dlg,'aria-label':'DSH Voice 本地声音'},
            h('div',{className:'aska-between aska-head'},h('strong',null,'DSH Voice',h('span',{className:'aska-version'},'v'+version)),button('关闭',()=>dlg.current.close())),
            h('div',{className:'aska-tabs'},button('声音设置',()=>enterVoices(),!panel),
              button('运行环境',()=>{panel=true;notify();},panel)),
            panel?environmentView():h(React.Fragment,null,
            h('div',{className:'aska-voice'},
              h('div',{className:'aska-between'},
                prefs.avatar&&voices.length?h('img',{className:'aska-avatar',alt:'',src:prefs.avatar}):h('div',{className:'aska-avatar'},labelFor(current).slice(0,1)),
                h('div',{style:{flex:1,minWidth:0}},
                  h('select',{'aria-label':'当前声线',value:current.id,onChange:e=>switchVoice(e.target.value)},
                    ...(!voices.length?[current]:voices).map(v=>h('option',{key:v.id,value:v.id},labelFor(v)))),
                  h('small',null,!voices.length?'请导入声线或检查组件':windows?'Windows · '+current.lang+' · CPU':gsv?'GPT-SoVITS v2 · '+(current.lang==='ja'?'日语参考':'中文参考'):'Qwen3-TTS 1.7B · '+(current.id==='aska'?'ASKA':'LoRA')+' · GPU')),
                button(managing?'收起':'管理声线',()=>{managing=!managing;notify();})),
              managing?h('div',{className:'aska-manage'},
                voices.length?h(React.Fragment,null,h('small',null,'原始名称 · '+current.name),
                h('label',null,'显示名称',h('input',{type:'text',value:prefs.alias,maxLength:32,placeholder:current.name,onChange:e=>save('alias',e.target.value)})),
                h('label',null,'本地头像',h('input',{type:'file',accept:'image/png,image/jpeg,image/webp',onChange:e=>{chooseAvatar(e.target.files[0]);e.target.value='';}}))):null,
                h('label',null,'导入格式',h('select',{value:importKind,disabled:importing,onChange:e=>{importKind=e.target.value;libraryNote='';notify();}},
                  h('option',{value:'auto'},'自动识别'),h('option',{value:'gsv'},'GPT-SoVITS v2'))),
                importKind==='gsv'?h('div',null,
                  h('label',null,'参考语言',h('select',{value:promptLang,disabled:importing,onChange:e=>{promptLang=e.target.value;notify();}},
                    h('option',{value:'auto'},'按台词识别'),h('option',{value:'zh'},'中文'),h('option',{value:'ja'},'日语'))),
                  h('label',null,'参考台词',h('textarea',{rows:2,value:transcript,maxLength:240,disabled:importing,
                    style:{width:'65%',font:'inherit',color:'inherit',border:'1px solid #8885',borderRadius:7,padding:5,background:'#8881'},
                    placeholder:'填写录音原话，留空读取同名 txt',onChange:e=>{transcript=e.target.value;notify();}})),
                  h('small',null,'同一文件夹放一对 .ckpt 和 .pth，以及 3～10 秒的参考录音。只导入有权使用且来源可信的推理包。')):null,
                h('div',{className:'aska-between'},
                  button(importing?'等待选择…':'导入本地模型',addVoice),
                  button('刷新列表',()=>{libraryNote='';refresh();}),
                  voices.length?button('恢复默认',()=>{Object.assign(prefs,defaults,voiceDefaults(current));persist();}):null),
                h('small',null,'支持 ASKA LoRA 和 GPT-SoVITS 普通 v2。导入时会在主机保存权重和参考资料副本。')):null,
              libraryNote?h('small',{role:'status'},libraryNote):null),
            checking&&!voices.length?h('small',null,'正在检测本机声线…'):!voices.length?button('查看运行环境',()=>{panel=true;notify();}):h(React.Fragment,null,
            windows && !current.lang.startsWith('ja')?h('small',null,'按系统声线的语言朗读原文，系统语音不支持情绪指令。'):
              choice('朗读语言','lang',windows?[['zh-ja','中文回复 → 日语朗读'],['ja','日语 · 原文朗读']]:[['zh-ja','中文回复 → 日语朗读'],['zh','中文 · 原文朗读'],['ja','日语 · 原文朗读']]),
            gsv?h('small',null,'音色和语气跟随参考录音。此引擎按句合成，不使用 ASKA 情绪指令。'):windows?null:choice('说话语气','tone',[['auto','自动 · 随内容变化'],['soft','温柔'],['bright','轻快'],['surprise','惊喜'],
              ['curious','好奇'],['playful','俏皮'],['shy','害羞'],['pout','轻嗔'],['angry','生气'],['firm','坚定'],['natural','平稳 · 旧版']]),
            windows||gsv||prefs.tone==='natural'?null:h('label',null,'表现力',h('select',{value:prefs.strength,onChange:e=>save('strength',Number(e.target.value))},
              h('option',{value:1},'克制'),h('option',{value:2},'生动'),h('option',{value:3},'鲜明'))),
            h('label',null,'语速 '+Number(prefs.rate).toFixed(2)+'×',h('input',{type:'range',min:.8,max:1.25,step:.05,value:prefs.rate,onChange:e=>save('rate',Number(e.target.value))})),
            h('label',null,'音量 '+Math.round(prefs.volume*100)+'%',h('input',{type:'range',min:0,max:1,step:.05,value:prefs.volume,onChange:e=>save('volume',Number(e.target.value))})),
            h('label',null,'自动朗读新回复',h('input',{type:'checkbox',checked:prefs.auto,onChange:e=>{unlock().catch(()=>{});save('auto',e.target.checked);}})),
            h('label',null,'简化代码和路径',h('input',{type:'checkbox',checked:prefs.simplify,onChange:e=>save('simplify',e.target.checked)})),
            h('small',null,prefs.lang==='zh-ja'?'本地翻译后用日语声线朗读，保留中文原文。机翻可能有误，重要信息请看原文。':'按原文朗读，不翻译。听写默认填入输入框，由你确认发送。'),
            h('div',{className:'aska-note','aria-live':'polite'},
              h('div',{className:'aska-between'},h('b',null,heading+(playing?' · '+playing.index+' / '+playing.total:'')),h('span',null,status)),
              h('small',null,playing?playing.line:sample),
              playing?.caption?h('div',{className:'aska-ja',lang:'ja'},playing.caption):null),
            h('div',{className:'aska-between'},button(playing?'停止朗读':'试听声线',playing?silence:test,false,'aska-main'),
              !playing && prefs.tone!=='natural'?button('对比旧版',()=>say(sample,'baseline','natural')):null,
              button(mic?'关麦':'连续对话',()=>listen(true),!!mic)),
            h('small',null,'连续对话会自动发送，开口可打断朗读。按 Esc 可停止语音。')))));
      }
      for(const [name,Component] of [['conversation.hero.options',Dock],['conversation.composer.dock',Dock],['conversation.chat.turnTail',Tail]]){
        ctx.slots.inject(name,()=>ctx.slots.register({name,id:'aska-voice',order:18},Component));
      }
      function escape(e){if(e.key==='Escape'&&(playing||mic)){stopMic();silence();}}
      function hide(){if(document.hidden&&mic)stopMic();}
      refresh();
      window.addEventListener('keydown',escape);
      document.addEventListener('visibilitychange',hide);
      ctx.effect(()=>()=>{
        disposed=true;clearTimeout(pollTimer);
        window.removeEventListener('keydown',escape);
        document.removeEventListener('visibilitychange',hide);
        stopMic();silence();ctxAudio?.close();css.remove();unmount?.();
      });
    }
    return {inject:['remote','slots'],apply};
  }
});
