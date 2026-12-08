from PIL import Image
import numpy as np, json, sys
im=np.array(Image.open(sys.argv[1]).convert('RGB')).astype(int)
R,G,B=im[...,0],im[...,1],im[...,2]
line=(B>R+90)&(G<190)&(B>150)&(R<80)
bandc=((abs(R-184)<14)&(abs(G-220)<12)&(abs(B-236)<12))|line|((B>R+20)&(B>180)&(R<200))
grid=json.load(open('tools/grid.json'))
res={}
for name,g in grid.items():
  vx=g['vx']; hy=g['hy']; t=g['ticks']
  if len(hy)==len(t)+1: hy=hy[1:]
  hy=sorted(hy,reverse=True)  # bottom first = lowest tick
  ax=np.polyfit(vx,np.linspace(-150,150,7),1); ay=np.polyfit(hy,t,1)
  x0,x1,y0,y1=g['box']
  pts=[]
  for X in range(int(round(vx[0])),int(round(vx[-1]))+1,2):
    if min(abs(X-v) for v in vx[1:-1])<4: continue
    X=min(max(X,int(vx[0])+4),int(vx[-1])-4)
    col=line[y0:y1,X]; rows=np.where(col)[0]
    if not len(rows): continue
    # legend lives in top-left: skip line pixels far above the cluster
    ymed=np.median(rows)+y0
    bc=bandc[:,X]; top=int(ymed); bot=int(ymed)
    # extend through band, allowing small gaps (gridlines)
    gap=0
    while top>y0:
      if bc[top-1]: top-=1; gap=0
      elif gap<4 and bc[top-5:top-1].any(): top-=1; gap+=1
      else: break
    gap=0
    while bot<y1:
      if bc[bot+1]: bot+=1; gap=0
      elif gap<4 and bc[bot+2:bot+6].any(): bot+=1; gap+=1
      else: break
    a=np.polyval(ax,X); f=lambda y: float(np.polyval(ay,y))
    pts.append([round(float(a),2),round(f(ymed),4),round(f(bot),4),round(f(top),4)])
  res[name]=pts
  print(name,len(pts),pts[0],pts[len(pts)//2],pts[-1])
json.dump(res,open('tools/traversal.json','w'))
