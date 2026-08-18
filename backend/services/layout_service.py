from typing import List, Dict


def auto_layout(
    canvas_width: int,
    canvas_height: int,
    num_slots: int,
    orientation: str = "portrait",
) -> List[Dict]:
    margin = int(canvas_width * 0.04)
    slot_gap = int(canvas_width * 0.02)
    qr_size = int(canvas_width * 0.12)
    bottom_margin = int(canvas_height * 0.06)
    top_margin = int(canvas_height * 0.04)

    available_w = canvas_width - 2 * margin
    available_h = canvas_height - top_margin - bottom_margin - qr_size - slot_gap

    elements = []

    if num_slots == 1:
        slot_w = int(available_w * 0.6)
        slot_h = int(available_h * 0.7)
        x = (canvas_width - slot_w) // 2
        y = top_margin + (available_h - slot_h) // 2
        elements.append({
            "type": "photo-slot",
            "x": x, "y": y,
            "width": slot_w, "height": slot_h,
            "rotation": 0, "sort_order": 0,
            "props_json": {"order": 1},
        })

    elif num_slots == 2:
        if orientation == "landscape":
            slot_w = (available_w - slot_gap) // 2
            slot_h = int(available_h * 0.8)
            for i in range(2):
                x = margin + i * (slot_w + slot_gap)
                y = top_margin + (available_h - slot_h) // 2
                elements.append({
                    "type": "photo-slot",
                    "x": x, "y": y,
                    "width": slot_w, "height": slot_h,
                    "rotation": 0, "sort_order": i,
                    "props_json": {"order": i + 1},
                })
        else:
            slot_w = int(available_w * 0.85)
            slot_h = (available_h - slot_gap) // 2
            x = (canvas_width - slot_w) // 2
            for i in range(2):
                y = top_margin + i * (slot_h + slot_gap)
                elements.append({
                    "type": "photo-slot",
                    "x": x, "y": y,
                    "width": slot_w, "height": slot_h,
                    "rotation": 0, "sort_order": i,
                    "props_json": {"order": i + 1},
                })

    elif num_slots == 3:
        top_w = int(available_w * 0.55)
        top_h = int(available_h * 0.55)
        bot_w = (available_w - slot_gap) // 2
        bot_h = available_h - top_h - slot_gap

        x_center = (canvas_width - top_w) // 2
        elements.append({
            "type": "photo-slot",
            "x": x_center, "y": top_margin,
            "width": top_w, "height": top_h,
            "rotation": 0, "sort_order": 0,
            "props_json": {"order": 1},
        })

        for i in range(2):
            x = margin + i * (bot_w + slot_gap)
            y = top_margin + top_h + slot_gap
            elements.append({
                "type": "photo-slot",
                "x": x, "y": y,
                "width": bot_w, "height": bot_h,
                "rotation": 0, "sort_order": i + 1,
                "props_json": {"order": i + 2},
            })

    elif num_slots == 4:
        slot_w = (available_w - slot_gap) // 2
        slot_h = (available_h - slot_gap) // 2
        for row in range(2):
            for col in range(2):
                x = margin + col * (slot_w + slot_gap)
                y = top_margin + row * (slot_h + slot_gap)
                order = row * 2 + col + 1
                elements.append({
                    "type": "photo-slot",
                    "x": x, "y": y,
                    "width": slot_w, "height": slot_h,
                    "rotation": 0, "sort_order": order - 1,
                    "props_json": {"order": order},
                })

    elif num_slots == 6:
        slot_w = (available_w - 2 * slot_gap) // 3
        slot_h = (available_h - slot_gap) // 2
        for row in range(2):
            for col in range(3):
                x = margin + col * (slot_w + slot_gap)
                y = top_margin + row * (slot_h + slot_gap)
                order = row * 3 + col + 1
                elements.append({
                    "type": "photo-slot",
                    "x": x, "y": y,
                    "width": slot_w, "height": slot_h,
                    "rotation": 0, "sort_order": order - 1,
                    "props_json": {"order": order},
                })

    else:
        cols = min(num_slots, 3)
        rows = (num_slots + cols - 1) // cols
        slot_w = (available_w - (cols - 1) * slot_gap) // cols
        slot_h = (available_h - (rows - 1) * slot_gap) // rows
        idx = 0
        for row in range(rows):
            for col in range(cols):
                if idx >= num_slots:
                    break
                x = margin + col * (slot_w + slot_gap)
                y = top_margin + row * (slot_h + slot_gap)
                elements.append({
                    "type": "photo-slot",
                    "x": x, "y": y,
                    "width": slot_w, "height": slot_h,
                    "rotation": 0, "sort_order": idx,
                    "props_json": {"order": idx + 1},
                })
                idx += 1

    qr_x = canvas_width - margin - qr_size
    qr_y = canvas_height - bottom_margin - qr_size
    elements.append({
        "type": "qr-code",
        "x": qr_x, "y": qr_y,
        "width": qr_size, "height": qr_size,
        "rotation": 0, "sort_order": num_slots,
        "props_json": {"qr_value": "PLACEHOLDER_QR_VALUE"},
    })

    return elements
