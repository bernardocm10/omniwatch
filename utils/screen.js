import {
  setPageBrightTime,
  resetPageBrightTime,
  pauseDropWristScreenOff,
  resetDropWristScreenOff
} from '@zos/display'

// Mantém a tela acesa por "ms", mesmo ao baixar o pulso.
export function keepScreenOn(ms) {
  try {
    setPageBrightTime({ brightTime: Math.max(1000, ms) })
    pauseDropWristScreenOff({ duration: Math.max(1000, ms) })
  } catch (e) {
    // Sem suporte: a tela apaga no tempo normal do relógio.
  }
}

export function releaseScreen() {
  try {
    resetPageBrightTime()
    resetDropWristScreenOff()
  } catch (e) {
    // Nada a restaurar.
  }
}
