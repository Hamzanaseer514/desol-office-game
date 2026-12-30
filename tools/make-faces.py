"""Shapes each person's 3D face from their photo. All of it runs on this computer.

Run: python tools/make-faces.py <heads from dump-heads.js> <face_landmarker.task> [ids]
Needs: pip install mediapipe pillow numpy (opencv comes with mediapipe)
Model: https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task
Reads assets/faces/photos/<id>.*, writes assets/faces/made/<id>.webp and assets/faces/faces.json.
"""
import json, re, sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter
import cv2
import mediapipe as mp
from mediapipe.tasks.python import BaseOptions, vision

ROOT = Path(__file__).resolve().parent.parent
FACES = ROOT / 'assets' / 'faces'
HEADS_DIR, MODEL = Path(sys.argv[1]), sys.argv[2]
PX = 40  # pixels per cm in the head pictures
TEX_W, TEX_H, HALF_W, HALF_H = 512, 614, 10.0, 12.0  # the face picture: cm either side of the face's middle
OVAL = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109]
RIGID = [33, 133, 362, 263, 168, 6, 9, 151, 127, 356]  # points that hardly differ with expression
EYES = [33, 133, 362, 263]
CHEEKS = [50, 280, 101, 330, 151]
FOREHEAD = 1.3  # how much of the forehead is taken from the photo
DEPTH = 0.6  # one photo says less about depth than about outline

# spectacles worn in the photo, wiped off the face picture because the figure wears real ones (picture pixels):
# each lens as x0, y0, x1, y1; then lines (bridge, arms) and glints as x0, y0, x1, y1
WORN = {'kabeer': {'lenses': [(109, 178, 229, 297), (283, 175, 415, 299)],
                   'lines': [(226, 196, 286, 192), (70, 184, 112, 188), (412, 186, 445, 186)],
                   'glints': [(134, 178, 176, 198), (300, 185, 344, 208), (385, 195, 410, 212)]},
        'ahmad': {'lenses': [(76, 172, 232, 292), (284, 178, 434, 300)], 'lines': [(228, 175, 292, 178), (230, 210, 286, 212), (418, 294, 440, 200), (90, 288, 74, 200)], 'glints': []}}

finder = vision.FaceLandmarker.create_from_options(vision.FaceLandmarkerOptions(base_options=BaseOptions(model_asset_path=MODEL), num_faces=1))


def detect(image):
    result = finder.detect(mp.Image(image_format=mp.ImageFormat.SRGB, data=np.ascontiguousarray(image)))
    if not result.face_landmarks:
        return None
    h, w = image.shape[:2]
    return np.array([[p.x * w, p.y * h, p.z * w] for p in result.face_landmarks[0][:468]])


