import { log } from '@zos/utils'

// Logger com prefixo "omniwatch"; aparece no Console do simulador.
export function getLogger(name) {
  return log.getLogger(`omniwatch:${name}`)
}

// Roda o build da página e registra qualquer erro no Console.
export function safeBuild(logger, fn) {
  logger.log('build')
  try {
    fn()
  } catch (e) {
    logger.error(`erro no build: ${e} ${(e && e.stack) || ''}`)
  }
}
