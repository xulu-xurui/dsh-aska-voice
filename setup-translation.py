"""One-time, explicit Windows x64 setup. Nothing is downloaded at DSH startup."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import sysconfig
import subprocess
import sys
import tempfile
import time
import zipfile

REPO = "Helsinki-NLP/opus-mt-tc-big-zh-ja"
HF_REV = "d621a8794dc9f9477b6e74e2fead2746a39ea999"
SHA256 = {
    "README.md": "1933dca8a658d054329a7358e2bddbe7962850d5aeee327eb8c82ac3ac95e6fe",
    "config.json": "5364df1626882820628dec67310bb7ca14c8938e9f2b0b7766cf4f051d188413",
    "generation_config.json": "95b6219063f279c3b0ee22a19981d1afe6f3f52c16a08453eaddadc51b0ce4ad",
    "model.safetensors": "a11f46d456d6cf93b583d416aa1e3f65abf52424af40808a4da363bc864d9f84",
    "source.spm": "ccc8f70bef6e04fc6a57119b2a4a59556d5c5b9f9f04b88be2f0656c6d7d192d",
    "special_tokens_map.json": "09059cedc26bc46bc09a52f05b92d4922e11917e87f3b92059bb1a63a59ab2c4",
    "target.spm": "04bcec8d949fc7b2aacc38e428f297160457b373f3f85ad7c8faf391138d937b",
    "tokenizer_config.json": "57d2fcf4e6a9a5769fa32d7c4971338d7dbae5910d0bab25eee3573fadb8fff2",
    "vocab.json": "113d3e0e68fab82b3061b2cd2fef598dbcfe2c3e5de71cd43d7b5b985243ddb8"
}
WHEEL = "sentencepiece-0.2.1-cp312-cp312-win_amd64.whl"
WHEEL_SHA = "4cdc7c36234fda305e85c32949c5211faaf8dd886096c7cea289ddc12a2d02de"

def check(file, digest):
    with file.open('rb') as f:
        if hashlib.file_digest(f, 'sha256').hexdigest()!=digest:
            raise RuntimeError(f"文件校验失败，请检查后移走该文件并重试：{file}")

def curl(url):
    return [str(Path(os.environ['SystemRoot'])/'System32/curl.exe'),'-q','-fsSL','--proto','=https',
            '--proto-redir','=https','--connect-timeout','15','--retry','2','--max-time','3600',url]

def progress(message,speed=0,downloaded=0):
    if os.getenv('DSH_SETUP_EVENTS'):
        print('DSH_SETUP '+json.dumps(dict(message=message,speed=speed,downloaded=downloaded)),flush=True)

def fetch(url, file, digest, fallback=None):
    if file.exists():
        check(file,digest)
        return
    print("正在下载",file.name,flush=True)
    with tempfile.TemporaryDirectory(dir=file.parent) as tmp:
        part=Path(tmp)/file.name
        for source in [url]+([fallback] if fallback else []):
            last=time.monotonic()
            size=0
            message=('备用源 · ' if source!=url else '下载 · ')+file.name
            progress(message)
            try:
                with subprocess.Popen([*curl(source),'-o',str(part)]) as proc:
                    while proc.poll() is None:
                        try:proc.wait(timeout=0.9)
                        except subprocess.TimeoutExpired:
                            n=part.stat().st_size if part.exists() else 0
                            now=time.monotonic()
                            progress(message,max(0,n-size)/(now-last),n)
                            size,last=n,now
                    if proc.returncode:raise subprocess.CalledProcessError(proc.returncode,'curl')
                progress('校验 · '+file.name)
                check(part,digest)
                part.rename(file)
                return
            except (subprocess.CalledProcessError,RuntimeError):
                if source==fallback or not fallback:raise

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--source',choices=['modelscope','huggingface'],default='modelscope')
    opt=parser.parse_args()
    if sys.version_info[:2]!=(3,12) or sys.platform!='win32' or sysconfig.get_platform()!='win-amd64':
        raise RuntimeError('请使用 Windows x64 Python 3.12')
    app=Path(sys.executable).resolve().parents[2]
    default=app.parent/'ASKA-DSH/local' if (app/'quality/voice.json').is_file() else Path.home()/'.dsh-voice'
    data=Path(os.getenv('ASKA_VOICE_DATA') or default).resolve()
    opus=data/'opus'
    opus.mkdir(parents=True,exist_ok=True)
    root=(f'https://modelscope.cn/models/{REPO}/resolve/master' if opt.source=='modelscope' else
          f'https://huggingface.co/{REPO}/resolve/{HF_REV}')
    for name, digest in SHA256.items():
        fetch(f'{root}/{name}',opus/name,digest,f'https://huggingface.co/{REPO}/resolve/{HF_REV}/{name}' if opt.source=='modelscope' else None)
    wheel=data/WHEEL
    if not wheel.exists():
        meta=json.loads(subprocess.check_output(curl('https://pypi.org/pypi/sentencepiece/0.2.1/json')))
        url=next(x['url'] for x in meta['urls'] if x['filename']==WHEEL)
        if not url.startswith('https://files.pythonhosted.org/'):
            raise ValueError('Unexpected wheel source')
        fetch(url,wheel,WHEEL_SHA)
    check(wheel,WHEEL_SHA)
    packages=data/'python'
    if not packages.exists():
        with tempfile.TemporaryDirectory(dir=data) as tmp:
            extracted=Path(tmp)/'python'
            with zipfile.ZipFile(wheel) as z: z.extractall(extracted)
            extracted.rename(packages)
    sys.path.insert(0,str(packages))
    os.environ.update(TRANSFORMERS_OFFLINE='1',HF_HUB_OFFLINE='1',OMP_NUM_THREADS='4')
    dest=data/'zh-ja'
    if not dest.exists():
        progress('转换中译日模型 · INT8')
        from ctranslate2.converters import TransformersConverter
        with tempfile.TemporaryDirectory(dir=data) as tmp:
            out=Path(tmp)/'zh-ja'
            TransformersConverter(str(opus),copy_files=['source.spm','target.spm']).convert(str(out),quantization='int8')
            out.rename(dest)
    env={**os.environ,'ASKA_VOICE_DATA':str(data)}
    test=json.dumps({'id':'check','text':'今天辛苦了，早点休息吧。'})+'\n'
    output=subprocess.check_output([sys.executable,'-B','-X','utf8',str(Path(__file__).parent/'lib/translate.py')],
        input=test.encode(),env=env,timeout=60)
    last=json.loads(output.splitlines()[-1])
    if last.get('type')!='end' or '休' not in last.get('text',''):
        raise RuntimeError('中译日自检未通过')
    print('离线翻译自检通过',last['text'])
    print('模型目录',data)
    print('请在 DSH Voice 的运行环境页重新检测。')

if __name__=='__main__':
    main()
