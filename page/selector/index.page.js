import * as hmUI from '@zos/ui'
import { replace } from '@zos/router'
import {
  onGesture,
  offGesture,
  onKey,
  offKey,
  GESTURE_LEFT,
  GESTURE_RIGHT,
  KEY_UP,
  KEY_DOWN,
  KEY_SELECT,
  KEY_SHORTCUT,
  KEY_EVENT_CLICK
} from '@zos/interaction'
import { FORMS } from '../../config/forms'
import { SKIN, frameSrc } from '../../config/skin'
import { getSettings } from '../../utils/settings'
import { text, image, ring } from '../../utils/ui'
import { tick, click, transform } from '../../utils/feedback'
import { getLogger, safeBuild } from '../../utils/log'

const logger = getLogger('selector')
const S = SKIN.selector
const HOLD_MS = 900

Page({
  state: { index: 0, busy: false },

  build() {
    safeBuild(logger, () => this._build())
  },

  _build() {
    const settings = getSettings()
    this.state.settings = settings
    const holdMode = settings.mode === 'completo'

    image(S.background)

    this.state.holdArc = ring(S.holdRing, S.holdRing.color, -90, -90)

    this.state.image = image(FORMS[0].image, S.form)
    if (holdMode) {
      this.state.image.addEventListener(hmUI.event.CLICK_DOWN, () => this.startHold())
      this.state.image.addEventListener(hmUI.event.CLICK_UP, () => this.cancelHold())
    } else {
      this.state.image.addEventListener(hmUI.event.CLICK_UP, () => this.confirm())
    }

    this.state.name = text(S.name, '')
    this.state.counter = text(S.counter, '')
    text(S.hint, holdMode ? 'Segure para transformar' : 'Toque para transformar')

    onGesture({
      callback: (event) => {
        if (event === GESTURE_LEFT) {
          this.move(1)
          return true
        }
        if (event === GESTURE_RIGHT) {
          this.move(-1)
          return true
        }
        return false
      }
    })

    onKey({
      callback: (key, keyEvent) => {
        if (keyEvent !== KEY_EVENT_CLICK) return false
        if (key === KEY_UP) {
          this.move(-1)
          return true
        }
        if (key === KEY_DOWN) {
          this.move(1)
          return true
        }
        if (key === KEY_SELECT || key === KEY_SHORTCUT) {
          this.confirm()
          return true
        }
        return false
      }
    })

    this.show()
  },

  move(step) {
    if (this.state.busy) return
    const n = FORMS.length
    this.state.index = (this.state.index + step + n) % n
    tick()
    this.show()
  },

  show() {
    const form = FORMS[this.state.index]
    this.state.image.setProperty(hmUI.prop.SRC, form.image)
    this.state.name.setProperty(hmUI.prop.TEXT, form.name)
    this.state.counter.setProperty(hmUI.prop.TEXT, `${this.state.index + 1} / ${FORMS.length}`)
  },

  startHold() {
    if (this.state.busy) return
    click()
    const started = Date.now()
    this.cancelHold()
    this.state.holdTimer = setInterval(() => {
      const p = Math.min(1, (Date.now() - started) / HOLD_MS)
      this.state.holdArc.setProperty(hmUI.prop.MORE, { end_angle: -90 + 360 * p })
      if (p >= 1) {
        this.cancelHold()
        this.confirm()
      }
    }, 30)
  },

  cancelHold() {
    if (this.state.holdTimer) {
      clearInterval(this.state.holdTimer)
      this.state.holdTimer = null
    }
    this.state.holdArc.setProperty(hmUI.prop.MORE, { end_angle: -90 })
  },

  confirm() {
    if (this.state.busy) return
    this.state.busy = true

    let formIndex = this.state.index
    let glitch = false
    // Protótipo: às vezes sai uma forma diferente da escolhida
    if (this.state.settings.mode === 'prototipo' && FORMS.length > 1 && Math.random() < 0.25) {
      const others = FORMS.map((_, i) => i).filter((i) => i !== formIndex)
      formIndex = others[Math.floor(Math.random() * others.length)]
      glitch = true
    }
    logger.log(`transformar: ${formIndex}${glitch ? ' (falha)' : ''}`)

    transform()
    this.playTransform(() =>
      replace({
        url: 'page/active/index.page',
        params: JSON.stringify({ formIndex, glitch, start: true })
      })
    )
  },

  // animação quadro a quadro em tela cheia
  playTransform(onDone) {
    const { frames, fps } = SKIN.transform
    if (!frames) return onDone()
    const anim = image(frameSrc(0))
    let i = 0
    this.state.animTimer = setInterval(() => {
      i++
      if (i >= frames) {
        clearInterval(this.state.animTimer)
        this.state.animTimer = null
        return onDone()
      }
      anim.setProperty(hmUI.prop.SRC, frameSrc(i))
    }, Math.round(1000 / fps))
  },

  onDestroy() {
    this.state.holdTimer && clearInterval(this.state.holdTimer)
    this.state.animTimer && clearInterval(this.state.animTimer)
    offGesture()
    offKey()
  }
})
