// Códigos secretos digitados na escolha do alien, na direção em que o dedo desliza.
// Um toque confirma. Os deslizes laterais se anulam, então o alien escolhido não muda.
const CODES = {
  masterControl: ['up', 'up', 'down', 'down', 'right', 'left', 'right', 'left'],
  recalibrate: ['left', 'left', 'right', 'right', 'up', 'down', 'up', 'down']
}
const NAMES = Object.keys(CODES)
const LONGEST = Math.max(...NAMES.map((name) => CODES[name].length))

const endsWith = (typed, steps) =>
  typed.length >= steps.length &&
  steps.every((step, index) => step === typed[typed.length - steps.length + index])

// Guarda só os últimos deslizes; um passo errado não impede recomeçar o código em seguida.
export const typeStep = (typed, direction) => typed.concat(direction).slice(-LONGEST)

// Diz se os últimos deslizes são o começo de algum código.
export const isOnTrack = (typed) =>
  NAMES.some((name) => CODES[name].some((_, index) => endsWith(typed, CODES[name].slice(0, index + 1))))

// Nome do código completo, ou undefined.
export const findCode = (typed) => NAMES.find((name) => endsWith(typed, CODES[name]))
