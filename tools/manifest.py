#!/usr/bin/env python3
"""Validate the content files, drop news older than KEEP_DAYS, write data/manifest.json.
Run from the repository root: python3 tools/manifest.py"""
import datetime, hashlib, json, os, re, sys
KEEP_DAYS = 21
ROOT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'data')
ORDER = ['escalade', 'ski', 'corps-sport', 'sports', 'maths-ot', 'labo', 'politique', 'voyages', 'cuisine', 'maison', 'personnes', 'verbes', 'familier', 'pieges', 'argumenter']
bad = []
def ok(path, key):
    try:
        d = json.load(open(path, encoding='utf-8'))
        return isinstance(d.get(key), list) and len(d[key]) > 0
    except Exception as e:
        bad.append(f'{path}: {e}'); return False
def files(sub, key):
    if not os.path.isdir(os.path.join(ROOT, sub)): return []
    fs = sorted(f for f in os.listdir(os.path.join(ROOT, sub)) if f.endswith('.json'))
    return [f for f in fs if ok(os.path.join(ROOT, sub, f), key)]
limit = (datetime.date.today() - datetime.timedelta(days=KEEP_DAYS)).isoformat()
for f in os.listdir(os.path.join(ROOT, 'news')):
    m = re.match(r'(\d{4}-\d{2}-\d{2})', f)
    if m and m.group(1) < limit:
        os.remove(os.path.join(ROOT, 'news', f)); print('removed old news', f)
decks = files('decks', 'cards')
decks.sort(key=lambda f: ORDER.index(f[:-5]) if f[:-5] in ORDER else 99)
news = sorted(files('news', 'items'), reverse=True)[:40]
# a short fingerprint per news file, so the app sees when today's file got new items (evening run) without a new name
nv = {f: hashlib.sha1(open(os.path.join(ROOT, 'news', f), 'rb').read()).hexdigest()[:10] for f in news}
m = {'decks': decks, 'grammar': files('grammar', 'lessons'), 'stories': files('stories', 'stories'), 'ecrire': files('ecrire', 'sujets'), 'news': news, 'nv': nv}
json.dump(m, open(os.path.join(ROOT, 'manifest.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(json.dumps(m, ensure_ascii=False))
if bad:
    print('INVALID FILES:', *bad, sep='\n', file=sys.stderr); sys.exit(1)
