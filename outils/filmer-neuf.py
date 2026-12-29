# un film neuf par exercice, à un angle et une hauteur jamais utilisés pour régler le coach ; sys.argv: dossier, moitié, secondes
import sys,json,time,os; sys.path.insert(0,os.path.dirname(__file__)); from planche import serveur,ARGS
from playwright.sync_api import sync_playwright
D=sys.argv[1]; h=int(sys.argv[2]); mx=float(sys.argv[3]); os.makedirs(D,exist_ok=True); T=time.time(); n=0
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',args=ARGS); g=b.new_page(viewport={'width':700,'height':980}); g.goto(serveur()+'outils/tournage.html'); g.wait_for_function('window.pret',timeout=40000)
    S=set(g.evaluate("import('/js/coach/regles.js').then(m=>[...m.SANS_CAMERA])"))
    C=g.evaluate("Object.fromEntries(Object.entries(COACH).map(([k,v])=>[k,Object.entries(v.vues).sort((a,b)=>b[1].n-a[1].n).map(x=>+x[0])]))")
    L=[(i,v[k%len(v)]+(7 if k%2 else -7),(1,11)[(k//2)%2]) for k,(i,v) in enumerate(sorted((i,v) for i,v in C.items() if v and i not in S))]
    for i,az,el in L[h::2]:
        f=os.path.join(D,f'{i}@{az}.json')
        if os.path.exists(f): continue
        if time.time()-T>mx: break
        r=g.evaluate("a=>serie(a)",{'id':i,'az':az,'el':el,'court':3}); json.dump({'attendu':r['attendu'],'F':r['F']},open(f,'w')); n+=1
    b.close()
print('moitié',h,n,'sur',len(L[h::2]),round(time.time()-T),'s')
