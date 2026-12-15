"""Builds data.js from the Instagram export (data/message_*.json, kept out of git).
Run:  python build.py
"""
import json, glob, collections, datetime, re, os, difflib, statistics, sys
sys.stdout.reconfigure(encoding="utf-8")

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, 'data')
ME, HER = 'mannnu__980', 'Gayathri'
NAMES = ['Manu', 'Gayathri']           # index 0 = Manu, 1 = Gayathri
SID = {ME: 0, HER: 1}

def fx(s):
    try: return s.encode('latin1').decode('utf8')
    except Exception: return s

raw = []
for f in glob.glob(os.path.join(SRC, 'message_*.json')):
    raw += json.load(open(f, encoding='utf-8'))['messages']
raw.sort(key=lambda m: m['timestamp_ms'])

# ---------- normalise ----------
PHONE = re.compile(r'(?<![\d.])(?:\+?91[\s-]?)?[6-9]\d{9}(?![\d.])')
SYS_ATTACH = {'You sent an attachment.', 'Gayathri sent an attachment.'}
msgs = []
for m in raw:
    s = SID.get(m['sender_name'], 0)
    t = m['timestamp_ms'] / 1000
    c = fx(m.get('content', ''))
    c = PHONE.sub(lambda mm: '•' * len(mm.group(0)), c)   # never publish phone numbers
    o = {'t': t, 's': s, 'c': c, 'k': 0}
    edited = False
    if c.endswith(' (edited)'):
        c = c[:-9]; edited = True
        o['c'] = c
        # drop the pre-edit version sent just before
        for j in range(len(msgs) - 1, max(-1, len(msgs) - 6), -1):
            p = msgs[j]
            if p['s'] == s and p['k'] == 0 and t - p['t'] < 900 and difflib.SequenceMatcher(None, p['c'], c).ratio() > 0.6:
                msgs.pop(j); break
    o['e'] = edited
    if 'call_duration' in m:
        o['k'] = 5; o['x'] = [m['call_duration'], 1 if 'video' in c.lower() else 0, 1 if 'missed' in c.lower() else 0]
    elif c.startswith(('You started', 'Gayathri started')) and ('call' in c or 'video chat' in c):
        o['k'] = 9  # call started marker
    elif 'share' in m:
        sh = m['share']
        o['k'] = 1
        o['x'] = [sh.get('link', ''), fx(sh.get('share_text', ''))[:220], fx(sh.get('original_content_owner') or '')]
        if c in SYS_ATTACH: o['c'] = ''
    elif any(key in m for key in ('photos', 'audio_files', 'videos', 'gifs', 'files', 'sticker')) or c.startswith('Sent a doodle'):
        continue   # photos, voice notes, videos, gifs and doodles are left out of the site entirely
    elif c.startswith('You changed the theme') or c.startswith('Gayathri changed the theme'):
        o['k'] = 8
    elif not c:
        continue
    if c in SYS_ATTACH and o['k'] == 0:
        continue   # bare attachments (usually media) are left out too
    if 'reactions' in m:
        o['r'] = [[fx(r['reaction']) or '❤', SID.get(r['actor'], 0)] for r in m['reactions']]
    msgs.append(o)

N = len(msgs)
dt = lambda o: datetime.datetime.fromtimestamp(o['t'])
text_msgs = [o for o in msgs if o['k'] == 0 and o['c']]

# ---------- helpers ----------
SPICY = re.compile(r'\b(dih|dick|cock|porn\w*|sex\w*|seggs|boob\w*|tits?|ass|asss+|horny|nudes?|naked|cum+|pussy|kink\w*|suck\w*|lick\w*|moan\w*|condom|pill|periods?|pee\w*|poop|shi+t my|pedo\w*|incest\w*|hard(er)?|clothes|bra|panties|thighs?|strip\w*|bed|wet|lips? on|69)\b', re.I)
EMOJI = re.compile('[\U0001F300-\U0001FAFF\U00002600-\U000027BF\U0001F000-\U0001F2FF❤❣♥]')
WORD = re.compile(r"[a-zA-Z']+")
def squash(w):
    return re.sub(r'(.)\1{2,}', r'\1', w.lower()).strip("'")

STOP = set('''u i a it to the me and that is not am be ur an but was too in my do for so of go don't dont just its it's
i'm im have you we what or on if this how can got will with r one all some js they she he him her his them then when
did say see are at now there out up why much make about who more were only as from had would could your by been than
here where also any into our their just get gonna wanna gotta lemme like yeah yes no ok okay oh um umm ummm ummmm u uu
uuu uuuu y wat wut that's thats didn't can't cant won't ain't aint i'll ill wtv tho cuz cause even mean know think
right well very really still never ever being after before over back off down sum shi shii idk ig tf fs yk uk ik
lol lmao lmaoo lmaooo nah naa naaa noo nooo noooo yee yeee yeeee yep nope sent attachment edited audio video call
ended started chat missed liked message tho thing things way time day today rn btw ngl fr da mah si okie ooh oohh oooh
huh y'all yall it'll that'll there's what's who's he's she's let's i've i'd you're we're they're isn't wasn't doesn't
gng sry thx pls nvm stfu wtf istg mofo fuck fuckk off bih bruh vro vroo kinda lil soo sooo soooo sooooo yeah should
might maybe want need take give look come tell said thought feel than got has does doing done went going'''.split())

def top_words(sender, n=40):
    c = collections.Counter()
    for o in text_msgs:
        if o['s'] != sender: continue
        for w in WORD.findall(o['c']):
            w = squash(w)
            if w not in STOP and not w.startswith(('aha', 'hah')) and w not in ('tf', 'tff', 'mofo', 'ohh', 'mmhm', 'mhm', 'yey', 'mofoo'):
                c[w] += 1
    for w in sorted(c, key=len, reverse=True):   # merge 'mofoo' into 'mofo', 'dummahh' into 'dummah'
        if len(w) > 3 and w[-1] == w[-2] and c[w[:-1]] > c[w]:
            c[w[:-1]] += c.pop(w)
    for w in list(c):
        if len(w) < 3 or w in STOP or w in ('tf', 'tff', 'mofo', 'ohh', 'mmhm', 'mhm', 'yey', 'mofoo'): c.pop(w)
    return c.most_common(n)

