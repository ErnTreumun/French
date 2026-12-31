#!/usr/bin/env python3
"""Brèves du jour : titres et résumés des flux RSS de la presse française, et l'agenda « Que faire à Paris ? ».

Écrit data/news/AAAA-MM-JJ-breves.json (date de Paris). Lancé plusieurs fois par jour par
.github/workflows/carnet.yml ; chaque passage complète les précédents.
Seuls le titre, le résumé publié dans le flux et le lien vers l'article sont repris.
Écrit aussi data/flux.json : l'état de chaque flux lors des derniers passages (téléchargé ou non,
nombre d'articles, combien écartés et pourquoi), pour comprendre depuis le dépôt pourquoi une source
n'apporte rien. L'app ne lit pas ce fichier.
Bibliothèque standard uniquement.

Usage : python3 tools/breves.py
Test  : python3 tools/breves.py --dir DOSSIER --today 2026-12-11 --now 2026-12-11T06:00:00+01:00 --data DOSSIER_DATA
        (le flux n° i est lu dans DOSSIER/i.xml, ou DOSSIER/i.json pour l'agenda, au lieu d'Internet)
"""
import argparse, collections, datetime as dt, email.utils, glob, hashlib, html, json, os, re, sys, time
import http.cookiejar, urllib.parse, urllib.request
import xml.etree.ElementTree as ET

