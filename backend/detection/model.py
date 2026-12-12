import os
import cv2
import numpy as np
import onnxruntime as ort
from typing import List, Dict, Tuple
from pathlib import Path

from config import settings


class PPEDetector:
    def __init__(self, model_path: str = None):
        if model_path is None:
            backend_dir = Path(__file__).resolve().parent.parent
            model_path = str((backend_dir / settings.MODEL_PATH).resolve())

        self.model_path = model_path
        self.session = ort.InferenceSession(self.model_path, providers=['CPUExecutionProvider'])

        model_inputs = self.session.get_inputs()
        self.input_name = model_inputs[0].name
        self.input_shape = model_inputs[0].shape  # [1, 3, 640, 640]
        self.input_height = self.input_shape[2]
        self.input_width = self.input_shape[3]

        # Sensitive thresholds per class:
        # Face Mask: 0.20 (sensitive recall for webcam and distant workers)
        # Person: 0.30 (allows detecting sitting/partially occluded workers)
        # Helmet / Vest: 0.40
        self.class_thresholds = {
            0: float(os.getenv("CONF_THRESHOLD_MASK", "0.20")),
            1: float(os.getenv("CONF_THRESHOLD_HELMET", "0.40")),
            2: float(os.getenv("CONF_THRESHOLD_PERSON", "0.30")),
            3: float(os.getenv("CONF_THRESHOLD_VEST", "0.40")),
        }

    def preprocess(self, image: np.ndarray) -> Tuple[np.ndarray, Tuple[int, int, float, int, int]]:
        orig_h, orig_w = image.shape[:2]

        # Letterbox: preserve aspect ratio with padding (neutral gray 114)
        r = min(self.input_width / orig_w, self.input_height / orig_h)
        nw, nh = int(round(orig_w * r)), int(round(orig_h * r))

        resized = cv2.resize(image, (nw, nh), interpolation=cv2.INTER_LINEAR)
        canvas = np.full((self.input_height, self.input_width, 3), 114, dtype=np.uint8)

        dx = (self.input_width - nw) // 2
        dy = (self.input_height - nh) // 2
        canvas[dy:dy + nh, dx:dx + nw] = resized

        # BGR to RGB, normalize 0-1, transpose to CHW
        img = cv2.cvtColor(canvas, cv2.COLOR_BGR2RGB).astype(np.float32) / 255.0
        img = img.transpose((2, 0, 1))
        input_tensor = np.expand_dims(img, axis=0)

        return input_tensor, (orig_h, orig_w, r, dx, dy)

    def postprocess(self, outputs, transform_meta: Tuple[int, int, float, int, int]) -> List[Dict]:
        orig_h, orig_w, r, dx, dy = transform_meta
        preds = outputs[0][0].T  # (8400, 8)

        boxes = []
        scores = []
        class_ids = []

        for row in preds:
            class_scores = row[4:]
            class_id = int(np.argmax(class_scores))
            confidence = float(class_scores[class_id])

            thresh = self.class_thresholds.get(class_id, settings.CONFIDENCE_THRESHOLD)
            if confidence >= thresh:
                cx, cy, w, h = row[:4]

                # Unpad and scale back to original image space
                orig_cx = (cx - dx) / r
                orig_cy = (cy - dy) / r
                orig_bw = w / r
                orig_bh = h / r

                x1 = int(orig_cx - orig_bw / 2)
                y1 = int(orig_cy - orig_bh / 2)
                bw = int(orig_bw)
                bh = int(orig_bh)

                boxes.append([x1, y1, bw, bh])
                scores.append(confidence)
                class_ids.append(class_id)

        if not boxes:
            return []

        # Class-aware NMS: process each class independently so PPE does not suppress Person
        detections = []
        unique_classes = set(class_ids)
        for cid in unique_classes:
            c_indices = [i for i, c in enumerate(class_ids) if c == cid]
            c_boxes = [boxes[i] for i in c_indices]
            c_scores = [scores[i] for i in c_indices]
            c_thresh = self.class_thresholds.get(cid, settings.CONFIDENCE_THRESHOLD)

            nms_idx = cv2.dnn.NMSBoxes(c_boxes, c_scores, c_thresh, settings.IOU_THRESHOLD)
            if len(nms_idx) > 0:
                for idx in nms_idx.flatten():
                    orig_idx = c_indices[idx]
                    bx, by, bw, bh = boxes[orig_idx]
                    detections.append({
                        "bbox": [max(0, bx), max(0, by), min(orig_w, bx + bw), min(orig_h, by + bh)],
                        "class_id": cid,
                        "class_name": settings.CLASS_NAMES.get(cid, "Unknown"),
                        "confidence": round(scores[orig_idx], 3)
                    })

        return detections

    def detect(self, image: np.ndarray) -> List[Dict]:
        input_tensor, transform_meta = self.preprocess(image)
        outputs = self.session.run(None, {self.input_name: input_tensor})
        detections = self.postprocess(outputs, transform_meta)
        return detections
