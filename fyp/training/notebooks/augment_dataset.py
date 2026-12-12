"""
Augmented Oversampling Script
==============================
Instead of duplicating the same image, creates AUGMENTED versions
of minority class images (Face Mask, Safety Vest) to avoid overfitting.

Each augmented copy uses different transformations:
- Horizontal flip
- Brightness/contrast changes
- HSV color shifts  
- Small rotation
- Gaussian noise/blur

Bounding boxes are automatically adjusted by albumentations.
"""
import os
import cv2
import shutil
import random
import numpy as np
from collections import Counter
import albumentations as A

ORIG_DIR = r'i:\AntiGRavity\My_FYP_Dataset'
OUT_DIR = r'i:\AntiGRavity\FYP_Balanced_Dataset'
OUR_NAMES = {0: 'Face Mask', 1: 'Helmet', 2: 'Person', 3: 'Safety Vest'}
SEED = 42

# Define different augmentation pipelines for each copy
AUG_PIPELINES = [
    A.Compose([
        A.HorizontalFlip(p=1.0),
    ], bbox_params=A.BboxParams(format='yolo', label_fields=['class_ids'], min_visibility=0.3)),
    
    A.Compose([
        A.RandomBrightnessContrast(brightness_limit=0.3, contrast_limit=0.3, p=1.0),
        A.HueSaturationValue(hue_shift_limit=15, sat_shift_limit=30, val_shift_limit=20, p=0.8),
    ], bbox_params=A.BboxParams(format='yolo', label_fields=['class_ids'], min_visibility=0.3)),
    
    A.Compose([
        A.Affine(rotate=(-10, 10), scale=(0.9, 1.1), shear=(-5, 5), p=1.0),
        A.RandomBrightnessContrast(brightness_limit=0.2, contrast_limit=0.2, p=0.5),
    ], bbox_params=A.BboxParams(format='yolo', label_fields=['class_ids'], min_visibility=0.3)),
    
    A.Compose([
        A.GaussianBlur(blur_limit=(3, 5), p=0.5),
        A.GaussNoise(p=0.5),
        A.HorizontalFlip(p=0.5),
        A.RandomBrightnessContrast(brightness_limit=0.25, contrast_limit=0.25, p=0.7),
    ], bbox_params=A.BboxParams(format='yolo', label_fields=['class_ids'], min_visibility=0.3)),
]

def parse_yolo_labels(lbl_path):
    """Parse YOLO label file -> list of (class_id, x, y, w, h)"""
    annotations = []
    with open(lbl_path) as f:
        for line in f:
            parts = line.strip().split()
            if len(parts) >= 5:
                cls_id = int(parts[0])
                bbox = [float(parts[1]), float(parts[2]), float(parts[3]), float(parts[4])]
                # Clamp bbox to valid range
                bbox = [max(0.0, min(1.0, v)) for v in bbox]
                # Skip invalid boxes
                if bbox[2] > 0.001 and bbox[3] > 0.001:
                    annotations.append((cls_id, bbox))
    return annotations

def augment_image(img_path, annotations, aug_pipeline):
    """Apply augmentation and return augmented image + adjusted bboxes"""
    img = cv2.imread(img_path)
    if img is None:
        return None, None
    
    bboxes = [a[1] for a in annotations]
    class_ids = [a[0] for a in annotations]
    
    try:
        result = aug_pipeline(image=img, bboxes=bboxes, class_ids=class_ids)
        aug_img = result['image']
        aug_bboxes = result['bboxes']
        aug_class_ids = result['class_ids']
        
        if len(aug_bboxes) == 0:
            return None, None
        
        new_annotations = [(cid, list(bbox)) for cid, bbox in zip(aug_class_ids, aug_bboxes)]
        return aug_img, new_annotations
    except Exception as e:
        return None, None

def write_yolo_labels(lbl_path, annotations):
    """Write annotations in YOLO format"""
    with open(lbl_path, 'w') as f:
        for cls_id, bbox in annotations:
            f.write(f"{cls_id} {bbox[0]:.6f} {bbox[1]:.6f} {bbox[2]:.6f} {bbox[3]:.6f}\n")

