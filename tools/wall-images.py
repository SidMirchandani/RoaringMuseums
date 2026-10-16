# Makes the 768 px copies of every picture in assets/img/ that the 3D walls (and the landing page) load:
# assets/img/wall/<same name>.jpg. The popups still show the full-size file. Run after adding or changing a picture:
#   python tools/wall-images.py
# (needs Pillow: pip install pillow)
from PIL import Image
import glob, os

os.makedirs('assets/img/wall', exist_ok=True)
for f in sorted(glob.glob('assets/img/*.jpg')):
    im = Image.open(f).convert('RGB'); w, h = im.size; k = 768 / max(w, h)
    if k < 1: im = im.resize((round(w * k), round(h * k)), Image.LANCZOS)
    im.save(os.path.join('assets/img/wall', os.path.basename(f)), quality=85, optimize=True, progressive=True)
print('done')
