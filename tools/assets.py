# Builds src/assets.json: template images (from the pptx), example molecule, QR code, traced Fig. 2 data.
import base64, io, json, sys
from PIL import Image
import selfies as sf
from rdkit import Chem
from rdkit.Chem.Draw import rdMolDraw2D
import qrcode, qrcode.image.svg
M=sys.argv[1]  # ppt/media folder
def img(name, fmt, maxw, q=82, crop=None):
    im=Image.open(f'{M}/{name}.png')
    if crop: im=im.crop(crop)
    if im.width>maxw: im=im.resize((maxw, round(im.height*maxw/im.width)), Image.LANCZOS)
    b=io.BytesIO()
    if fmt=='jpeg': im.convert('RGB').save(b,'JPEG',quality=q,optimize=True)
    else: im.save(b,'PNG',optimize=True)
    return f'data:image/{fmt};base64,'+base64.b64encode(b.getvalue()).decode()
a={}
a['hero']=img('image4','jpeg',1600)
a['casus']=img('image6','png',520)
a['hzdrInst']=img('image5','png',300)
a['partners']=img('image33','png',1400)
a['footerLogos']=img('image36','png',520)
a['molMap']=img('image14','jpeg',900,84,crop=(470,0,1672,941))
smi='CC(=O)Nc1ccc(O)cc1'  # paracetamol, example molecule
mol=Chem.MolFromSmiles(smi)
d=rdMolDraw2D.MolDraw2DSVG(360,260); o=d.drawOptions(); o.clearBackground=False; o.bondLineWidth=3; o.minFontSize=26
d.DrawMolecule(mol); d.FinishDrawing()
svg=d.GetDrawingText(); svg=svg[svg.index('<svg'):]
a['molSvg']=svg; a['molSmiles']=smi
a['selfies']=list(sf.split_selfies(sf.encoder(smi)))
qr=qrcode.make('https://arxiv.org/abs/2605.06303', image_factory=qrcode.image.svg.SvgPathImage, box_size=10, border=1)
q=qr.to_string(encoding='unicode'); a['qr']=q[q.index('<svg'):]
tr=json.load(open('tools/traversal.json'))
a['traversal']={k:[p for i,p in enumerate(v) if i%3==0 or i==len(v)-1] for k,v in tr.items()}
json.dump(a,open('src/assets.json','w'))
print({k:(len(v) if isinstance(v,str) else len(v)) for k,v in a.items()}, a['selfies'])
