import base64, concurrent.futures, hashlib, io, json, re, urllib.request, xml.etree.ElementTree as ET
from PIL import Image
sources=json.loads("{\"1007080\":\"https://api.mediahuisradio.nl/media/dy1jv4tg/100p-nl-1200x1200_70s-80s.jpg\",\"1009000\":\"https://api.mediahuisradio.nl/media/xqzc2tzk/100p-nl-1200x1200_90s-00s.jpg\",\"tukkerfm\":\"https://tukker.fm/assets/theme/tukker/logo.png\",\"sky0010\":\"https://images.ctfassets.net/m3kfiwxadki8/zv8E2k2HudesXp4oiH0R8/8ce425c83a0c7a639b4105cf83f387a0/sky-00s10s-tile.png\",\"sky80s\":\"https://images.ctfassets.net/m3kfiwxadki8/3i447r8acvn6WelIDN7mjK/7c312078be4e67d735e6f755e5552959/sky-80s-tile.png\",\"skytop1000\":\"https://images.ctfassets.net/m3kfiwxadki8/4X3g7umw5QYnsLB0HfzsJI/f8e89182cba04dfec53b4c7e1c5b6db1/sky-top1000-tile.png\",\"skysummer\":\"https://images.ctfassets.net/m3kfiwxadki8/3HAA4wE39L9ARPhEOeLo73/fb0874869bc65414dfeab26aa7443a46/sky-summer-tile.png\",\"skysmooth\":\"https://images.ctfassets.net/m3kfiwxadki8/4ylDGRUz7MzUhwJjpgmVmM/d7ebde86c47ebe53c964c17c193e7476/sky-smooth-tile.png\",\"sublimejazz\":\"https://api.mediahuisradio.nl/media/31cdrjn2/sublime-new-website-programmas_1-1_jazz.png\",\"sublimerb\":\"https://api.mediahuisradio.nl/media/rewhresw/sublime-new-website-programmas_1-1_rb_90s_00s.png\",\"sublimesoul\":\"https://api.mediahuisradio.nl/media/lwtnrnzd/sublime-new-website-programmas_1-1_soulclassics.png\",\"sublimechill\":\"https://api.mediahuisradio.nl/media/50ydnorb/sublime-new-website-programmas_1-1_sundaychill.png\"}")
streams=json.loads("{\"tukkerfm\":\"https://stream.tukkerfm.nl/tukkerfm\",\"qmusiclimburg\":\"https://icecast-qmusicnl-cdp.triple-it.nl/Qmusic_qlmb.mp3\",\"veronica80s\":\"https://stream.radioveronica.nl/dab01\",\"veronicarock\":\"https://playerservices.streamtheworld.com/api/livestream-redirect/SRGSTR11.mp3\",\"radio106070\":\"https://playerservices.streamtheworld.com/api/livestream-redirect/TLPSTR18.mp3\",\"radio10top4000\":\"https://playerservices.streamtheworld.com/api/livestream-redirect/TLPSTR24.mp3\",\"joenonstop\":\"https://stream.joe.nl/nonstop/aac\",\"sky0010\":\"https://playerservices.streamtheworld.com/api/livestream-redirect/SRGSTR05.mp3\",\"sky80s\":\"https://playerservices.streamtheworld.com/api/livestream-redirect/SRGSTR04.mp3\",\"skyhitswork\":\"https://playerservices.streamtheworld.com/api/livestream-redirect/SRGSTR24.mp3\",\"skytop1000\":\"https://playerservices.streamtheworld.com/api/livestream-redirect/SRGSTR07.mp3\",\"skysmooth\":\"https://playerservices.streamtheworld.com/api/livestream-redirect/SRGSTR15.mp3\",\"skysummer\":\"https://playerservices.streamtheworld.com/api/livestream-redirect/SRGSTR28.mp3\",\"sublimejazz\":\"https://stream.sublime.nl/web21_mp3\",\"sublimesoul\":\"https://stream.sublime.nl/web22_mp3\",\"sublimechill\":\"https://stream.sublime.nl/web23_mp3\",\"sublimerb\":\"https://stream.sublime.nl/web20_mp3\",\"qmusicnl\":\"https://stream.qmusic.nl/nederlandstalig/mp3\",\"probe-SRGSTR06\":\"https://playerservices.streamtheworld.com/api/livestream-redirect/SRGSTR06.mp3\",\"probe-SRGSTR19\":\"https://playerservices.streamtheworld.com/api/livestream-redirect/SRGSTR19.mp3\",\"probe-SRGSTR02\":\"https://playerservices.streamtheworld.com/api/livestream-redirect/SRGSTR02.mp3\"}")
def asset(item):
    key,url=item
    try:
        req=urllib.request.Request(url,headers={'User-Agent':'Mozilla/5.0'})
        with urllib.request.urlopen(req,timeout=12) as res:
            data=res.read(6000001)
        assert len(data)<=6000000
        img=Image.open(io.BytesIO(data)); img.load()
        assert img.width>20 and img.height>20
        img=img.convert('RGBA'); img.thumbnail((256,256),Image.Resampling.LANCZOS)
        out=io.BytesIO(); img.save(out,format='PNG',optimize=True)
        b=out.getvalue()
        return key, hashlib.sha256(b).hexdigest(),base64.b64encode(b).decode(), len(b)
    except Exception as e:
        print('ASSETERROR',key,repr(e),flush=True);return None
def probe(item):
    key,url=item
    try:
        req=urllib.request.Request(url,headers={'User-Agent':'Mozilla/5.0','Icy-MetaData':'1'})
        with urllib.request.urlopen(req,timeout=9) as res:
            h=res.headers; interval=int(h.get('icy-metaint','0')); mime=h.get('Content-Type','')
            n=interval if 0<interval<262145 else 4096
            sample=res.read(n); track=''
            if interval and len(sample)==interval:
                length=res.read(1); track=res.read(length[0]*16).decode('utf-8','replace') if length else ''
            return dict(id=key,url=res.geturl(),mime=mime,bytes=len(sample),name=h.get('icy-name',''),track=track[:240])
    except Exception as e: return dict(id=key,error=repr(e))
with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
    results=list(pool.map(asset,sources.items()))
    probes=list(pool.map(probe,streams.items()))
for row in results:
    if not row: continue
    key,sha,data,n=row
    print('ASSETINFO',key,sha,n)
    for i in range(0,len(data),3000): print('ASSETDATA',key,i//3000,data[i:i+3000])
for row in probes: print('STREAMPROBE',json.dumps(row,ensure_ascii=False))
