"""Reads every exported file back and checks it. Run after tests/full.cjs:  python3 -I tests/check-exports.py /tmp/l3d-full"""
import sys, os, json, zipfile, subprocess, struct
from PIL import Image
D = sys.argv[1] if len(sys.argv) > 1 else '/tmp/l3d-full'; F = json.load(open(os.path.join(D, 'files.json'))); fails = 0
def log(ok, name, extra=''):
    global fails
    fails += 0 if ok else 1; print(('PASS ' if ok else 'FAIL ') + name + ('  — ' + extra if extra else ''))
def img(k): return Image.open(F[k])
def alpha_corner(im): im = im.convert('RGBA'); return im.getpixel((2, 2))[3]
def visible(im): im = im.convert('RGB').resize((64, 64)); px = list(im.getdata()); bg = px[0]; return sum(1 for p in px if sum(abs(a - b) for a, b in zip(p, bg)) > 40)
for k, label in [('png', '3D PNG'), ('cPng', 'Chrome PNG')]:
    if k in F: im = img(k); log(im.size == (1080, 1080) and alpha_corner(im) == 255 and visible(im) > 150, label + ' 1080×1080 with background', str(im.size) + ' vis ' + str(visible(im)))
for k, label in [('pngA', '3D PNG transparent'), ('cPngA', 'Chrome PNG transparent')]:
    if k in F: im = img(k); a = im.convert('RGBA').getchannel('A'); log(im.mode == 'RGBA' and alpha_corner(im) == 0 and a.getextrema()[1] == 255, label + ': transparent corners, opaque logo', im.mode + ' ' + str(a.getextrema()))
if 'png4k' in F: im = img('png4k'); log(im.size == (2048, 2048), '3D PNG at 2K', str(im.size))
if 'jpg' in F: im = img('jpg'); log(im.format == 'JPEG' and im.size == (1080, 1080), 'JPG', im.format + str(im.size))
if 'webp' in F: im = img('webp'); log(im.format in ('WEBP', 'PNG'), 'WebP (or PNG where the browser cannot encode WebP)', im.format)
for k, label in [('gif', '3D GIF'), ('gifA', '3D GIF transparent'), ('cGif', 'Chrome GIF')]:
    if k in F:
        im = img(k); n = getattr(im, 'n_frames', 1); frames = []
        for i in range(0, n, max(1, n // 4)): im.seek(i); frames.append(im.convert('RGB').tobytes())
        log(im.format == 'GIF' and n >= 15 and len(set(frames)) > 1, label + ': animated', '%d frames, loop=%s' % (n, im.info.get('loop')))
        if k == 'gifA': im.seek(0); log('transparency' in im.info, label + ' has a transparent index')
if 'seq' in F:
    z = zipfile.ZipFile(F['seq']); names = sorted(z.namelist()); log(len(names) >= 30 and names[0] == 'frame_0001.png', 'PNG sequence ZIP', '%d frames' % len(names))
for k, label in [('video', '3D video'), ('cVideo', 'Chrome video')]:
    if k in F and os.path.exists(F[k]):
        try:
            out = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'stream=codec_name,width,height,nb_read_frames', '-count_frames', '-of', 'json', F[k]], capture_output=True, text=True, timeout=120)
            st = json.loads(out.stdout or '{}').get('streams', [{}])[0]; ok = st.get('width') and int(st.get('nb_read_frames') or 0) > 5
            log(bool(ok), label + ' (' + os.path.splitext(F[k])[1] + ')', json.dumps(st))
        except FileNotFoundError: log(os.path.getsize(F[k]) > 10000, label + ' written (ffprobe not installed: size only)', str(os.path.getsize(F[k])) + ' bytes')
if 'glb' in F:
    b = open(F['glb'], 'rb').read(); magic, ver, ln = struct.unpack('<4sII', b[:12]); j = json.loads(b[20:20 + struct.unpack('<I', b[12:16])[0]])
    log(magic == b'glTF' and ver == 2 and ln == len(b) and len(j.get('meshes', [])) >= 1, 'GLB is valid glTF 2.0 with a mesh', 'meshes %d, animations %d, materials %d' % (len(j.get('meshes', [])), len(j.get('animations', [])), len(j.get('materials', []))))
    log(len(j.get('animations', [])) >= 1, 'GLB carries the motion as an animation clip')
if 'web' in F:
    t = open(F['web'], encoding='utf-8').read(); log('<script type="module">' in t and 'GLTFLoader' in t and len(t) > 20000, 'web embed is one HTML file with the GLB inside', '%d KB' % (len(t) // 1024))
if 'look' in F:
    o = json.load(open(F['look'])); log(o.get('tool') == 'galvure-logo-3d' and '<svg' in o['state']['logo']['svg'], 'look file holds the logo and the settings')
print('ALL EXPORT CHECKS PASSED' if not fails else '%d EXPORT CHECKS FAILED' % fails)
