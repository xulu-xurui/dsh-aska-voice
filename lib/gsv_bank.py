"""Import ordinary GPT-SoVITS v2 inference pairs without loading custom code."""
import hashlib
import json
import os
from pathlib import Path
import re
import tempfile
from voicebank import BANK, DATA, Invalid, regular, check, read, write

ASSETS=Path(__file__).resolve().parents[1]/'gsv-assets.json'
GSV=Path(os.getenv('DSH_VOICE_GSV') or DATA/'gsv')
RUNTIME=GSV/('v2-'+hashlib.sha256(ASSETS.read_bytes()).hexdigest()[:12])
MODELS=Path(os.getenv('DSH_VOICE_GSV_MODELS') or GSV/'models')
OFFICIAL=read(ASSETS)['models']
CONTENTS=('config.json','reference.wav','gpt.safetensors','sovits.safetensors')

class _DiscardTrainingConfig:
    # Legacy exports include utils.HParams. We only use the tensor dictionary.
    __slots__=()
    def __setstate__(self,state):
        pass

def digest(path):
    with path.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()

def identity(folder):
    return 'gsv-'+hashlib.sha256(''.join(digest(folder/k) for k in CONTENTS).encode()).hexdigest()[:32]

def resolve(key,bank=BANK):
    check(re.fullmatch('gsv-[a-f0-9]{32}',key),'无效的 GPT-SoVITS 声线')
    root=bank/key
    check(root.is_dir() and regular(root) and regular(bank) and
          all(regular(root/k) and (root/k).is_file() for k in CONTENTS),'声线文件缺失或含链接')
    check(identity(root)==key,'声线文件有变动，请重新导入')
    return root

def template(ext,device='meta'):
    import torch
    name=next(k for k in OFFICIAL if k.endswith(ext))
    src=MODELS/name
    check(digest(src)==OFFICIAL[name],'预训练模板校验失败，请重新安装 GPT-SoVITS 组件')
    return torch.load(src,map_location=device,weights_only=True)

def convert(src,target):
    import torch
    from safetensors.torch import save_file
    suffix=src.suffix.lower()
    check(0<src.stat().st_size<=800*1024**2,'模型文件为空或超过 800 MiB')
    baseline=template(suffix)['weight']
    def validate(weights):
        check(isinstance(weights,dict),'请选择导出的推理权重，训练存档无法直接使用')
        for name,value in baseline.items():
            if name.startswith('enc_q.') and name not in weights:continue
            t=weights.get(name)
            check(isinstance(t,torch.Tensor) and t.shape==value.shape and t.layout==torch.strided
                  and (t.dtype in (torch.float16,torch.bfloat16,torch.float32) or t.dtype==value.dtype),
                  suffix+' 权重与普通 GPT-SoVITS v2 不匹配，不能直接导入其他版本或 RVC')
        check(not (weights.keys()-baseline.keys()),suffix+' 包含非标准网络层，当前只支持普通 v2')
    try:
        # Reject foreign architectures before materializing any tensor storage.
        with src.open('rb') as f, torch.serialization.safe_globals([(_DiscardTrainingConfig,'utils.HParams')]):
            validate(torch.load(f,map_location='meta',weights_only=True).get('weight'))
            f.seek(0)
            weights=torch.load(f,map_location='cpu',weights_only=True).get('weight')
            validate(weights)
        tensors={k:v.contiguous() for k,v in weights.items() if not k.startswith('enc_q.')}
        check(all(torch.isfinite(t).all().item() for t in tensors.values()),suffix+' 包含无效参数')
        save_file(tensors,str(target))
    except Invalid:raise
    except Exception as exc:
        raise Invalid(suffix+' 无法以受限权重模式读取，请使用可信的普通 v2 推理权重') from exc

