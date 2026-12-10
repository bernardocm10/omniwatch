import { getLogger } from './utils/log'

const logger = getLogger('app')

App({
  globalData: {},
  onCreate() {
    logger.log('onCreate')
  },
  onDestroy() {
    logger.log('onDestroy')
  }
})
