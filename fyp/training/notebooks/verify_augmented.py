import os
from collections import Counter

OUT_DIR = r'i:\AntiGRavity\FYP_Balanced_Dataset'
OUR_NAMES = {0: 'Face Mask', 1: 'Helmet', 2: 'Person', 3: 'Safety Vest'}

out = []
out.append("=" * 60)
out.append("FYP_Balanced_Dataset (AUGMENTED) FINAL REPORT")
out.append("=" * 60)

for split in ['train', 'valid', 'test']:
    ic = len(os.listdir(os.path.join(OUT_DIR, split, 'images')))
    lc = len(os.listdir(os.path.join(OUT_DIR, split, 'labels')))
    m = 'OK' if ic == lc else 'MISMATCH'
    out.append(f"  [{m}] {split}: {ic:,} images, {lc:,} labels")

for split in ['train', 'valid', 'test']:
    tc = Counter()
    p = os.path.join(OUT_DIR, split, 'labels')
    for f in os.listdir(p):
        if not f.endswith('.txt'): continue
        with open(os.path.join(p, f)) as fh:
            for line in fh:
                parts = line.strip().split()
                if parts and len(parts) >= 5:
                    try:
                        cls_id = int(float(parts[0]))  # Handle both "1" and "1.0"
                        tc[cls_id] += 1
                    except:
                        pass
    
    tt = sum(tc.values())
    out.append(f"\n--- {split.upper()} split class distribution ---")
    for i in range(4):
        c = tc.get(i, 0)
        pct = 100.0 * c / tt if tt else 0
        out.append(f"  {i}: {OUR_NAMES[i]:<15} {c:>8,} ({pct:>5.1f}%)")
    out.append(f"  TOTAL: {tt:,}")
    
    if split == 'train':
        min_c = min(tc.values()) if tc else 0
        max_c = max(tc.values()) if tc else 0
        ratio = max_c / min_c if min_c > 0 else float('inf')
        out.append(f"  Imbalance ratio: {ratio:.1f}x (was 8.5x)")

with open(r'i:\AntiGRavity\augmented_report.txt', 'w') as f:
    f.write('\n'.join(out))
print("Report saved!")
