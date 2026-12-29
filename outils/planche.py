# planches de contrôle : python outils/planche.py sortie.jpg '[[ex,u,vue,az,el],…]' ou un fichier json
import sys,json,base64,io,http.server,threading,functools,os
from playwright.sync_api import sync_playwright
from PIL import Image,ImageDraw
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..')
class Q(http.server.SimpleHTTPRequestHandler):
    extensions_map={**http.server.SimpleHTTPRequestHandler.extensions_map,'.js':'text/javascript','.mjs':'text/javascript','.wasm':'application/wasm'}
    def log_message(s,*a): pass
def serveur():
    class S(http.server.ThreadingHTTPServer): request_queue_size=64; handle_error=lambda s,*a: None
    h=S(('127.0.0.1',0),functools.partial(Q,directory=R)); threading.Thread(target=h.serve_forever,daemon=True).start(); return f'http://127.0.0.1:{h.server_port}/'
ARGS=['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist']
def planche(vues,sortie,w=320,h=400,n=6):
    U=serveur()
    with sync_playwright() as p:
        b=p.chromium.launch(channel='chrome',args=ARGS); g=b.new_page(viewport={'width':w,'height':h}); er=[]; g.on('pageerror',lambda e:er.append(str(e))); g.on('console',lambda m:er.append(m.text) if m.type=='error' else None)
        g.goto(U+'outils/planche.html'); g.wait_for_function('window.pret',timeout=20000)
        S=Image.new('RGB',(w*n,(h+18)*((len(vues)+n-1)//n)),'white'); d=ImageDraw.Draw(S)
        for i,(nom,ex,u,vue,az,el) in enumerate(vues):
            r=g.evaluate("([e,u,w,h,v,a,l])=>[photo(e,u,w,h,v,a,l),S3.trop]",[ex,u,w,h,vue,az,el]); im=Image.open(io.BytesIO(base64.b64decode(r[0].split(',')[1]))).convert('RGBA'); bg=Image.new('RGBA',im.size,'#dfe7ea'); bg.alpha_composite(im)
            S.paste(bg.convert('RGB'),(i%n*w,i//n*(h+18)+18)); d.text((i%n*w+4,i//n*(h+18)+3),nom+(f'  !! {r[1]*100:.0f} cm' if r[1]>.015 else ''),fill='red' if r[1]>.015 else 'black')
        S.save(sortie,quality=90); b.close(); print(sortie,len(vues),'vues',er[:4])
if __name__=='__main__': planche(json.load(open(sys.argv[2],encoding='utf-8')),sys.argv[1],*(int(x) for x in sys.argv[3:]))
