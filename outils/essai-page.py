# python outils/essai-page.py film.mjpeg squat 5 [captures] [largeur hauteur] : la vraie page du coach, avec un film à la place de la caméra
import sys,os,time; sys.path.insert(0,os.path.dirname(__file__)); from planche import serveur,ARGS
from playwright.sync_api import sync_playwright
film,i,att=sys.argv[1],sys.argv[2],int(sys.argv[3]); cap=sys.argv[4] if len(sys.argv)>4 else None; w,h=(int(sys.argv[5]),int(sys.argv[6])) if len(sys.argv)>6 else (1100,820); U=serveur()
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',args=ARGS+['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--use-file-for-fake-video-capture='+os.path.abspath(film)]); c=b.new_context(viewport={'width':w,'height':h}); g=c.new_page(); hors=[]; g.on('pageerror',lambda e:print('ERR',e)); g.on('request',lambda r:hors.append(r.url) if not r.url.startswith((U,'blob:','data:')) else None)
    g.add_init_script("window.dits=[];if(window.speechSynthesis)speechSynthesis.speak=u=>dits.push([Math.round(performance.now()/100)/10,u.text])")
    g.goto(U+f'index.html#/coach/{i}'); g.wait_for_selector('#go'); g.click('#go'); g.wait_for_function("window.coachActif",timeout=30000); T=time.time(); n=0; vu=set()
    while time.time()-T<24:
        g.wait_for_timeout(500); e=g.evaluate("coachActif?[coachActif.phase,coachActif.reps.length,coachActif.message,Math.round(coachActif.yaw)]:null")
        if e and tuple(e[:3]) not in vu: vu.add(tuple(e[:3])); print(round(time.time()-T,1),e)
        n+=1
        if cap and n in(3,18,30): g.screenshot(path=f'{cap}-{n}.png')
        if e and e[1]>=att: break
    g.wait_for_timeout(500); g.click('#stop') if g.is_visible('#stop') else None; g.wait_for_timeout(400); print('bilan :',g.inner_text('#bil')[:300].replace('\n',' | ')); print('voix :',g.evaluate('dits')); print('gardé :',g.evaluate("localStorage.getItem('vie:muscu:camera')")); print('requêtes dehors :',[x for x in hors if 'vie-hub' not in x][:5])
    if cap: g.screenshot(path=f'{cap}-bilan.png')
    b.close()
