import base64, concurrent.futures, hashlib, io, json, re, urllib.request, html
from PIL import Image
pages={
'veronica':'https://www.radioveronica.nl/',
'qmusic':'https://qmusic.nl/kijk',
'qlimburg':'https://qmusiclimburg.nl/',
'joe':'https://joe.nl/radio-luisteren/online',
'radio10':'https://www.radio10.nl/',
'sky':'https://www.skyradio.nl/zenders',
'pinguin':'https://pinguinradio.com/',
'qnews':'https://qmusic.nl/luister-nu-naar-nieuwe-themazenders-voor-ontspanning-of-extra-energie',
}
def fetch(url,timeout=12,headers=None):
    req=urllib.request.Request(url,headers={'User-Agent':'Mozilla/5.0',**(headers or {})})
    with urllib.request.urlopen(req,timeout=timeout) as res:return res.read(3000000).decode('utf-8','replace')
def inspect(item):
    key,url=item
    try:
        s=html.unescape(fetch(url)).replace('\\/','/').replace('\\u002F','/')
        # Output concrete media URLs and nearby channel configuration; no auth or page tokens.
        urls=re.findall(r'https?://[^\s"<>\\]+',s)
        relevant=[x for x in dict.fromkeys(urls) if re.search(r'(?:rock|(?:beste|best).*80|non.?stop|(?:60|70).*hits|top.?4000|hits.?work|easy|energy|limburg|pinguin|streamtheworld|stream\.radioveronica)',x,re.I) and re.search(r'(?:\.png|\.jpg|\.svg|\.mp3|\.aac|\.webp|stream\.radioveronica)',x,re.I)]
        print('PAGESOURCES',key,json.dumps(relevant[:65]),flush=True)
        for m in list(re.finditer(r'(?:SRGSTR11|Rock Radio|RockRadio|rockradio|DAB01_MP3|qnl_easy|qnl_energy)',s,re.I))[:12]:
            fragment=s[max(0,m.start()-120):m.end()+200]
            # Do not log unrelated page HTML.
            if re.search(r'(?:stream|\.png|\.jpg|\.mp3|\.aac)',fragment,re.I):print('PAGEFRAGMENT',key,fragment[:320],flush=True)
    except Exception as e: print('PAGEERROR',key,repr(e),flush=True)
def probe(item):
    key,url=item
    try:
        req=urllib.request.Request(url,headers={'User-Agent':'Mozilla/5.0','Icy-MetaData':'1'})
        with urllib.request.urlopen(req,timeout=10) as res:
            h=res.headers; interval=int(h.get('icy-metaint','0')); mime=h.get('Content-Type','')
            n=interval if 0<interval<262145 else 4096
            sample=res.read(n); track=''
            if interval and len(sample)==interval:
                length=res.read(1); track=res.read(length[0]*16).decode('utf-8','replace') if length else ''
            return dict(id=key,url=res.geturl(),mime=mime,bytes=len(sample),name=h.get('icy-name',''),track=track[:240])
    except Exception as e: return dict(id=key,error=repr(e))
streams={
'rock-mp3':'https://playerservices.streamtheworld.com/api/livestream-redirect/SRGSTR11.mp3',
'rock-aac':'https://playerservices.streamtheworld.com/api/livestream-redirect/SRGSTR11AAC.aac',
'rock-lower':'https://playerservices.streamtheworld.com/api/livestream-redirect/srgstr11.mp3',
'rock-provider':'https://stream.radioveronica.nl/rockradio',
'rock-provider-web':'https://stream.radioveronica.nl/web11_mp3',
'joe-repeat':'https://stream.joe.nl/nonstop/aac',
'qlimburg-repeat':'https://icecast-qmusicnl-cdp.triple-it.nl/Qmusic_qlmb.mp3',
'qnl-repeat':'https://stream.qmusic.nl/nederlandstalig/mp3',
'q10s':'https://stream.qmusic.nl/10s/aac',
'veronica-nonstop-existing':'https://playerservices.streamtheworld.com/api/livestream-redirect/SRGSTR09.mp3',
'veronica-nonstop-dab02':'https://stream.radioveronica.nl/dab02'
}
with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
    list(pool.map(inspect,pages.items()))
    for result in pool.map(probe,streams.items()):print('STREAMPROBE',json.dumps(result,ensure_ascii=False),flush=True)
