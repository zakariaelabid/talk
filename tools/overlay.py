import json, matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
d=json.load(open('tools/traversal.json'))
fig,ax=plt.subplots(2,2,figsize=(14,8))
for a,(k,p) in zip(ax.flat,d.items()):
  x=[q[0] for q in p]; a.fill_between(x,[q[2] for q in p],[q[3] for q in p],alpha=.3); a.plot(x,[q[1] for q in p]); a.set_title(k); a.grid()
plt.tight_layout(); plt.savefig('tools/overlay.png',dpi=60)