# ── Step 1: Collect all images ───────────────────────────────────────────
print("=" * 70)
print("STEP 1: Analyzing original dataset...")
print("=" * 70)

all_entries = []
for split in ['train', 'valid', 'test']:
    img_dir = os.path.join(ORIG_DIR, split, 'images')
    lbl_dir = os.path.join(ORIG_DIR, split, 'labels')
    if not os.path.isdir(img_dir):
        continue
    for img_file in sorted(os.listdir(img_dir)):
        stem = os.path.splitext(img_file)[0]
        lbl_path = os.path.join(lbl_dir, stem + '.txt')
        img_path = os.path.join(img_dir, img_file)
        if not os.path.exists(lbl_path):
            continue
        annotations = parse_yolo_labels(lbl_path)
        if annotations:
            classes = set(a[0] for a in annotations)
            all_entries.append((img_path, lbl_path, annotations, classes))

print(f"   Total images: {len(all_entries):,}")

orig_counts = Counter()
for _, _, anns, _ in all_entries:
    for cls_id, _ in anns:
        orig_counts[cls_id] += 1

print(f"\n   Original distribution:")
ot = sum(orig_counts.values())
for i in range(4):
    c = orig_counts.get(i, 0)
    print(f"   {i}: {OUR_NAMES[i]:<15} {c:>8,} ({100*c/ot:>5.1f}%)")
print(f"   Ratio: {max(orig_counts.values())/min(orig_counts.values()):.1f}x")

# ── Step 2: Categorize ──────────────────────────────────────────────────
has_mask = [e for e in all_entries if 0 in e[3]]
has_vest_only = [e for e in all_entries if 3 in e[3] and 0 not in e[3]]
has_neither = [e for e in all_entries if 0 not in e[3] and 3 not in e[3]]

MASK_AUGS = 4   # 4 augmented copies
VEST_AUGS = 2   # 2 augmented copies

print(f"\n   Face Mask images: {len(has_mask):,} x {MASK_AUGS} augmented copies")
print(f"   Vest-only images: {len(has_vest_only):,} x {VEST_AUGS} augmented copies")
print(f"   Other images: {len(has_neither):,} (no augmentation)")

# ── Step 3: Create augmented dataset ────────────────────────────────────
print(f"\n{'=' * 70}")
print("STEP 3: Creating augmented balanced dataset...")
print("=" * 70)

# First, remove old balanced dataset if exists
if os.path.exists(OUT_DIR):
    shutil.rmtree(OUT_DIR)

random.seed(SEED)
np.random.seed(SEED)

# Build list: (img_path, annotations, is_augmented, aug_idx)
all_final = []

# Add all originals
for img_path, lbl_path, anns, classes in all_entries:
    all_final.append(('original', img_path, anns))

# Add augmented copies of Face Mask images
print(f"   Augmenting Face Mask images ({len(has_mask)} x {MASK_AUGS})...")
aug_count = 0
aug_fail = 0
for idx, (img_path, lbl_path, anns, classes) in enumerate(has_mask):
    if (idx + 1) % 200 == 0:
        print(f"   ... {idx+1}/{len(has_mask)}")
    for aug_idx in range(MASK_AUGS):
        pipeline = AUG_PIPELINES[aug_idx % len(AUG_PIPELINES)]
        aug_img, aug_anns = augment_image(img_path, anns, pipeline)
        if aug_img is not None:
            all_final.append(('augmented', (aug_img, img_path), aug_anns))
            aug_count += 1
        else:
            aug_fail += 1

print(f"   -> Created {aug_count:,} augmented Face Mask images ({aug_fail} failed)")

# Add augmented copies of Safety Vest images
print(f"   Augmenting Safety Vest images ({len(has_vest_only)} x {VEST_AUGS})...")
aug_count2 = 0
aug_fail2 = 0
for idx, (img_path, lbl_path, anns, classes) in enumerate(has_vest_only):
    if (idx + 1) % 500 == 0:
        print(f"   ... {idx+1}/{len(has_vest_only)}")
    for aug_idx in range(VEST_AUGS):
        pipeline = AUG_PIPELINES[aug_idx % len(AUG_PIPELINES)]
        aug_img, aug_anns = augment_image(img_path, anns, pipeline)
        if aug_img is not None:
            all_final.append(('augmented', (aug_img, img_path), aug_anns))
            aug_count2 += 1
        else:
            aug_fail2 += 1

