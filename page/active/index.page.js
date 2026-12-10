import * as hmUI from '@zos/ui'
import { back } from '@zos/router'
import { setPageBrightTime, resetPageBrightTime } from '@zos/display'
import { FORMS } from '../../config/forms'
import { SKIN } from '../../config/skin'
import {
  getSettings,
  getTheme,
  getSession,
  saveSession,
  formatSeconds,
  WARN_COLOR,
  DANGER_COLOR
} from '../../utils/settings'
import { text, image, ring } from '../../utils/ui'
import { tick, click, alarm } from '../../utils/feedback'
import { getLogger, safeBuild } from '../../utils/log'

const logger = getLogger('active')
const S = SKIN.active

Page({
  state: {},

  onInit(params) {
    let p = {}
    try {
      p = params ? JSON.parse(params) : {}
    } catch (e) {
      p = {}
    }
    const settings = getSettings()
    this.state.settings = settings

    if (p.start) {
      const form = FORMS[p.formIndex] || FORMS[0]
      const unlimited = settings.mode === 'completo'
      const duration = (form.timer || settings.timer) * 1000
      saveSession(
        unlimited
          ? { formIndex: p.formIndex, unlimited: true, glitch: p.glitch }
          : { formIndex: p.formIndex, endAt: Date.now() + duration, duration, glitch: p.glitch }
      )
    }
    this.state.session = getSession()
  },

  build() {
    safeBuild(logger, () => this._build())
  },

  _build() {
    const { settings, session } = this.state
    const theme = getTheme(settings)
    this.state.theme = theme
    const form = FORMS[session.formIndex] || FORMS[0]

    try {
      setPageBrightTime({ brightTime: 10 * 60 * 1000 })
    } catch (e) {}

    const bg = image(S.background)
    if (S.ring.show) this.state.ring = ring(S.ring, theme.main)
    const formImg = image(form.image, S.form)

    text(
      S.name,
      session.glitch ? `${form.name} (falha!)` : form.name,
      session.glitch ? WARN_COLOR : S.name.color
    )
    this.state.countdown = text(S.countdown, session.unlimited ? 'Sem limite' : '', theme.main)

    // toque duplo em qualquer lugar: destransformar
    const onTap = () => {
      const now = Date.now()
      if (now - (this.state.lastTap || 0) < 400) this.revert()
      this.state.lastTap = now
    }
    bg.addEventListener(hmUI.event.CLICK_UP, onTap)
    formImg.addEventListener(hmUI.event.CLICK_UP, onTap)

    if (!session.unlimited) {
      this.update()
      this.state.interval = setInterval(() => this.update(), 250)
    }
  },

  update() {
    const { session, theme } = this.state
    if (this.state.finished) return
    const left = (session.endAt - Date.now()) / 1000
    const total = (session.duration || 1) / 1000
    const p = Math.max(0, Math.min(1, left / total))

    let color = theme.main
    if (left <= 5) color = DANGER_COLOR
    else if (left <= 10) color = WARN_COLOR

    this.state.ring && this.state.ring.setProperty(hmUI.prop.MORE, { end_angle: -90 + 360 * p, color })
    this.state.countdown.setProperty(hmUI.prop.MORE, { text: formatSeconds(left), color })

    // vibra a cada segundo nos últimos 5s
    const sec = Math.ceil(left)
    if (sec <= 5 && sec > 0 && sec !== this.state.lastTick) {
      this.state.lastTick = sec
      tick()
    }

    if (left <= 0) this.timeout()
  },

  timeout() {
    this.state.finished = true
    this.state.interval && clearInterval(this.state.interval)
    const recharge = this.state.settings.recharge
    saveSession(recharge > 0 ? { rechargeUntil: Date.now() + recharge * 1000 } : {})
    logger.log('tempo esgotado')
    alarm()
    this.state.countdown.setProperty(hmUI.prop.MORE, { text: 'Tempo esgotado', color: DANGER_COLOR })
    setTimeout(() => back(), 2500)
  },

  revert() {
    if (this.state.finished) return
    this.state.finished = true
    saveSession({})
    click()
    back()
  },

  onDestroy() {
    this.state.interval && clearInterval(this.state.interval)
    try {
      resetPageBrightTime()
    } catch (e) {}
  }
})