def count_re(pat, flags=re.I):
    r = re.compile(pat, flags); out = [0, 0]
    for o in text_msgs:
        out[o['s']] += len(r.findall(o['c']))
    return out

def first_re(pat, flags=re.I, who=None, after=0):
    r = re.compile(pat, flags)
    for i, o in enumerate(msgs):
        if o['k'] == 0 and o['t'] >= after and (who is None or o['s'] == who) and r.search(o['c']):
            return i
    return None

def idx_at(ts_str):
    t = datetime.datetime.strptime(ts_str, '%Y-%m-%d %H:%M:%S').timestamp()
    for i, o in enumerate(msgs):
        if o['t'] >= t - 1: return i
    return None

# ---------- stats ----------
S = {}
S['names'] = NAMES
S['total'] = N
S['per'] = [sum(1 for o in msgs if o['s'] == k) for k in (0, 1)]
S['words'] = [sum(len(o['c'].split()) for o in text_msgs if o['s'] == k) for k in (0, 1)]
S['chars'] = [sum(len(o['c']) for o in text_msgs if o['s'] == k) for k in (0, 1)]
S['avgLen'] = [round(S['words'][k] / max(1, sum(1 for o in text_msgs if o['s'] == k)), 2) for k in (0, 1)]
d0, d1 = dt(msgs[0]).date(), dt(msgs[-1]).date()
S['start'], S['end'] = msgs[0]['t'], msgs[-1]['t']
S['spanDays'] = (d1 - d0).days + 1

daily = collections.OrderedDict()
d = d0
while d <= d1:
    daily[d] = [0, 0]; d += datetime.timedelta(days=1)
for o in msgs:
    daily[dt(o).date()][o['s']] += 1
S['daily'] = [[d.isoformat(), v[0], v[1]] for d, v in daily.items()]
S['activeDays'] = sum(1 for v in daily.values() if sum(v))
# streak
best = cur = 0
for v in daily.values():
    cur = cur + 1 if sum(v) else 0; best = max(best, cur)
S['streak'] = best
busiest = max(daily.items(), key=lambda kv: sum(kv[1]))
S['busiest'] = [busiest[0].isoformat(), sum(busiest[1])]
quietest = min(((d, v) for d, v in daily.items() if sum(v)), key=lambda kv: sum(kv[1]))
S['quietest'] = [quietest[0].isoformat(), sum(quietest[1])]

# hour x weekday
hm = [[0] * 24 for _ in range(7)]
hours = [[0] * 24, [0] * 24]
for o in msgs:
    x = dt(o); hm[x.weekday()][x.hour] += 1; hours[o['s']][x.hour] += 1
S['heat'] = hm
S['hours'] = hours
S['night'] = [sum(1 for o in msgs if o['s'] == k and dt(o).hour < 5) for k in (0, 1)]

# conversation starters / reply times / bursts
GAP = 3 * 3600
starts = [0, 0]; enders = [0, 0]; reply = [[], []]; turns = [0, 0]
for i, o in enumerate(msgs):
    if i == 0 or o['t'] - msgs[i - 1]['t'] > GAP:
        starts[o['s']] += 1
        if i: enders[msgs[i - 1]['s']] += 1
    if i and msgs[i - 1]['s'] != o['s']:
        turns[o['s']] += 1
        gap = o['t'] - msgs[i - 1]['t']
        if gap < 6 * 3600: reply[o['s']].append(gap)
    elif i == 0: turns[o['s']] += 1
S['starters'] = starts
S['enders'] = enders
S['replyMedian'] = [round(statistics.median(r), 1) for r in reply]
S['replyFast'] = [round(100 * sum(1 for g in r if g <= 10) / len(r), 1) for r in reply]
S['burst'] = [round(S['per'][k] / turns[k], 2) for k in (0, 1)]
# longest monologue
best = (0, 0, 0); run = 1
for i in range(1, N):
    run = run + 1 if msgs[i]['s'] == msgs[i - 1]['s'] else 1
    if run > best[0]: best = (run, i - run + 1, msgs[i]['s'])
S['monologue'] = list(best)
# longest silence
gaps = [(msgs[i]['t'] - msgs[i - 1]['t'], i) for i in range(1, N)]
g = max(gaps)
S['silence'] = [round(g[0] / 3600, 1), g[1]]

# monthly
mon = collections.OrderedDict()
for o in msgs:
    k = dt(o).strftime('%Y-%m'); mon.setdefault(k, [0, 0]); mon[k][o['s']] += 1
S['monthly'] = [[k] + v for k, v in mon.items()]

# words & emoji
S['topWords'] = [top_words(0), top_words(1)]
em = [collections.Counter(), collections.Counter()]
for o in text_msgs:
    for e in EMOJI.findall(o['c']):
        if e not in '\u2640\u2642': em[o['s']][e] += 1
S['emoji'] = [em[0].most_common(15), em[1].most_common(15)]
S['emojiTotal'] = [sum(em[0].values()), sum(em[1].values())]

