"""Builds site/data.js from the Instagram export (message_*.json in the parent folder).
Run:  python site/build.py
"""
import json, glob, collections, datetime, re, os, difflib, statistics, sys
sys.stdout.reconfigure(encoding="utf-8")

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.dirname(HERE)
ME, HER = 'mannnu__980', 'Gayathri'
NAMES = ['Manu', 'Gayathri']           # index 0 = Manu, 1 = Gayathri
SID = {ME: 0, HER: 1}

def fx(s):
    try: return s.encode('latin1').decode('utf8')
    except Exception: return s

def rel(uri):
    """'your_instagram_activity/.../photos/123.jpg' -> 'photos/123.jpg' (relative to the export folder)."""
    parts = uri.replace('\\', '/').split('/')
    p = '/'.join(parts[-2:])
    return p if os.path.exists(os.path.join(SRC, p)) else '!' + p   # '!' = file missing from export

raw = []
for f in glob.glob(os.path.join(SRC, 'message_*.json')):
    raw += json.load(open(f, encoding='utf-8'))['messages']
raw.sort(key=lambda m: m['timestamp_ms'])

# ---------- normalise ----------
SYS_ATTACH = {'You sent an attachment.', 'Gayathri sent an attachment.'}
msgs = []
for m in raw:
    s = SID.get(m['sender_name'], 0)
    t = m['timestamp_ms'] / 1000
    c = fx(m.get('content', ''))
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
    elif 'photos' in m: o['k'] = 2; o['x'] = [rel(p['uri']) for p in m['photos']]
    elif 'audio_files' in m:
        # instagram sometimes stores short video clips as "audio"
        o['k'] = 3; o['x'] = [rel(p['uri']) for p in m['audio_files']]
    elif 'videos' in m: o['k'] = 4; o['x'] = [rel(p['uri']) for p in m['videos']]
    elif 'gifs' in m: o['k'] = 6; o['x'] = [rel(p['uri']) for p in m['gifs']]
    elif c.startswith('You changed the theme') or c.startswith('Gayathri changed the theme'):
        o['k'] = 8
    elif not c:
        continue
    if c in SYS_ATTACH and o['k'] == 0:
        o['k'] = 7; o['c'] = ''
    if 'reactions' in m:
        o['r'] = [[fx(r['reaction']) or '❤', SID.get(r['actor'], 0)] for r in m['reactions']]
    msgs.append(o)

N = len(msgs)
dt = lambda o: datetime.datetime.fromtimestamp(o['t'])
text_msgs = [o for o in msgs if o['k'] == 0 and o['c']]

# ---------- helpers ----------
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
    'voice': [sum(1 for o in msgs if o['k'] == 3 and o['s'] == k) for k in (0, 1)],
    'photos': [sum(1 for o in msgs if o['k'] == 2 and o['s'] == k) for k in (0, 1)],
    'videos': [sum(1 for o in msgs if o['k'] == 4 and o['s'] == k) for k in (0, 1)],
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
    if '\\[' in msgs[i]['c'] or 'The image shows' in msgs[i]['c']: continue  # skip pasted homework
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
    ['🎙️', 'First voice note', fk(3), 'Followed by ' + str(sum(S['media']['voice']) - 1) + ' more.'],
    ['🎥', 'First video call', fvid(), 'Face to face (sort of).'],
    ['💌', 'The confession', idx_at('2026-06-18 17:08:41'), '“So like I still pretty much like you…” — “Aight the thinggg iss i like u tooooo”'],
    ['💯', 'Message #50,000', nth(50000), 'Halfway to six figures.'],
    ['💯', 'Message #100,000', nth(100000), 'Six figures. Of mostly “fuck u”.'],
    ['💍', 'Official!', ASK, '“will u be my bf????” … “Bruhh… Like I was gonna ask” … “Yes”'],
    ['❤️', 'First “love u”', idx_at('2026-09-12 22:49:02'), 'Gayathri says it first. Then: “L word… too much… too soon?”'],
    ['🥰', '“love u too”', idx_at('2026-09-12 23:17:18'), 'Said back, embarrassed, at 11:17 pm.'],
    ['💯', 'Message #150,000', nth(150000), 'Still going.'],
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
