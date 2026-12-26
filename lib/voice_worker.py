"""Shared PCM worker transport. Keep model-specific imports out of this module."""
import base64
import json
import queue
import sys
import threading

wire, sys.stdout = sys.stdout, sys.stderr

def send(kind, **data):
    wire.write(json.dumps(dict(type=kind, **data), separators=(',', ':')) + '\n')
    wire.flush()

def serve(voice):
    jobs = queue.Queue(maxsize=8)
    pending = {}
    def read():
        try:
            for line in sys.stdin:
                job = json.loads(line)
                key = job['id']
                if job['type'] == 'cancel':
                    if stop := pending.get(key):
                        stop.set()
                else:
                    pending[key] = threading.Event()
                    jobs.put((job, pending[key]))
        finally:
            for stop in list(pending.values()):
                stop.set()
            jobs.put(None)
    threading.Thread(target=read, daemon=True).start()
    send('ready')
    while pair := jobs.get():
        job, stop = pair
        key = job['id']
        try:
            if not stop.is_set():
                for pcm in voice.speak(job, stop):
                    send('pcm', id=key, audio=base64.b64encode(pcm).decode())
            send('end', id=key)
        except Exception as error:
            print('Synthesis failed:', type(error).__name__, file=sys.stderr)
            send('fail', id=key)
        finally:
            pending.pop(key, None)