# signature phrases
S['phrases'] = [
    ['“fuck u” (affectionately)', count_re(r'\bf+u+c*k+\s*(u+|you+)\b')],
    ['“fuck off”', count_re(r'\bf+u+c*k+\s*o+f+\b')],
    ['mofo', count_re(r'\bmo+fo+\b')],
    ['tf / wtf', count_re(r'\b(w?t+f+)\b')],
    ['laughs (AHAHA, lmao, lol)', count_re(r'(a?(ha){2,}h?|\blmf?a+o+\b|\blo+l+\b|😂|🤣)')],
    ['😭', count_re('😭')],
    ['love u / ily', count_re(r'\b(lo+v+e*|lu+b+)\s*(u+|you+|ya+)\b|\bily+\b')],
    ['idk', count_re(r'\bidk+\b')],
    ['gng', count_re(r'\bgng\b')],
    ['sry / sorry', count_re(r'\bs+o*r+y+\b')],
    ['fs / fr', count_re(r'\b(fs+|fr+)\b')],
    ['ummm', count_re(r'\bu+m{2,}\b')],
    ['cute', count_re(r'\bcu+te+\b')],
    ['dumm / dummahh', count_re(r'\bdu+m+(a+h*|e+r|e+st)?\b')],
    ['vro', count_re(r'\bvro+\b')],
    ['essentially', count_re(r'\bessentially+\b')],
    ['mofolofo', count_re(r'\bmo+fo+lo+f+o+\b|\bmofolfo+\b')],
    ['lessgooo', count_re(r'\bless+go+\b')],
    ['ummaahh 💋', count_re(r'\bu+m+a+h+\b|\bumm+a+h+\b')],
    ['issoke', count_re(r'\bis+o+k+e*\b')],
    ['miss u', count_re(r'\bmi+s+\s*(u+|you+|ya+)\b')],
]
S['manglish'] = [
    [w, count_re(p)] for w, p in [
        ('enthaa / endhaa', r'\b(e+n+(t|d)h?a+|enthu(vaa+)?|endh?u)\b'),
        ('illa', r'\bi+l+a+\b'), ('nee', r'\bnee+\b'), ('njaan', r'\bnja+n+\b'),
        ('ende', r'\bende+\b'), ('appi', r'\bappi+\b'), ('alle', r'\balle+\b'),
        ('pedi', r'\bpedi+\b'), ('mone / mole', r'\b(mone+|mole+)\b'), ('poda / podi', r'\bpod(a|i)+\b'),
    ]]

# media & calls
calls = [o for o in msgs if o['k'] == 5]
done = [o for o in calls if o['x'][0] > 0]
S['calls'] = {
    'count': len(done), 'audio': sum(1 for o in done if not o['x'][1]), 'video': sum(1 for o in done if o['x'][1]),
    'missed': sum(1 for o in calls if o['x'][2] or o['x'][0] == 0),
    'hours': round(sum(o['x'][0] for o in done) / 3600, 1),
    'longest': sorted([[o['x'][0], msgs.index(o), o['x'][1]] for o in done], reverse=True)[:5],
}
cm = collections.OrderedDict((k, 0) for k in mon)
for o in done: cm[dt(o).strftime('%Y-%m')] += o['x'][0] / 3600
S['callMonthly'] = [[k, round(v, 1)] for k, v in cm.items()]
S['media'] = {
    'reels': [sum(1 for o in msgs if o['k'] == 1 and o['s'] == k) for k in (0, 1)],
}
own = collections.Counter(o['x'][2] for o in msgs if o['k'] == 1 and o['x'][2])
S['memeAccounts'] = own.most_common(8)
rc = [collections.Counter(), collections.Counter()]
for o in msgs:
    for e, a in o.get('r', []): rc[a][e] += 1
S['reactions'] = [rc[0].most_common(6), rc[1].most_common(6)]
S['editedCount'] = [sum(1 for o in msgs if o['e'] and o['s'] == k) for k in (0, 1)]

# essays
essays = sorted(range(N), key=lambda i: -len(msgs[i]['c']) if msgs[i]['k'] == 0 else 0)
seen = []
for i in essays:
    if any(difflib.SequenceMatcher(None, msgs[i]['c'][:200], msgs[j]['c'][:200]).ratio() > 0.7 for j in seen): continue
    if '\\[' in msgs[i]['c'] or 'The image shows' in msgs[i]['c'] or SPICY.search(msgs[i]['c']): continue  # skip pasted homework & private stuff
    seen.append(i)
    if len(seen) == 4: break
S['essays'] = seen

# before / after Sep 4
ASK = idx_at('2026-09-04 14:12:32')
t_ask = msgs[ASK]['t']
def rate(sel):
    ds = {dt(o).date() for o in sel}; return round(len(sel) / max(1, len(ds)))
before = [o for o in msgs if o['t'] < t_ask]; after = [o for o in msgs if o['t'] >= t_ask]
lov = re.compile(r'\b(lo+v+e*|lu+b+)\s*(u+|you+|ya+)\b|\bily+\b', re.I)
cnt = lambda sel, r: sum(1 for o in sel if o['k'] == 0 and r.search(o['c']))
S['beforeAfter'] = {
    'perDay': [rate(before), rate(after)],
    'love': [cnt(before, lov), cnt(after, lov)],
    'callHours': [round(sum(o['x'][0] for o in done if o['t'] < t_ask) / 3600, 1), round(sum(o['x'][0] for o in done if o['t'] >= t_ask) / 3600, 1)],
    'days': [(dt(msgs[ASK]).date() - d0).days, (d1 - dt(msgs[ASK]).date()).days + 1],
}

# ---------- extra analysis ----------
# reply-speed distribution
BUCKETS = [(5, '< 5s'), (30, '5–30s'), (60, '30s–1m'), (300, '1–5m'), (1800, '5–30m'), (3600, '30m–1h'), (6 * 3600, '1–6h')]
S['replyBuckets'] = [b[1] for b in BUCKETS]
S['replyDist'] = []
for k in (0, 1):
    row = [0] * len(BUCKETS)
    for g_ in reply[k]:
        for bi, (lim, _) in enumerate(BUCKETS):
            if g_ < lim: row[bi] += 1; break
    S['replyDist'].append(row)

# weekday totals per person
wd = [[0] * 7, [0] * 7]
for o in msgs: wd[o['s']][dt(o).weekday()] += 1
S['weekday'] = wd

# conversations ("sessions": a new one starts after 20 min of quiet)
SG = 20 * 60
sess = []; st = 0
for i in range(1, N + 1):
    if i == N or msgs[i]['t'] - msgs[i - 1]['t'] > SG:
        sess.append((st, i - 1)); st = i
lens = [b - a + 1 for a, b in sess]
durs = [(msgs[b]['t'] - msgs[a]['t'], a, b - a + 1) for a, b in sess]
lng = max(durs)
S['sessions'] = {
    'count': len(sess), 'medianMsgs': statistics.median(lens),
    'avgMins': round(statistics.mean(d[0] for d in durs) / 60, 1),
    'longest': [round(lng[0] / 3600, 1), lng[1], lng[2]],
    'biggest': max((n, a) for a, b in sess for n in [b - a + 1]),
}

