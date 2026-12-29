# fabrique vignettes/<id>.webp (la pose la plus parlante de chaque exercice)
import sys,os,io,base64,subprocess,json; sys.path.insert(0,os.path.dirname(__file__)); from planche import serveur,ARGS,R
from playwright.sync_api import sync_playwright; from PIL import Image
os.makedirs(os.path.join(R,'vignettes'),exist_ok=True); U=serveur()
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',args=ARGS); g=b.new_page(viewport={'width':600,'height':600}); g.goto(U+'outils/planche.html'); g.wait_for_function('window.pret',timeout=20000)
    ids=g.evaluate("async()=>{const m=await import('../js/exercices.js');window.EXO=m.EXO;return Object.keys(m.EXO)}"); t=0
    for i in ids:
        d=g.evaluate("i=>{S3.zoom=.8;return photo(EXO[i],EXO[i].alterne?0:.78,760,760)}",i); im=Image.open(io.BytesIO(base64.b64decode(d.split(',')[1]))).convert('RGBA'); f=os.path.join(R,'vignettes',i+'.webp'); a=im.getchannel('A').point(lambda v:255 if v>200 else 0).getbbox(); c=max(a[2]-a[0],a[3]-a[1])*1.1; X,Y=(a[0]+a[2])/2,(a[1]+a[3])/2; im=im.crop([round(v) for v in (X-c/2,Y-c/2,X+c/2,Y+c/2)]); im.resize((240,240),Image.LANCZOS).save(f,quality=80); t+=os.path.getsize(f)
    print(len(ids),round(t/1024),'Ko')
