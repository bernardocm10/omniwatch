import { LocalStorage } from '@zos/storage'
import { getLogger } from './log'

const logger = getLogger('storage')

// Uma instância de LocalStorage pode guardar uma cópia de todos os dados e regravá-los juntos.
// Por isso cada operação abre a sua: uma cópia antiga apagaria o que outra gravou depois.
export function read(key) {
  try {
    return new LocalStorage().getItem(key, null) || {}
  } catch (e) {
    logger.error(`falha ao ler ${key}: ${e}`)
    return {}
  }
}

// Sem armazenamento, o app continua utilizável; só não lembra do estado ao reabrir.
export function write(key, value) {
  try {
    new LocalStorage().setItem(key, value)
  } catch (e) {
    logger.error(`falha ao gravar ${key}: ${e}`)
  }
}
