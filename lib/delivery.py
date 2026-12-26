"""Choose a delivery per utterance. The text itself never contains stage directions."""
import json
import re
from pathlib import Path

# UI name -> the closest direction from ASKA's own Japanese delivery bank,
# Mandarin acting direction, Japanese refinement for the same delivery.
STYLES = {
    'chat': ('friendly', '像跟熟悉的朋友聊天，开头轻快，重音落在关键词上，句尾放松。',
             '大事な言葉だけ少し強めて、語尾は力を抜く。'),
    'soft': ('gentle', '像在安慰身边的人，声音柔和，慢下来，尾音轻轻落下。',
             '寄り添うように、語尾をそっと下げる。'),
    'bright': ('friendly', '开心得藏不住笑意，声音明亮有弹性，中间轻快，最后轻轻收住。',
               '嬉しさがこぼれるように弾んだ声で、最後は軽く。'),
    'curious': ('ordinary', '带着真切的好奇追问，突出疑问词，句尾微微上扬，像在等对方回答。',
                '興味津々に問いかけ、語尾を少し上げて返事を待つ。'),
    'surprise': ('friendly', '出乎意料地惊喜，开头音调跳高，短暂停顿，再带着笑意说下去。',
                 '驚いて出だしの音を上げ、一拍おいて嬉しそうに続ける。'),
    'playful': ('playful', '像在跟好朋友逗趣，故作得意，前半句干脆，后半句带笑，尾音稍稍拉长。',
                '少し得意げに、最後の一言は笑いを含んで軽く伸ばす。'),
    'pout': ('signature', '有点不服气地嗔怪，开头短促有力，重读关键字，末尾拖一点再压低。',
             '怒鳴らずに、少し拗ねた感じで。'),
    'shy': ('gentle', '害羞地小声开口，中间犹豫半拍，后半句带一点笑意，尾音轻轻收住。',
            '照れくさそうに小声で切り出し、少しためらってから、はにかみながら語尾を弱める。'),
    'angry': ('restrained', '生气地反驳，起音有力，节奏紧凑，重读关键词，尾音干脆压低，不要喊叫。',
              '怒りをこらえて鋭く言い返す。出だしと大事な言葉を強く、語尾は低く短く。叫ばない。'),
    'firm': ('firm', '认真提醒对方，强调关键动作，语气坚定，收尾干脆。',
             '相手に注意を促し、要点を強める。'),
    'explain': ('explain', '像在给朋友讲明白一件事，分清轻重，转折前稍停，重点说慢一点。',
                '要点の前に短い間を置き、肝心な部分を丁寧に。'),
    'reflect': ('gentle', '像在边想边说，开头稍慢，犹豫处留一点空隙，后面逐渐明朗。',
                '考えながら一拍置き、後半で声を明るくする。'),
    'contrast': ('ordinary', '带一点转折的语气，开头放轻，稍停之后强调后半句。',
                 '出だしは軽く、一拍おいて後半を強調する。'),
    'close': ('friendly', '像跟朋友说完最后一个重点，重读结论，尾音温暖地落下。',
              '結論をはっきり伝え、最後は優しく声を落とす。')
}
QUESTION = re.compile(r'[?？]|(?:吗|嘛|呢|么|どう|かな|ですか)[。！!…]*$')
def choose(text, position='single'):
    s = text.strip().rstrip('”’」』）)')
    # Caution and sympathy take priority over expressive punctuation.
    if re.search(r'小心|危险|千万别|警告|不能撤销|务必|请勿|注意安全|危険|気をつけ|やめて', s):
        return 'firm'
    if re.search(r'别急|不着急|慢慢来|别怕|放心|别担心|辛苦|休息|晚安|抱歉|对不起|没关系|难过|遗憾|心疼|陪你|大丈夫|お疲れ|おやすみ|ごめん|無理しないで', s):
        return 'soft'
    # Only apply strong emotions to explicit first-person reactions, not
    # mentions of an emotion in an explanation or a question to the user.
    if re.search(r'^(?:哼[，,、！! ]*|もう[、！! ]*)?(?:气死我了|气得我|我真的生气了|我受够了|頭にきた|腹が立つ|いい加減にして)(?:[。.!！…，,、]|$)', s):
        return 'angry'
    if re.search(r'^(?:这让我有点害羞|我有点害羞|我都不好意思了|别这么夸我|照れちゃう|恥ずかしいよ|そんなに褒めないで)(?:[。.!！…，,、]|$)', s):
        return 'shy'
    if re.search(r'^(?:什么[？！!?]|哇|天哪|居然|竟然|不会吧|真的假的|真的吗|没想到|诶|えっ|まさか|うそ[!！?？])|[!！][?？]|[?？][!！]', s):
        return 'surprise'
    if re.search(r'^(?:哼|真是的|才不是|少来|もうっ|まったく|あんたバカ)', s):
        return 'pout'
    if re.search(r'哈哈|嘿嘿|猜猜|开玩笑|逗你|是不是很厉害|笨蛋|ふふ|冗談|なんてね', s):
        return 'playful'
    if QUESTION.search(s):
        return 'curious'
    if re.search(r'太棒|太好|好耶|好消息|恭喜|成功了|做到了|真厉害|好开心|谢谢|好呀|やった|よかった|嬉しい|ありがとう|おめでとう', s):
        return 'bright'
    if re.search(r'^(不过|但是|可是|其实|反过来|只是|然而|でも|ただし|ところが)', s):
        return 'contrast'
    if re.search(r'^(嗯|让我想想|或许|可能吧|ええと|うーん)|…|\.\.\.', s):
        return 'reflect'
    if re.search(r'^(首先|然后|第一|第二|接下来|例如|因为|原理|步骤|具体|まず|次に)|[：:]|[0-9].*[0-9]', s):
        return 'explain'
    if re.search(r'[！!]$', s):
        return 'firm' if re.search(r'失败|错误|异常|坏了|禁止|丢失', s) else 'bright'
    return {'first':'chat','middle':'explain','last':'close'}.get(position,'chat')

class Delivery:
    def __init__(self, root):
        bank = Path(root) / 'brain/voice/local-ja-deliveries.json'
        self.ja = json.loads(bank.read_text(encoding='utf-8')) if bank.is_file() else {}

    def plan(self, job):
        zh = job['lang']=='zh'
        name = job['tone']
        # Preserve the Chinese sentence's emotion even when the translator
        # neutralizes an interjection or drops expressive punctuation.
        style = choose(job.get('source') or job['text'],job.get('position')) if name=='auto' else name
        if style=='natural':
            return style, ('用自然的语气说普通话。把话说完整。' if zh else '自然に、会話のように話す。最後まで言い切る。')
        tag, cn, ja = STYLES[style]
        level = job.get('strength',2)
        if zh:
            intensity = {1:'语气含蓄，起伏轻微。',2:'',3:'情绪鲜明，音高和节奏起伏明显。'}[level]
            return style, '用普通话说。'+cn+intensity
        base = self.ja.get(tag,{}).get('delivery','')
        intensity = {1:'感情は控えめに。',2:'',3:'抑揚を大きく、感情豊かに。'}[level]
        return style, base+ja+intensity+'最後まで言い切る。'