# who has the first / last word of each "day" (days roll over at 5am)
fl = [[0, 0], [0, 0]]
byday = collections.OrderedDict()
for o in msgs:
    k = (dt(o) - datetime.timedelta(hours=5)).date()
    byday.setdefault(k, []).append(o['s'])
for v in byday.values():
    fl[0][v[0]] += 1; fl[1][v[-1]] += 1
S['firstLast'] = fl

# questions, caps-lock yelling
q = [0, 0]; caps = [0, 0]; capsBase = [0, 0]
for o in text_msgs:
    q[o['s']] += o['c'].count('?')
    L_ = [ch for ch in o['c'] if ch.isalpha()]
    if len(L_) >= 4:
        capsBase[o['s']] += 1
        if all(ch.isupper() for ch in L_): caps[o['s']] += 1
S['questions'] = q
S['caps'] = caps
S['capsPct'] = [round(100 * caps[k] / max(1, capsBase[k]), 1) for k in (0, 1)]

# the most stretched-out words ever ("noooooooo")
idx_of = {id(o): i for i, o in enumerate(msgs)}
stretch = []
for o in text_msgs:
    for mm in re.finditer(r"\b\w*([a-zA-Z])\1{5,}\w*", o['c']):
        stretch.append((len(mm.group(0)), mm.group(0), idx_of[id(o)], o['s']))
stretch.sort(reverse=True)
seenw = set(); S['stretch'] = []
for L_, w_, i_, s_ in stretch:
    key = squash(w_)
    if key in seenw: continue
    seenw.add(key); S['stretch'].append([w_[:60] + ('…' if len(w_) > 60 else ''), L_, i_, s_])
    if len(S['stretch']) == 6: break

# nicknames & affection
S['nicknames'] = [[l, count_re(p)] for l, p in [
    ('pookie', r'\bpookie+s?\b'), ('baby / babe', r'\bbab(y+|e+|ee+)\b'), ('cutie', r'\bcutie+\w*'),
    ('sweetie / sweetheart', r'\bsweet(ie|heart|y)\w*'), ('honey', r'\bhoney\b'), ('dummah', r'\bdummah+\b'),
    ('weirdo', r'\bweirdo+\b'), ('boi', r'\bboi+\b'), ('mofo', r'\bmo+fo+\b'), ('vro', r'\bvro+\b'),
]]
S['affection'] = [[e, l, count_re(p)] for e, l, p in [
    ('🥺', 'miss u', r'\bmi+s+\s*(u+|you+|ya+)\b'), ('❤️', 'love u', r'\b(lo+v+e*|lu+b+)\s*(u+|you+|ya+)\b|\bily+\b'),
    ('😘', 'kisses', r'\bkis+(es|y)?\b|😘|😚|💋'), ('🫂', 'hugs', r'\bhu+g+s*\b|🫂'),
    ('🌙', 'goodnight', r'\bgood\s*ni+g+h?t+|\bgn+\b|\bnight night\b|\bnini\b'), ('☀️', 'good morning', r'\bgood\s*mo+rning|\bgm+\b'),
    ('😍', 'cute / pretty', r'\bcu+te+\b|\bpre+t+y+\b|\bbeautiful\b|\bhandsome\b'), ('😤', 'hate u', r'\bha+te+\s*(u+|you+)\b'),
    ('🙏', 'please', r'\bplea+se+\b|\bpl+s+\b|\bplz+\b'), ('🙇', 'sorry', r'\bs+o+r+y+\b|\bsry+\b'),
]]
# what we talk about
S['topics'] = [[e, l, count_re(p)] for e, l, p in [
    ('😴', 'sleep', r'\bsle+e*p\w*|\bnap\w*|\btired\b|\bsleepy\b'),
    ('🍜', 'food', r'\beat(ing|en)?\b|\bfood\b|\bhungry\b|\bdinner\b|\blunch\b|\bbreakfast\b|\bpizza\b|\bchicken\b|\bbiryani\b|\bsnack\w*'),
    ('📚', 'school', r'\bexams?\b|\btests?\b|\bhomework\b|\bclass(es)?\b|\bschool\b|\bstudy\w*|\bteacher\w*|\bassignment\w*'),
    ('👩', 'mom', r'\bmom\b|\bmum\b|\bmommy\b|\bamma\b|\bmother\b'),
    ('🎮', 'games', r'\bgames?\b|\bgaming\b|\bplay(ing)?\b|\bminecraft\b|\bvalorant\b|\broblox\b'),
    ('🎵', 'music', r'\bsongs?\b|\bmusic\b|\bspotify\b|\balbum\b|\bsinging\b'),
    ('🎬', 'movies & shows', r'\bmovies?\b|\bshow\b|\bepisode\b|\banime\b|\bnetflix\b|\bseries\b'),
    ('🏳️‍🌈', '“gay”', r'\bga+y+\b|\bgae\b'),
    ('💀', 'dying / dead', r'\bdying\b|\bdead\b|\bdie\b|💀'),
    ('😩', 'bored', r'\bbored\b|\bboring\b'),
]]

# reels per month
rm = collections.OrderedDict((k, [0, 0]) for k in mon)
for o in msgs:
    if o['k'] == 1: rm[dt(o).strftime('%Y-%m')][o['s']] += 1
S['reelMonthly'] = [[k] + v for k, v in rm.items()]

# word of the month: words used way more that month than the rest of the time
import math
mw = collections.defaultdict(collections.Counter); allw = collections.Counter()
for o in text_msgs:
    k = dt(o).strftime('%Y-%m')
    for w in WORD.findall(o['c']):
        w = squash(w)
        if len(w) < 3 or w in STOP or w.startswith(('aha', 'hah', 'hha')): continue
        mw[k][w] += 1; allw[w] += 1
tot_all = sum(allw.values()); S['wordOfMonth'] = []
for k in mon:
    c = mw[k]; tm = sum(c.values()) or 1
    sc = []
    for w, n in c.items():
        if n < 12: continue
        rest = allw[w] - n
        score = (n / tm) / ((rest + 2) / max(1, tot_all - tm)) * math.log(n)
        sc.append((score, w, n))
    sc.sort(reverse=True)
    S['wordOfMonth'].append([k, [[w, n] for _, w, n in sc[:5]]])

