# python outils/filmer.py <dossier> [secondes] [ids] : filme chaque exercice à ±12° de sa meilleure vue (3 répétitions, une trop courte, une dernière) et garde les points
import sys,json,time,os; sys.path.insert(0,os.path.dirname(__file__)); from planche import serveur,ARGS
from playwright.sync_api import sync_playwright
D=sys.argv[1]; mx=float(sys.argv[2]) if len(sys.argv)>2 else 50; os.makedirs(D,exist_ok=True); T=time.time(); U=serveur(); n=0
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',args=ARGS); g=b.new_page(viewport={'width':700,'height':980}); g.goto(U+'outils/tournage.html'); g.wait_for_function('window.pret',timeout=40000)
    C=g.evaluate("Object.fromEntries(Object.entries(COACH).map(([k,v])=>[k,Object.entries(v.vues).filter(x=>x[1].n>=.7).sort((a,b)=>b[1].n-a[1].n).map(x=>+x[0])]))"); ID=sys.argv[3].split(',') if len(sys.argv)>3 else None
    if ID: C={f'{i}':C[i] for i in ID if C.get(i)}
    else: C.update({'planche':[90],'planche-cote':[90],'fermier':[10]})
    for d,el in((12,4),(-12,8)):
        for i in C:
          for v in (C[i] if ID else C[i][:1]):
            f=os.path.join(D,f'{i}@{v+d}.json')
            if os.path.exists(f): continue
            if time.time()-T>mx: break
            r=g.evaluate("a=>serie(a)",{'id':i,'az':v+d,'el':el,'court':3}); json.dump({'attendu':r['attendu'],'F':r['F']},open(f,'w')); n+=1
    b.close()
print(n,'séries filmées, total',len(os.listdir(D)))
