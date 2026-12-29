# python outils/tournage.py sortie.json [secondes max] [ids,séparés] : le coach complet devant une personne en 3D
import sys,json,time,random,os; sys.path.insert(0,os.path.dirname(__file__)); from planche import serveur,ARGS
from playwright.sync_api import sync_playwright
out=sys.argv[1]; mx=float(sys.argv[2]) if len(sys.argv)>2 else 600; T=time.time(); random.seed(5); U=serveur(); D=out[:-5]+'-points'
R=json.load(open(out)) if os.path.exists(out) and len(sys.argv)<4 else {}
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',args=ARGS); g=b.new_page(viewport={'width':700,'height':980}); g.goto(U+'outils/tournage.html'); g.wait_for_function('window.pret',timeout=40000)
    C=g.evaluate("Object.fromEntries(Object.entries(COACH).map(([k,v])=>[k,Object.entries(v.vues).filter(x=>x[1].n>=.76).sort((a,b)=>b[1].n-a[1].n).map(x=>+x[0])]))"); ids=sys.argv[3].split(',') if len(sys.argv)>3 else list(C)
    for i in ids:
        if i in R or not (C[i] or i in('planche','planche-cote','fermier')): continue
        if time.time()-T>mx: break
        v=(C[i] or [90 if 'planche' in i else 20])[0]; az=v+random.choice([-12,-8,8,12]); R[i]=g.evaluate("a=>serie(a)",{'id':i,'az':az,'el':random.choice([2,5,9])}); r=R[i]; F=r.pop('F'); os.makedirs(D,exist_ok=True); json.dump(F,open(os.path.join(D,i+'.json'),'w'))
        if r['reps']!=r['attendu'] and not r['sec']: print(i,az,f"{r['reps']}/{r['attendu']} vu {r['vu']}% yaw {r['yaw']} {r['phase']} {r['msg']}",flush=True)
        json.dump(R,open(out,'w'))
    b.close()
ok=sum(r['reps']==r['attendu'] for r in R.values()); print(ok,'/',len(R),'justes ;',sum(abs(r['reps']-r['attendu'])<=1 for r in R.values()),'à 1 près ;',round(time.time()-T),'s')
