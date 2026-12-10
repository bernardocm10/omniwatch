import * as hmUI from '@zos/ui'

// Texto a partir de um bloco de posição do skin ({x, y, w, h, size, color}).
export function text(box, value, color) {
  return hmUI.createWidget(hmUI.widget.TEXT, {
    x: box.x,
    y: box.y,
    w: box.w,
    h: box.h,
    text: value,
    text_size: box.size,
    color: color !== undefined ? color : box.color,
    align_h: hmUI.align.CENTER_H,
    align_v: hmUI.align.CENTER_V
  })
}

export function image(src, box = { x: 0, y: 0, w: 390, h: 450 }) {
  return hmUI.createWidget(hmUI.widget.IMG, { x: box.x, y: box.y, w: box.w, h: box.h, src })
}

export function ring({ cx, cy, r, width }, color, start = -90, end = 270) {
  return hmUI.createWidget(hmUI.widget.ARC, {
    x: cx - r,
    y: cy - r,
    w: r * 2,
    h: r * 2,
    start_angle: start,
    end_angle: end,
    color,
    line_width: width
  })
}

export function pillButton(box, label, onClick) {
  return hmUI.createWidget(hmUI.widget.BUTTON, {
    x: box.x,
    y: box.y,
    w: box.w,
    h: box.h,
    radius: Math.round(box.h / 2),
    text: label,
    text_size: 22,
    color: 0xffffff,
    normal_color: 0x222222,
    press_color: 0x444444,
    click_func: onClick
  })
}

export function inside(box, x, y) {
  return x >= box.x && x <= box.x + box.w && y >= box.y && y <= box.y + box.h
}
