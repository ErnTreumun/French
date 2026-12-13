#!/usr/bin/env python3
"""Brèves du jour : titres et résumés des flux RSS de la presse française.

Écrit data/news/AAAA-MM-JJ-breves.json (date de Paris). Lancé matin et soir par
.github/workflows/carnet.yml ; le passage du soir complète celui du matin.
Seuls le titre, le résumé publié dans le flux et le lien vers l'article sont repris.
Bibliothèque standard uniquement.

Usage : python3 tools/breves.py
Test  : python3 tools/breves.py --dir DOSSIER --today 2026-12-11 --now 2026-12-11T06:00:00+01:00 --data DOSSIER_DATA
        (le flux n° i est lu dans DOSSIER/i.xml au lieu d'Internet)
"""
import argparse, datetime as dt, email.utils, hashlib, html, json, os, re, sys, urllib.request
import xml.etree.ElementTree as ET

FEEDS = [  # (rubrique, source, url) : l'ordre compte, en cas d'égalité la première source passe devant
    ('France', 'Le Monde', 'https://www.lemonde.fr/politique/rss_full.xml'),
    ('France', 'franceinfo', 'https://www.francetvinfo.fr/politique.rss'),
    ('France', 'France 24', 'https://www.france24.com/fr/france/rss'),
    ('France', 'Le Figaro', 'https://www.lefigaro.fr/rss/figaro_politique.xml'),
    # Monde : une brève par flux à tour de rôle, d'où l'alternance des régions
    ('Monde', 'Le Monde', 'https://www.lemonde.fr/international/rss_full.xml'),
    ('Monde', 'Le Monde', 'https://www.lemonde.fr/afrique/rss_full.xml'),
    ('Monde', 'Le Monde', 'https://www.lemonde.fr/asie-pacifique/rss_full.xml'),
    ('Monde', 'Le Monde', 'https://www.lemonde.fr/ameriques/rss_full.xml'),
    ('Monde', 'France 24', 'https://www.france24.com/fr/afrique/rss'),
    ('Monde', 'France 24', 'https://www.france24.com/fr/asie-pacifique/rss'),
    ('Monde', 'France 24', 'https://www.france24.com/fr/am%C3%A9riques/rss'),
    ('Monde', 'franceinfo', 'https://www.francetvinfo.fr/monde.rss'),
    ('Monde', 'Le Figaro', 'https://www.lefigaro.fr/rss/figaro_international.xml'),
    ('Monde', 'France 24', 'https://www.france24.com/fr/europe/rss'),
    ('Paris', 'Le Parisien', 'https://feeds.leparisien.fr/leparisien/rss/paris-75'),
    ('Paris', 'Sortir à Paris', 'https://www.sortiraparis.com/rss/sortir'),
    ('Sciences', 'Le Monde', 'https://www.lemonde.fr/sciences/rss_full.xml'),
]
CATS = ['France', 'Monde', 'Paris', 'Sciences']
QUOTA = {'France': 7, 'Monde': 9, 'Paris': 4, 'Sciences': 3}   # premier passage de la journée
CAP = {'France': 10, 'Monde': 13, 'Paris': 6, 'Sciences': 4}    # maximum par jour, passage du soir compris
MAX_AGE_H = 30          # on ignore les articles plus anciens
LOOKBACK_DAYS = 2       # pas de doublon avec les brèves des jours précédents
MIN_LEN, MAX_LEN = 70, 700
SKIP = re.compile(r'^\W*(en direct|direct|live|vid[ée]o|podcast|replay|quiz|diaporama|photos?|carte|infographie|newsletter|revue de presse)\b', re.I)
UA = 'Mozilla/5.0 (compatible; carnet-breves/1.0; lecteur RSS personnel)'
NS = {'atom': 'http://www.w3.org/2005/Atom', 'dc': 'http://purl.org/dc/elements/1.1/',
      'content': 'http://purl.org/rss/1.0/modules/content/'}


