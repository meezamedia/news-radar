# -*- coding: utf-8 -*-
"""راصد المشهد - أداة رصد أخبار تعمل على جهازك. لا تحتاج أي مكتبات إضافية."""
import csv, hmac, html, io, ipaddress, json, os, re, secrets, socket, sqlite3, sys, threading, time, webbrowser, zlib
import urllib.error, urllib.parse, urllib.request
import xml.etree.ElementTree as ET
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from email.utils import parsedate_to_datetime
from html.parser import HTMLParser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

HERE = os.path.dirname(os.path.abspath(__file__))
DATA = os.environ.get("RADAR_DATA", os.path.join(HERE, "data"))
PORT = int(os.environ.get("RADAR_PORT", "8765"))
UA = "Mozilla/5.0 (compatible; MashhadNewsRadar/1.0; personal news reader)"
MAX_BYTES = 8 * 1024 * 1024
KEEP_DAYS = 7
VERSION = "6"
TREND, ART = "ترندات مصر", "الفن المصري"
STATUSES = ("new", "selected", "published", "rejected")
os.makedirs(DATA, exist_ok=True)


# ---------------------------------------------------------------- settings
class Settings:
    def __init__(self, folder):
        self.path = os.path.join(folder, "settings.json")
        self.lock = threading.RLock()
        src = self.path if os.path.exists(self.path) else os.path.join(HERE, "defaults.json")
        with open(src, encoding="utf-8") as f:
            self.d = json.load(f)
        with open(os.path.join(HERE, "defaults.json"), encoding="utf-8") as f:
            new = json.load(f)
        if self.d.get("rev", 1) < new.get("rev", 1):
            have = {s["name"] for s in self.d["sources"]}
            self.d["sources"] += [s for s in new["sources"] if s["name"] not in have and s.get("rev", 1) > self.d.get("rev", 1)]
            self.d.update(sections=new["sections"], art_words=new["art_words"], rev=new["rev"])
        self.save()

    def save(self):
        with self.lock:
            tmp = self.path + ".tmp"
            with open(tmp, "w", encoding="utf-8") as f:
                json.dump(self.d, f, ensure_ascii=False, indent=2)
            os.replace(tmp, self.path)

    def sources(self):
        with self.lock:
            return [dict(s) for s in self.d["sources"]]


# ---------------------------------------------------------------- text
_MARKS = re.compile(r"[\u0610-\u061a\u064b-\u065f\u0670\u0640\u200b-\u200f\u202a-\u202e\u2066-\u2069]")
_MAP = str.maketrans("أإآٱىةؤئ٠١٢٣٤٥٦٧٨٩", "اااايهوي0123456789")
STOP = set("""في من على علي الى عن مع بعد قبل هذا هذه ذلك التي الذي ان انه انها كان كانت قد لا ما لم لن او ثم بين
خلال حول ضد عند منذ حتي كل اليوم عاجل فيديو صور بالفيديو بالصور شاهد يعلن اول
the a an of in on at to for and or with from by as is are was were be it its his her their after before over new
video watch says say will has have had that this""".split())


def norm(s):
    return _MARKS.sub("", s or "").lower().translate(_MAP)


def tokens(title):
    out = set()
    for w in re.findall(r"\w+", norm(title)):
        if w in STOP or (len(w) < 2 and not w.isdigit()):
            continue
        for p in ("وال", "بال", "فال", "كال", "لل", "ال"):
            if w.startswith(p) and len(w) - len(p) >= 3:
                w = w[len(p):]
                break
        out.add(w)
    return out


def matcher(words):
    pats = []
    for w in words:
        n = re.sub(r"\s+", " ", norm(w)).strip()
        if not n:
            continue
        core = n[2:] if n.startswith("ال") and len(n) > 4 else n
        body = r"\s+".join(re.escape(x) for x in core.split(" "))
        pats.append((w, re.compile(r"(?<!\w)[وف]?(?:ال|بال|كال|لل|[بلك])?" + body + r"(?!\w)")))
    return lambda title: [w for w, p in pats if p.search(norm(title))]


def clean(s):
    s = html.unescape(html.unescape(s or ""))
    s = re.sub(r"<[^>]+>", " ", s)
    return re.sub(r"\s+", " ", s).strip()


def parse_date(s):
    """يرجع وقت يونكس أو None. الوقت بدون منطقة زمنية يُعامل كتوقيت الجهاز."""
    s = (s or "").strip()
    if not s:
        return None
    d = None
    try:
        d = datetime.fromisoformat(re.sub(r"Z$", "+00:00", s))
    except ValueError:
        pass
    if d is None:
        for f in ("%m/%d/%Y %I:%M:%S %p", "%Y-%m-%d %H:%M:%S", "%m/%d/%Y %H:%M:%S"):
            try:
                d = datetime.strptime(s, f)
                break
            except ValueError:
                pass
    if d is None:
        try:
            d = parsedate_to_datetime(s)
            if d.tzinfo is None and s.endswith("-0000"):
                d = d.replace(tzinfo=timezone.utc)
        except (ValueError, TypeError, IndexError):
            return None
    if re.fullmatch(r"\d{4}-\d\d-\d\d", s):
        return None  # يوم بلا ساعة: غير كافٍ للترتيب
    try:
        return d.timestamp()
    except (OverflowError, OSError, ValueError):
        return None


# ---------------------------------------------------------------- network
class Refused(Exception):
    pass


def raw_get(url, timeout=20):
    p = urllib.parse.urlsplit(url.strip())
    if p.scheme not in ("http", "https") or not p.netloc:
        raise ValueError("رابط غير صالح")
    host = p.netloc.encode("idna").decode() if not p.netloc.isascii() else p.netloc
    url = urllib.parse.urlunsplit((p.scheme, host, urllib.parse.quote(p.path, safe="/%:@!$&'()*+,;=~-._"),
                                   urllib.parse.quote(p.query, safe="/%:@!$&'()*+,;=~-._?"), ""))
    req = urllib.request.Request(url, headers={
        "User-Agent": UA, "Accept-Encoding": "gzip, deflate", "Accept-Language": "ar,en;q=0.8",
        "Accept": "application/rss+xml, application/atom+xml, application/xml, text/xml, text/html;q=0.9, */*;q=0.5"})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        body = r.read(MAX_BYTES + 1)
        enc = (r.headers.get("Content-Encoding") or "").lower()
        final, ctype = r.geturl(), r.headers.get("Content-Type") or ""
    if len(body) > MAX_BYTES:
        raise ValueError("الملف كبير جدًا")
    if enc == "gzip" or body[:2] == b"\x1f\x8b":
        body = gunzip(body, 31)
    elif enc == "deflate":
        try:
            body = gunzip(body, 15)
        except zlib.error:
            body = gunzip(body, -15)
    return body, final, ctype


