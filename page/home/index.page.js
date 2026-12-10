import * as hmUI from '@zos/ui'
import { push } from '@zos/router'
import { onGesture, offGesture, GESTURE_UP } from '@zos/interaction'
import { FORMS } from '../../config/forms'
import { SKIN } from '../../config/skin'
import { getSettings, getTheme, getSession, saveSession, formatSeconds, DANGER_COLOR } from '../../utils/settings'
import { text, image, inside } from '../../utils/ui'
import { click, alarm } from '../../utils/feedback'
import { getLogger, safeBuild } from '../../utils/log'

const logger = getLogger('home')
const S = SKIN.home

Page({
  state: {},

  build() {
    safeBuild(logger, () => this._build())
  },

  _build() {
    this.state.settings = getSettings()

    this.state.background = image(S.background)
    this.state.background.addEventListener(hmUI.event.CLICK_UP, (info) => {
      if (!info || inside(S.touch, info.x, info.y)) this.onDeviceTap()
    })

    this.state.status = text(S.status, '')

    this.registerGestures()

    this.refresh()
    this.state.interval = setInterval(() => this.refresh(), 1000)
  },

  registerGestures() {
    onGesture({
      callback: (event) => {
        if (event === GESTURE_UP) {
          push({ url: 'page/settings/index.page' })
          return true
        }
        return false
      }
    })
  },

  onResume() {
    // outras telas registram os próprios gestos; ao voltar, registra de novo
    this.state.settings = getSettings()
    if (this.state.status) {
      this.registerGestures()
      this.refresh()
    }
  },

  refresh() {
    const { settings } = this.state
    const theme = getTheme(settings)
    const now = Date.now()
    const session = getSession()

    // a transformação acabou enquanto o app estava em outra tela
    if (session.endAt && session.endAt <= now) {
      const until = session.endAt + settings.recharge * 1000
      saveSession(until > now ? { rechargeUntil: until } : {})
      return this.refresh()
    }

    const recharging = !!(session.rechargeUntil && session.rechargeUntil > now)
    this.setBackground(recharging ? S.rechargeBackground : S.background)

    if (session.endAt || session.unlimited) {
      const form = FORMS[session.formIndex] || FORMS[0]
      this.setStatus(`Ativo: ${form.name}`, theme.main)
    } else if (recharging) {
      this.setStatus(`Recarregando ${formatSeconds((session.rechargeUntil - now) / 1000)}`, DANGER_COLOR)
    } else {
      this.setStatus('Toque para ativar', S.status.color)
    }
  },

  setBackground(src) {
    if (this.state.bgSrc === src) return
    this.state.bgSrc = src
    this.state.background.setProperty(hmUI.prop.SRC, src)
  },

  setStatus(value, color) {
    this.state.status.setProperty(hmUI.prop.MORE, { text: value, color })
  },

  onDeviceTap() {
    const session = getSession()
    const now = Date.now()
    if (session.endAt || session.unlimited) {
      click()
      return push({ url: 'page/active/index.page' })
    }
    if (session.rechargeUntil && session.rechargeUntil > now) {
      alarm()
      return
    }
    click()
    push({ url: 'page/selector/index.page' })
  },

  onDestroy() {
    this.state.interval && clearInterval(this.state.interval)
    offGesture()
  }
})