QFAP = 'https://opendata.paris.fr/api/explore/v2.1/catalog/datasets/que-faire-a-paris-/records'
# (clé, rubrique, groupe, source, url, options)
# rubrique : quota du jour (France, Monde, Paris, Sciences, Idées). groupe : les brèves alternent d'abord entre les groupes
# d'une rubrique (régions du monde ; actualité de Paris / agenda), puis entre les flux d'un même groupe ; c'est aussi
# l'étiquette affichée dans l'app pour le monde (Afrique, Asie…).
# options : 'sans_resume' = le flux ne donne pas de résumé (Le Parisien) : on garde le titre seul ;
#           'agenda' = API « Que faire à Paris ? » au lieu d'un flux RSS ;
#           'fond' = articles d'universitaires (The Conversation) : jusqu'à 8 jours, et le résumé du flux seulement,
#           jamais le texte de l'article, même quand le flux le contient.
FEEDS = [
    ('lemonde-politique', 'France', 'France', 'Le Monde', 'https://www.lemonde.fr/politique/rss_full.xml', ''),
    ('franceinfo-politique', 'France', 'France', 'franceinfo', 'https://www.francetvinfo.fr/politique.rss', ''),
    ('f24-france', 'France', 'France', 'France 24', 'https://www.france24.com/fr/france/rss', ''),
    ('figaro-politique', 'France', 'France', 'Le Figaro', 'https://www.lefigaro.fr/rss/figaro_politique.xml', ''),
    ('lemonde-international', 'Monde', 'Monde', 'Le Monde', 'https://www.lemonde.fr/international/rss_full.xml', ''),
    ('lemonde-afrique', 'Monde', 'Afrique', 'Le Monde', 'https://www.lemonde.fr/afrique/rss_full.xml', ''),
    ('lemonde-asie', 'Monde', 'Asie', 'Le Monde', 'https://www.lemonde.fr/asie-pacifique/rss_full.xml', ''),
    ('lemonde-ameriques', 'Monde', 'Amériques', 'Le Monde', 'https://www.lemonde.fr/ameriques/rss_full.xml', ''),
    ('f24-afrique', 'Monde', 'Afrique', 'France 24', 'https://www.france24.com/fr/afrique/rss', ''),
    ('f24-asie', 'Monde', 'Asie', 'France 24', 'https://www.france24.com/fr/asie-pacifique/rss', ''),
    ('f24-ameriques', 'Monde', 'Amériques', 'France 24', 'https://www.france24.com/fr/ameriques/rss', ''),
    ('franceinfo-monde', 'Monde', 'Monde', 'franceinfo', 'https://www.francetvinfo.fr/monde.rss', ''),
    ('figaro-international', 'Monde', 'Monde', 'Le Figaro', 'https://www.lefigaro.fr/rss/figaro_international.xml', ''),
    ('f24-europe', 'Monde', 'Europe', 'France 24', 'https://www.france24.com/fr/europe/rss', ''),
    ('actu-paris', 'Paris', 'Paris', 'actu.fr', 'https://actu.fr/paris/rss.xml', ''),
    ('france3-paris', 'Paris', 'Paris', 'France 3 Paris', 'https://france3-regions.franceinfo.fr/paris-ile-de-france/rss', ''),
    ('20minutes-paris', 'Paris', 'Paris', '20 Minutes', 'https://www.20minutes.fr/feeds/rss-paris.xml', ''),
    ('leparisien-paris', 'Paris', 'Paris', 'Le Parisien', 'https://feeds.leparisien.fr/leparisien/rss/paris-75', 'sans_resume'),
    ('qfap', 'Paris', 'Agenda', 'Que faire à Paris', QFAP, 'agenda'),
    ('sortiraparis', 'Paris', 'Agenda', 'Sortir à Paris', 'https://www.sortiraparis.com/rss/sortir', ''),
    ('lemonde-sciences', 'Sciences', 'Sciences', 'Le Monde', 'https://www.lemonde.fr/sciences/rss_full.xml', ''),
    ('conversation', 'Idées', 'Idées', 'The Conversation', 'https://theconversation.com/fr/home-page/articles.atom', 'fond'),
]
CATS = ['France', 'Monde', 'Paris', 'Sciences', 'Idées']
QUOTA = {'France': 7, 'Monde': 9, 'Paris': 6, 'Sciences': 3, 'Idées': 3}   # premiers passages de la journée
CAP = {'France': 10, 'Monde': 13, 'Paris': 9, 'Sciences': 4, 'Idées': 4}    # maximum par jour, passages de l'après-midi compris
MAX_AGE_H = 30          # on ignore les articles plus anciens
MAX_AGE_FOND_H = 8 * 24 # les articles de fond (option 'fond') vieillissent moins vite
LOOKBACK_DAYS = 21      # pas de doublon avec les brèves encore gardées (21 jours, comme tools/manifest.py)
AGENDA_DAYS = 7         # l'agenda : événements qui commencent dans les 7 prochains jours
MIN_LEN, MAX_LEN = 70, 700
SKIP = re.compile(r'^\W*(en direct|direct|live|vid[ée]o|podcast|replay|quiz|diaporama|photos?|carte|infographie|newsletter|revue de presse|horoscope|mots crois[ée]s|sudoku)\b', re.I)
# pages permanentes ou hors sujet : guides de Sortir à Paris (même numéro réutilisé d'année en année), jeux vidéo,
# shopping, guides pratiques de Disneyland
SKIP_URL = re.compile(r'/guides?/|/gaming/|/shopping|/bons-plans/codes-promo|/horoscope|/disneyland', re.I)
# vidéos, directs et replays reconnus à l'URL (le titre ne le dit pas toujours : Le Monde /videos/video/…)
SKIP_MEDIA_URL = re.compile(r'/videos?/|/live/|/en-direct/|/replay', re.I)
# URL de secours essayées dans l'ordre si l'URL principale d'un flux échoue
ALT_URLS = {
    # 15-12 : l'adresse accentuée redirige vers elle-même (301 en boucle) ; sans accent, elle marche
    'f24-ameriques': ['https://www.france24.com/fr/am%C3%A9riques/rss'],
    # 30-12 : adresses non vérifiées depuis le site ; data/flux.json dira laquelle a marché
    'conversation': ['https://theconversation.com/fr/articles.atom', 'https://theconversation.com/articles.atom?language=fr'],
}
UA = 'Mozilla/5.0 (compatible; carnet-breves/1.1; lecteur RSS personnel)'
NS = {'atom': 'http://www.w3.org/2005/Atom', 'dc': 'http://purl.org/dc/elements/1.1/',
      'content': 'http://purl.org/rss/1.0/modules/content/'}
JOURS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche']
MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre']


def clean(s):
    s = html.unescape(html.unescape(s or ''))
    s = re.sub(r'<(script|style)\b.*?</\1>', ' ', s, flags=re.S | re.I)
    s = re.sub(r'<br\s*/?>', ' · ', s, flags=re.I)
    s = re.sub(r'<[^>]+>', ' ', s)
    s = re.sub(r'\s*(\[…\]|\[\.\.\.\]|\(…\)|Lire la suite.*|Continuer à lire.*|Read more.*)\s*$', '', s, flags=re.I)
    s = re.sub(r'\s+', ' ', s).strip()
    return re.sub(r'^(· )+|( ·)+$', '', s).strip()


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


