// Native local entry point for drag-and-drop. No host RPC accepts a file path.
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {app,interpreter,missing,resources} from './runtime.js';

const qwen=!missing('synth'),gsv=!missing('gsv');
if(!qwen&&!gsv){
  console.error('没有可用的模型导入环境，请查看 DSH Voice → 运行环境。');
  process.exitCode=1;
}else{
  const source=process.argv[2]||'';
  const worker=fileURLToPath(new URL('./voicebank.py',import.meta.url));
  const env={...process.env,...resources(),ASKA_APP:qwen?app:'',DSH_VOICE_CLI:'1',
    PYTHONNOUSERSITE:'1',DSH_IMPORT_OPTIONS:'{}'};
  const result=spawnSync(interpreter(gsv?'gsv':'synth'),['-B','-X','utf8',worker,source],{env,stdio:'inherit'});
  if(result.error)console.error('未能启动本机语音导入器，请检查 Python 路径。');
  process.exitCode=result.status??1;
}
