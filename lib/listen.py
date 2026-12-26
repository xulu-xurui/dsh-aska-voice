"""CPU transcription using the original portable model. Silence never leaves the PC."""
import sys, json, base64, os
from pathlib import Path
os.environ.update(HF_HUB_OFFLINE='1', OMP_NUM_THREADS='4')
import numpy as np
from faster_whisper import WhisperModel
import soxr

def send(**data):
    print(json.dumps(data,ensure_ascii=True),flush=True)

model = WhisperModel(os.getenv('DSH_VOICE_WHISPER') or str(Path(os.environ['ASKA_APP'])/'models/asr/faster-whisper-small'),
                     device='cpu', compute_type='int8', cpu_threads=4, local_files_only=True)
send(type='ready')
for line in sys.stdin:
    task=json.loads(line)
    try:
        raw=base64.b64decode(task['audio'],validate=True)
        pcm=np.frombuffer(raw,'<i2').astype(np.float32)/32768
        audio=soxr.resample(pcm,24000,16000)
        result,_=model.transcribe(audio,language='zh',beam_size=2,
                initial_prompt='你好，我们用简体中文聊天。', condition_on_previous_text=False,
                vad_filter=True,vad_parameters=dict(min_silence_duration_ms=400,threshold=0.38,
                                                     min_speech_duration_ms=120))
        send(type='end',id=task['id'],text=''.join(x.text for x in result if x.no_speech_prob<0.8).strip())
    except Exception as exc:
        print(type(exc).__name__,file=sys.stderr)
        send(type='fail',id=task['id'])
