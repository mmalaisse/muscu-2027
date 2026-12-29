# python outils/fautes.py [0 ou 1 : une moitié] : ajoute une faute de technique au geste filmé, le coach doit la dire ; sans faute, il ne doit pas l'inventer
import sys,os; sys.path.insert(0,os.path.dirname(__file__)); from planche import serveur,ARGS
from playwright.sync_api import sync_playwright
L=[('curl-marteau',90,{'sp':[-24,0,0]},'dos'),('tri-corde',90,{'sp':[24,0,0]},'buste'),('squat',0,{'genoux':1},'genoux'),('squat',35,{'sp':[42,0,0]},'penché'),('lat-halteres',0,{'sp':[0,0,34]},'élan'),('dm-barre',65,{'sp':[-28,0,0]},'cambre'),('pompes',90,{'r':[-12,0,0],'p':[0,-.1,0],'jambes':-20},'hanches')]
if len(sys.argv)>1: L=[x for x in L if x[0]==sys.argv[1]] if not sys.argv[1].isdigit() else L[int(sys.argv[1])::2]
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',args=ARGS); g=b.new_page(viewport={'width':700,'height':980}); g.goto(serveur()+'outils/tournage.html'); g.wait_for_function('window.pret',timeout=40000)
    for i,az,d,m in L:
        if not g.evaluate("i=>!!COACH[i]",i): print(i,'inconnu'); continue
        for f in (None,d):
            r=g.evaluate("a=>serie(a)",{'id':i,'az':az,'n':3,'def':f}); r.pop('F'); t=r['b'].get('top') or []; import re; vu=[x for x in t if re.search(m,x[0].lower())]; print(('BON ' if bool(vu)==bool(f) else 'RATÉ'),i,'avec faute' if f else 'propre    ',f"{r['reps']}/3",t[:3])
    b.close()