def landmarks(image):
    """Found once on the whole picture (or its upper part), then again close up."""
    h, w = image.shape[:2]
    first = detect(image)
    if first is None:
        first = detect(image[:h * 2 // 3, w // 5: w * 4 // 5])
        if first is None:
            raise SystemExit('no face found')
        first[:, 0] += w // 5
    lo, hi = first[:, :2].min(0), first[:, :2].max(0)
    centre, size = (lo + hi) / 2, (hi - lo).max() * 1.9
    x0, y0 = np.maximum(centre - size / 2, 0).astype(int)
    x1, y1 = np.minimum(centre + size / 2, [w, h]).astype(int)
    close = detect(image[y0:y1, x0:x1])
    if close is None:
        return first
    close[:, :2] += [x0, y0]
    return close


def align(source, target):
    """Rotation, scale and shift that take source onto target (Umeyama)."""
    sm, tm = source.mean(0), target.mean(0)
    a, b = source - sm, target - tm
    u, s, vt = np.linalg.svd(b.T @ a)
    d = np.diag([1, 1, np.sign(np.linalg.det(u @ vt))])
    rotate = u @ d @ vt
    scale = np.trace(np.diag(s) @ d) / (a ** 2).sum()
    return lambda p: (p - sm) @ rotate.T * scale + tm


def surface(mesh, x, z):
    """The frontmost point of the head at (x, z); the front is -y."""
    tri = mesh['points'][mesh['index']]
    a, b, c = tri[:, 0], tri[:, 1], tri[:, 2]
    den = (b[:, 2] - c[:, 2]) * (a[:, 0] - c[:, 0]) + (c[:, 0] - b[:, 0]) * (a[:, 2] - c[:, 2])
    den = np.where(np.abs(den) < 1e-9, 1e-9, den)
    u = ((b[:, 2] - c[:, 2]) * (x - c[:, 0]) + (c[:, 0] - b[:, 0]) * (z - c[:, 2])) / den
    v = ((c[:, 2] - a[:, 2]) * (x - c[:, 0]) + (a[:, 0] - c[:, 0]) * (z - c[:, 2])) / den
    hit = (u >= -1e-6) & (v >= -1e-6) & (u + v <= 1 + 1e-6)
    if hit.any():
        return np.array([x, (u * a[:, 1] + v * b[:, 1] + (1 - u - v) * c[:, 1])[hit].min(), z])
    near = np.argmin((mesh['points'][:, 0] - x) ** 2 + (mesh['points'][:, 2] - z) ** 2)
    return mesh['points'][near].copy()


def spread(points, gap, taken=()):
    kept = []
    for i, p in enumerate(points):
        if all(np.linalg.norm(p - q) >= gap for q in [points[k] for k in kept]) and all(np.linalg.norm(p - q) >= gap for q in taken):
            kept.append(i)
    return kept


def rbf(centres, values, smooth):
    """Smooth field through values at centres: kernel r plus an affine part."""
    n, dim = centres.shape
    k = np.linalg.norm(centres[:, None] - centres[None], axis=2) - smooth * np.eye(n)
    p = np.hstack([np.ones((n, 1)), centres])
    m = np.block([[k, p], [p.T, np.zeros((dim + 1, dim + 1))]])
    x = np.linalg.solve(m, np.vstack([values, np.zeros((dim + 1, values.shape[1]))]))
    weights, affine = x[:n], x[n:]
    return weights, affine, lambda q: np.linalg.norm(q[:, None] - centres[None], axis=2) @ weights + np.hstack([np.ones((len(q), 1)), q]) @ affine


def linear(rgb):
    return np.where(rgb <= 0.04045, rgb / 12.92, ((rgb + 0.055) / 1.055) ** 2.4)


def skin(image, points):
    patches = [image[int(y) - 5:int(y) + 6, int(x) - 5:int(x) + 6].reshape(-1, 3) for x, y in points]
    return linear(np.median(np.vstack(patches), axis=0) / 255)


def blur(grey, radius):
    return np.array(Image.fromarray(grey.clip(0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(radius)), dtype=float)


def clear_forehead(colour, brow_row):
    """Locks of hair lying on the forehead would smear on the 3D head, which has its own hair: skin goes there."""
    out = colour.astype(float)
    ref = np.median(out[brow_row - 45:brow_row - 12, TEX_W // 2 - 60:TEX_W // 2 + 60].reshape(-1, 3), axis=0)
    grey = out.mean(axis=2)
    dark = np.clip((0.86 * ref.mean() - grey) / (0.22 * ref.mean()), 0, 1)
    dark[brow_row - 16:] = 0  # the brows stay
    dark = blur(np.maximum(dark * 255, 0), 5) / 255
    upper = np.clip((brow_row - 22 - np.arange(TEX_H)) / 30.0, 0, 1)[:, None]  # higher up it is plain skin
    weight = np.maximum(np.clip(dark * 1.8, 0, 1), upper)[:, :, None]
    return (out * (1 - weight) + ref * weight).clip(0, 255).astype(np.uint8)


def wipe_spectacles(colour, worn):
    """The rims are filled in from the skin on both sides of them."""
    mask = np.zeros(colour.shape[:2], np.uint8)
    turn = np.linspace(0, 2 * np.pi, 80)
    for x0, y0, x1, y1 in worn['lenses']:
        square = lambda v: np.sign(v) * np.abs(v) ** 0.6  # between an ellipse and a box
        rim = np.stack([(x0 + x1) / 2 + square(np.cos(turn)) * (x1 - x0) / 2, (y0 + y1) / 2 + square(np.sin(turn)) * (y1 - y0) / 2], axis=1)
        cv2.polylines(mask, [rim.astype(np.int32)], True, 255, 13)
    for x0, y0, x1, y1 in worn['lines']:
        cv2.line(mask, (x0, y0), (x1, y1), 255, 18)
    for x0, y0, x1, y1 in worn['glints']:
        cv2.rectangle(mask, (x0, y0), (x1, y1), 255, -1)
    return cv2.inpaint(colour, mask, 5, cv2.INPAINT_TELEA)


def even_light(colour):
    """Sun from one side leaves half the face dark: both halves are brought to their common brightness."""
    low = blur(colour.astype(float).mean(axis=2), 40) + 1
    gain = np.clip((low + low[:, ::-1]) / 2 / low, 0.85, 1.35)
    return (colour * gain[:, :, None]).clip(0, 255).astype(np.uint8)


def load_head(name):
    mesh = json.loads((HEADS_DIR / f'{name}.json').read_text())
    mesh['points'] = np.array(mesh['points'])
    mesh['index'] = np.array(mesh['index']).reshape(-1, 3)
    mesh['image'] = np.array(Image.open(HEADS_DIR / f'{name}.png').convert('RGB'))
    mesh['found'] = landmarks(mesh['image'])
    cm = [(p[0] / PX - 12.5, mesh['top'] - p[1] / PX) for p in mesh['found']]
    mesh['at'] = np.array([surface(mesh, x, z) for x, z in cm])
    return mesh


def make(person, photo, head):
    image = np.array(Image.open(photo).convert('RGB'))
    found = landmarks(image)
    stock, at = head['found'], head['at']
    fitted = align(found[RIGID], stock[RIGID])(found)  # turned and sized to the head
    move = (fitted - stock) / PX
    move = np.stack([move[:, 0], move[:, 2] * DEPTH, -move[:, 1]], axis=1)  # picture axes to mesh axes
    length = np.linalg.norm(move, axis=1, keepdims=True)
    move *= np.minimum(1, 1.6 / np.maximum(length, 1e-6))

    # the face moves to its new shape; the rest of the head stays where it is
    order = OVAL + [i for i in range(468) if i not in OVAL]
    face = [order[i] for i in spread(at[order], 0.8)]
    vertices = head['points']
    away = vertices[np.min(np.linalg.norm(vertices[:, None] - at[None], axis=2), axis=1) > 3.0]
    anchors = away[spread(away, 2.6)]
    centres = np.vstack([at[face], anchors])
    values = np.vstack([move[face], np.zeros((len(anchors), 3))])
    weights, affine, field = rbf(centres, values, 0.06)
    moved = at + field(at)

    # the face picture: the photo pulled so that each feature lies over its place on the reshaped head
    mid = float(moved[EYES, 2].mean() - 3.3)
    flat = moved[:, [0, 2]]
    keep = spread(flat[order], 0.35)
    ids = [order[i] for i in keep]
    _, _, to_photo = rbf(flat[ids], found[ids, :2], 0.02)
    gx, gz = np.meshgrid(np.linspace(-HALF_W, HALF_W, TEX_W), np.linspace(mid + HALF_H, mid - HALF_H, TEX_H))
    at_photo = np.vstack([to_photo(row) for row in np.array_split(np.stack([gx.ravel(), gz.ravel()], axis=1), 40)])
    h, w = image.shape[:2]
    x, y = np.clip(at_photo[:, 0], 0, w - 1.001), np.clip(at_photo[:, 1], 0, h - 1.001)
    xi, yi, fx, fy = x.astype(int), y.astype(int), (x % 1)[:, None], (y % 1)[:, None]
    colour = (image[yi, xi] * (1 - fx) * (1 - fy) + image[yi, xi + 1] * fx * (1 - fy) + image[yi + 1, xi] * (1 - fx) * fy + image[yi + 1, xi + 1] * fx * fy)
    colour = colour.reshape(TEX_H, TEX_W, 3).clip(0, 255).astype(np.uint8)

    def to_tex(p):
        return ((p[0] + HALF_W) / (2 * HALF_W) * TEX_W, (mid + HALF_H - p[1]) / (2 * HALF_H) * TEX_H)

    mask = Image.new('L', (TEX_W, TEX_H), 0)
    brow = float(flat[[105, 334], 1].mean())  # above the brows the outline is drawn in: the figure has its own hair
    outline = [(px * 0.94, min(z, brow) + max(z - brow, 0) * FOREHEAD) for px, z in flat[OVAL]]  # a little narrower: none of the background
    ImageDraw.Draw(mask).polygon([to_tex(q) for q in outline], fill=255)
    mask = mask.filter(ImageFilter.MinFilter(9)).filter(ImageFilter.GaussianBlur(9))  # soft edge inside the outline
    brow_row = int(to_tex((0, brow))[1])
    if person in WORN:
        colour = wipe_spectacles(colour, WORN[person])
    colour = even_light(clear_forehead(colour, brow_row))
    crisp = Image.fromarray(colour).filter(ImageFilter.UnsharpMask(radius=3, percent=90, threshold=2))
    colour = (255 * (np.array(crisp) / 255.0) ** 1.18).astype(np.uint8)  # the office lamps add their own brightness
    Image.fromarray(np.dstack([colour, np.array(mask)])).save(FACES / 'made' / f'{person}.webp', quality=92)

    cheeks = np.array([to_tex(flat[i]) for i in CHEEKS])
    gain = np.clip(skin(colour, cheeks) / skin(head['image'], head['found'][CHEEKS, :2]), 0.35, 2.4)
    round_ = lambda a: np.round(a, 4).tolist()
    return {'centres': round_(centres), 'weights': round_(weights), 'affine': round_(affine), 'mid': round(mid, 2),
            'eye': round_(moved[EYES].mean(0)), 'skin': round_(gain)}


team = {who: head or model for who, model, head in re.findall(r"\n  (\w+): \{[^\n]*?model: '(\w+)'(?:, head: '(\w+)')?", (ROOT / 'game' / 'team.js').read_text(encoding='utf-8'))}
(FACES / 'made').mkdir(exist_ok=True)
only = sys.argv[3:]  # these people, or everyone
heads, result = {}, json.loads((FACES / 'faces.json').read_text()) if only else {}
for person, model in team.items():
    if only and person not in only:
        continue
    photo = next((FACES / 'photos').glob(person + '.*'))
    heads[model] = heads.get(model) or load_head(model)
    result[person] = make(person, photo, heads[model])
    print(person, 'ok, skin', result[person]['skin'])
(FACES / 'faces.json').write_text(json.dumps(result, separators=(',', ':')))