# ================= INSIDE JOKES & FUN ANALYSIS =================
def hits_re(pat, flags=re.I):
    r = re.compile(pat, flags); out = []
    for i, o in enumerate(msgs):
        if o['k'] == 0 and o['c'] and r.search(o['c']): out.append(i)
    return out

# catchphrases: [emoji, label, pattern, blurb] -> counts per person, first + a few examples
JOKES = [
    ('🤧', '“cough cough”', r'\bcough\s*cough', 'Manu’s way of saying “I’m talking about you” without saying it.'),
    ('🐊', '“denial is a river in Egypt”', r'denial is a river', 'Gayathri’s go-to when someone won’t admit something.'),
    ('🕵️', '“who lied to u”', r'\bwho lied to (u|you)', 'The official response to any compliment one of you gives yourself.'),
    ('🏆', '“u da real ___”', r'\bu da real\b', 'You’re not a donkey. U da REAL donkey.'),
    ('💔', '“tryna get rid of me”', r'get rid of me|want me gone', 'Said every single time someone suggests sleeping, eating or studying.'),
    ('😞', '“u hate me”', r'\bu (jus |just )?hate me\b|\byou hate me\b', 'Answer is always “I don’t 🥺”.'),
    ('🤨', '“tf is that supposed to mean”', r'(is )?that supposed to mean', 'The eyebrow raise, in text form.'),
    ('😏', '“sucks to be u”', r'sucks to be (u|you)', 'Sympathy levels: zero.'),
    ('💯', '“fs fs”', r'\bfs fs\b', 'For sure. For sure.'),
    ('🫡', '“trust”', r'^\s*trust+\s*$|\btrust+ me\b', 'Said right before something that should absolutely not be trusted.'),
    ('🙏', '“istg”', r'\bistg\b', 'I swear to god. Many, many times.'),
    ('🫏', 'donkey', r'\bdonkey', 'A term of endearment, apparently.'),
    ('🐒', '“mofolofo”', r'\bmo+fo+lo+f+o+\b|\bmofolfo+\b', 'Mofo, upgraded. The pet name that took over the autumn and named this whole website.'),
    ('🚀', '“lessgooo”', r'\bless+go+\b', 'The official sound of “u ate?” “yes”. Also of literally any good news.'),
    ('💋', '“ummaahh”', r'\bu+m+a+h+\b|\bumm+a+h+\b', 'A kiss, Malayalam style. Typed instead of sent.'),
    ('🪙', '“gok gok”', r'\bgok+\b', 'A unit of measurement. “A trillion billion gok gok kisses.” Nobody knows what it means.'),
    ('🤪', '“i was crazy once”', r'i was crazy once', 'Manu starts it. Gayathri finishes it: “wym was? u still is.”'),
    ('🔢', '67', r'(?<![\d.])67(?![\d.%])', 'Six seven. Battery at 67. 67 bfs. 2.67%. It was never funny and it was always funny.'),
    ('🍬', '“diabetic”', r'\bdia?bet(ic|ics)\b', 'What you say when the other one is being way too sweet. Insulin not included.'),
    ('🌀', '“huss huss”', r'\bhus+\b', 'Manu’s battle cry from late November. Context: unclear. Energy: immaculate.'),
    ('🤝', '“issoke”', r'\bis+o+k+e*\b', 'It’s okay, compressed. Said after every single apology.'),
    ('🍽️', '“u ate?”', r'\bu ate\b|\bdid u eat\b|\bu eat(en)?\?', 'The daily wellness check. Correct answer: “yes”. Correct reaction: “lessgoo”.'),
]
S['jokes'] = []
for e, l, pat, blurb in JOKES:
    h = hits_re(pat)
    if not h: continue
    per = [sum(1 for i in h if msgs[i]['s'] == k) for k in (0, 1)]
    step = max(1, len(h) // 6)
    S['jokes'].append([e, l, blurb, per, h[0], h[::step][:6]])

# "u da real ___" fill-ins
uda = collections.Counter()
for o in text_msgs:
    for mm in re.finditer(r"\bu da (real|dummest|biggest|most) (\w+)", o['c'], re.I):
        uda[(mm.group(1).lower() + ' ' + squash(mm.group(2))) if mm.group(1).lower() != 'real' else squash(mm.group(2))] += 1
S['udaReal'] = uda.most_common(14)

# the theme wars and the nickname war
S['themes'] = []
for i, o in enumerate(msgs):
    mm = re.match(r'(?:You|gayuchii) changed the theme to (.+)$', o['c'])
    if mm: S['themes'].append([i, o['s'], mm.group(1).strip()])
S['nicks'] = []
for i, o in enumerate(msgs):
    mm = re.match(r'(?:You|gayuchii) set (your|their own|her|his) nickname to (.+?)\.?$', o['c'])
    if mm:
        target = o['s'] if mm.group(1) in ('their own',) else (0 if o['c'].startswith('gayuchii set your') else (1 - o['s']))
        if o['c'].startswith('You set your'): target = 0
        S['nicks'].append([i, o['s'], target, mm.group(2).strip()])

# laughs
laughs = [[0, 0], [0, 0]]; best_laugh = [0, 0, 0]
LAUGH = re.compile(r'(?i)\b(?:a?h+a+){3,}h*\b|\blo+l+\b|\blma+o+\b|😂|🤣')
for i, o in enumerate(msgs):
    if o['k'] != 0 or not o['c']: continue
    ms = LAUGH.findall(o['c'])
    if ms:
        laughs[o['s']][0] += len(ms)
        for mm in re.finditer(r'(?i)\b(?:a?h+a+){3,}h*\b', o['c']):
            laughs[o['s']][1] += 1
            if len(mm.group(0)) > best_laugh[0]: best_laugh = [len(mm.group(0)), i, o['s']]
S['laughs'] = {'total': [l[0] for l in laughs], 'ahaha': [l[1] for l in laughs], 'longest': best_laugh}

# goodnight lies: said goodnight, then kept texting for 15+ more messages within the hour
GN = re.compile(r'\bgood\s*ni+g+h?t+|\bgn+\b|\bnight night\b|\bgoing to sleep\b|\bgonna sleep\b|\bgo(ing)? sleep\b', re.I)
gn_total = [0, 0]; gn_lies = [0, 0]; worst = [0, 0, 0]
last_gn = -10**9
for i, o in enumerate(msgs):
    if o['k'] == 0 and o['c'] and GN.search(o['c']) and o['t'] - last_gn > 1800:
        last_gn = o['t']; gn_total[o['s']] += 1
        n_after = 0; j = i + 1
        while j < N and msgs[j]['t'] - o['t'] < 3600:
            if msgs[j]['s'] == o['s']: n_after += 1
            j += 1
        if n_after >= 15:
            gn_lies[o['s']] += 1
            if n_after > worst[0]: worst = [n_after, i, o['s']]
S['gnLies'] = {'total': gn_total, 'lies': gn_lies, 'worst': worst}

# "brb" / "be back in a sec": how long did it really take?
BRB = re.compile(r'\bbrb+\b|\bbe back in a (sec|min)|\bbe right back\b|\bgimme a (sec|min)\b|\bone (sec|min)\b|\b1 (sec|min)\b', re.I)
brb = [[], []]
for i, o in enumerate(msgs):
    if o['k'] == 0 and o['c'] and BRB.search(o['c']):
        j = i + 1
        while j < N and msgs[j]['s'] != o['s']: j += 1
        if j < N and msgs[j]['t'] - o['t'] < 6 * 3600: brb[o['s']].append(msgs[j]['t'] - o['t'])
S['brb'] = [[len(b), round(statistics.median(b) / 60, 1) if b else 0, round(max(b) / 60) if b else 0] for b in brb]

# mood ring: sweet vs salty words per day
SWEET = re.compile(r'\blo+v+e*\s*(u+|you+)|\bily\b|\bmi+s+\s*(u+|you+)|\bcu+te+\b|\bpre+t+y+\b|\bbab(y+|e+)\b|\bpookie|❤|🥰|😍|😘|💕|💖|💗|🫶|🥹|\bkis+(es)?\b|\bhu+g+s?\b', re.I)
SALTY = re.compile(r'\bha+te+\s*(u+|you+)|\bfuck off\b|\bstfu\b|\bannoying\b|\bmad\b|\bangry\b|\bupset\b|\bs+o+r+y+\b|\bsry+\b|😞|😔|💔|😢|🙁|😤|😑|🙄', re.I)
md = collections.OrderedDict()
for o in text_msgs:
    k = dt(o).date().isoformat(); v = md.setdefault(k, [0, 0, 0])
    v[0] += len(SWEET.findall(o['c'])); v[1] += len(SALTY.findall(o['c'])); v[2] += 1
S['moodDaily'] = [[k] + v for k, v in md.items()]
mm_ = collections.OrderedDict()
for k, v in md.items():
    m_ = mm_.setdefault(k[:7], [0, 0, 0]); m_[0] += v[0]; m_[1] += v[1]; m_[2] += v[2]
S['moodMonthly'] = [[k] + v for k, v in mm_.items()]
big = [(k, v) for k, v in md.items() if v[2] >= 150]
S['sweetDays'] = [[k, v[0], v[2]] for k, v in sorted(big, key=lambda kv: -kv[1][0] / kv[1][2])[:4]]
S['saltyDays'] = [[k, v[1], v[2]] for k, v in sorted(big, key=lambda kv: -kv[1][1] / kv[1][2])[:4]]

# one-word replies ("dry texting") and the k/ok count
dry = [[0, 0], [0, 0]]
for o in text_msgs:
    dry[o['s']][1] += 1
    if re.fullmatch(r'\s*(k+|ok+|okay+|oki+e*|hm+|mhm+|mm+h?m*|ye+|yea+h*|ya+|sure|cool|nice|fine|alr|aight)\s*[.!]?\s*', o['c'], re.I): dry[o['s']][0] += 1
S['dry'] = [round(100 * d[0] / max(1, d[1]), 1) for d in dry]

# the hour of the most "love u"s, and hour personalities
lh = [[0] * 24, [0] * 24]
LOVE = re.compile(r'\b(lo+v+e*|lu+b+)\s*(u+|you+|ya+)\b|\bily+\b', re.I)
for o in text_msgs:
    if LOVE.search(o['c']): lh[o['s']][dt(o).hour] += 1
S['loveHours'] = lh

# question pairs for the "who would say it" & "finish the phrase" games are built client side

# ================= ROUND 3: the long view =================
months = list(mon)
mkey = lambda o: dt(o).strftime('%Y-%m')
def monthly_re(pat):
    r = re.compile(pat, re.I); out = collections.OrderedDict((k, [0, 0]) for k in months)
    for o in text_msgs: out[mkey(o)][o['s']] += len(r.findall(o['c']))
    return [[k] + v for k, v in out.items()]
# how "mofo" grew into "mofolofo"
S['mofoEvo'] = {'mofo': monthly_re(r'\bmo+fo+\b(?!lo)'), 'mofolofo': monthly_re(r'\bmo+fo+lo+f+o+\b|\bmofolfo+\b')}
S['loveMonthly'] = monthly_re(r'\b(lo+v+e*|lu+b+)\s*(u+|you+|ya+)\b|\bily+\b')
S['kissMonthly'] = monthly_re(r'\bu+m+a+h+\b|\bumm+a+h+\b|😘|😚|💋|\bkis+(es|y)?\b')

# "love u" -> how fast does "love u too" come back?
LOVE_ANY = re.compile(r'\b(lo+v+e*|lu+b+)\s*(u+|you+|ya+)\b|\bily+\b', re.I)
back = [[], []]; unanswered = [0, 0]; last_l = -10**9
for i, o in enumerate(msgs):
    if o['k'] or not LOVE_ANY.search(o['c']) or o['t'] - last_l < 120: continue
    last_l = o['t']; j = i + 1; got = None
    while j < N and msgs[j]['t'] - o['t'] < 1800:
        if msgs[j]['s'] != o['s'] and msgs[j]['k'] == 0 and LOVE_ANY.search(msgs[j]['c']): got = msgs[j]['t'] - o['t']; break
        j += 1
    if got is None: unanswered[o['s']] += 1
    else: back[1 - o['s']].append(got)
S['loveBack'] = {'n': [len(b) for b in back], 'median': [round(statistics.median(b)) if b else 0 for b in back],
                 'pct': [round(100 * len(back[1 - k]) / max(1, len(back[1 - k]) + unanswered[k])) for k in (0, 1)]}

# sorry storms: 4+ apologies within half an hour, and how long until a "love u" fixes it
SORRY = re.compile(r'\bs+o+r+y+\w*|\bsry+\b|\bmb\b|\bmy bad\b', re.I)
storms = []; cur = []
for i, o in enumerate(msgs):
    if o['k'] == 0 and SORRY.search(o['c']):
        if cur and o['t'] - msgs[cur[-1]]['t'] > 1800:
            if len(cur) >= 4: storms.append(cur)
            cur = []
        cur.append(i)
if len(cur) >= 4: storms.append(cur)
fix = []
for st_ in storms:
    end = st_[-1]; j = end + 1
    while j < N and msgs[j]['t'] - msgs[end]['t'] < 12 * 3600:
        if msgs[j]['k'] == 0 and LOVE_ANY.search(msgs[j]['c']): fix.append((msgs[j]['t'] - msgs[st_[0]]['t'], st_[0], len(st_))); break
        j += 1
biggest = max(storms, key=len) if storms else [0]
S['storms'] = {'count': len(storms), 'fixed': len(fix), 'medianMins': round(statistics.median(f[0] for f in fix) / 60) if fix else 0,
               'biggest': [len(biggest), biggest[0]], 'who': [sum(1 for st_ in storms for i in st_ if msgs[i]['s'] == k) for k in (0, 1)]}

# how much Malayalam sneaks in, month by month
ML = re.compile(r'\b(enth?a+|endh?a+|ntha+|illa+|nee+|njaa?n|njangal|ende|ninde|ninakk?|enikk?|alle+|venda+|poyi|pooy\w*|poda+|podi+|para+|cheyy\w*|cheyth\w*|aano|ano|ippo+|avide|ivide|kochee?|mole+|mone+|pinne|undo+|und|undaa\w*|sheri|shey+|paavam|patti|kore+|mathi|onnum|aayi|aakki|varum|vannu|pokko|vaa+|ennaa?|ithu|athu|avan|aval|kazhich\w*|kayich\w*|ariyilla|ariyaam|nokk\w*|chodich\w*|parayu\w*|appi\w*|kidakk\w*|urang\w*)\b', re.I)
mlm = collections.OrderedDict((k, [0, 0]) for k in months)
for o in text_msgs:
    v = mlm[mkey(o)]; v[1] += 1
    if ML.search(o['c']): v[0] += 1
S['malayalamPct'] = [[k, round(100 * a / max(1, b), 1)] for k, (a, b) in mlm.items()]
S['malayalamTotal'] = sum(1 for o in text_msgs if ML.search(o['c']))

# the cast of imaginary characters
S['cast'] = []
for e, nm, pat, blurb in [
    ('🧌', 'Larry', r'\blarry\b', 'Steals toes at night. Knows spells. Gayathri loves him, Manu hates him. Possibly also “Larry Trotter”.'),
    ('💅', 'Stacy', r'\bstacy+\b', 'Whoever is being dramatic, judgmental or nasty that day. Usually Gayathri, according to Manu.'),
    ('👵', 'Patricia', r'\bpatricia\b', 'Stacy’s rival. Whoever is being stupid that day. Usually Manu, according to Gayathri.'),
]:
    h = hits_re(pat)
    if h: S['cast'].append([e, nm, blurb, [sum(1 for i in h if msgs[i]['s'] == k) for k in (0, 1)], h[0], h[::max(1, len(h) // 8)][:8]])

# check-ins: "u ate?"
S['ate'] = count_re(r'\bu ate\b|\bdid u eat\b|\bu eat(en)?\?')

# call habits: what time calls start, and the late-night marathons
ch = [0] * 24
for o in done: ch[dt(o).hour] += 1
S['callHours'] = ch
S['callsAfterMidnight'] = sum(1 for o in done if dt(o).hour < 5)

# the most "everything" day of every month (for the chapters)
S['monthBest'] = []
for k in months:
    days = [(d, v) for d, v in daily.items() if d.strftime('%Y-%m') == k]
    b = max(days, key=lambda kv: sum(kv[1]))
    S['monthBest'].append([k, b[0].isoformat(), sum(b[1])])

# the love jar: sweet messages that are safe to pull out at random
S['spicy'] = SPICY.pattern
SWEET_LINE = re.compile(r'\blo+v+e*\s*(u+|you+)|\bmi+s+\s*(u+|you+)|\bcu+te+|\bpre+t+y+|\bbeautiful|\bhapp(y|iest)|\bsweet|\bmah (baby|gf|bf|everything)|\bmy (baby|gf|bf|everything)|\bproud of', re.I)
jar = [i for i, o in enumerate(msgs) if o['k'] == 0 and 28 <= len(o['c']) <= 260 and SWEET_LINE.search(o['c']) and not SPICY.search(o['c']) and '\\[' not in o['c']]
step = max(1, len(jar) // 500)
S['loveJar'] = jar[::step][:500]

# ---------- chapters: one per month, written after reading the chat ----------
CHAPTERS = {
    '2026-04': ('Yoooo', 'Two strangers and one “Yoooo”. Two days later they send 2,000 messages in a single day. April runs on “cough cough”, “noob” and “legit”.'),
    '2026-05': ('Getting to know you', 'Exams, labs, lizards, “wdym” and “gtk”. Still just friends. Officially.'),
    '2026-06': ('The confession', 'The quietest month, until June 18: “So like I still pretty much like you…” followed by “Aight the thinggg iss i like u tooooo”.'),
    '2026-07': ('Turning it up', 'The messages triple overnight. “mmhm” 141 times, “idiot” 68 times, and a lot of kidnapping threats.'),
    '2026-08': ('Stacy & Patricia', 'Onam, coconuts and “wotah”. Stacy and Patricia are born, the calls start, and Gayathri says “i wanna meet u irl”.'),
    '2026-09': ('Official', 'Sep 4: “will u be my bf????”. Sep 12: the first “love u” and the loudest day ever. Suddenly everyone is a “girlfriend” or a “boyfrenn”.'),
    '2026-10': ('Mofolofo season', 'The peak. 91 hours on calls, a 5h 49m call into the one-month anniversary, “appi” more than 500 times, the nickname war, and mofo evolves into mofolofo.'),
    '2026-11': ('Busy, still ours', 'Studying takes over and the chat gets quieter, but not colder: the trust talk, the exam results, Manu’s YouTube robot, buffalo facts and “huss huss”.'),
    '2026-12': ('100 days', 'Deadlines, “u ate?”, “lessgooo” every five minutes, “I like u for uuuu”, and on Dec 13: one hundred days official.'),
}
S['chapters'] = [[k] + list(CHAPTERS.get(k, ('To be continued', 'Still being written.'))) for k in months]

# ---------- milestones ----------
def fk(k, who=None):
    for i, o in enumerate(msgs):
        if o['k'] == k and (who is None or o['s'] == who) and (k != 5 or o['x'][0] > 0): return i
def fvid():
    for i, o in enumerate(msgs):
        if o['k'] == 5 and o['x'][1] and o['x'][0] > 0: return i
def nth(n): return n - 1 if n <= N else None
M = [
    ['👋', 'Where it all began', 0, '“Yoooo” — Manu slides in. Gayathri answers with even more o’s.'],
    ['📲', 'First meme sent', fk(1), 'The beginning of a ' + str(sum(S['media']['reels'])) + '-reel exchange program.'],
    ['🧸', 'First “pookie”', first_re(r'pookie'), 'The pet names arrive early.'],
    ['😤', 'First “mofo”', first_re(r'\bmo+fo+\b'), 'A term of endearment is born.'],
    ['📞', 'First real call', fk(5), 'Voices, finally.'],
    ['🎥', 'First video call', fvid(), 'Face to face (sort of).'],
    ['💌', 'The confession', idx_at('2026-06-18 17:08:41'), '“So like I still pretty much like you…” — “Aight the thinggg iss i like u tooooo”'],
    ['💯', 'Message #50,000', nth(50000), 'Halfway to six figures.'],
    ['💯', 'Message #100,000', nth(100000), 'Six figures. Of mostly “fuck u”.'],
    ['💍', 'Official!', ASK, '“will u be my bf????” … “Bruhh… Like I was gonna ask” … “Yes”'],
    ['❤️', 'First “love u”', idx_at('2026-09-12 22:49:02'), 'Gayathri says it first. Then: “L word… too much… too soon?”'],
    ['🥰', '“love u too”', idx_at('2026-09-12 23:17:18'), 'Said back, embarrassed, at 11:17 pm.'],
    ['💯', 'Message #150,000', nth(150000), 'Still going.'],
    ['🗓️', 'One month official', first_re(r'.', after=datetime.datetime(2026, 10, 4, 5).timestamp()), 'Oct 4. Thirty days of “fuck u” with a boyfriend attached.'],
    ['🐒', 'Mofo evolves', first_re(r'\bmo+fo+lo+f+o+\b|\bmofolfo+\b'), 'The first “mofolofo”. It would be said ' + str(sum(sum(r[1:]) for r in S['mofoEvo']['mofolofo'])) + ' times.'],
    ['🚀', 'First “lessgooo”', first_re(r'\bless+go+\b'), 'The hype word of the season arrives.'],
    ['🗓️', 'Two months official', first_re(r'.', after=datetime.datetime(2026, 11, 4, 5).timestamp()), 'Nov 4. Still annoying each other, professionally.'],
    ['😳', '“Get a gf they said”', first_re(r'get a gf they said'), '“…NO ONE TOLD ME HOW PRETTY SHE WILL BE”'],
    ['🫶', 'The trust talk', first_re(r'u r mah every fucking thing', after=datetime.datetime(2026, 11, 14).timestamp()), 'A sad night turns into “i literally can’t go a day without u”.'],
    ['💯', 'Message #200,000', nth(200000), 'Two hundred thousand. Most couples don’t say that many words in a decade.'],
    ['🧸', '“I like u for uuuu”', first_re(r'i like u for u', after=datetime.datetime(2026, 12, 2).timestamp()), '“…and ur mood swings and shi all comes with u. And like idm it.”'],
    ['🗓️', 'Three months official', first_re(r'.', after=datetime.datetime(2026, 12, 4, 5).timestamp()), 'Dec 4. A whole season.'],
    ['💯', '100 days official', first_re(r'.', after=datetime.datetime(2026, 12, 13, 5).timestamp()), 'Dec 13. Triple digits.'],
    ['☎️', 'Longest call ever', S['calls']['longest'][0][1], f"{S['calls']['longest'][0][0] // 3600}h {S['calls']['longest'][0][0] % 3600 // 60}m on the phone."],
    ['📍', 'Latest in this export', N - 1, 'To be continued…'],
]
S['milestones'] = [m for m in M if m[2] is not None]

# ---------- compact messages ----------
# each: [deltaSeconds, sender, text, kind, extra?, edited?, reactions?]
out = []; prev = int(msgs[0]['t'])
for o in msgs:
    t = int(o['t']); row = [t - prev, o['s'], o['c'], o['k']]; prev = t
    x = o.get('x'); r = o.get('r')
    if x is not None or o['e'] or r:
        row.append(x if x is not None else 0)
    if o['e'] or r: row.append(1 if o['e'] else 0)
    if r: row.append(r)
    out.append(row)

with open(os.path.join(HERE, 'data.js'), 'w', encoding='utf-8') as f:
    f.write('window.T0=' + str(int(msgs[0]['t'])) + ';\n')
    f.write('window.STATS=' + json.dumps(S, ensure_ascii=False, default=str) + ';\n')
    f.write('window.MSGS=' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n')
print('messages', N, 'size', os.path.getsize(os.path.join(HERE, 'data.js')) // 1024, 'KB')
print(json.dumps({k: v for k, v in S.items() if k not in ('daily', 'heat', 'hours', 'topWords', 'milestones', 'monthly', 'callMonthly')}, ensure_ascii=False, default=str)[:4000])
print(S['topWords'][0][:30]); print(S['topWords'][1][:30])
