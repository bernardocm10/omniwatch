import {
  Vibrator,
  VIBRATOR_SCENE_SHORT_LIGHT,
  VIBRATOR_SCENE_SHORT_MIDDLE,
  VIBRATOR_SCENE_SHORT_STRONG,
  VIBRATOR_SCENE_STRONG_REMINDER
} from '@zos/sensor'

const vibrator = new Vibrator()
let enabled = true

export function setVibration(value) {
  enabled = value
}

function vibrate(mode) {
  if (!enabled) return
  try {
    vibrator.stop()
    vibrator.setMode(mode)
    vibrator.start()
  } catch (e) {
    // Alguns simuladores não implementam vibração.
  }
}

export const tick = () => vibrate(VIBRATOR_SCENE_SHORT_LIGHT)
export const click = () => vibrate(VIBRATOR_SCENE_SHORT_MIDDLE)
export const transform = () => vibrate(VIBRATOR_SCENE_SHORT_STRONG)
export const alarm = () => vibrate(VIBRATOR_SCENE_STRONG_REMINDER)
