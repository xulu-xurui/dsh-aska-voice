"""Local-only ASKA-compatible Qwen3-TTS adapters. No model-supplied code or pickle."""
import hashlib
import json
import math
import os
from pathlib import Path
import re
import shutil
import sys
import tempfile

APP = Path(os.environ['ASKA_APP']) if os.getenv('ASKA_APP') else None
DATA = Path(os.getenv('ASKA_VOICE_DATA') or (APP.parent/'ASKA-DSH/local' if APP else Path.home()/'.dsh-voice'))
BANK = Path(os.getenv('DSH_VOICE_BANK') or DATA/'voices')
BASE = APP/'quality/voice-288' if APP else None
FILES = {'config.json': 512*1024, 'adapter_config.json': 128*1024,
         'adapter_model.safetensors': 640*1024**2, 'speaker_embedding.safetensors': 1024**2}

class Invalid(ValueError):
    pass

def check(ok, message):
    if not ok:
        raise Invalid(message)

def read(path):
    return json.loads(path.read_text(encoding='utf-8-sig'))

def write(path, value):
    path.write_text(json.dumps(value, ensure_ascii=False, sort_keys=True),encoding='utf-8')

def regular(path):
    return not path.is_symlink() and not getattr(path,'is_junction',lambda: False)()

def tensors(path):
    from safetensors import safe_open
    with safe_open(str(path),framework='numpy') as src:
        result={}
        for k in src.keys():
            tensor=src.get_slice(k)
            check(tensor.get_dtype() in ('BF16','F16','F32'),'权重仅支持 BF16、FP16 和 FP32')
            result[k]=tensor.get_shape()
        return result

def inspect(root):
    check(BASE and BASE.is_dir(),'这种 LoRA 需要 ASKA 基座，请先配置 ASKA_APP')
    for file,limit in FILES.items():
        p=root/file
        check(p.is_file() and regular(p), '缺少文件或文件为链接：'+file)
        check(0<p.stat().st_size<=limit, '文件为空或超过大小限制：'+file)
    cfg=read(root/'config.json')
    check(cfg.get('model_type')=='qwen3_tts' and cfg.get('tts_model_size')=='1b7'
          and cfg.get('tts_model_type')=='custom_voice' and cfg.get('tokenizer_type')=='qwen3_tts_tokenizer_12hz',
          '仅支持 Qwen3-TTS 1.7B 12Hz 单说话人 CustomVoice LoRA')
    talk=cfg['talker_config']
    speakers=talk.get('spk_id')
    check(isinstance(speakers,dict) and len(speakers)==1,'需要单个 spk_id 和对应的声音向量')
    name,idx=next(iter(speakers.items()))
    check(re.fullmatch(r'[\w.-]{1,80}',name) and type(idx)==int and 2157<idx<3072,
          '说话人名称或编号不兼容，需要 2158 到 3071 的独立声线编号')
    check(not talk.get('spk_is_dialect',{}).get(name),'暂不支持方言专用声线')
    adapter=read(root/'adapter_config.json')
    check(adapter.get('peft_type')=='LORA' and adapter.get('bias','none')=='none'
          and not any(adapter.get(k) for k in ('use_dora','use_rslora','rank_pattern','alpha_pattern',
                    'modules_to_save','lora_bias','layers_to_transform','fan_in_fan_out','target_parameters')),
          '需要普通 PEFT LoRA，暂不支持扩展适配器')
    rank=adapter['r']
    alpha=adapter['lora_alpha']
    check(type(rank)==int and 1<=rank<=128 and type(alpha) in (float,int)
          and math.isfinite(alpha) and 0<alpha<=1024,'LoRA 秩或缩放参数超出支持范围')
    modules=adapter['target_modules']
    check(isinstance(modules,list) and 0<len(modules)<=7 and
          set(modules)<=set(read(BASE/'adapter_config.json')['target_modules']),'LoRA 目标模块不兼容')
    reference=tensors(BASE/'adapter_model.safetensors')
    expected={k:list(v) for k,v in reference.items() if k.split('.')[-3] in modules}
    for k,v in expected.items():
        v[0 if '.lora_A.' in k else 1]=rank
    check(expected and tensors(root/'adapter_model.safetensors')==expected,
          'LoRA 层名或张量维度与本机 1.7B 底模不匹配')
    check(tensors(root/'speaker_embedding.safetensors')=={'target_speaker_embedding':[2048]},
          '声音向量应为 target_speaker_embedding，长度 2048')
    return name,idx,rank,alpha,modules

def fingerprint(root):
    h=hashlib.sha256()
    for file in FILES:
        with (root/file).open('rb') as f:
            h.update(hashlib.file_digest(f,'sha256').digest())
    return h.hexdigest()[:32]

