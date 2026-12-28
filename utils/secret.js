// Código do controle mestre, na direção em que o dedo desliza; um toque confirma.
const CODE = ['up', 'up', 'down', 'down', 'right', 'left', 'right', 'left']

// Recebe quantos passos já estavam certos e devolve quantos estão certos agora.
// Um passo errado ainda pode ser o começo de uma nova tentativa (ex.: ↑ ↑ ↑ conta como ↑ ↑).
export function nextStep(progress, direction) {
  const typed = CODE.slice(0, progress).concat(direction)
  for (let size = Math.min(typed.length, CODE.length); size > 0; size--) {
    const tail = typed.slice(typed.length - size)
    if (tail.every((step, index) => step === CODE[index])) return size
  }
  return 0
}

export const isComplete = (progress) => progress === CODE.length
