"""Local Chinese -> Japanese for the playback branch. No network or disk cache."""
from functools import lru_cache
import json
import os
from pathlib import Path
import re
import sys
import unicodedata

DATA = Path(os.environ['ASKA_VOICE_DATA'])
MODEL = DATA / 'zh-ja'
sys.path.insert(0, str(DATA / 'python'))
os.environ.update(OPENBLAS_NUM_THREADS='1',OMP_NUM_THREADS='4',MKL_NUM_THREADS='4')
# This isolated interpreter does inference only. Avoid CTranslate2's optional
# converter imports pulling the entire CUDA PyTorch runtime into a CPU process.
sys.modules['torch'] = None
import ctranslate2
import sentencepiece as sp

KANA = re.compile(r'[ぁ-ゖァ-ヺ]')
HAN = re.compile(r'[\u3400-\u9fff]')
CN = re.compile(r'这个|那个|我们|可以|翻译|怎么|应该|意思是|[们这说吗请过让为么]')
TERMINAL = re.compile(r'[。！？，、：；…?!.,:;]+[」』”’)]*$')

# Small, transparent preferences among the model's own alternatives. Never
# splice tokens into the output or turn a warning into an affirmative command.
ANCHORS = [
    (r'日出|朝阳',r'日の出|朝日|朝焼け'), (r'日落|夕阳',r'日没|夕日|夕陽|夕焼け'),
    (r'会议|开会',r'会議|ミーティング'), (r'明天',r'明日|あした|あす'),
    (r'昨天',r'昨日|きのう'), (r'今天',r'今日|きょう'),
    (r'上午|早上',r'午前|朝'), (r'下午',r'午後|夕方'),
    (r'删除',r'削除|消す|消さ|消し'), (r'保存',r'保存|セーブ'),
    (r'密码',r'パスワード|暗証'), (r'文件夹',r'フォルダ|ディレクトリ'),
    (r'^你好[,!。]',r'こんにちは|やあ'), (r'谢谢',r'ありがと|感謝'),
    (r'请勿|不要|不需要|不能|不可以|没有|禁止',r'な[いく]|ぬ|ません|禁止|だめ|ダメ|不要|無[いく]'),
]

def rank(source, candidate, score):
    for trigger, expected in ANCHORS:
        if re.search(trigger,source) and re.search(expected,candidate):
            score+=.18
    for value in set(re.findall(r'[0-9]+(?:\.[0-9]+)?|[A-Z]{2,}',source)):
        if value in candidate: score+=.3
    if '？' in source or '?' in source:
        if '?' in candidate or '？' in candidate: score+=.09
    if re.search(r'(だぞ|だぜ|野郎|お前|俺は|である)[。!?？！]*$',candidate):
        score-=.12
    return score

class Translator:
    def __init__(self):
        self.source = sp.SentencePieceProcessor(model_file=str(MODEL/'source.spm'))
        self.target = sp.SentencePieceProcessor(model_file=str(MODEL/'target.spm'))
        self.vocab = json.loads((MODEL/'shared_vocabulary.json').read_text(encoding='utf-8'))
        if self.source.get_piece_size()!=len(self.vocab) or self.target.get_piece_size()!=len(self.vocab):
            raise ValueError('Unexpected OPUS vocabulary size')
        self.net = ctranslate2.Translator(str(MODEL),device='cpu',compute_type='int8',
                                         inter_threads=1,intra_threads=4)

    @lru_cache(maxsize=128)
    def translate(self, original):
        text=original.strip()
        if not text or len(text)>96:
            raise ValueError('Invalid source length')
        if not HAN.search(text) or (KANA.search(text) and not CN.search(text)):
            return text
        normalized=unicodedata.normalize('NFKC',text)
        # This specific checkpoint uses separate SentencePiece files but a shared
        # embedding matrix. CT2 exports the Japanese vocabulary on both sides.
        # Map the original Chinese *IDs*, never Chinese strings, into that table.
        tokens=[self.vocab[i] for i in self.source.encode(normalized,out_type=int)]+['</s>']
        limit=min(174,max(36,len(tokens)*4+8))
        batch=self.net.translate_batch([tokens],beam_size=6,num_hypotheses=5,return_scores=True,
             max_decoding_length=limit,no_repeat_ngram_size=4,disable_unk=True)[0]
        options=[(self.target.decode(seq).strip(),score) for seq,score in zip(batch.hypotheses,batch.scores)
                 if seq and len(seq)<limit]
        if not options:
            raise ValueError('Incomplete translation')
        result=max(options,key=lambda pair:rank(normalized,*pair))[0]
        if not result or '⁇' in result or len(result)>192 or not re.search(r'[\wぁ-ヺ一-龥]',result):
            raise ValueError('Empty or unsupported translation')
        result=result.translate(str.maketrans({'!':'！','?':'？'}))
        end=TERMINAL.search(text)
        if end and not TERMINAL.search(result):
            result+=end.group()[0]
        return result

def send(**data):
    print(json.dumps(data,ensure_ascii=True),flush=True)

if __name__=='__main__':
    translator=Translator()
    send(type='ready')
    for line in sys.stdin:
        req=json.loads(line)
        try:
            text=translator.translate(req['text'])
            send(type='end',id=req['id'],text=text)
        except Exception:
            send(type='fail',id=req['id'])
            continue
        # Compute at most one more sentence while the GPU speaks this one.
        if req.get('following'):
            try: translator.translate(req['following'])
            except Exception: pass
