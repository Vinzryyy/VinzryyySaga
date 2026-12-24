"""Hoodie Aprikot: memasang bayangan kain ke siluet Lemari (2480x3508).

usage: hoodie-aprikot.py <folder tekstur: putih.png hitam.png pink.png> <folder kerja>
Teksturnya tidak ada di repo; lihat hoodie-aprikot.mjs.
"""
import os, sys
import numpy as np
from PIL import Image, ImageFilter
TEKSTUR, KERJA = sys.argv[1:3]
AX=583
def cr(p,m):
    p=np.array(p,float);out=[]
    for i in range(len(p)-1):
        a,b,c,e=p[max(i-1,0)],p[i],p[i+1],p[min(i+2,len(p)-1)]
        t=np.linspace(0,1,40,endpoint=False)[:,None]
        out.append(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-e)*t*t+(3*b-a-3*c+e)*t**3))
    q=np.vstack(out+[p[-1:]]);s=np.r_[0,np.cumsum(np.hypot(*np.diff(q,axis=0).T))];s/=s[-1]
    u=np.linspace(0,1,m);return np.c_[np.interp(u,s,q[:,0]),np.interp(u,s,q[:,1])]
def isi(im):
    a=np.array(im).astype(float);A=a[...,3:]/255;w=A.copy();c=a[...,:3]*A
    big=[(c,w)]
    r=c.copy();ww=w.copy()
    for rad in (4,12,40,120):
        ci=np.stack([np.array(Image.fromarray(c[...,k].astype('uint8')).filter(ImageFilter.BoxBlur(rad))) for k in range(3)],-1)
        wi=np.array(Image.fromarray((w[...,0]*255).astype('uint8')).filter(ImageFilter.BoxBlur(rad)))[...,None]/255.
        need=ww<.99;ok=wi>.04
        r=np.where(need&ok,ci/np.maximum(wi,.04),r);ww=np.where(need&ok,1,ww)
    return r
def hapus(t,kotak):   # menutup tulisan: campuran tepi kiri dan kanan
    x0,y0,x1,y1=kotak
    f=np.linspace(0,1,x1-x0)[None,:,None]
    L=t[y0:y1,x0-14:x0-4].mean(1,keepdims=True);R=t[y0:y1,x1+4:x1+14].mean(1,keepdims=True)
    t[y0:y1,x0:x1]=L*(1-f)+R*f
def samp(t,x,y):
    x=np.clip(x,0,2046);y=np.clip(y,0,2046);i=x.astype(int);j=y.astype(int);fx=(x-i)[...,None];fy=(y-j)[...,None]
    return (t[j,i]*(1-fx)+t[j,i+1]*fx)*(1-fy)+(t[j+1,i]*(1-fx)+t[j+1,i+1]*fx)*fy
def tulis(out,kiri,kanan,t,tx,ty,m,n):   # kiri/kanan: (m,2) titik kanvas; tx(v,u), ty(v,u)
    v=np.linspace(0,1,m)[:,None];u=np.linspace(0,1,n)[None,:]
    P=kiri[:,None]*(1-u[...,None])+kanan[:,None]*u[...,None]
    c=samp(t,tx(v,u)+0*u,ty(v,u)+0*u)
    X=np.round((P[...,0]+AX)*2).astype(int);Y=np.round(P[...,1]*2).astype(int)
    out[Y,X,:3]=c;out[Y,X,3]=255
E=20
LU=[(112,385),(134,405),(146,446),(154,524),(167,598),(175,628),(197,674),(208,724),(222,800)]
DA=[(190,806),(166,762),(131,692),(119,640),(106,588),(94,540),(96,462)]
luar=[(u+(0 if i<1 else E*(.55 if i<3 else .6 if i>7 else 1)),y-(3 if i<2 else 0)) for i,(u,y) in enumerate(LU)]
dalam=[(u-E*(.45 if i<1 else .15 if i>4 else .75),y) for i,(u,y) in enumerate(DA)][::-1]
badan=[(116,356),(112,383),(105,440),(109,500),(111,560),(114,622),(126,684),(136,752)]
def hoodie(src,nama):
    im=Image.open(os.path.join(TEKSTUR, src)).convert('RGBA');t=isi(im)
    hapus(t,(955,1190,1115,1226))
    for d,r in (('tubuh',0),('lengan',1),('tudung',2)):
        o=np.zeros((3508,2480,4),np.uint8)
        if r==0:
            R=cr(badan,1200);L=R*[-1,1]
            lo=lambda v,u:np.interp(v,[0,.3,.42,1],[772,772,650,630]);hi=lambda v,u:np.interp(v,[0,.3,.42,1],[1284,1284,1398,1418])
            tulis(o,L,R,t,lambda v,u:lo(v,u)*(1-u)+hi(v,u)*u,lambda v,u:np.interp(v,[0,.3,1],[1010,1340,1948]),1200,900)
        elif r==1:
            a=cr(luar,1300);b=cr(dalam,1300);a=np.vstack([a]);
            tx=lambda v,u:300+u*285;ty=lambda v,u:372+v*508
            tulis(o,b[:],a[:],t,lambda v,u:575-u*285,ty,1300,420)
            tulis(o,b*[-1,1],a*[-1,1],t,lambda v,u:25+u*285,ty,1300,420)
        else:
            y=np.linspace(335,450,500);R=np.c_[np.full(500,132.),y]
            tulis(o,R*[-1,1],R,t,lambda v,u:560+u*930,lambda v,u:300+v*300,500,1100)
        Image.fromarray(o).save(os.path.join(KERJA, f'{nama}_{d}.png'),compress_level=1)
os.makedirs(KERJA, exist_ok=True)
for warna in ('putih','hitam','pink'): hoodie(warna+'.png', warna)