def url_date(u, tz):
    """Date lue dans le lien, quand le flux n'en donne pas : …-14-12-2026-….php (Le Parisien), /2026/12/14/ (Le Monde),
    /20261214- (France 24). Midi, heure de Paris : la date seule ne dit pas l'heure."""
    for rx, order in ((r'-(\d{2})-(\d{2})-(20\d{2})-', 'dmy'), (r'/(20\d{2})/(\d{2})/(\d{2})/', 'ymd'), (r'/(20\d{2})(\d{2})(\d{2})-', 'ymd')):
        m = re.search(rx, u or '')
        if not m:
            continue
        a, b, c = map(int, m.groups())
        y, mo, d = (c, b, a) if order == 'dmy' else (a, b, c)
        try:
            return dt.datetime(y, mo, d, 12, 0, tzinfo=tz)
        except ValueError:
            pass
    return None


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
            out.append({'title': text(e, 'atom:title'), 'desc': text(e, 'atom:summary', 'atom:content'), 'resume': text(e, 'atom:summary'),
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


def fetch(url, accept='application/rss+xml, application/xml;q=0.9, */*;q=0.5'):
    """Télécharge url en gardant les cookies (certains sites redirigent vers la même adresse après en avoir posé un).
    En cas d'échec, l'exception porte .redirections : les redirections suivies (code et adresse), pour data/flux.json."""
    chain = []

    class Redir(urllib.request.HTTPRedirectHandler):
        def redirect_request(self, req, fp, code, msg, headers, newurl):
            chain.append(f'{code} {newurl}')
            return super().redirect_request(req, fp, code, msg, headers, newurl)

    opener = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()), Redir())
    req = urllib.request.Request(url, headers={'User-Agent': UA, 'Accept': accept, 'Accept-Language': 'fr-FR,fr;q=0.9'})
    try:
        with opener.open(req, timeout=25) as r:
            return r.read()
    except Exception as e:
        try:
            e.redirections = chain[:8]
        except Exception:
            pass
        raise


# refus passagers (France 24 renvoie parfois 403 à un flux sur cinq quand ils sont lus d'affilée) : un nouvel essai après une pause
RETRY_CODES = (403, 429, 503)
RETRY_PAUSE = float(os.environ.get('BREVES_RETRY_PAUSE', '8'))


def fetch_feed(key, url, st):
    """L'URL du flux, puis ses URL de secours (ALT_URLS) ; un refus passager est retenté une fois après RETRY_PAUSE.
    Note dans st l'URL qui a marché, les échecs (essais) et si le nouvel essai a servi (reessai)."""
    last = None
    for n, u in enumerate([url] + ALT_URLS.get(key, [])):
        for again in (False, True):
            try:
                raw = fetch(u)
                if n:
                    st['url_utilisee'] = u
                if again:
                    st['reessai'] = 'ok'
                return raw
            except Exception as e:
                last = e
                fail = {'url': u, 'erreur': f'{type(e).__name__}: {e}'[:200]}
                if getattr(e, 'redirections', None):
                    fail['redirections'] = e.redirections
                st.setdefault('essais', []).append(fail)
                if again or getattr(e, 'code', None) not in RETRY_CODES:
                    break
                time.sleep(RETRY_PAUSE)
    raise last


def rejected(it):
    """Une brève déjà publiée que les filtres actuels écarteraient (vidéo, guide permanent, jeu vidéo…)."""
    if it.get('kind') != 'breve':
        return False
    link, title = it.get('url') or '', it.get('title') or ''
    return bool(SKIP.search(title) or SKIP_URL.search(link) or SKIP_MEDIA_URL.search(link))


def norm_url(u):
    return re.sub(r'[?#].*$', '', (u or '').strip()).rstrip('/').lower()


def norm_title(t):
    return re.sub(r'[^a-z0-9àâçéèêëîïôûùüÿœ]+', ' ', (t or '').lower()).strip()


# ---------- agenda « Que faire à Paris ? » (opendata.paris.fr, données ouvertes de la Ville, licence ODbL) ----------

def qfap_urls(today):
    """Deux requêtes : les 100 prochains événements, et ceux qui parlent de jazz (l'utilisateur en raffole)."""
    d0, d1 = today.isoformat(), (today + dt.timedelta(days=AGENDA_DAYS)).isoformat()
    win = f"date_start >= date'{d0}' AND date_start < date'{d1}'"
    q = lambda where, n: QFAP + '?' + urllib.parse.urlencode({'where': where, 'order_by': 'date_start', 'limit': n})
    return [q(win, 100), q(win + ' AND "jazz"', 50)]


def as_list(v):
    if isinstance(v, list):
        return [str(x) for x in v if x]
    return [x.strip() for x in re.split(r'[;,|]', str(v or '')) if x.strip()]


