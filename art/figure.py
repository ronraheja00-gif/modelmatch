# Shapes the robot's face from the MakeHuman figure. Needs Python with numpy, and the data folder from the Ubuntu package makehuman-data 1.1.1.
# python figure.py /path/to/usr/share/makehuman/data
import sys
import numpy as np
D=sys.argv[1]+'/'
b=np.load(D+'3dobjs/base.npz');T=np.load(D+'targets.npz')
names=[n[:-6] for n in T.files if n.endswith('.index')]
def find(k):
    c=[n for n in names if n.split('/')[-1]==k] or [n for n in names if n.endswith(k)]
    if not c: raise SystemExit('missing '+k)
    return min(c,key=len)
RECIPE={'caucasian-male-young':1,'universal-male-young-maxmuscle-averageweight':1,
 'head-square':.1,'head-fat-decr':.75,'head-invertedtriangular':.4,'head-diamond':.2,'head-scale-vert-decr':.15,
 'chin-width-incr':.2,'chin-bones-incr':.75,'chin-prominent-incr':.6,'chin-height-incr':.35,'chin-cleft-incr':0,'chin-jaw-drop-decr':.0,
 'l-cheek-bones-incr':.75,'r-cheek-bones-incr':.75,'l-cheek-volume-decr':.9,'r-cheek-volume-decr':.9,'l-cheek-inner-decr':.4,'r-cheek-inner-decr':.4,
 'neck-double-decr':.6,'neck-scale-horiz-incr':.3,'neck-scale-depth-incr':.3,'nose-scale-horiz-decr':.15,'nose-hump-incr':.1,'nose-scale-vert-decr':.15,'nose-point-width-decr':.4,
 'torso-vshape-incr':.7,'torso-muscle-pectoral-incr':.4,'mouth-lowerlip-volume-incr':.3,'mouth-scale-horiz-incr':.05,'mouth-scale-vert-incr':.2}
def build(rec=RECIPE):
    v=b['coord'].copy()
    for k,w in rec.items():
        if not w: continue
        n=find(k);i=T[n+'.index'];d=T[n+'.vector'].astype(np.float32)
        d=d*1e-3
        v[i]+=d*w
    st=b['fgidx'];raw=b['fgstr'].tobytes() if b['fgstr'].dtype.itemsize==1 else b''.join(b['fgstr']);st=list(st)+[len(raw)]
    gn=[raw[a:c].decode('latin1').strip('\0') for a,c in zip(st,st[1:])]
    fg=b['group'];body=gn.index('body');f=b['fvert'][fg==body]
    return v,f,gn
if __name__=='__main__':
    v,f,gn=build();np.savez('figure.npz',v=v,f=f)
