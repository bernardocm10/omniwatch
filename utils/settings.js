import { LocalStorage } from '@zos/storage'
import { OPTIONS } from '../config/settings'

const KEY = 'omniwatch.settings.v1'

export function defaultSettings() {
  const settings = { disabledForms: [], masterControl: false }
  OPTIONS.forEach((option) => {
    settings[option.key] = option.initial
  })
  return settings
}

// Cada página tem sua cópia deste módulo; abrir o armazenamento a cada uso evita ler valores antigos.
export function loadSettings() {
  const settings = defaultSettings()
  try {
    const saved = new LocalStorage().getItem(KEY, null) || {}
    OPTIONS.forEach(({ key, choices }) => {
      if (choices.some(([value]) => value === saved[key])) settings[key] = saved[key]
    })
    if (Array.isArray(saved.disabledForms)) settings.disabledForms = saved.disabledForms
    settings.masterControl = saved.masterControl === true
  } catch (e) {
    // Sem armazenamento, valem os padrões.
  }
  return settings
}

export function saveSettings(settings) {
  try {
    new LocalStorage().setItem(KEY, settings)
  } catch (e) {
    // O app continua utilizável mesmo se o armazenamento não estiver disponível.
  }
}
