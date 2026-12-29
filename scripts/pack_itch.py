from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
root=Path(__file__).resolve().parent.parent
dist=root/'dist'
assert (dist/'index.html').exists(), 'Run npm run build first'
with ZipFile(root/'c9-sky-strikers-itch.zip','w',ZIP_DEFLATED) as z:
    for file in sorted(dist.rglob('*')):
        if file.is_file(): z.write(file,file.relative_to(dist).as_posix())
print('c9-sky-strikers-itch.zip ready')
