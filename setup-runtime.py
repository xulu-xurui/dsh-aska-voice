"""Install one optional engine into a dedicated venv. Invoked after local approval or explicitly by CLI."""
import argparse
import json
import re
import time
import runpy
import os
from pathlib import Path
import sysconfig
import subprocess
import sys

HERE = Path(__file__).resolve().parent
APP = Path(os.getenv('ASKA_APP') or HERE.parent.parent/'app').resolve()
portable = (APP/'quality/voice.json').is_file() and (APP/'runtime/python/python.exe').is_file()
DATA = Path(os.getenv('ASKA_VOICE_DATA') or (APP.parent/'ASKA-DSH/local' if portable else Path.home()/'.dsh-voice')).resolve()
ROOT = DATA/'runtime'
PYTHON = ROOT/'Scripts/python.exe'
COMMON = ['numpy==1.26.4']
DEPS = {
    'gsv': ['transformers==4.57.3','librosa==0.11.0','soundfile==0.14.0','soxr==1.1.0'],
    'translate': ['transformers==4.57.3','ctranslate2==4.8.1','sacremoses'],
    'whisper': ['faster-whisper==1.2.1','ctranslate2==4.8.1','soxr==1.1.0']
}

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('component',choices=DEPS)
    parser.add_argument('--cuda', action='store_true',help='Use the PyTorch CUDA 12.9 wheel for GPT-SoVITS')
    parser.add_argument('--plan',action='store_true',help='Show commands only, without any changes')
    parser.add_argument('--reuse',action='store_true',help=argparse.SUPPRESS)
    parser.add_argument('--dependencies-only',action='store_true',help=argparse.SUPPRESS)
    args = parser.parse_args()
    kind = args.component
    if args.cuda and kind!='gsv':
        parser.error('--cuda 仅用于 gsv')
    if not args.plan and (sys.platform!='win32' or sys.version_info[:2]!=(3,12)
                          or sysconfig.get_platform()!='win-amd64' or sys.maxsize<=2**32):
        parser.error('请使用 Windows 64 位标准版 Python 3.12')
    if not args.reuse and os.getenv('DSH_VOICE_PYTHON') and Path(os.environ['DSH_VOICE_PYTHON']).resolve()!=PYTHON:
        parser.error('DSH_VOICE_PYTHON 已指定外部环境。请先取消该设置，避免插件忽略本次安装。')
    env = dict(os.environ, ASKA_VOICE_DATA=str(DATA),PYTHONNOUSERSITE='1',PYTHONDONTWRITEBYTECODE='1')
    def run(*cmd):
        if args.plan:
            print(subprocess.list2cmdline([str(v) for v in cmd]))
        elif os.getenv('DSH_SETUP_EVENTS') and 'pip' in cmd and raw_progress:
            # Pip exposes byte counts for each wheel. Do not forward URLs or logs.
            with subprocess.Popen([*cmd,'--progress-bar','raw'],env=env,stdout=subprocess.PIPE) as proc:
                last=time.monotonic()
                size=0
                name=kind
                for raw in proc.stdout:
                    line=raw.decode('utf8','replace').strip()
                    pkg=re.match(r'Downloading ([A-Za-z0-9_.+-]+)\.whl',line)
                    if pkg:name=pkg[1].split('-')[0][:45]
                    match=re.fullmatch(r'Progress (\d+) of (\d+)',line)
                    if match:
                        current,total=map(int,match.groups())
                        now=time.monotonic()
                        if not current or current<size:
                            size,last=0,now
                        if now-last>.6 or current==total:
                            speed=(current-size)/max(now-last,.001)
                            text='下载依赖 · '+name+(' · '+str(current*100//total)+'%' if total else '')
                            print('DSH_SETUP '+json.dumps(dict(message=text,downloaded=current,speed=speed)),flush=True)
                            size,last=current,now
                    if line.startswith('Installing collected packages:'):stage('正在安装依赖 · '+kind)
                if proc.wait():raise subprocess.CalledProcessError(proc.returncode,'pip')
        else:
            subprocess.run(cmd,env=env,check=True)
    def stage(message):
        if os.getenv('DSH_SETUP_EVENTS'):
            print('DSH_SETUP '+json.dumps(dict(message=message)),flush=True)
    raw_progress=False
    if not args.reuse:
        if ROOT.exists() and (ROOT.is_symlink() or getattr(ROOT,'is_junction',lambda:False)() or
                              not (ROOT/'pyvenv.cfg').is_file()):
            parser.error('runtime 已存在且不是独立虚拟环境，请检查数据目录')
        if not PYTHON.is_file():
            stage('创建独立 Python 环境')
            run(sys.executable,'-I','-m','venv',ROOT)
        progress_file=ROOT/'Lib/site-packages/pip/_internal/cli/progress_bars.py'
        raw_progress=progress_file.exists() and b'_raw_progress_bar' in progress_file.read_bytes()
        pip=[PYTHON,'-I','-u','-m','pip','--isolated','--disable-pip-version-check','install','--only-binary=:all:',
             '--retries','3','--timeout','90']
        if kind!='whisper' and (kind=='gsv' or not (ROOT/'Lib/site-packages/torch').is_dir()):
            variant='cu129' if args.cuda else 'cpu'
            stage('安装 PyTorch · '+variant)
            run(*pip,'torch==2.8.0+'+variant,'--index-url','https://download.pytorch.org/whl/'+variant)
        stage('安装 Python 依赖 · '+kind)
        run(*pip,*COMMON,*DEPS[kind])
    if args.dependencies_only:
        return
    worker=sys.executable if args.reuse else PYTHON
    if kind=='whisper':
        folder=Path(os.getenv('DSH_VOICE_WHISPER') or DATA/'whisper').resolve()
        if os.getenv('DSH_VOICE_WHISPER') and not (folder/'model.bin').is_file():
            parser.error('指定的 Whisper 目录中未找到 model.bin')
        if args.plan:
            print('download_model small',folder)
        elif not os.getenv('DSH_VOICE_WHISPER'):
            folder.mkdir(parents=True,exist_ok=True)
            fetch=runpy.run_path(str(HERE/'setup-translation.py'))['fetch']
            for name,sha in WHISPER.items():
                fetch('https://modelscope.cn/models/pengzhendong/faster-whisper-small/resolve/master/'+name,
                      folder/name,sha,'https://huggingface.co/Systran/faster-whisper-small/resolve/main/'+name)
        if not args.plan:
            run(worker,'-I','-B','-X','utf8','-c',
                'import sys; from faster_whisper import WhisperModel; WhisperModel(sys.argv[1],device="cpu",compute_type="int8",local_files_only=True)',folder)
    else:
        run(worker,'-I','-B','-X','utf8','-u',HERE/('setup-gsv.py' if kind=='gsv' else 'setup-translation.py'))
        if kind=='gsv':
            run(worker,'-I','-B','-X','utf8','-c',
                'import runpy,sys; runpy.run_path(sys.argv[1])',HERE/'lib/gsv.py')
    if not args.plan:
        print('组件已安装。请在 DSH Voice 的运行环境页重新检测。')

WHISPER = {
    'config.json':'b55496ac7940a7ae47d2c01eab40edfd8701feec1229d9cce3b40014383fb828',
    'tokenizer.json':'fb7b63191e9bb045082c79fd742a3106a12c99513ab30df4a0d47fa6cb6fd0ab',
    'vocabulary.txt':'34ce3fe1c5041027b3f8d42912270993f986dbc4bb34cf27f951e34a1e453913',
    'model.bin':'3e305921506d8872816023e4c273e75d2419fb89b24da97b4fe7bce14170d671'
}
if __name__=='__main__':
    main()
