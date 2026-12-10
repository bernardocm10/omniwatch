import { LocalStorage } from '@zos/storage'

const storage = new LocalStorage()
const KEY = 'omniwatch.settings'
const SESSION_KEY = 'omniwatch.session'

// Cada opção dos Ajustes: valores possíveis e rótulos mostrados na tela.
export const OPTIONS = {
  mode: {
    label: 'Modo',
    values: ['prototipo', 'recalibrado', 'completo'],
    names: ['Protótipo', 'Recalibrado', 'Completo']
  },
  clock24: { label: 'Relógio', values: [true, false], names: ['24h', '12h'] },
  theme: {
    label: 'Tema',
    values: ['verde', 'azul', 'laranja', 'roxo', 'vermelho'],
    names: ['Verde', 'Azul', 'Laranja', 'Roxo', 'Vermelho']
  },
  vibration: { label: 'Vibração', values: [true, false], names: ['Ligada', 'Desligada'] },
  timer: {
    label: 'Timer',
    values: [30, 60, 120, 300, 600],
    names: ['30s', '1 min', '2 min', '5 min', '10 min']
  },
  recharge: {
    label: 'Recarga',
    values: [0, 15, 30, 60, 120],
    names: ['Sem', '15s', '30s', '1 min', '2 min']
  }
}

export const OPTION_KEYS = ['mode', 'clock24', 'theme', 'vibration', 'timer', 'recharge']

const DEFAULTS = {
  mode: 'recalibrado',
  clock24: true,
  theme: 'verde',
  vibration: true,
  timer: 120,
  recharge: 30
}

export const THEMES = {
  verde: { main: 0x39ff6a, dark: 0x0f4a1f },
  azul: { main: 0x3ac8ff, dark: 0x0d3a52 },
  laranja: { main: 0xff9a2e, dark: 0x53300a },
  roxo: { main: 0xb36bff, dark: 0x351a57 },
  vermelho: { main: 0xff4b4b, dark: 0x541414 }
}

export const WARN_COLOR = 0xffb020
export const DANGER_COLOR = 0xff3b3b

export function getSettings() {
  const saved = storage.getItem(KEY, null)
  return Object.assign({}, DEFAULTS, saved || {})
}

export function saveSettings(settings) {
  storage.setItem(KEY, settings)
}

export function cycleOption(settings, key) {
  const { values } = OPTIONS[key]
  const i = values.indexOf(settings[key])
  settings[key] = values[(i + 1) % values.length]
  saveSettings(settings)
  return settings
}

export function optionText(settings, key) {
  const opt = OPTIONS[key]
  const i = Math.max(0, opt.values.indexOf(settings[key]))
  return `${opt.label}: ${opt.names[i]}`
}

export function getTheme(settings) {
  return THEMES[settings.theme] || THEMES.verde
}

// Sessão: transformação ativa ou recarga em andamento.
// { formIndex, endAt } enquanto transformado; { rechargeUntil } depois.
export function getSession() {
  return storage.getItem(SESSION_KEY, null) || {}
}

export function saveSession(session) {
  storage.setItem(SESSION_KEY, session)
}

export function formatSeconds(total) {
  const s = Math.max(0, Math.ceil(total))
  const m = Math.floor(s / 60)
  const r = s % 60
  return `${m}:${r < 10 ? '0' : ''}${r}`
}