def gunzip(b, bits):
    d = zlib.decompressobj(bits)
    out = d.decompress(b, MAX_BYTES * 3)
    if d.unconsumed_tail:
        raise ValueError("الملف كبير جدًا")
    return out


class Robots:
    """يحترم ملف robots.txt لكل موقع: لو الموقع مانع القراءة الآلية لا نقرأه."""
    def __init__(self):
        self.cache, self.lock = {}, threading.Lock()

    def load(self, url):
        p = urllib.parse.urlsplit(url)
        base = f"{p.scheme}://{p.netloc}"
        with self.lock:
            hit = self.cache.get(base)
        if hit and time.time() - hit[0] < 21600:
            return hit
        try:
            body, _, ctype = raw_get(base + "/robots.txt", 12)
            text = "" if "html" in ctype else body.decode("utf-8", "replace")
        except Exception:
            text = ""
        rules, maps, agents, in_rules = [], [], [], False
        for line in text.splitlines():
            line = line.split("#")[0].strip()
            if ":" not in line:
                continue
            k, v = (x.strip() for x in line.split(":", 1))
            k = k.lower()
            if k == "user-agent":
                if in_rules:
                    agents, in_rules = [], False
                agents.append(v)
            elif k in ("allow", "disallow"):
                in_rules = True
                if "*" in agents and v:
                    rules.append((len(v), k == "allow", self.rx(v)))
            elif k == "sitemap":
                maps.append(v)
        hit = (time.time(), rules, maps)
        with self.lock:
            self.cache[base] = hit
        return hit

    @staticmethod
    def rx(v):
        end = v.endswith("$")
        return re.compile(".*".join(re.escape(x) for x in v.rstrip("$").split("*")) + ("$" if end else ""))

    def ok(self, url):
        p = urllib.parse.urlsplit(url)
        path = (p.path or "/") + ("?" + p.query if p.query else "")
        best = max(((n, a) for n, a, r in self.load(url)[1] if r.match(path)), default=(0, True))
        return best[1]


ROBOTS = Robots()


CACHE, CACHE_LOCK = {}, threading.Lock()


def get(url):
    """الصفحات تتابع نفس المواقع، فنحمّل الرابط مرة واحدة ونستخدمه للكل."""
    if not ROBOTS.ok(url):
        raise Refused("الموقع مانع القراءة الآلية للرابط ده")
    now = time.time()
    with CACHE_LOCK:
        for k in [k for k, v in CACHE.items() if now - v["at"] > 90]:
            del CACHE[k]
        slot = CACHE.setdefault(url, {"at": now, "lock": threading.Lock()})
    with slot["lock"]:
        if "err" in slot:
            raise slot["err"]
        if "res" not in slot:
            try:
                slot["res"] = raw_get(url)
            except Exception as e:
                slot["err"] = e
                raise
        return slot["res"]


# ---------------------------------------------------------------- parsers
def local(tag):
    return tag.rsplit("}", 1)[-1].lower() if isinstance(tag, str) else ""


def xml_root(body):
    head = body[:3000].lower()
    if b"<!entity" in head:
        raise ValueError("ملف غير آمن")
    try:
        return ET.fromstring(body.lstrip())
    except ET.ParseError:
        txt = body.decode("utf-8", "replace").lstrip("\ufeff \r\n\t")
        txt = re.sub(r"<\?xml[^>]*\?>", "", txt, count=1)
        txt = re.sub(r"[\x00-\x08\x0b\x0c\x0e-\x1f]", "", txt)
        txt = re.sub(r"&(?!#?\w+;)", "&amp;", txt)
        return ET.fromstring(txt)


def is_xml(body):
    return bool(re.match(rb"\s*(\xef\xbb\xbf)?\s*(<\?xml|<rss|<feed|<urlset|<sitemapindex|<rdf)", body[:300], re.I))


def parse_feed(root, base):
    out = []
    for it in root.iter():
        if local(it.tag) not in ("item", "entry"):
            continue
        t = l = d = ""
        for c in it:
            n = local(c.tag)
            if n == "title" and not t:
                t = clean("".join(c.itertext()))
            elif n == "link":
                if c.get("href"):
                    if c.get("rel", "alternate") == "alternate" and not l:
                        l = c.get("href")
                elif c.text and not l:
                    l = c.text.strip()
            elif n in ("pubdate", "published", "date") and not d:
                d = c.text or ""
            elif n == "updated" and not d:
                d = c.text or ""
            elif n == "guid" and not l and (c.text or "").strip().startswith("http"):
                l = c.text.strip()
        if t and l:
            out.append({"title": t, "link": urllib.parse.urljoin(base, l), "ts": parse_date(d)})
    return out


def parse_trends(root):
    """ترندات جوجل: كل كلمة بحث ومعاها الأخبار اللي وراها."""
    out = []
    for it in root.iter():
        if local(it.tag) != "item":
            continue
        word = hits = date = ""
        news = []
        for c in it:
            n = local(c.tag)
            if n == "title":
                word = clean(c.text)
            elif n == "approx_traffic":
                hits = clean(c.text)
            elif n == "pubdate":
                date = c.text or ""
            elif n == "news_item":
                d = {local(x.tag): clean(x.text) for x in c}
                if d.get("news_item_title") and d.get("news_item_url"):
                    news.append((d["news_item_title"], d["news_item_url"]))
        for t, u in news[:3]:
            out.append({"title": t, "link": u, "ts": parse_date(date), "trend": word, "hits": int(re.sub(r"\D", "", hits) or 0)})
    return out


