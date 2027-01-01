# Which pictures have tiles that look alike, and from how many columns on? Gives PMAX in ../bilder.js
import numpy as np,glob,os,sys
from PIL import Image
def low(im,n):
    im=im.convert('RGB').resize((n*40,n*40)).convert('LAB');a=np.asarray(im).astype(float);t=40
    T=np.stack([a[y*t+2:y*t+t-2,x*t+2:x*t+t-2].reshape(-1,3) for y in range(n) for x in range(n)][:-1])
    m=999
    for i in range(1,len(T)):
        d=np.sqrt(((T[:i]-T[i])**2).sum(2));d.sort(1);m=min(m,d[:,-130:].mean(1).min())
    return m
if __name__=='__main__':
    out={}
    for f in sorted(glob.glob(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../bilder/*.webp'))):
        im=Image.open(f);mx=3
        for n in (4,5,6,7):
            if low(im,n)<15:break
            mx=n
        if mx<7:out[os.path.basename(f)[:-5].split('-')[0]]=mx
    print(out)
