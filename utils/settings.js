import { MODELS } from '../config/models'
import { OPTIONS } from '../config/settings'
import { read, write } from './storage'

const KEY = 'omniwatch.settings.v1'

export function defaultSettings() {
  // O modelo e o controle mestre mudam por código secreto, não pela tela de configurações.
  const settings = { model: 'prototype', masterControl: false, disabledForms: [] }
  OPTIONS.forEach((option) => {
    settings[option.key] = option.initial
  })
  return settings
}

export function loadSettings() {
  const settings = defaultSettings()
  const saved = read(KEY)
  OPTIONS.forEach(({ key, choices }) => {
    if (choices.some(([value]) => value === saved[key])) settings[key] = saved[key]
  })
  if (MODELS[saved.model]) settings.model = saved.model
  if (Array.isArray(saved.disabledForms)) settings.disabledForms = saved.disabledForms
  settings.masterControl = saved.masterControl === true
  return settings
}

export const saveSettings = (settings) => write(KEY, settings)
