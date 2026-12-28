import { read, write } from './storage'

const KEY = 'omniwatch.prototype.session.v4.standby-dial'

export const loadSession = () => read(KEY)
export const saveSession = (value) => write(KEY, value)