def clean(s):
    s = html.unescape(html.unescape(s or ''))
    s = re.sub(r'<(script|style)\b.*?</\1>', ' ', s, flags=re.S | re.I)
    s = re.sub(r'<[^>]+>', ' ', s)
    s = re.sub(r'\s*(\[…\]|\[\.\.\.\]|\(…\)|Lire la suite.*|Continuer à lire.*|Read more.*)\s*$', '', s, flags=re.I)
    s = re.sub(r'\s+', ' ', s).strip()
    return s


def shorten(s):
    if len(s) <= MAX_LEN:
        return s
    cut = s[:MAX_LEN]
    end = max(cut.rfind('. '), cut.rfind('! '), cut.rfind('? '))
    return cut[:end + 1] if end > MAX_LEN // 2 else cut.rsplit(' ', 1)[0] + '…'


def parse_date(s):
    s = (s or '').strip()
    if not s:
        return None
    try:
        d = email.utils.parsedate_to_datetime(s)
    except (TypeError, ValueError, IndexError):
        try:
            d = dt.datetime.fromisoformat(s.replace('Z', '+00:00'))
        except ValueError:
            return None
    return d if d.tzinfo else d.replace(tzinfo=dt.timezone.utc)


def text(el, *paths):
    for p in paths:
        x = el.find(p, NS)
        if x is not None and (x.text or '').strip():
            return x.text
    return ''


def parse_feed(data):
    root = ET.fromstring(data.lstrip(b'\xef\xbb\xbf \r\n\t'))
    out = []
    if root.tag.endswith('feed'):  # Atom
        for e in root.findall('atom:entry', NS):
            link = ''
            for l in e.findall('atom:link', NS):
                if l.get('rel', 'alternate') == 'alternate' and l.get('href'):
                    link = l.get('href'); break
            out.append({'title': text(e, 'atom:title'), 'desc': text(e, 'atom:summary', 'atom:content'),
                        'url': link, 'pub': text(e, 'atom:published', 'atom:updated')})
    else:  # RSS 2.0 / RDF
        for e in root.iter():
            if e.tag.split('}')[-1] != 'item':
                continue
            out.append({'title': text(e, 'title', '{http://purl.org/rss/1.0/}title'),
                        'desc': text(e, 'description', '{http://purl.org/rss/1.0/}description', 'content:encoded'),
                        'url': (text(e, 'link', '{http://purl.org/rss/1.0/}link') or text(e, 'guid')).strip(),
                        'pub': text(e, 'pubDate', 'dc:date')})
    return out


def fetch(url):
    req = urllib.request.Request(url, headers={'User-Agent': UA, 'Accept': 'application/rss+xml, application/xml;q=0.9, */*;q=0.5'})
    with urllib.request.urlopen(req, timeout=25) as r:
        return r.read()


def norm_url(u):
    return re.sub(r'[?#].*$', '', (u or '').strip()).rstrip('/').lower()


