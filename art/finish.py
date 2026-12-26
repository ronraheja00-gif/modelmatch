# python finish.py frame-00.png ../public/robot/0.webp    (needs numpy, scipy and Pillow)
# Adds the haze behind the robot and a little film grain, then saves the web pictures.
import sys,numpy as np
from PIL import Image
src,dst=sys.argv[1],sys.argv[2]
i=np.asarray(Image.open(src).convert('RGBA')).astype(np.float32)/255
h,w=i.shape[:2];y,x=np.mgrid[0:h,0:w].astype(np.float32);x=(x/w-.5)*w/h;y=y/h
rng=np.random.default_rng(4)
fog=.17*np.exp(-((x/.62)**2+((y-.50)/.42)**2))+.07*np.exp(-((x/1.0)**2+((y-.62)/.22)**2))
small=sum(np.asarray(Image.fromarray(rng.random((n,n*2)).astype(np.float32)).resize((w,h),3))*a for n,a in((4,.5),(8,.3),(16,.2)))
fog*=.55+.9*small
from scipy.ndimage import median_filter,label,find_objects
L=i[...,0];m=median_filter(L,11);lab,n=label(np.abs(L-m)>.05)          # remove stray specks
for k,sl in enumerate(find_objects(lab),1):
    if max(sl[0].stop-sl[0].start,sl[1].stop-sl[1].start)<=7:
        sl=tuple(slice(max(0,q.start-1),q.stop+1) for q in sl);L[sl]=m[sl]
a=i[...,3];g=L*a+fog*(1-a)
g=g+(rng.normal(size=(h,w))*.013)*(.35+g**.5)
Image.fromarray((np.clip(g,0,1)*255).astype(np.uint8)).save(dst,**({'quality':74,'method':6} if dst.endswith('webp') else {}))
