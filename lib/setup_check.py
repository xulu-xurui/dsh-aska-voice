"""Offline diagnostics, no microphone or user voice required."""
import json
import os
from pathlib import Path
import subprocess
import sys
import threading

HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(HERE))
kind=sys.argv[1]
if kind=='gsv':
    from gsv import GSV, torch
    torch.manual_seed(23)
    voice=GSV(None)
    sample=b''.join(voice.speak(dict(text='这是语音测试。',lang='zh'),threading.Event()))
    if len(sample)<4800 or not any(sample):
        raise RuntimeError('No audio from the base model')
    voice.tokens('こんにちは。','ja')
elif kind=='translate':
    line=json.dumps(dict(id='check',text='今天辛苦了，早点休息吧。'))+'\n'
    output=subprocess.check_output([sys.executable,'-I','-B','-X','utf8',str(HERE/'translate.py')],
                                   input=line.encode(),timeout=90)
    if '休' not in json.loads(output.splitlines()[-1]).get('text',''):
        raise RuntimeError('Translation self-test failed')
elif kind=='listen':
    import numpy as np
    import soxr
    from faster_whisper import WhisperModel
    model=WhisperModel(os.environ['DSH_VOICE_WHISPER'],device='cpu',compute_type='int8',local_files_only=True)
    signal=soxr.resample(np.zeros(24000,dtype=np.float32),24000,16000)
    list(model.transcribe(signal,language='zh',beam_size=1,vad_filter=True)[0])
else:
    raise ValueError('Unknown component')
