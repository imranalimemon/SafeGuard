"""Fix label files that have float class IDs (1.0 -> 1)"""
import os

OUT_DIR = r'i:\AntiGRavity\FYP_Balanced_Dataset'
fixed = 0

for split in ['train', 'valid', 'test']:
    lbl_dir = os.path.join(OUT_DIR, split, 'labels')
    for fname in os.listdir(lbl_dir):
        if not fname.endswith('.txt'): continue
        fpath = os.path.join(lbl_dir, fname)
        
        lines = open(fpath).readlines()
        new_lines = []
        needs_fix = False
        
        for line in lines:
            parts = line.strip().split()
            if not parts or len(parts) < 5:
                continue
            # Check if class ID is a float like "1.0"
            if '.' in parts[0]:
                needs_fix = True
                cls_id = int(float(parts[0]))
                new_lines.append(f"{cls_id} {parts[1]} {parts[2]} {parts[3]} {parts[4]}")
            else:
                new_lines.append(line.strip())
        
        if needs_fix:
            with open(fpath, 'w') as f:
                f.write('\n'.join(new_lines) + '\n')
            fixed += 1

print(f"Fixed {fixed} label files")