def event_when(rec, paris):
    desc = clean(rec.get('date_description') or '')
    if desc:
        return desc[0].upper() + desc[1:]
    s = (rec.get('date_start') or '')[:19]   # l'heure est celle de Paris, même quand le décalage indiqué est +00:00
    try:
        d = dt.datetime.fromisoformat(s)
    except ValueError:
        return ''
    t = f"{JOURS[d.weekday()]} {d.day}{'er' if d.day == 1 else ''} {MOIS[d.month - 1]}"
    if d.hour or d.minute:
        t += f" à {d.hour} h" + (f" {d.minute:02d}" if d.minute else '')
    return t[0].upper() + t[1:]


KINDS = [('jazz', r'jazz', 4), ('concert', r'concert|musique|festival|chorale|orchestre', 2),
         ('marché', r'march[ée]|brocante|vide-grenier|puces', 2), ('sport', r'sport|match|course|marathon|tournoi|escalade|trail|vélo', 2),
         ('expo', r'expo|exposition|musée', 1)]


def event_score(rec, text_):
    """(intérêt, genre) : le jazz d'abord, puis concerts, marchés, sport, expos ; un peu plus si c'est gratuit."""
    t = text_.lower()
    s, kind = 0, 'autre'
    for k, rx, pts in KINDS:
        if re.search(rx, t):
            if kind == 'autre': kind = k
            if not (k == 'concert' and 'jazz' in t): s += pts
    if 'gratuit' in str(rec.get('price_type') or '').lower(): s += 1
    return s, kind


def diversify(items):
    """Ordre de l'agenda : le meilleur, puis on pénalise les genres déjà pris, pour varier (jazz, marché, sport…)."""
    left, out, used = sorted(items, key=lambda x: (-x['score'], x['sort'])), [], collections.Counter()
    while left:
        best = max(left, key=lambda x: (x['score'] - 3 * used[x['kind']], -left.index(x)))
        left.remove(best); used[best['kind']] += 1; out.append(best)
    for i, x in enumerate(out):
        x['score'] = len(out) - i
    return out


