from PIL import Image
import numpy as np, sys
im=np.array(Image.open(sys.argv[1]).convert('RGB')).astype(int)
H,W,_=im.shape
from collections import Counter
c=Counter(map(tuple,im.reshape(-1,3)))
for col,n in c.most_common(15): print(col,n)
