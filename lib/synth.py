"""One resident GPU worker. stdin/stdout are private NDJSON pipes, never sockets."""
import os
import secrets
import sys
import threading
import time
from pathlib import Path

ROOT = Path(os.environ['ASKA_APP'])
sys.path[:0] = [str(ROOT), str(ROOT / 'client'), str(Path(__file__).resolve().parent)]
os.environ.update(HF_HUB_OFFLINE='1', TRANSFORMERS_OFFLINE='1', TOKENIZERS_PARALLELISM='false')
from voice_worker import send, serve
from core.local_voice_assets import read_voice_template
from voice.tts.engine_backend import load_backend, ObservedStream
from delivery import Delivery

class Voice:
    def __init__(self):
        self.delivery = Delivery(ROOT)
        self.config = read_voice_template(ROOT / 'quality' / 'voice.json')
        profile = os.environ.get('ASKA_PROFILE','aska')
        if profile != 'aska':
            from voicebank import resolve_voice
            self.config['models'].update(resolve_voice(profile))
        self.config['runtime']['chunk_size'] = 8
        self.loaded = load_backend(self.config, {'backend':'v4_custom', 'prefer_ram': True})

    def speak(self, job, stop):
        zh = job['lang'] == 'zh'
        _, style = self.delivery.plan(job)
        route = dict(backend='v4_custom', mode='custom', text=job['text'],
                     speaker=self.config['models']['speaker_name'], language='Chinese' if zh else 'Japanese',
                     actual_instruct=style)
        observer = ObservedStream(self.loaded.faster, self.config, route,
                                  job.get('seed', secrets.randbits(31)), prompt=None)
        generator = iter(observer)
        try:
            for audio, rate, _ in generator:
                if stop.is_set():
                    return
                if rate != 24000:
                    raise ValueError('Unexpected sample rate')
                yield (audio * 32767).astype('<i2').tobytes()
            result = observer.result()
            if not result['ended_on_eos'] or not result['pcm_samples']:
                raise RuntimeError('Incomplete synthesis')
        finally:
            generator.close()

def test(voice):
    import numpy as np
    for lang, line in [('ja','はい、ちゃんと聞こえるよ。'), ('zh','你好，今天过得怎么样？')]:
        start = time.monotonic()
        chunks = []
        for pcm in voice.speak(dict(lang=lang, tone='natural', text=line, seed=20261110), threading.Event()):
            if not chunks:
                first = time.monotonic()-start
            chunks.append(pcm)
        samples = np.frombuffer(b''.join(chunks), dtype='<i2').astype(float)
        rms = np.sqrt(np.mean(samples ** 2))
        assert rms > 10 and len(samples) > 4800
        send('tested', lang=lang, chunks=len(chunks), first=round(first,3),
             total=round(time.monotonic()-start,3), seconds=len(samples)/24000, rms=int(rms))

if __name__ == '__main__':
    engine = Voice()
    try:
        warm = engine.speak(dict(text='はい、わかった。', lang='ja', tone='natural', seed=20261110),
                            threading.Event())
        next(warm)
        warm.close()
        if '--test' in sys.argv:
            test(engine)
        else:
            serve(engine)
    finally:
        engine.loaded.close()
