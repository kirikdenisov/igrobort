"""Generate web-ready full photos and thumbnails. Original inputs stay untouched."""
from pathlib import Path
from PIL import Image, ImageOps
import hashlib, json, re, sys, os
root=Path(__file__).resolve().parents[1]
media=root/'assets/media'
for d in ('full','thumb','incoming'): (media/d).mkdir(parents=True,exist_ok=True)
manifest=media/'manifest.json'
old=json.loads(manifest.read_text()) if manifest.exists() else {}
def digest(p): return hashlib.sha256(p.read_bytes()).hexdigest()
def save(im,path,size,quality):
    im=im.copy(); im.thumbnail((size,size),Image.Resampling.LANCZOS)
    temp=path.with_suffix('.tmp')
    im.save(temp,format='WEBP',quality=quality,method=5)
    os.replace(temp,path)
sources={}
for x in [*root.iterdir(),*(media/'incoming').iterdir()]:
    if x.is_file() and x.suffix.lower() in ('.jpg','.jpeg','.png','.webp'):
        if not re.fullmatch(r'[A-Za-z0-9_-]+',x.stem): raise ValueError(f'Invalid image name: {x}')
        if x.stem in sources: raise ValueError(f'Duplicate image input: {x}')
        sources[x.stem]=x
new={}
for name in sorted(set(sources)|{p.stem for p in (media/'full').glob('*.webp')}):
    src=sources.get(name); full=media/'full'/f'{name}.webp'; thumb=media/'thumb'/f'{name}.webp'
    sourcehash=digest(src) if src else None
    prior=old.get(name,{})
    if src and (not full.exists() or prior.get('source')!=sourcehash):
        with Image.open(src) as im: save(ImageOps.exif_transpose(im).convert('RGB'),full,1920,84)
    with Image.open(full) as im:
        if max(im.size)>1920 or im.mode not in ('RGB','RGBA'):
            save(ImageOps.exif_transpose(im).convert('RGB'),full,1920,84)
    fullhash=digest(full)
    if not thumb.exists() or prior.get('full')!=fullhash or prior.get('thumb')!=digest(thumb):
        with Image.open(full) as im: save(im.convert('RGB'),thumb,480,76)
    with Image.open(thumb) as im:
        if im.format!='WEBP' or max(im.size)>480: raise ValueError(f'Invalid thumbnail: {thumb}')
        im.verify()
    with Image.open(full) as im:
        if im.format!='WEBP': raise ValueError(f'Invalid full photo: {full}')
        im.verify()
    new[name]={'source':sourcehash,'full':fullhash,'thumb':digest(thumb)}
manifest.write_text(json.dumps(new,indent=2,sort_keys=True)+'\n')
print(f'Media: {len(new)} pairs; full {sum(p.stat().st_size for p in (media/"full").glob("*.webp")):,} B; thumbs {sum(p.stat().st_size for p in (media/"thumb").glob("*.webp")):,} B')