def listed_clip(source,files,opts):
    lists=[p for p in files if p.suffix.lower()=='.list']
    if not lists:return None
    check(len(lists)==1,'存在多个标注清单，请手动提供 reference.wav 和对应台词')
    manifest=lists[0]
    check(manifest.stat().st_size<=4*1024**2,'标注清单过大')
    import soundfile as sf
    # Index only actual files inside the chosen directory. Never open paths
    # from a training manifest, which often point to another computer.
    dirs=[p for p in source.iterdir() if regular(p) and p.is_dir() and p.name.casefold()==manifest.stem.casefold()]
    local={p.name.casefold():p for folder in dirs for p in folder.iterdir()
           if p.suffix.lower() in ('.wav','.flac','.mp3') and regular(p) and p.is_file()}
    candidates=[]
    for row in manifest.read_text(encoding='utf-8-sig').splitlines():
        parts=row.split('|',3)
        if len(parts)!=4:continue
        filename,speaker,language,text=(v.strip() for v in parts)
        lang=language.lower()
        if lang not in ('ja','zh') or opts.get('promptLang','auto') not in ('auto',lang):continue
        if not 1<=len(text)<=240:continue
        name=filename.replace('\\','/').rsplit('/',1)[-1]
        clip=local.get(name.casefold())
        if not clip or clip.stat().st_size>16*1024**2:continue
        try:info=sf.info(clip)
        except Exception:continue
        if not (3<=info.duration<=10 and 8000<=info.samplerate<=192000 and info.channels in (1,2)):continue
        score=(info.channels!=1, bool(re.search(r'\d',text)),abs(info.duration-4.2))
        candidates.append((score,speaker,clip,text,lang))
    check(candidates,'未找到匹配的参考录音，请检查 .list 同名子目录和参考语言')
    check(len({c[1] for c in candidates})==1,'包含多个说话人，请单独选择参考录音')
    if opts.get('prompt','').strip():
        candidates=[c for c in candidates if c[3]==opts['prompt'].strip()]
        check(candidates,'填写的台词和标注不一致，请清空台词后自动选取')
    return min(candidates,key=lambda c:c[0])[2:]

def import_pair(source,opts=None,bank=BANK):
    opts=opts or {}
    check(source.is_dir() and regular(source),'请选择解压后的声线目录')
    files=[p for p in source.iterdir() if p.is_file() and regular(p)]
    def one(ext):
        candidates=[p for p in files if p.suffix.lower()==ext]
        check(len(candidates)==1,'请在同一文件夹只放一份 '+ext+' 推理权重')
        return candidates[0]
    gpt=one('.ckpt')
    sovits=one('.pth')
    clips=[p for p in files if p.suffix.lower() in ('.wav','.flac','.mp3')]
    if len(clips)>1:clips=[p for p in clips if p.name.lower()=='reference.wav']
    entry=listed_clip(source,files,opts) if not clips else None
    if entry:
        clip,text,lang=entry
    else:
        check(len(clips)==1,'需要一段 3～10 秒参考录音，多段时请把选中的命名为 reference.wav')
        clip=clips[0]
        text=opts.get('prompt','').strip()
        lang=opts.get('promptLang','auto')
    check(clip.stat().st_size<=16*1024**2,'参考录音不能超过 16 MiB')
    if not text:
        for p in (clip.with_suffix('.txt'),source/'prompt.txt',source/'reference.txt'):
            if p.is_file() and regular(p) and p.stat().st_size<=4096:
                text=p.read_text(encoding='utf-8-sig').strip()
                break
    check(1<=len(text)<=240 and re.search(r'[\wぁ-ヺ一-龥]',text),'请填写参考录音逐字稿，或提供同名 UTF-8 文本文件，最多 240 字')
    if lang=='auto':lang='ja' if re.search('[ぁ-ヺ]',text) else 'zh'
    check(lang in ('zh','ja'),'参考录音仅支持中文或日语')
    check(RUNTIME.is_dir(),'请先运行 setup-gsv.py 安装 GPT-SoVITS v2 组件')
    import numpy as np
    import soundfile as sf
    import soxr
    try:
        with sf.SoundFile(clip) as audio:
            rate=audio.samplerate
            check(8000<=rate<=192000 and audio.channels<=2 and 3*rate<=len(audio)<=10*rate,
                  '参考音频需为 3～10 秒单声道或双声道录音')
            pcm=audio.read(dtype='float32',always_2d=True).mean(axis=1)
        check(np.isfinite(pcm).all() and np.max(np.abs(pcm))>.001,'参考音频为空或无效')
    except Invalid:raise
    except Exception as exc:raise Invalid('参考录音无法解码，请改用 WAV 文件') from exc
    import torch
    torch.set_num_threads(4)
    bank.mkdir(parents=True,exist_ok=True)
    check(regular(bank),'声线目录不能为链接')
    with tempfile.TemporaryDirectory(dir=bank,prefix='.gsv-') as tmp:
        stage=Path(tmp)/'voice'
        stage.mkdir()
        convert(gpt,stage/CONTENTS[2])
        convert(sovits,stage/CONTENTS[3])
        sf.write(stage/'reference.wav',soxr.resample(pcm,rate,32000),32000,subtype='PCM_16')
        write(stage/'config.json',dict(engine='gsv',name=source.name[:48],prompt=text,lang=lang))
        key=identity(stage)
        if not (bank/key).exists():stage.rename(bank/key)
        resolve(key,bank)
        return key