def pick_maps(root):
    rows = []
    for i, sm in enumerate(root):
        loc = mod = ""
        for c in sm:
            if local(c.tag) == "loc":
                loc = (c.text or "").strip()
            elif local(c.tag) == "lastmod":
                mod = (c.text or "").strip()
        if loc:
            low = loc.lower()
            score = 3 if re.search(r"latest|google-?news|news-?(map|sitemap)|sitemap-?news", low) else 1 if "news" in low else 0
            if re.search(r"video|image|galler|album|tag|author|categor|static|archive", low):
                score -= 3
            rows.append((score, mod, -i, loc))
    rows.sort(reverse=True)
    return [r[3] for r in rows]


def parse_urlset(root):
    out = []
    for u in root:
        loc = t = pub = mod = ""
        for c in u.iter():
            n = local(c.tag)
            v = (c.text or "").strip()
            if n == "loc" and not loc:
                loc = v
            elif n == "title" and not t:
                t = clean(v)
            elif n == "publication_date":
                pub = v
            elif n == "lastmod":
                mod = v
        if loc:
            out.append({"title": t, "link": loc, "ts": parse_date(pub) or parse_date(mod)})
    if any(x["ts"] for x in out):
        out.sort(key=lambda x: x["ts"] or 0, reverse=True)
    return out[:60]


MONTHS = {m: i for i, ms in enumerate(("يناير", "فبراير", "مارس", "أبريل ابريل إبريل", "مايو", "يونيو", "يوليو", "أغسطس اغسطس",
                                       "سبتمبر", "أكتوبر اكتوبر", "نوفمبر", "ديسمبر"), 1) for m in ms.split()}
LEAD_DATE = re.compile(r"^\s*(\d{1,2})\s+(" + "|".join(MONTHS) + r")\s+(20\d\d)(?:\s+(\d{1,2}):(\d\d))?\s+")


AGO = re.compile(r"\s*الا?ضافة منذ\s*:?\s*(\d+)?\s*(دقيق|ساع|يوم|أيام|ايام|أسبوع|اسبوع|أسابيع|شهر|أشهر|سن)\S*.*$")
BUZZ = re.compile(r"تريند|ترند|(?:يثير|تثير|أثار|أثارت|يشعل|تشعل|أشعل|أشعلت) (?:الجدل|جدل|ضجة|السوشيال|مواقع التواصل|غضب)|جدل واسع|ضجة|السوشيال ميديا|رواد مواقع التواصل|حقيقة الفيديو المتداول|فيديو متداول|يحسم الجدل|تحسم الجدل")


def outlet(name):
    return name.removesuffix(" فن")


def split_date(txt):
    """بعض المواقع تكتب التاريخ مع العنوان: نفصله ونستخدمه كوقت للخبر."""
    txt = re.sub(r"^[\s:>|•–-]+", "", txt)
    m = AGO.search(txt)
    if m:
        unit = {"دقيق": 60, "ساع": 3600, "يوم": 86400, "أيام": 86400, "ايام": 86400}.get(m[2], 7 * 86400)
        two = 2 if re.search(r"منذ\s*:?\s*(يومين|ساعتين|دقيقتين)", m[0]) else 1
        return txt[:m.start()].strip(), time.time() - int(m[1] or two) * unit
    m = re.search(r"\s+(\d{1,2})\s+(" + "|".join(MONTHS) + r"),?\s+(20\d\d)$", txt)
    if m and len(txt[:m.start()].split()) >= 5:
        try:
            return txt[:m.start()].strip(), datetime(int(m[3]), MONTHS[m[2]], int(m[1]), 12).timestamp()
        except ValueError:
            pass
    m = LEAD_DATE.match(txt)
    if not m:
        return txt, None
    try:
        d = datetime(int(m[3]), MONTHS[m[2]], int(m[1]), int(m[4] or 12), int(m[5] or 0))
        return txt[m.end():].strip(), d.timestamp()
    except ValueError:
        return txt, None


