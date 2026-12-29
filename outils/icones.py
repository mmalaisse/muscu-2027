# icons/ : une barre chargée (les disques bleu et jaune de l'app) sur fond encre
import os; from PIL import Image,ImageDraw
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','icons'); os.makedirs(R,exist_ok=True)
F=[('#8fa0a8',(40,247,472,265),6),('#1f5fbf',(150,120,196,392),14),('#1f5fbf',(316,120,362,392),14),('#d9a400',(108,164,144,348),12),('#d9a400',(368,164,404,348),12),('#d3121d',(208,232,304,280),20)]
def im(n,bord,k=1):
    I=Image.new('RGBA',(1024,1024),(0,0,0,0)); d=ImageDraw.Draw(I); d.rounded_rectangle((0,0,1023,1023),220 if bord else 0,fill='#16262e')
    for c,b,r in F: d.rounded_rectangle([512+(x-256)*2*k for x in b],r*2,fill=c)
    return I.resize((n,n),Image.LANCZOS)
im(192,True).save(R+'/icon-192.png'); im(512,True).save(R+'/icon-512.png'); im(512,False,.8).save(R+'/icon-masque.png')
im(256,True).save(R+'/icon.ico',sizes=[(16,16),(32,32),(48,48),(256,256)])
open(R+'/icon.svg','w').write('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="110" fill="#16262e"/>'+''.join(f'<rect x="{b[0]}" y="{b[1]}" width="{b[2]-b[0]}" height="{b[3]-b[1]}" rx="{r}" fill="{c}"/>' for c,b,r in F)+'</svg>')
