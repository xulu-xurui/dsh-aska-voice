"""Chinese and Japanese inference using the pinned GPT-SoVITS v2 modules."""
import os
import sys
import re
from pathlib import Path

sys.path.insert(0,str(Path(__file__).resolve().parent))
from voice_worker import serve
from gsv_bank import RUNTIME, MODELS, resolve, template, read

os.environ.update(HF_HUB_OFFLINE='1',TRANSFORMERS_OFFLINE='1',TOKENIZERS_PARALLELISM='false',
                  TORCH_FORCE_WEIGHTS_ONLY_LOAD='1',version='v2')
sys.path[:0]=[str(RUNTIME/'deps'),str(RUNTIME/'core')]
import numpy as np
import soundfile as sf
import soxr
import torch
from safetensors.torch import load_file
from transformers import AutoModelForMaskedLM,AutoTokenizer,HubertModel
from module.models import SynthesizerTrn
from module.mel_processing import spectrogram_torch
from AR.models.t2s_model import Text2SemanticDecoder
from text.cleaner import clean_text
from text import cleaned_text_to_sequence

class GSV:
    def __init__(self,profile):
        # A self-test can run the checked public v2 pair with a generated test signal.
        path=resolve(profile) if profile else None
        info=read(path/'config.json') if path else dict(prompt='你好。',lang='zh')
        torch.set_num_threads(4)
        self.device='cuda' if os.getenv('DSH_GSV_FORCE_CPU')!='1' and torch.cuda.is_available() else 'cpu'
        self.dtype=torch.float16 if self.device=='cuda' else torch.float32
        self.bert=None
        gpt=template('.ckpt','meta' if path else 'cpu')
        self.gpt=Text2SemanticDecoder(gpt['config'])
        weights=load_file(str(path/'gpt.safetensors')) if path else gpt['weight']
        self.gpt.load_state_dict({k.removeprefix('model.'):v for k,v in weights.items()})
        self.freeze(self.gpt)
        del weights,gpt
        pair=template('.pth','meta' if path else 'cpu')
        cfg=pair['config']
        audio=cfg['data']
        params=dict(cfg['model'],semantic_frame_rate='25hz',version='v2')
        self.vocoder=SynthesizerTrn(audio['filter_length']//2+1,
            cfg['train']['segment_size']//audio['hop_length'],n_speakers=audio['n_speakers'],**params)
        del self.vocoder.enc_q
        weights=load_file(str(path/'sovits.safetensors')) if path else {k:v for k,v in pair['weight'].items() if not k.startswith('enc_q.')}
        self.vocoder.load_state_dict(weights)
        del pair,weights
        self.freeze(self.vocoder)
        self.prepare(path,info)

    def freeze(self,model):
        return model.eval().to(self.device,dtype=self.dtype)

    @torch.inference_mode()
    def prepare(self,path,info):
        if path:
            ref,rate=sf.read(path/'reference.wav',dtype='float32')
        else:
            rate=32000
            ref=np.random.default_rng(42).normal(0,.01,rate*3).astype('float32')
        if rate!=32000 or ref.ndim!=1:raise ValueError('Unexpected reference format')
        self.spec=spectrogram_torch(torch.from_numpy(ref)[None],2048,rate,640,2048,
                                    center=False).to(self.device,self.dtype)
        features=self.freeze(HubertModel.from_pretrained(MODELS/'chinese-hubert-base',local_files_only=True))
        data=np.pad(soxr.resample(ref,rate,16000),(0,9600))
        hidden=features(torch.from_numpy(data)[None].to(self.device,self.dtype)).last_hidden_state
        self.context=self.vocoder.extract_latent(hidden.transpose(1,2))[:,0].clone()
        del features,hidden
        self.prompt,self.embedding=self.tokens(info['prompt'],info['lang'])

    def tokens(self,text,lang):
        # The two supported frontends are monolingual. Expand common ASCII
        # abbreviations for Mandarin instead of passing an empty phoneme string.
        if lang=='zh':
            alphabet='诶 比 西 迪 伊 艾弗 吉 艾尺 艾 杰 开 艾勒 艾姆 恩 欧 皮 丘 阿尔 艾斯 提 优 维 达不溜 艾克斯 歪 贼德'.split()
            text=re.sub('[A-Za-z]',lambda m:alphabet[ord(m[0].upper())-65],text)
        if not re.search(r'[。！？.!?]$',text):text+='。'
        ph,repeats,normalized=clean_text(text,lang,'v2')
        ids=cleaned_text_to_sequence(ph,'v2')
        if not ids or len(ids)>512:raise ValueError('Invalid phoneme length')
        if lang=='ja':
            emb=torch.zeros(1024,len(ids),device=self.device,dtype=self.dtype)
        else:
            if self.bert is None:
                folder=MODELS/'chinese-roberta-wwm-ext-large'
                self.tokenizer=AutoTokenizer.from_pretrained(folder,local_files_only=True)
                self.bert=self.freeze(AutoModelForMaskedLM.from_pretrained(folder,local_files_only=True))
            tokens=self.tokenizer(normalized,return_tensors='pt').to(self.device)
            features=self.bert(**tokens,output_hidden_states=True).hidden_states[-3][0,1:-1]
            if features.shape[0]!=len(repeats):raise ValueError('Text alignment failed')
            emb=features.repeat_interleave(torch.tensor(repeats,device=self.device),dim=0).T
        return torch.tensor([ids],device=self.device),emb

    @torch.inference_mode()
    def speak(self,job,stop):
        target,emb=self.tokens(job['text'],job['lang'])
        ids=torch.cat((self.prompt,target),dim=1)
        inputs=torch.cat((self.embedding,emb),dim=1)[None]
        if stop.is_set():return
        codes,count=self.gpt.infer_panel(ids,torch.tensor([ids.size(1)],device=self.device),
            self.context,inputs,top_k=20,top_p=.6,temperature=.6,early_stop_num=750)
        if stop.is_set():return
        if not 0<count<=750:raise ValueError('Incomplete semantic output')
        signal=self.vocoder.decode(codes[:,-count:].unsqueeze(0),target,[self.spec],speed=1.0)
        audio=soxr.resample(signal[0,0].float().cpu().numpy(),32000,24000)
        if not np.isfinite(audio).all() or not len(audio) or np.max(abs(audio))<.001:
            raise ValueError('No audible samples')
        pcm=(audio*(32000/max(1,float(np.max(abs(audio)))))).astype('<i2').tobytes()
        for i in range(0,len(pcm),24000):
            if stop.is_set():return
            yield pcm[i:i+24000]

if __name__=='__main__':
    serve(GSV(os.environ['ASKA_PROFILE']))