class Page(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.links, self.feeds, self.og, self.a, self.buf = [], [], "", None, []
        self.skip = 0

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag in ("script", "style", "nav", "footer"):
            self.skip += 1
        elif tag == "link" and "alternate" in (a.get("rel") or "") and re.search(r"rss|atom", a.get("type") or ""):
            self.feeds.append(a.get("href") or "")
        elif tag == "meta" and (a.get("property") or a.get("name")) == "og:title":
            self.og = clean(a.get("content"))
        elif tag == "a":
            self.a, self.buf = a.get("href"), []
            self.t = a.get("title") or ""

    def handle_endtag(self, tag):
        if tag in ("script", "style", "nav", "footer"):
            self.skip = max(0, self.skip - 1)
        elif tag == "a" and self.a:
            txt = clean(" ".join(self.buf)) or clean(self.t)
            if not self.skip:
                self.links.append((self.a, txt))
            self.a = None

    def handle_data(self, data):
        if self.a is not None and not self.skip:
            self.buf.append(data)


def read_page(body):
    p = Page()
    m = re.search(rb"charset=[\"']?([\w-]+)", body[:3000])
    try:
        txt = body.decode(m.group(1).decode() if m else "utf-8", "replace")
    except LookupError:
        txt = body.decode("utf-8", "replace")
    p.feed(txt)
    return p


def site(url):
    return re.sub(r"^(www|m|ar)\.", "", urllib.parse.urlsplit(url).netloc.lower())


PROMO = re.compile(r"newsletter|personalization engine|^the (morning|afternoon) wire\b|sign up (for|to)|النشرة البريدية|اشترك (في|الآن)|^رئيس (مجلس|التحرير)|\sالمدة:|حقوق الطبع|©", re.I)


def headlines(page, base):
    seen, out = set(), []
    for href, txt in page.links:
        try:
            link = urllib.parse.urljoin(base, href.strip()).split("#")[0]
            if not link.startswith("http") or site(link) != site(base):
                continue
        except ValueError:
            continue
        txt, ts = split_date(txt)
        if link in seen or len(urllib.parse.urlsplit(link).path) < 6 or not 25 <= len(txt) <= 220 or len(txt.split()) < 5 or PROMO.search(txt) or "/matches/" in link:
            continue
        seen.add(link)
        out.append({"title": txt, "link": link, "ts": ts})
    return out[:50]


def telegram(body, name):
    txt, out = body.decode("utf-8", "replace"), []
    for block in txt.split('data-post="')[1:]:
        post = block.split('"', 1)[0]
        m = re.search(r'js-message_text[^>]*>(.*?)</div>', block, re.S)
        d = re.search(r'<time[^>]*datetime="([^"]+)"', block)
        if m:
            t = clean(re.split(r"<br\s*/?>\s*<br\s*/?>", m.group(1))[0])
            if len(t) > 15:
                out.append({"title": t[:220], "link": "https://t.me/" + post, "ts": parse_date(d.group(1)) if d else None})
    return out[::-1]


def slug_title(link):
    s = urllib.parse.unquote(urllib.parse.urlsplit(link).path.rstrip("/").rsplit("/", 1)[-1])
    s = re.sub(r"\.\w{2,5}$", "", s)
    s = re.sub(r"[-_+]+", " ", s).strip()
    return s if len(re.findall(r"[^\W\d_]{2,}", s)) >= 4 else ""


def read_url(url, known, depth=0):
    """يقرأ أي رابط: RSS أو خريطة موقع أو تليجرام أو يوتيوب أو صفحة عادية."""
    host = urllib.parse.urlsplit(url).netloc.lower()
    if host in ("t.me", "telegram.me"):
        name = urllib.parse.urlsplit(url).path.strip("/").removeprefix("s/").split("/")[0]
        body, _, _ = get(f"https://t.me/s/{name}")
        return telegram(body, name), "تليجرام"
    if host.endswith("youtube.com") and "/feeds/" not in url:
        body, _, _ = get(url)
        m = re.search(rb'(?:"externalId":"|channel_id=|/channel/)(UC[\w-]{22})', body)
        if not m:
            raise ValueError("ده مش رابط قناة يوتيوب")
        url = "https://www.youtube.com/feeds/videos.xml?channel_id=" + m.group(1).decode()
    body, final, _ = get(url)
    if not is_xml(body):
        return headlines(read_page(body), final), "صفحة"
    root = xml_root(body)
    kind = local(root.tag)
    if kind == "sitemapindex":
        if depth > 1:
            return [], "خريطة"
        for sm in pick_maps(root)[:2]:
            try:
                items, _ = read_url(sm, known, depth + 1)
                if items:
                    return items, "خريطة"
            except Exception:
                continue
        return [], "خريطة"
    if kind == "urlset":
        items, budget = parse_urlset(root), 8
        for it in items:
            if it["title"] or it["link"] in known:
                continue
            if budget:
                budget -= 1
                try:
                    it["title"] = re.split(r"\s+[|]\s+", read_page(get(it["link"])[0]).og)[0]
                except Exception:
                    pass
            it["title"] = it["title"] or slug_title(it["link"])
        return [i for i in items if i["title"] or i["link"] in known], "خريطة"
    if host == "trends.google.com":
        return parse_trends(root), "ترندات"
    return parse_feed(root, final), "RSS"


def explain(e):
    if isinstance(e, Refused):
        return str(e)
    if isinstance(e, urllib.error.HTTPError):
        return {401: "الموقع رافض البرامج", 403: "الموقع رافض البرامج", 404: "الرابط مش موجود",
                429: "الموقع طالب نهدّي شوية"}.get(e.code, f"خطأ من الموقع ({e.code})")
    if "CERTIFICATE" in str(e):
        return "مشكلة في شهادة أمان الموقع"
    if isinstance(e, (urllib.error.URLError, TimeoutError, OSError)):
        return "الموقع مش بيرد أو مفيش إنترنت"
    if isinstance(e, ET.ParseError):
        return "ملف الأخبار فيه خطأ"
    return str(e) or type(e).__name__


def fetch_source(src, known, last_good=None):
    """يجرب الروابط المحددة، ثم يبحث بنفسه في الموقع عن RSS أو خريطة أو عناوين."""
    tried, err = set(), None
    fixed = list(src.get("urls") or [])
    if last_good:
        fixed.insert(0, last_good)

    def attempt(u):
        nonlocal err
        if not u or u in tried:
            return None
        tried.add(u)
        try:
            items, how = read_url(u, known)
            if items and all(i["ts"] and i["ts"] < time.time() - 3 * 86400 for i in items):
                err = err or ValueError("آخر خبر في المصدر ده قديم")
            elif items:
                return items, how, u
        except Exception as e:
            err = err or e
        return None

    for u in fixed:
        r = attempt(u)
        if r:
            return r
    home = src.get("home")
    if home:
        page = final = None
        try:
            body, final, _ = get(home)
            if is_xml(body):
                r = attempt(home)
                if r:
                    return r
            else:
                page = read_page(body)
        except Exception as e:
            err = err or e
        if page:
            for f in page.feeds[:3]:
                r = attempt(urllib.parse.urljoin(final, f))
                if r:
                    return r
            hl = headlines(page, final)
            if len(hl) >= 5:
                return hl, "صفحة", home
        for sm in ROBOTS.load(home)[2][:3]:
            r = attempt(sm)
            if r:
                return r
    raise err or ValueError("مالقيتش أخبار في الرابط ده")


# ---------------------------------------------------------------- storage
class Store:
    def __init__(self, folder):
        self.db = sqlite3.connect(os.path.join(folder, "news.db"), check_same_thread=False)
        self.db.row_factory = sqlite3.Row
        self.lock = threading.RLock()
        with self.lock:
            self.db.executescript("""
            CREATE TABLE IF NOT EXISTS items(id INTEGER PRIMARY KEY, link TEXT UNIQUE, title TEXT, source TEXT,
              section TEXT, ts REAL, dated INTEGER, seen REAL, story INTEGER, fresh INTEGER);
            CREATE TABLE IF NOT EXISTS stories(id INTEGER PRIMARY KEY, status TEXT, changed REAL);
            CREATE TABLE IF NOT EXISTS drafts(story INTEGER PRIMARY KEY, body TEXT, done INTEGER);
            CREATE INDEX IF NOT EXISTS i_story ON items(story); CREATE INDEX IF NOT EXISTS i_ts ON items(ts);""")
            cols = {c[1] for c in self.db.execute("PRAGMA table_info(items)")}
            for name, kind in (("trend", "TEXT"), ("hits", "INTEGER"), ("trend_at", "REAL"), ("extra", "TEXT")):
                if name not in cols:
                    self.db.execute(f"ALTER TABLE items ADD COLUMN {name} {kind}")
            self.db.commit()
            self.db.execute("DELETE FROM items WHERE source='أخبار النجوم' OR title LIKE '%الاضافة منذ%' OR title LIKE '% المدة: %' OR title LIKE '%حقوق الطبع%'"
                            " OR (source='إعلام دوت كوم' AND title GLOB '*[0-9], 20[0-9][0-9]') OR title LIKE '%ديسمبر, 2026'")
            self.db.execute("UPDATE items SET extra=NULL")
            for i, t in self.db.execute("SELECT id,title FROM items WHERE source='AP News' OR link LIKE '%filgoal.com/matches/%'").fetchall():
                if PROMO.search(t) or self.db.execute("SELECT 1 FROM items WHERE id=? AND link LIKE '%/matches/%'", (i,)).fetchone():
                    self.db.execute("DELETE FROM items WHERE id=?", (i,))
            self.db.commit()
        self.index()

    def index(self):
        self.leads, self.inv = {}, {}
        for r in self.db.execute("SELECT story,title,MAX(ts) ts FROM items WHERE ts>? GROUP BY story,title",
                                 (time.time() - 36 * 3600,)):
            self.lead(r["story"], tokens(r["title"]), r["ts"])

    def lead(self, story, tk, ts):
        self.leads.setdefault(story, []).append((tk, ts))
        for t in tk:
            self.inv.setdefault(t, set()).add(story)

    def match(self, tk, ts):
        if len(tk) < 4:
            return None
        count = {}
        for t in tk:
            for s in self.inv.get(t, ()):
                count[s] = count.get(s, 0) + 1
        best = (0, None)
        for s, c in count.items():
            if c < 4:
                continue
            for other, ots in self.leads[s]:
                if abs(ts - ots) > 36 * 3600:
                    continue
                sh = len(tk & other)
                j, cover = sh / len(tk | other), sh / min(len(tk), len(other))
                if sh >= 4 and (j >= 0.45 or (sh >= 5 and cover >= 0.75)):
                    best = max(best, (j, s))
        return best[1]

    def known(self, source):
        with self.lock:
            return {r[0] for r in self.db.execute("SELECT link FROM items WHERE source=?", (source,))}

    def add(self, src, items):
        now, new = time.time(), 0
        with self.lock:
            first = not self.db.execute("SELECT 1 FROM items WHERE source=? LIMIT 1", (src["name"],)).fetchone()
            groups = {}
            for it in items:
                title, link = it["title"][:300], it["link"]
                if not title or not link.startswith(("http://", "https://")):
                    continue
                ts = it["ts"]
                if ts and ts > now + 300:  # موقع يكتب توقيت القاهرة على أنه توقيت عالمي
                    shift = datetime.now().astimezone().utcoffset().total_seconds()
                    if shift > 0 and ts - shift <= now + 300:
                        ts -= shift
                dated = bool(ts and ts <= now + 300)
                if not dated:
                    ts = now
                if ts < now - 3 * 86400:
                    continue
                word = it.get("trend")
                old = self.db.execute("SELECT story,section FROM items WHERE link=?", (link,)).fetchone()
                if old:
                    if word:
                        self.db.execute("UPDATE items SET trend=?,hits=?,trend_at=? WHERE link=?", (word, it["hits"], now, link))
                        groups.setdefault(word, old[0])
                    elif src["section"] != ART and old[1] == ART and not self.art(title):
                        self.db.execute("UPDATE items SET section=?,source=? WHERE link=?", (src["section"], src["name"], link))
                    elif src.get("tag") and self.art(title):
                        self.db.execute("UPDATE items SET extra=? WHERE link=?", (src["section"], link))
                    continue
                tk = tokens(title)
                story = groups.get(word) if word else None
                if story is None:
                    story = self.match(tk, ts)
                fresh = int(not first and ts > now - 3 * 3600)
                cur = self.db.execute("INSERT INTO items(link,title,source,section,ts,dated,seen,story,fresh,trend,hits,trend_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)",
                                      (link, title, src["name"], src["section"], ts, int(dated), now, story, fresh, word, it.get("hits"), now if word else None))
                if story is None:
                    story = cur.lastrowid
                    self.db.execute("UPDATE items SET story=? WHERE id=?", (story, story))
                    self.db.execute("INSERT OR REPLACE INTO stories VALUES(?,?,?)", (story, "new", now))
                if word:
                    groups.setdefault(word, story)
                self.lead(story, tk, ts)
                new += 1
            self.db.commit()
        return new

    def purge(self):
        with self.lock:
            self.db.execute("""DELETE FROM items WHERE ts<? AND story IN
              (SELECT id FROM stories WHERE status IN ('new','rejected'))""", (time.time() - KEEP_DAYS * 86400,))
            self.db.execute("DELETE FROM stories WHERE id NOT IN (SELECT story FROM items)")
            self.db.execute("DELETE FROM drafts WHERE story NOT IN (SELECT id FROM stories)")
            self.db.commit()
            self.index()

    art = staticmethod(lambda title: [])

    def stories(self, status=None, hours=48):
        with self.lock:
            q = "SELECT i.*, s.status FROM items i JOIN stories s ON s.id=i.story WHERE "
            if status in ("selected", "published"):
                rows = self.db.execute(q + "s.status=? ORDER BY i.ts", (status,)).fetchall()
            else:
                rows = self.db.execute(q + "(s.status=? OR ?='') AND i.ts>? ORDER BY i.ts",
                                       (status or "", status or "", time.time() - hours * 3600)).fetchall()
        g = {}
        for r in rows:
            g.setdefault(r["story"], []).append(r)
        out = []
        for sid, its in g.items():
            src, links = [], []
            for r in its:
                if r["source"] not in src:
                    src.append(r["source"])
                    links.append({"source": r["source"], "link": r["link"], "title": r["title"]})
            last = its[-1]
            secs = list(dict.fromkeys([r["section"] for r in its if r["section"] != TREND] + [r["extra"] for r in its if r["extra"]]))
            hot = max((r for r in its if r["trend"] and r["trend_at"] and r["trend_at"] > time.time() - 86400), key=lambda r: r["hits"] or 0, default=None)
            if ART not in secs and any(re.search("[\u0600-\u06ff]", r["title"]) and self.art(r["title"]) for r in its):
                secs.insert(0, ART)
            elif ART in secs:
                secs.remove(ART)
                secs.insert(0, ART)
            names = {outlet(r["source"]) for r in its if r["source"] != "ترند جوجل"}
            arab = any(re.search("[\u0600-\u06ff]", r["title"]) for r in its)
            buzz = arab and (len(names) >= 3 or any(BUZZ.search(r["title"]) or r["section"] == TREND and not r["trend"] for r in its))
            if hot or buzz:
                secs.append(TREND)
            secs = secs or [TREND]
            out.append({"id": sid, "title": its[0]["title"], "link": its[0]["link"], "ts": last["ts"], "seen": max(r["seen"] for r in its),
                        "dated": bool(last["dated"]), "sections": secs,
                        "trend": hot["trend"] if hot else "", "hits": (hot["hits"] or 0) if hot else 0,
                        "buzz": bool(buzz), "outlets": len(names) or 1,
                        "sources": links, "status": its[0]["status"], "fresh": any(r["fresh"] for r in its)})
        out.sort(key=lambda x: x["ts"], reverse=True)
        return out

    def draft(self, sid):
        with self.lock:
            r = self.db.execute("SELECT body,done FROM drafts WHERE story=?", (sid,)).fetchone()
        return dict(json.loads(r["body"]), done=bool(r["done"])) if r else {}

    def save_draft(self, sid, body, done):
        with self.lock:
            self.db.execute("""INSERT INTO drafts VALUES(?,?,?) ON CONFLICT(story) DO UPDATE SET
              body=excluded.body, done=MAX(done,excluded.done)""", (sid, json.dumps(body, ensure_ascii=False), int(done)))
            self.db.commit()

    def set_status(self, sid, st):
        with self.lock:
            self.db.execute("UPDATE stories SET status=?, changed=? WHERE id=?", (st, time.time(), sid))
            self.db.commit()


# ---------------------------------------------------------------- engine
class Engine:
    def __init__(self, folder=DATA):
        os.makedirs(folder, exist_ok=True)
        self.cfg, self.store = Settings(folder), Store(folder)
        self.store.art = matcher(self.cfg.d.get("art_words", []))
        self.health, self.good = {}, {}
        self.wake, self.busy, self.last = threading.Event(), False, 0
        self.one = threading.Lock()

    def scan_one(self, s):
        try:
            items, how, url = fetch_source(s, self.store.known(s["name"]), self.good.get(s["name"]))
            self.good[s["name"]] = url
            n = self.store.add(s, items)
            self.health[s["name"]] = {"ok": True, "how": how, "count": len(items), "new": n, "at": time.time()}
        except Exception as e:
            self.good.pop(s["name"], None)
            self.health[s["name"]] = {"ok": False, "error": explain(e), "at": time.time()}

    def scan(self):
        with self.one:
            self.busy = True
            try:
                with ThreadPoolExecutor(8) as ex:
                    list(ex.map(self.scan_one, [s for s in self.cfg.sources() if s.get("on", True)]))
                self.store.purge()
                self.last = time.time()
            finally:
                self.busy = False

    def loop(self):
        while True:
            self.wake.clear()
            try:
                self.scan()
            except Exception as e:
                print("scan error:", e)
            self.wake.wait(max(2, int(self.cfg.d.get("minutes", 5))) * 60)

    def news(self, q):
        g = lambda k: (q.get(k) or [""])[0]
        status = g("status") if g("status") in STATUSES else ""
        watch, urgent = matcher(self.cfg.d["watch"]), matcher(self.cfg.d["urgent"])
        rows = self.store.stories(status)
        text, multi, only = norm(g("q")).strip(), g("multi") == "1", g("only")
        res, counts, alerts = [], {}, []
        for r in rows:
            r["watch"], r["urgent"] = watch(r["title"]), urgent(r["title"])
            if r["urgent"] and r["fresh"] and r["status"] == "new":
                alerts.append({"id": r["id"], "title": r["title"], "source": r["sources"][0]["source"]})
            if text and text not in norm(" ".join([r["title"], r["trend"]] + [s["source"] for s in r["sources"]])):
                continue
            if multi and r["outlets"] < 2:
                continue
            if only == "watch" and not (r["watch"] or r["urgent"]):
                continue
            counts[""] = counts.get("", 0) + 1
            for s in r["sections"]:
                counts[s] = counts.get(s, 0) + 1
            if g("section") and g("section") not in r["sections"]:
                continue
            res.append(r)
        if g("section") == TREND:
            res.sort(key=lambda r: (-r["hits"], -r["outlets"], -r["ts"]))
        bad = [n for n, h in self.health.items() if not h["ok"]]
        return {"items": res[:300], "total": len(res), "counts": counts, "alerts": alerts[:20], "busy": self.busy,
                "last": self.last, "bad": len(bad), "minutes": self.cfg.d.get("minutes", 5)}

    def export(self):
        names = {"selected": "هننشره", "published": "اتنشر"}
        buf = io.StringIO()
        w = csv.writer(buf)
        w.writerow(["التاريخ", "القسم", "العنوان", "المصادر", "عدد المصادر", "الرابط", "حالة التحقق", "الكابشن",
                    "حالة التصميم", "ميعاد النشر", "الحالة", "التفاعل بعد 24 ساعة"])
        safe = lambda v: "'" + v if v[:1] in "=+-@\t\r" and v else v
        for st in ("selected", "published"):
            for r in self.store.stories(st):
                d = self.store.draft(r["id"])
                w.writerow([datetime.fromtimestamp(r["ts"]).strftime("%Y-%m-%d %H:%M"), r["sections"][0], safe(r["title"]),
                            safe("، ".join(s["source"] for s in r["sources"])), len(r["sources"]), r["link"],
                            "", safe(d.get("caption", "")), "جاهز" if d.get("done") else "", "", names[st], ""])
        return buf.getvalue().encode("utf-8-sig")

    def add_source(self, b):
        name, url, sec = (str(b.get(k) or "").strip() for k in ("name", "url", "section"))
        if not name or not url or not sec:
            raise ValueError("اكتب الاسم والرابط والقسم")
        if not re.match(r"https?://", url):
            url = "https://" + url
        host = urllib.parse.urlsplit(url).netloc.lower()
        if re.search(r"(^|\.)(facebook\.com|fb\.com|fb\.watch|instagram\.com|tiktok\.com|x\.com|twitter\.com)$", host):
            raise ValueError("المنصة دي مش بتسمح بالرصد الآلي. ابحث عن موقع الصفحة أو قناة تليجرام أو يوتيوب ليها")
        if any(s["name"] == name for s in self.cfg.sources()):
            raise ValueError("فيه مصدر بنفس الاسم")
        s = {"name": name, "section": sec, "home": url, "urls": [url], "on": True}
        try:
            items, how, good = fetch_source(s, set())
        except Exception as e:
            raise ValueError("ما قدرتش أقرا المصدر: " + explain(e))
        with self.cfg.lock:
            self.cfg.d["sources"].append(s)
            self.cfg.save()
        self.good[name] = good
        n = self.store.add(s, items)
        self.health[name] = {"ok": True, "how": how, "count": len(items), "new": n, "at": time.time()}
        return {"message": f"اتضاف. لقيت {len(items)} خبر"}


ASSETS = {"/assets/logo.png": "image/png", "/assets/icon.png": "image/png", "/assets/mediabunny.js": "text/javascript; charset=utf-8", "/assets/video.js": "text/javascript; charset=utf-8", "/assets/stick.js": "text/javascript; charset=utf-8", "/assets/frames.js": "text/javascript; charset=utf-8", "/assets/studio.js": "text/javascript; charset=utf-8"}
ASSETS.update({f"/assets/readex-pro-{s}-{w}-normal.woff2": "font/woff2" for s in ("arabic", "latin") for w in (500, 700)})


ASSETS["/assets/qrcode.js"] = "text/javascript; charset=utf-8"
ASSETS["/assets/hevc.js"] = "text/javascript; charset=utf-8"
ASSETS["/assets/hevc.wasm"] = "application/wasm"
ASSETS["/assets/touch.png"] = "image/png"
ASSETS["/assets/estefham-logo.png"] = ASSETS["/assets/scene-logo.png"] = "image/png"
ASSETS.update({f"/assets/rubik-{s}-{w}-normal.woff2": "font/woff2" for s in ("arabic", "latin") for w in (500, 700)})
ASSETS.update({f"/assets/cairo-{s}-{w}-normal.woff2": "font/woff2" for s in ("arabic", "latin") for w in (600, 700)})
PAGES = {"mashhad": DATA, "estefham": os.path.join(DATA, "estefham"), "scene": os.path.join(DATA, "scene")}


class Phone:
    """يفتح الأداة للموبايل على نفس شبكة الواي فاي، وبرمز سري لازم يكون مع الموبايل."""
    def __init__(self):
        self.path, self.srv, self.ip, self.lock = os.path.join(DATA, "phone.json"), None, "", threading.RLock()
        try:
            with open(self.path, encoding="utf-8") as f:
                d = json.load(f)
            self.on, self.key = bool(d["on"]), str(d["key"])
        except (OSError, ValueError, KeyError):
            self.on, self.key = False, secrets.token_urlsafe(18)

    def save(self):
        with open(self.path, "w", encoding="utf-8") as f:
            json.dump({"on": self.on, "key": self.key}, f)

    @staticmethod
    def find_ip():
        if os.environ.get("RADAR_LAN"):
            return os.environ["RADAR_LAN"]
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        try:
            s.connect(("192.0.2.1", 9))
            ip = s.getsockname()[0]
        except OSError:
            return ""
        finally:
            s.close()
        a = ipaddress.ip_address(ip)
        return ip if a.is_private and not a.is_loopback else ""

    def stop(self):
        if self.srv:
            srv, self.srv, self.ip = self.srv, None, ""
            threading.Thread(target=lambda: (srv.shutdown(), srv.server_close()), daemon=True).start()

    def refresh(self):
        with self.lock:
            ip = self.find_ip() if self.on else ""
            if self.srv and ip != self.ip:
                self.stop()
            err = ""
            if self.on and not ip:
                err = "الكمبيوتر مش متوصل بشبكة. وصّله بالواي فاي وجرّب تاني"
            elif self.on and not self.srv:
                try:
                    self.srv, self.ip = Server((ip, PORT), Handler), ip
                    threading.Thread(target=self.srv.serve_forever, daemon=True).start()
                except OSError:
                    err = "ما قدرتش أفتح الأداة على الشبكة. اقفل البرنامج وشغّله تاني"
            return {"on": self.on, "error": err, "url": f"http://{self.ip}:{PORT}/?k={self.key}" if self.srv else ""}

    def set(self, on):
        with self.lock:
            self.on = on
            self.save()
            return self.refresh()

    def reset(self):
        with self.lock:
            self.key = secrets.token_urlsafe(18)
            self.save()
            return self.refresh()


class Handler(BaseHTTPRequestHandler):
    engines = {}
    phone = None
    cookie = False

    def log_message(self, *a):
        pass

    def send(self, body, ctype="application/json; charset=utf-8", code=200, extra=()):
        if not isinstance(body, bytes):
            body = json.dumps(body, ensure_ascii=False).encode()
        self.send_response(code)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        if self.cookie:
            self.send_header("Set-Cookie", f"radar={self.phone.key}; Path=/; Max-Age=31536000; HttpOnly; SameSite=Strict")
        for k, v in extra:
            self.send_header(k, v)
        self.end_headers()
        self.wfile.write(body)

    def is_local(self):
        return self.server is not (self.phone and self.phone.srv) and self.client_address[0] == "127.0.0.1"

    def allowed(self):
        host, self.cookie = self.headers.get("Host", ""), False
        if self.is_local():
            if host in (f"127.0.0.1:{PORT}", f"localhost:{PORT}"):
                return True
        elif self.phone and self.phone.on and host == f"{self.phone.ip}:{PORT}":
            q = urllib.parse.parse_qs(urllib.parse.urlsplit(self.path).query).get("k", [""])[0]
            m = re.search(r"(?:^|;\s*)radar=([\w-]+)", self.headers.get("Cookie") or "")
            good = lambda v: hmac.compare_digest(v.encode(), self.phone.key.encode())
            if self.command == "GET" and good(q):
                self.cookie = True
                return True
            if m and good(m.group(1)):
                return True
        self.send("<meta charset=utf-8><meta name=viewport content='width=device-width'><p dir=rtl style='font:18px sans-serif;padding:30px'>"
                  "الموبايل ده مش مربوط. افتح «الموبايل» على الكمبيوتر وصوّر الكود.</p>".encode(), "text/html; charset=utf-8", 403)
        return False

    def do_GET(self):
        if not self.allowed():
            return
        u = urllib.parse.urlsplit(self.path)
        page = urllib.parse.parse_qs(u.query).get("page", ["mashhad"])[0]
        e = self.engines.get(page)
        if not e:
            return self.send({"error": "صفحة غير معروفة"}, code=404)
        if u.path == "/":
            with open(os.path.join(HERE, "index.html"), "rb") as f:
                self.send(f.read(), "text/html; charset=utf-8")
        elif u.path == "/api/version":
            self.send({"version": VERSION})
        elif u.path == "/api/phone" and self.is_local():
            self.send(self.phone.refresh())
        elif u.path == "/api/news":
            self.send(e.news(urllib.parse.parse_qs(u.query)))
        elif u.path == "/api/settings":
            src = e.cfg.sources()
            for s in src:
                s["health"] = e.health.get(s["name"])
            self.send({"sources": src, "watch": e.cfg.d["watch"], "urgent": e.cfg.d["urgent"],
                       "minutes": e.cfg.d["minutes"], "sections": e.cfg.d["sections"]})
        elif u.path == "/api/draft":
            sid = urllib.parse.parse_qs(u.query).get("id", ["0"])[0]
            self.send(e.store.draft(int(sid)) if sid.isdigit() else {})
        elif u.path in ASSETS:
            with open(os.path.join(HERE, "assets", u.path.rsplit("/", 1)[1]), "rb") as f:
                self.send(f.read(), ASSETS[u.path])
        elif u.path == "/export.csv":
            self.send(e.export(), "text/csv; charset=utf-8",
                      extra=[("Content-Disposition", f'attachment; filename="{page}-news-{datetime.now():%Y-%m-%d}.csv"')])
        else:
            self.send({"error": "غير موجود"}, code=404)

    def do_POST(self):
        if not self.allowed():
            return
        if self.headers.get("X-Radar") != "1":
            return self.send({"error": "ممنوع"}, code=403)
        u = urllib.parse.urlsplit(self.path)
        self.path = u.path
        e = self.engines.get(urllib.parse.parse_qs(u.query).get("page", ["mashhad"])[0])
        if not e:
            return self.send({"error": "صفحة غير معروفة"}, code=404)
        try:
            b = json.loads(self.rfile.read(min(int(self.headers.get("Content-Length") or 0), 200000)) or b"{}")
            out = {"ok": True}
            if self.path == "/api/status":
                if b.get("status") not in STATUSES:
                    raise ValueError("حالة غير معروفة")
                e.store.set_status(int(b["id"]), b["status"])
            elif self.path == "/api/phone" and self.is_local():
                out = self.phone.reset() if b.get("reset") else self.phone.set(bool(b.get("on")))
            elif self.path == "/api/draft":
                keys = ("kind", "size", "head", "small", "role", "punch", "tag", "caption", "details")
                e.store.save_draft(int(b["id"]), {k: str(b.get(k) or "")[:6000] for k in keys}, bool(b.get("done")))
            elif self.path == "/api/scan":
                e.wake.set()
            elif self.path == "/api/source/add":
                out = e.add_source(b)
            elif self.path == "/api/source/toggle":
                with e.cfg.lock:
                    for s in e.cfg.d["sources"]:
                        if s["name"] == b["name"]:
                            s["on"] = bool(b["on"])
                    e.cfg.save()
                e.health.pop(b["name"], None)
                if b["on"]:
                    e.wake.set()
            elif self.path == "/api/source/delete":
                with e.cfg.lock:
                    e.cfg.d["sources"] = [s for s in e.cfg.d["sources"] if s["name"] != b["name"]]
                    e.cfg.save()
                e.health.pop(b["name"], None)
            elif self.path == "/api/words":
                split = lambda t: list(dict.fromkeys(x.strip() for x in re.split(r"[\n,،]", str(t)) if x.strip()))[:200]
                with e.cfg.lock:
                    e.cfg.d["watch"], e.cfg.d["urgent"] = split(b["watch"]), split(b["urgent"])
                    e.cfg.d["minutes"] = min(60, max(2, int(b["minutes"])))
                    e.cfg.save()
            else:
                return self.send({"error": "غير موجود"}, code=404)
            self.send(out)
        except (ValueError, KeyError, TypeError) as x:
            self.send({"error": str(x)}, code=400)


class Server(ThreadingHTTPServer):
    daemon_threads = True
    allow_reuse_address = os.name != "nt"


def main():
    url = f"http://127.0.0.1:{PORT}/"
    quiet = "--no-browser" in sys.argv
    try:
        srv = Server(("127.0.0.1", PORT), Handler)
    except OSError:
        try:
            with urllib.request.build_opener(urllib.request.ProxyHandler({})).open(url + "api/version", timeout=5) as f:
                same = json.load(f).get("version") == VERSION
        except Exception:
            same = False
        if not same:
            print("An OLD copy of the radar is still running.")
            print("Close its black window first, then run start.bat again.")
            return
        print("The radar is already running. Opening it.")
        if not quiet:
            webbrowser.open(url)
        return
    for name, folder in PAGES.items():
        Handler.engines[name] = Engine(folder)
        threading.Thread(target=Handler.engines[name].loop, daemon=True).start()
    Handler.phone = Phone()
    Handler.phone.refresh()
    print("News radar is running:", url)
    print("Keep this window open. Close it to stop.")
    if not quiet:
        webbrowser.open(url)
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
