import { LocalStorage } from '@zos/storage'

const storage = new LocalStorage()
const KEY = 'omniwatch.prototype.session.v4.standby-dial'

export function loadSession() {
  try {
    return storage.getItem(KEY, null) || {}
  } catch (e) {
    return {}
  }
}

export function saveSession(value) {
  try {
    storage.setItem(KEY, value)
  } catch (e) {
    // O app continua utilizável mesmo se o armazenamento não estiver disponível.
  }
}