def parse_agenda(raws, paris):
    """Réponses JSON de l'API → mêmes entrées que parse_feed, plus 'score' et 'sort' (date de début)."""
    out, seen = [], set()
    for raw in raws:
        for rec in (json.loads(raw.decode('utf-8')).get('results') or []):
            title = clean(rec.get('title') or rec.get('title_event') or '')
            url = (rec.get('url') or rec.get('access_link') or rec.get('contact_url') or '').strip()
            key = norm_url(url) or title
            if not title or key in seen:
                continue
            seen.add(key)
            lead = clean(rec.get('lead_text') or '') or clean(rec.get('description') or '')[:400]
            place = clean(rec.get('address_name') or '')
            zipc = str(rec.get('address_zipcode') or '').strip()
            if re.fullmatch(r'750\d\d', zipc):
                n = int(zipc[3:]); place = (place + ', ' if place else '') + f"Paris {n}{'er' if n == 1 else 'e'}"
            elif rec.get('address_city'):
                place = (place + ', ' if place else '') + clean(rec.get('address_city'))
            price = str(rec.get('price_type') or '').strip().lower()
            info = ' · '.join(x for x in (event_when(rec, paris), place, price) if x)
            tags = ' '.join(as_list(rec.get('qfap_tags')) + as_list(rec.get('tags')) + as_list(rec.get('universe_tags')))
            score, kind = event_score(rec, ' '.join((title, lead, tags)))
            out.append({'title': title, 'desc': (info + '. ' if info else '') + lead, 'url': url, 'pub': '',
                        'score': score, 'kind': kind, 'sort': rec.get('date_start') or ''})
    return diversify(out)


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
    d0 = dt.date.fromisoformat(today)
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
    n_before = len(existing)
    existing = [it for it in existing if not rejected(it)]
    purged = n_before - len(existing)
    seen_u, seen_t = set(), set()
    for p in glob.glob(os.path.join(news_dir, '*-breves.json')):
        day = os.path.basename(p)[:10]
        if p == path or not (d0 - dt.timedelta(days=LOOKBACK_DAYS)).isoformat() <= day < today:
            continue
        try:
            for it in json.load(open(p, encoding='utf-8')).get('items', []):
                seen_u.add(norm_url(it.get('url'))); seen_t.add(norm_title(it.get('title')))
        except Exception:
            pass
    for it in existing:
        seen_u.add(norm_url(it.get('url'))); seen_t.add(norm_title(it.get('title')))

    cand = {c: [] for c in CATS}
    diag = []          # état de chaque flux pour data/flux.json
    ok_feeds = 0
    for i, (key, cat, grp, source, url, opt) in enumerate(FEEDS):
        st = {'flux': key, 'source': source, 'url': url}
        diag.append(st)
        t0 = time.time()
        try:
            if opt == 'agenda':
                if a.dir:
                    f = os.path.join(a.dir, f'{i}.json')
                    if not os.path.exists(f):
                        st['erreur'] = 'pas de fichier de test'; print(f'[{i}] {key} : pas de fichier de test'); continue
                    raws = [open(f, 'rb').read()]
                else:
                    first, jazz = qfap_urls(d0)
                    raws = [fetch(first, 'application/json')]
                    try:
                        raws.append(fetch(jazz, 'application/json'))
                    except Exception as e:
                        st['erreur_jazz'] = f'{type(e).__name__}: {e}'[:300]
                try:   # noms des champs de l'API, pour vérifier le schéma depuis le dépôt
                    r0 = (json.loads(raws[0].decode('utf-8')).get('results') or [{}])[0]
                    st['champs'] = sorted(r0); st['exemple_date'] = str(r0.get('date_start', ''))[:40]
                    st['exemple_tags'] = str(r0.get('qfap_tags', ''))[:200]
                except Exception:
                    pass
                items = parse_agenda(raws, paris)
            else:
                if a.dir:
                    f = os.path.join(a.dir, f'{i}.xml')
                    if not os.path.exists(f):
                        st['erreur'] = 'pas de fichier de test'; print(f'[{i}] {key} : pas de fichier de test'); continue
                    raw = open(f, 'rb').read()
                else:
                    raw = fetch_feed(key, url, st)
                st['octets'] = len(raw)
                items = parse_feed(raw)
        except Exception as e:
            st['erreur'] = f'{type(e).__name__}: {e}'[:300]; st['ms'] = round((time.time() - t0) * 1000)
            print(f'[{i}] {key} : ÉCHEC {st["erreur"]}'); continue
        st['ms'] = round((time.time() - t0) * 1000)
        ok_feeds += 1
        st['articles'] = len(items)
        why = collections.Counter()
        # dates : absentes, ou toutes identiques (heure de lecture du flux et non de publication) → on les ignore
        dates = [parse_date(x['pub']) for x in items]
        known = [d for d in dates if d]
        if opt == 'agenda':
            st['dates'] = 'agenda'
        elif not known:
            st['dates'] = 'absentes'
        elif (same := collections.Counter(known).most_common(1)[0])[1] >= max(3, 0.6 * len(known)):
            st['dates'] = f'identiques pour {same[1]} articles sur {len(items)} (ignorées)'
            dates = [None if d == same[0] else d for d in dates]
        else:
            st['dates'] = 'ok'; st['plus_recent'] = max(known).isoformat()
        kept = 0
        for rank, (x, pub) in enumerate(zip(items, dates)):
            title, desc, link = clean(x['title']), clean(x['desc']), (x['url'] or '').strip()
            if not title or not link.startswith('http'):
                why['sans titre ou lien'] += 1; continue
            if SKIP.search(title) or SKIP_MEDIA_URL.search(link):
                why['rubrique écartée (direct, vidéo…)'] += 1; continue
            if SKIP_URL.search(link):
                why['guide ou page permanente'] += 1; continue
            if opt == 'fond':
                desc = clean(x.get('resume') or '')
            if desc.lower().startswith(title.lower()):
                desc = desc[len(title):].lstrip(' .:–—-')
            if opt in ('sans_resume', 'fond'):
                if len(desc) < MIN_LEN:
                    desc = ''
            elif len(desc) < MIN_LEN:
                why['résumé absent ou trop court'] += 1; continue
            if opt != 'agenda':
                pub = pub or url_date(link, paris)
                limit = MAX_AGE_FOND_H if opt == 'fond' else MAX_AGE_H
                if pub and (now - pub).total_seconds() > limit * 3600:
                    why[f'plus de {limit} h'] += 1; continue
            nu, nt = norm_url(link), norm_title(title)
            if nu in seen_u or nt in seen_t:
                why['déjà publié'] += 1; continue
            seen_u.add(nu); seen_t.add(nt)
            cand[cat].append({'title': title, 'body': shorten(desc), 'url': link, 'source': source,
                              'pub': pub.isoformat() if pub else '', 'feed': key, 'grp': grp, 'rank': rank,
                              'score': x.get('score', 0), 'sort': x.get('sort', '')})
            kept += 1
        st['retenus'] = kept
        if why:
            st['ecartes'] = dict(why)
        print(f'[{i}] {key} : {len(items)} articles, {kept} retenus' + (f', écartés : {dict(why)}' if why else ''))

    # le matin, le quota du jour ; à partir de midi, on complète jusqu'au plafond. Avant 5 h, la moitié seulement,
    # pour laisser de la place aux nouvelles du petit matin.
    hour = now.astimezone(paris).hour
    order_of = {f[0]: i for i, f in enumerate(FEEDS)}
    taken = collections.Counter()
    out = []
    for ci, cat in enumerate(CATS):
        old = sorted((it for it in existing if (it.get('rub') or it.get('cat')) == cat), key=lambda it: it.get('order', 0))
        room = ((QUOTA[cat] + 1) // 2 if hour < 5 else QUOTA[cat] if hour < 12 else CAP[cat]) - len(old)
        # chaque flux : le plus récent d'abord (l'agenda : les événements les plus intéressants, puis les plus proches)
        queues = collections.defaultdict(list)
        for c in sorted(cand[cat], key=lambda c: (-c['score'], c['sort'], c['pub'] == '', c['pub'] and -dt.datetime.fromisoformat(c['pub']).timestamp(), c['rank'])):
            queues[c['feed']].append(c)
        # alterner entre les groupes (régions, actualité/agenda), puis entre les flux, en comptant ce qui est déjà publié
        # aujourd'hui : chaque source finit par passer, pas seulement les premières de la liste
        used_g = collections.Counter(it.get('grp') or it.get('cat') for it in old)
        used_f = collections.Counter(it.get('feed') or it.get('source') for it in old)
        new = []
        while room > 0:
            avail = [k for k in queues if queues[k]]
            if not avail:
                break
            k = min(avail, key=lambda k: (used_g[queues[k][0]['grp']], used_f[k], order_of.get(k, 99)))
            c = queues[k].pop(0); new.append(c); used_g[c['grp']] += 1; used_f[k] += 1; taken[k] += 1; room -= 1
        for rank, it in enumerate(old + new):
            it = dict(it)
            if 'id' not in it:
                label = it['grp'] if cat in ('Monde', 'Paris') else cat
                it = {'id': f"b-{today}-{hashlib.sha1(it['url'].encode()).hexdigest()[:8]}", 'date': today, 'cat': label,
                      'rub': cat, 'grp': it['grp'], 'feed': it['feed'], 'kind': 'breve', 'title': it['title'], 'body': it['body'],
                      'source': it['source'], 'url': it['url'], 'pub': it['pub'], 'sources': [{'name': it['source'], 'url': it['url']}]}
            it['order'] = 100 + rank * len(CATS) + ci
            out.append(it)
    out.sort(key=lambda it: it['order'])
    added = len(out) - len(existing)   # les brèves retirées (purged) ne comptent pas
    for st in diag:
        if taken[st['flux']]:
            st['publies'] = taken[st['flux']]
    if out or purged:
        with open(path, 'w', encoding='utf-8') as f:
            json.dump({'date': today, 'items': out}, f, ensure_ascii=False, indent=1)
    print(f'{today} : {added} nouvelles brèves, {len(out)} au total ({ok_feeds}/{len(FEEDS)} flux lus)'
          + (f', {purged} retirées (filtres actuels)' if purged else ''))

    # journal des derniers passages, lisible depuis le dépôt (git) : data/flux.json
    fpath = os.path.join(data, 'flux.json')
    try:
        runs = json.load(open(fpath, encoding='utf-8')).get('passages', [])
    except Exception:
        runs = []
    run = {'heure': now.astimezone(paris).isoformat(timespec='minutes'), 'jour': today, 'ajoutees': added,
           'total_du_jour': len(out), 'flux_lus': f'{ok_feeds}/{len(FEEDS)}', 'flux': diag}
    if purged:
        run['retirees'] = purged
    runs.insert(0, run)
    with open(fpath, 'w', encoding='utf-8') as f:
        json.dump({'note': 'État des flux lors des derniers passages de tools/breves.py (le plus récent en premier).',
                   'passages': runs[:12]}, f, ensure_ascii=False, indent=1)
    if ok_feeds == 0:
        sys.exit('Aucun flux n’a pu être lu.')


if __name__ == '__main__':
    main()