def norm_title(t):
    return re.sub(r'[^a-z0-9àâçéèêëîïôûùüÿœ]+', ' ', (t or '').lower()).strip()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--dir'); ap.add_argument('--today'); ap.add_argument('--now'); ap.add_argument('--data')
    a = ap.parse_args()
    try:
        from zoneinfo import ZoneInfo
        paris = ZoneInfo('Europe/Paris')
    except Exception:
        paris = dt.timezone(dt.timedelta(hours=1))
    now = dt.datetime.fromisoformat(a.now) if a.now else dt.datetime.now(paris)
    today = a.today or now.astimezone(paris).date().isoformat()
    data = a.data or os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'data')
    news_dir = os.path.join(data, 'news')
    os.makedirs(news_dir, exist_ok=True)
    path = os.path.join(news_dir, f'{today}-breves.json')

    existing = []
    if os.path.exists(path):
        try:
            existing = json.load(open(path, encoding='utf-8')).get('items', [])
        except Exception as e:
            print('fichier du jour illisible, on repart de zéro :', e)
    seen_u, seen_t = set(), set()
    d0 = dt.date.fromisoformat(today)
    for k in range(1, LOOKBACK_DAYS + 1):
        p = os.path.join(news_dir, f'{(d0 - dt.timedelta(days=k)).isoformat()}-breves.json')
        if os.path.exists(p):
            try:
                for it in json.load(open(p, encoding='utf-8')).get('items', []):
                    seen_u.add(norm_url(it.get('url'))); seen_t.add(norm_title(it.get('title')))
            except Exception:
                pass
    for it in existing:
        seen_u.add(norm_url(it.get('url'))); seen_t.add(norm_title(it.get('title')))

    cand = {c: [] for c in CATS}
    ok_feeds = 0
    for i, (cat, source, url) in enumerate(FEEDS):
        try:
            if a.dir:
                f = os.path.join(a.dir, f'{i}.xml')
                if not os.path.exists(f):
                    print(f'[{i}] {source} {cat} : pas de fichier de test'); continue
                raw = open(f, 'rb').read()
            else:
                raw = fetch(url)
            items = parse_feed(raw)
        except Exception as e:
            print(f'[{i}] {source} {cat} : ÉCHEC {type(e).__name__}: {e}'); continue
        ok_feeds += 1
        kept = 0
        for rank, x in enumerate(items):
            title, desc, link = clean(x['title']), clean(x['desc']), (x['url'] or '').strip()
            if not title or not link.startswith('http') or SKIP.search(title):
                continue
            if desc.lower().startswith(title.lower()):
                desc = desc[len(title):].lstrip(' .:–—-')
            if len(desc) < MIN_LEN:
                continue
            pub = parse_date(x['pub'])
            if pub and (now - pub).total_seconds() > MAX_AGE_H * 3600:
                continue
            nu, nt = norm_url(link), norm_title(title)
            if nu in seen_u or nt in seen_t:
                continue
            seen_u.add(nu); seen_t.add(nt)
            cand[cat].append({'title': title, 'body': shorten(desc), 'url': link, 'source': source,
                              'pub': pub.isoformat() if pub else '', 'feed': i, 'rank': rank})
            kept += 1
        print(f'[{i}] {source} {cat} : {len(items)} articles dans le flux, {kept} retenus')

    # le matin, le quota du jour ; à partir de midi, on complète jusqu'au plafond. Avant 5 h, la moitié seulement,
    # pour laisser de la place aux nouvelles du petit matin.
    hour = now.astimezone(paris).hour
    out = []
    for ci, cat in enumerate(CATS):
        old = sorted((it for it in existing if it.get('cat') == cat), key=lambda it: it.get('order', 0))
        room = ((QUOTA[cat] + 1) // 2 if hour < 5 else QUOTA[cat] if hour < 12 else CAP[cat]) - len(old)
        # alterner les sources (la plus récente de chaque flux d'abord) pour varier les points de vue
        by_feed = {}
        for c in sorted(cand[cat], key=lambda c: (c['pub'] == '', c['pub'] and -dt.datetime.fromisoformat(c['pub']).timestamp(), c['rank'])):
            by_feed.setdefault(c['feed'], []).append(c)
        new, queues = [], [by_feed[k] for k in sorted(by_feed)]
        while room > 0 and any(queues):
            for q in queues:
                if q and room > 0:
                    new.append(q.pop(0)); room -= 1
        for rank, it in enumerate(old + new):
            it = dict(it)
            if 'id' not in it:
                it = {'id': f"b-{today}-{hashlib.sha1(it['url'].encode()).hexdigest()[:8]}", 'date': today, 'cat': cat,
                      'kind': 'breve', 'title': it['title'], 'body': it['body'], 'source': it['source'], 'url': it['url'],
                      'pub': it['pub'], 'sources': [{'name': it['source'], 'url': it['url']}]}
            it['order'] = 100 + rank * len(CATS) + ci
            out.append(it)
    out.sort(key=lambda it: it['order'])
    added = len(out) - len(existing)
    if out:
        with open(path, 'w', encoding='utf-8') as f:
            json.dump({'date': today, 'items': out}, f, ensure_ascii=False, indent=1)
    print(f'{today} : {added} nouvelles brèves, {len(out)} au total ({ok_feeds}/{len(FEEDS)} flux lus)')
    if ok_feeds == 0:
        sys.exit('Aucun flux n’a pu être lu.')


if __name__ == '__main__':
    main()
