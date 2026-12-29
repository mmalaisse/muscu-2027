# python outils/bande.py squat 10 sortie.mjpeg : un film de la personne en 3D, pour servir de fausse caméra à Chrome
import sys,os,base64,math; sys.path.insert(0,os.path.dirname(__file__)); from planche import serveur,ARGS
from playwright.sync_api import sync_playwright
i,az,o=sys.argv[1],float(sys.argv[2]),sys.argv[3]; fps=20; U=[0]*int(4*fps)+[.5-.5*math.cos(2*math.pi*k/(2.8*fps)) for k in range(int(2.8*fps))]*5+[0]*fps
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',args=ARGS); g=b.new_page(viewport={'width':700,'height':980}); g.goto(serveur()+'outils/tournage.html'); g.wait_for_function('window.pret',timeout=40000)
    with open(o,'wb') as f:
        for u in U: f.write(base64.b64decode(g.evaluate("a=>photo1(...a)",[i,u,az,6,1.25]).split(',')[1]))
    b.close(); print(len(U),'images')