def import_voice(source,bank=BANK):
    check(source.is_dir() and regular(source),'请选择解压后的模型目录')
    if not (source/'adapter_model.safetensors').is_file():
        if any(p.suffix.lower() in ('.pth','.ckpt','.onnx','.pt','.bin') for p in source.iterdir()):
            raise Invalid('此格式需要其他推理引擎，不能作为 ASKA LoRA 导入')
        if (source/'model.safetensors').exists():
            raise Invalid('这是完整模型，当前导入器仅支持 LoRA 适配器')
    name,idx,rank,alpha,modules=inspect(source)
    bank.mkdir(parents=True,exist_ok=True)
    check(regular(bank),'声线库不能是链接')
    with tempfile.TemporaryDirectory(dir=bank,prefix='.import-') as tmp:
        stage=Path(tmp)/'voice'
        stage.mkdir()
        # Build both configs from the trusted runtime templates. Never load
        # custom Python, remote sources or arbitrary PEFT options from a download.
        config=read(BASE/'config.json')
        name=name.lower()
        config['talker_config'].update(spk_id={name:idx},spk_is_dialect={name:False})
        adapter=read(BASE/'adapter_config.json')
        adapter.update(r=rank,lora_alpha=alpha,target_modules=sorted(set(modules)))
        write(stage/'config.json',config)
        write(stage/'adapter_config.json',adapter)
        for file in FILES:
            if file.endswith('.safetensors'):
                shutil.copyfile(source/file,stage/file)
        inspect(stage)
        key=fingerprint(stage)
        dest=bank/key
        if not dest.exists():
            stage.rename(dest)
        resolve_voice(key,bank)
        return key

def resolve_voice(key,bank=BANK):
    check(re.fullmatch('[a-f0-9]{32}',key),'声线编号无效')
    root=bank/key
    check(regular(bank) and regular(root) and root.is_dir(),'声线已移除，请重新导入或选回明日香')
    check({p.name for p in root.iterdir()}==set(FILES),'声线库含额外文件，请重新导入')
    name,idx,*_=inspect(root)
    check(fingerprint(root)==key,'声线文件已改变，请重新导入')
    return dict(checkpoint=str(root),speaker_name=name,speaker_id=idx)

def choose_folder():
    # Native folder picker belongs to the Windows host, never accept a path from RPC.
    import ctypes as c
    from ctypes import wintypes as w
    class Info(c.Structure):
        _fields_=[('hwnd',w.HWND),('root',c.c_void_p),('display',w.LPWSTR),('title',w.LPCWSTR),
                  ('flags',w.UINT),('callback',c.c_void_p),('param',w.LPARAM),('image',c.c_int)]
    shell=c.windll.shell32
    shell.SHBrowseForFolderW.restype=c.c_void_p
    ole=c.windll.ole32
    ole.OleInitialize(None)
    pidl=None
    try:
        info=Info(None,None,None,'DSH Voice · 选择可信的 LoRA 或 GPT-SoVITS v2 声线包，确认后导入本机',0x51,None,0,0)
        pidl=shell.SHBrowseForFolderW(c.byref(info))
        if not pidl:return None
        buf=c.create_unicode_buffer(260)
        check(shell.SHGetPathFromIDListW(c.c_void_p(pidl),buf) and re.match('^[A-Za-z]:',buf.value),
              '请选择本机磁盘上的模型文件夹')
        return Path(buf.value)
    finally:
        if pidl:ole.CoTaskMemFree(c.c_void_p(pidl))
        ole.OleUninitialize()

def main():
    try:
        source=Path(sys.argv[1]) if len(sys.argv)>1 and sys.argv[1] else choose_folder()
        options=json.loads(os.environ.get('DSH_IMPORT_OPTIONS','{}'))
        if source and (options.get('kind')=='gsv' or any(p.suffix.lower() in ('.pth','.ckpt') for p in source.iterdir())):
            from gsv_bank import import_pair
            result={'voice':import_pair(source,options)}
        else:
            result={'voice':import_voice(source)} if source else {'cancelled':True}
    except Invalid as e:
        result={'error':str(e)}
    except OSError:
        result={'error':'无法读写模型文件，请检查文件权限、磁盘空间与声线库路径'}
    except UnicodeDecodeError:
        result={'error':'请使用 UTF-8 编码的参考台词或配置文件'}
    except Exception:
        result={'error':'模型配置、依赖或权重文件无效，未能导入'}
    if os.environ.get('DSH_VOICE_CLI')=='1':
        print(result.get('error') or ('已取消导入' if result.get('cancelled') else
            '已导入声线。请在 DSH Voice → 管理声线 → 刷新列表中查看。'))
    else:
        print(json.dumps(result,ensure_ascii=True))
    sys.exit(1 if 'error' in result else 0)

if __name__=='__main__':
    # The portable Python ._pth configuration omits the script directory.
    sys.path.insert(0,str(Path(__file__).resolve().parent))
    sys.modules['voicebank']=sys.modules[__name__]
    main()
