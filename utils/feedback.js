import {
  Vibrator,
  VIBRATOR_SCENE_SHORT_LIGHT,
  VIBRATOR_SCENE_SHORT_MIDDLE,
  VIBRATOR_SCENE_SHORT_STRONG,
  VIBRATOR_SCENE_STRONG_REMINDER
} from '@zos/sensor'
import { getSettings } from './settings'

const vibrator = new Vibrator()

function vibrate(mode) {
  if (!getSettings().vibration) return
  try {
    vibrator.stop()
    vibrator.setMode(mode)
    vibrator.start()
  } catch (e) {
    // simulador pode não ter vibração
  }
}

export const tick = () => vibrate(VIBRATOR_SCENE_SHORT_LIGHT)
export const click = () => vibrate(VIBRATOR_SCENE_SHORT_MIDDLE)
export const transform = () => vibrate(VIBRATOR_SCENE_SHORT_STRONG)
export const alarm = () => vibrate(VIBRATOR_SCENE_STRONG_REMINDER)