print(f"   -> Created {aug_count2:,} augmented Safety Vest images ({aug_fail2} failed)")
print(f"\n   Total dataset size: {len(all_final):,}")

# ── Step 4: Shuffle and split ────────────────────────────────────────────
print(f"\n{'=' * 70}")
print("STEP 4: Splitting and saving...")
print("=" * 70)

random.shuffle(all_final)

n = len(all_final)
n_train = int(n * 0.80)
n_valid = int(n * 0.10)

splits = {
    'train': all_final[:n_train],
    'valid': all_final[n_train:n_train + n_valid],
    'test':  all_final[n_train + n_valid:],
}

for s, files in splits.items():
    print(f"   {s}: {len(files):,}")

# Save to disk
file_counter = 0
for split_name, entries in splits.items():
    img_dst = os.path.join(OUT_DIR, split_name, 'images')
    lbl_dst = os.path.join(OUT_DIR, split_name, 'labels')
    os.makedirs(img_dst, exist_ok=True)
    os.makedirs(lbl_dst, exist_ok=True)
    
    for i, entry in enumerate(entries):
        if (i + 1) % 3000 == 0:
            print(f"   [{split_name}] {i+1:,}/{len(entries):,}...")
        
        entry_type = entry[0]
        anns = entry[2]
        new_name = f"img_{file_counter:06d}"
        file_counter += 1
        
        if entry_type == 'original':
            img_path = entry[1]
            ext = os.path.splitext(img_path)[1]
            shutil.copy2(img_path, os.path.join(img_dst, new_name + ext))
        else:
            aug_img, orig_path = entry[1]
            ext = os.path.splitext(orig_path)[1]
            cv2.imwrite(os.path.join(img_dst, new_name + ext), aug_img)
        
        write_yolo_labels(os.path.join(lbl_dst, new_name + '.txt'), anns)
    
    print(f"   Done: {split_name}")

# Write data.yaml
yaml_content = """train: ./train/images
val: ./valid/images
test: ./test/images

nc: 4
names:
  0: Face Mask
  1: Helmet
  2: Person
  3: Safety Vest
"""
with open(os.path.join(OUT_DIR, 'data.yaml'), 'w') as f:
    f.write(yaml_content)

# ── Step 5: Verify ──────────────────────────────────────────────────────
print(f"\n{'=' * 70}")
print("STEP 5: Final Verification")
print("=" * 70)

for split in ['train', 'valid', 'test']:
    ic = len(os.listdir(os.path.join(OUT_DIR, split, 'images')))
    lc = len(os.listdir(os.path.join(OUT_DIR, split, 'labels')))
    m = 'OK' if ic == lc else 'MISMATCH'
    print(f"   [{m}] {split}: {ic:,} images, {lc:,} labels")

tc = Counter()
p = os.path.join(OUT_DIR, 'train', 'labels')
for f in os.listdir(p):
    if not f.endswith('.txt'): continue
    with open(os.path.join(p, f)) as fh:
        for line in fh:
            parts = line.strip().split()
            if parts and len(parts) >= 5:
                tc[int(parts[0])] += 1

tt = sum(tc.values())
print(f"\n   FINAL TRAINING class distribution:")
for i in range(4):
    c = tc.get(i, 0)
    pct = 100 * c / tt if tt else 0
    old_c = orig_counts.get(i, 0)
    old_pct = 100 * old_c / ot
    print(f"   {i}: {OUR_NAMES[i]:<15} {c:>8,} ({pct:>5.1f}%)  was {old_pct:.1f}%")
print(f"   TOTAL: {tt:,}")

ratio = max(tc.values()) / min(tc.values()) if min(tc.values()) > 0 else 999
print(f"\n   Imbalance ratio: {ratio:.1f}x (was 8.5x)")
print(f"\n   Dataset path: {OUT_DIR}")
print("=" * 70)
