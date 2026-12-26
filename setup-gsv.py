"""Prepare the isolated GPT-SoVITS v2 runtime. Requires Windows x64 Python 3.12."""
import hashlib
import json
import os
from pathlib import Path
import runpy
import shutil
import subprocess
import sys
import tarfile
import tempfile
import zipfile

HERE=Path(__file__).resolve().parent
APP=Path(sys.executable).resolve().parents[2]
DEFAULT=APP.parent/'ASKA-DSH/local' if (APP/'quality/voice.json').is_file() else Path.home()/'.dsh-voice'
GSV=Path(os.getenv('DSH_VOICE_GSV') or Path(os.getenv('ASKA_VOICE_DATA') or DEFAULT)/'gsv').resolve()
SOURCE='a7e38f93f1ad8d263093ca26ce0dea3fb7080ea2'
UPSTREAM='8da5bfb505c426cb6f0d48060aa91c8053a98a7194a08fa4546901f1820e57b2'
tools=runpy.run_path(str(HERE/'setup-translation.py'))
fetch,curl=tools['fetch'],tools['curl']

def main():
    if sys.platform!='win32' or sys.version_info[:2]!=(3,12) or sys.maxsize<=2**32:
        raise RuntimeError('请使用 Windows x64 Python 3.12')
    assets=(HERE/'gsv-assets.json').read_bytes()
    data=json.loads(assets)
    GSV.mkdir(exist_ok=True,parents=True)
    runtime=GSV/('v2-'+hashlib.sha256(assets).hexdigest()[:12])
    fetch('https://codeload.github.com/RVC-Boss/GPT-SoVITS/zip/'+SOURCE,GSV/'upstream.zip',UPSTREAM)
    for file,digest in data['models'].items():
        if os.getenv('DSH_VOICE_GSV_MODELS'):
            # An external pretrained_models tree is read-only, even when incomplete.
            tools['check'](Path(os.environ['DSH_VOICE_GSV_MODELS'])/file,digest)
            continue
        path=GSV/'models'/file
        path.parent.mkdir(exist_ok=True,parents=True)
        fetch('https://modelscope.cn/models/AI-ModelScope/GPT-SoVITS/resolve/master/'+file,path,digest,'https://huggingface.co/lj1995/GPT-SoVITS/resolve/main/'+file)
    for name,digest in data['wheels'].items():
        path=GSV/'wheels'/name
        path.parent.mkdir(exist_ok=True,parents=True)
        if path.exists():
            tools['check'](path,digest)
            continue
        pkg,version=name.removesuffix('.tar.gz').split('-')[:2]
        meta=json.loads(subprocess.check_output(curl(f'https://pypi.org/pypi/{pkg}/{version}/json')))
        url=next(f['url'] for f in meta['urls'] if f['filename']==name)
        if not url.startswith('https://files.pythonhosted.org/'):raise ValueError('Invalid wheel source')
        fetch(url,path,digest)
    tools['progress']('检查 GPT-SoVITS v2 引擎')
    if not runtime.exists():
        with tempfile.TemporaryDirectory(dir=GSV) as folder:
            root=Path(folder)
            out=root/'ready'
            out.mkdir()
            with zipfile.ZipFile(GSV/'upstream.zip') as z:z.extractall(root)
            src=root/('GPT-SoVITS-'+SOURCE)
            (src/'GPT_SoVITS').rename(out/'core')
            shutil.copyfile(src/'LICENSE',out/'LICENSE-GPT-SoVITS')
            for name in data['wheels']:
                file=GSV/'wheels'/name
                if name.endswith('.whl'):
                    with zipfile.ZipFile(file) as z:z.extractall(out/'deps')
                else:
                    with tarfile.open(file) as t:t.extractall(root,filter='data')
                    (root/'jieba-0.42.1'/'jieba').rename(out/'deps/jieba')
            # Use the native pypinyin path and pure-Python Jieba, avoiding
            # runtime downloads and binary extensions missing on Windows 3.12.
            for name in ('tone_sandhi.py','chinese.py','chinese2.py'):
                file=out/'core/text'/name
                body=file.read_text(encoding='utf8').replace('import jieba_fast','import jieba')
                file.write_text(body.replace('is_g2pw = True','is_g2pw = False'),encoding='utf8')
            out.rename(runtime)
    # PyTorch 2.8 no longer re-exports typing.Tuple from nn.functional.
    file=runtime/'core/AR/modules/patched_mha_with_cache.py'
    body=file.read_text(encoding='utf8')
    if '# from typing import Callable' in body:
        file.write_text(body.replace('# from typing import Callable','from typing import Callable'),encoding='utf8')
    print('GPT-SoVITS v2 组件已就绪',runtime)

if __name__=='__main__':main()
