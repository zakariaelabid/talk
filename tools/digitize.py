# Trace median + IQR band from the Fig. 2 traversal panels (image30 of the deck) into JSON.
from PIL import Image
import numpy as np, json, sys
im=np.array(Image.open(sys.argv[1]).convert('RGB')).astype(int)
R,G,B=im[...,0],im[...,1],im[...,2]
gray=(abs(R-G)<6)&(abs(G-B)<6)&(R>160)&(R<236)
line=(B>R+90)&(G<175)&(B>150)
band=(B>R+25)&(B>200)|line
panels={ # name: (x0,x1,y0,y1) plot interior approx, ticks for y
 'cLogP':((55,940),(32,560),[0,1,2,3,4,5,6,7]),
 'FractionCSP3':((1153,2025),(42,560),[0.2,0.4,0.6,0.8]),
 'TPSA':((73,945),(696,1210),[20,40,60,80,100,120,140,160]),
 'HBA':((1150,2025),(690,1212),[2,4,6,8,10]),
}
def peaks(prof,thr):
  idx=np.where(prof>thr)[0]; groups=[];
  for i in idx:
    if groups and i-groups[-1][-1]<=2: groups[-1].append(i)
    else: groups.append([i])
  return [float(np.mean(g)) for g in groups]
out={}
for name,((x0,x1),(y0,y1),ticks) in panels.items():
  sub=gray[y0:y1,x0:x1]
  colp=sub.mean(0); rowp=sub.mean(1)
  vx=[p+x0 for p in peaks(colp,0.25)]
  hy=[p+y0 for p in peaks(rowp,0.25)]
  print(name,'v',[round(v) for v in vx],'h',[round(h) for h in hy])
  out[name]=dict(vx=vx,hy=hy,ticks=ticks,box=[x0,x1,y0,y1])
json.dump(out,open('tools/grid.json','w'))
