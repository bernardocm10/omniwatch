import * as hmUI from '@zos/ui'
import {
  onGesture,
  offGesture,
  GESTURE_LEFT,
  GESTURE_RIGHT
} from '@zos/interaction'
import { FORMS, STANDBY_IMAGE, MORPH_IMAGES, ACTIVE_IMAGE, RECHARGE_IMAGE } from '../../config/forms'
import { loadSession, saveSession } from '../../utils/session'
import { tick, click, transform, alarm } from '../../utils/feedback'
import { keepScreenOn, releaseScreen } from '../../utils/screen'
import { getLogger, safeBuild } from '../../utils/log'

const logger = getLogger('omnitrix')

// Cada arte é o mostrador completo 390 × 450: fundo cinza liso,
// losango verde e silhueta do alien.
// Fases: standby (ampulheta) -> select (escolha do alien) -> active -> recharge -> standby.
const SCREEN = { width: 390, height: 450 }
const DIAL = { x: 0, y: 0, w: 390, h: 450 }
const ACTIVE_MS = 120000
const RECHARGE_MS = 30000
const SELECT_MS = 15000 // sem interação, a escolha volta ao standby
const PROTOTYPE_GLITCH_CHANCE = 0.25
const DOUBLE_TAP_MS = 430
const SWIPE_MIN_PX = 30
const SWIPE_DEDUPE_MS = 400
const REVEAL_MS = 1600 // silhueta visível após o toque (inclui o clarão)
const WARNING_MS = 10000 // o losango pisca em vermelho nos últimos segundos
const BLINK_MS = 400
const FLASH_MS = 600
const FLASH_STEP_MS = 50
const MORPH_MS = 480
const MORPH_STEP_MS = 40
const GREEN = 0x4aee27
const WHITE = 0xffffff
const RED = 0xee2727

Page({
  state: {
    selectedIndex: 1,
    activeFormIndex: 1,
    phase: 'standby',
    endAt: 0,
    interval: null,
    lastTap: 0,
    touchStart: null,
    lastSwipeAt: 0,
    shownImage: '',
    flashTimer: null,
    morph: null,
    morphTimer: null,
    whitePending: false
  },

  build() {
    safeBuild(logger, () => this._build())
  },

  _build() {
    // Em telas quadradas o sistema mostra o nome do app no topo e empurra a página.
    hmUI.setStatusBarVisible(false)

    this.restoreSession()

    hmUI.createWidget(hmUI.widget.FILL_RECT, {
      x: 0,
      y: 0,
      w: SCREEN.width,
      h: SCREEN.height,
      color: 0x676465 // mesmo cinza das imagens
    })

    this.state.shownImage = this.currentImage()
    this.state.face = hmUI.createWidget(hmUI.widget.IMG, {
      x: DIAL.x,
      y: DIAL.y,
      w: DIAL.w,
      h: DIAL.h,
      src: this.state.shownImage
    })

    this.state.flash = hmUI.createWidget(hmUI.widget.FILL_RECT, {
      x: 0,
      y: 0,
      w: SCREEN.width,
      h: SCREEN.height,
      color: GREEN,
      alpha: 0
    })
    this.state.flash.setProperty(hmUI.prop.VISIBLE, false)

    // O clarão fica por cima do mostrador, então também recebe o toque.
    ;[this.state.face, this.state.flash].forEach((widget) => {
      widget.addEventListener(hmUI.event.CLICK_DOWN, (info) => {
        this.state.touchStart = { x: info.x, y: info.y }
        this.state.lastSwipeAt = 0
      })
      widget.addEventListener(hmUI.event.CLICK_UP, (info) => this.onRelease(info))
    })

    onGesture({
      callback: (event) => {
        if (event === GESTURE_LEFT) {
          this.swipe(1)
          return true
        }
        if (event === GESTURE_RIGHT) {
          this.swipe(-1)
          return true
        }
        return false
      }
    })

    if (this.state.phase !== 'standby') {
      if (this.state.phase === 'active') keepScreenOn(this.state.endAt - Date.now())
      this.startTimer()
      this.updateTimer()
    }

    logger.log(`Mostrador Omnitrix em standby; fase=${this.state.phase}; alien=${this.state.selectedIndex}`)
  },

  restoreSession() {
    const saved = loadSession()
    const now = Date.now()
    const maxIndex = FORMS.length - 1
    const selected = Number.isInteger(saved.selectedIndex) ? saved.selectedIndex : 1

    this.state.selectedIndex = Math.max(0, Math.min(maxIndex, selected))
    this.state.activeFormIndex = Number.isInteger(saved.activeFormIndex)
      ? Math.max(0, Math.min(maxIndex, saved.activeFormIndex))
      : this.state.selectedIndex

    if (saved.phase === 'active' && Number(saved.endAt) > now) {
      this.state.phase = 'active'
      this.state.endAt = Number(saved.endAt)
      return
    }

    if (saved.phase === 'active' && Number(saved.endAt) <= now) {
      // Se a transformação acabou enquanto o app estava fechado, inicia a recarga.
      this.state.phase = 'recharge'
      this.state.endAt = now + RECHARGE_MS
      this.persistSession()
      return
    }

    if (saved.phase === 'recharge' && Number(saved.endAt) > now) {
      this.state.phase = 'recharge'
      this.state.endAt = Number(saved.endAt)
      return
    }

    this.state.phase = 'standby'
    this.state.endAt = 0
    this.persistSession()
  },

  persistSession() {
    saveSession({
      selectedIndex: this.state.selectedIndex,
      activeFormIndex: this.state.activeFormIndex,
      phase: this.state.phase,
      endAt: this.state.endAt
    })
  },

  currentImage() {
    if (this.state.morph) return this.morphImage()
    if (this.state.phase === 'standby') return STANDBY_IMAGE
    if (this.state.phase === 'recharge') return RECHARGE_IMAGE
    if (this.state.phase === 'active') {
      const left = this.state.endAt - Date.now()
      // Primeiro mostra em qual alien se transformou (pode ser outro, pela falha do protótipo).
      if (left > ACTIVE_MS - REVEAL_MS) return (FORMS[this.state.activeFormIndex] || FORMS[0]).image
      const blink = left < WARNING_MS && Math.floor(left / BLINK_MS) % 2 === 0
      return blink ? RECHARGE_IMAGE : ACTIVE_IMAGE
    }
    return (FORMS[this.state.selectedIndex] || FORMS[0]).image
  },

  // Atualiza o mostrador conforme a fase; só troca a imagem quando ela muda.
  render() {
    const image = this.currentImage()
    if (image === this.state.shownImage) return
    this.state.shownImage = image
    this.state.face.setProperty(hmUI.prop.SRC, image)
  },

  // Transição ampulheta <-> losango. O quadro sai do relógio, então a duração
  // é a mesma ainda que o aparelho pule quadros.
  playMorph(opening) {
    this.stopMorph()
    this.state.morph = { opening, startedAt: Date.now() }
    this.render()
    this.state.morphTimer = setInterval(() => {
      if (Date.now() - this.state.morph.startedAt >= MORPH_MS) this.stopMorph()
      this.render()
    }, MORPH_STEP_MS)
  },

  stopMorph() {
    if (this.state.morphTimer) clearInterval(this.state.morphTimer)
    this.state.morphTimer = null
    this.state.morph = null
  },

  morphImage() {
    const { opening, startedAt } = this.state.morph
    const t = Math.min(1, Math.max(0, (Date.now() - startedAt) / MORPH_MS))
    const eased = t * t * (3 - 2 * t)
    const last = MORPH_IMAGES.length - 1
    const frame = Math.round(eased * last)
    return MORPH_IMAGES[opening ? frame : last - frame]
  },

  // Clarão que cobre a tela e some aos poucos.
  playFlash(color, alpha = 255) {
    this.stopFlash()
    const flash = this.state.flash
    const startedAt = Date.now()
    flash.setProperty(hmUI.prop.COLOR, color)
    flash.setProperty(hmUI.prop.ALPHA, alpha)
    flash.setProperty(hmUI.prop.VISIBLE, true)
    this.state.flashTimer = setInterval(() => {
      const progress = (Date.now() - startedAt) / FLASH_MS
      if (progress >= 1) {
        this.stopFlash()
        return
      }
      flash.setProperty(hmUI.prop.ALPHA, Math.round(alpha * (1 - progress)))
    }, FLASH_STEP_MS)
  },

  stopFlash() {
    if (this.state.flashTimer) clearInterval(this.state.flashTimer)
    this.state.flashTimer = null
    this.state.flash.setProperty(hmUI.prop.VISIBLE, false)
  },

  // Soltar o dedo após um deslize também gera CLICK_UP; só é toque se quase não houve movimento.
  onRelease(info) {
    const start = this.state.touchStart
    this.state.touchStart = null
    if (Date.now() - this.state.lastSwipeAt < SWIPE_DEDUPE_MS) return

    const dx = start ? info.x - start.x : 0
    const dy = start ? info.y - start.y : 0
    if (Math.abs(dx) < SWIPE_MIN_PX && Math.abs(dy) < SWIPE_MIN_PX) {
      this.onTap()
    } else if (Math.abs(dx) > Math.abs(dy)) {
      this.swipe(dx < 0 ? 1 : -1)
    }
  },

  // O mesmo deslize pode chegar pelo gesto e pelo CLICK_UP; conta só uma vez.
  swipe(step) {
    const now = Date.now()
    if (now - this.state.lastSwipeAt < SWIPE_DEDUPE_MS) return
    this.state.lastSwipeAt = now
    this.move(step)
  },

  move(step) {
    if (this.state.phase !== 'select') return
    this.stopMorph()
    this.state.endAt = Date.now() + SELECT_MS
    const total = FORMS.length
    this.state.selectedIndex = (this.state.selectedIndex + step + total) % total
    this.render()
    this.persistSession()
    tick()
  },

  onTap() {
    const now = Date.now()

    if (this.state.phase === 'standby') {
      this.openSelection()
      return
    }

    if (this.state.phase === 'recharge') {
      this.playFlash(RED, 120)
      click()
      return
    }

    if (this.state.phase === 'active') {
      // Dois toques no mostrador encerram a transformação antecipadamente.
      if (now - this.state.lastTap <= DOUBLE_TAP_MS) {
        this.cancelTransform()
      }
      this.state.lastTap = now
      return
    }

    // Um toque duplo no standby só abre a escolha, sem transformar por acidente.
    if (now - this.state.lastTap <= DOUBLE_TAP_MS) return

    this.startTransform()
  },

  openSelection() {
    const now = Date.now()
    this.state.phase = 'select'
    this.state.endAt = now + SELECT_MS
    this.state.lastTap = now
    this.playMorph(true)
    click()
    this.startTimer()
    logger.log('escolha do alien aberta')
  },

  closeSelection() {
    if (this.state.interval) clearInterval(this.state.interval)
    this.state.interval = null
    this.state.phase = 'standby'
    this.state.endAt = 0
    this.playMorph(false)
    this.persistSession()
    logger.log('escolha encerrada; standby')
  },

  startTransform() {
    let activeIndex = this.state.selectedIndex
    let glitch = false

    // Modo Protótipo: 25% de chance de o Omnitrix escolher outro alien.
    if (FORMS.length > 1 && Math.random() < PROTOTYPE_GLITCH_CHANCE) {
      const alternatives = FORMS.map((_, index) => index).filter((index) => index !== activeIndex)
      activeIndex = alternatives[Math.floor(Math.random() * alternatives.length)]
      glitch = true
    }

    this.state.phase = 'active'
    this.state.activeFormIndex = activeIndex
    this.state.endAt = Date.now() + ACTIVE_MS
    this.state.lastTap = 0
    this.state.whitePending = true
    this.stopMorph()
    this.render()
    this.playFlash(GREEN)
    keepScreenOn(ACTIVE_MS)
    this.persistSession()

    transform()
    this.startTimer()
    logger.log(`transformação iniciada: ${FORMS[activeIndex].name}${glitch ? ' (falha do protótipo)' : ''}`)
  },

  startTimer() {
    if (this.state.interval) clearInterval(this.state.interval)
    this.state.interval = setInterval(() => this.updateTimer(), 200)
  },

  updateTimer() {
    const left = this.state.endAt - Date.now()
    this.render()

    if (this.state.phase === 'active' && this.state.whitePending && left <= ACTIVE_MS - REVEAL_MS) {
      this.state.whitePending = false
      this.playFlash(WHITE)
    }

    if (this.state.phase === 'select' && left <= 0) {
      this.closeSelection()
      return
    }

    if (this.state.phase === 'active' && left <= 0) {
      this.beginRecharge()
      return
    }

    if (this.state.phase === 'recharge' && left <= 0) {
      this.finishRecharge()
    }
  },

  beginRecharge() {
    this.state.phase = 'recharge'
    this.state.endAt = Date.now() + RECHARGE_MS
    this.state.lastTap = 0
    this.render()
    this.playFlash(RED)
    releaseScreen()
    this.persistSession()
    alarm()
    logger.log('recarga iniciada')
  },

  finishRecharge() {
    if (this.state.interval) clearInterval(this.state.interval)
    this.state.interval = null
    this.state.phase = 'standby'
    this.state.endAt = 0
    this.state.lastTap = 0
    this.playMorph(false)
    this.playFlash(GREEN, 160)
    this.persistSession()
    logger.log('recarga concluída')
  },

  cancelTransform() {
    if (this.state.phase !== 'active') return
    if (this.state.interval) clearInterval(this.state.interval)
    this.state.interval = null
    this.state.phase = 'standby'
    this.state.endAt = 0
    this.state.lastTap = 0
    this.playMorph(false)
    this.playFlash(GREEN, 120)
    releaseScreen()
    this.persistSession()
    click()
    logger.log('transformação cancelada')
  },

  onDestroy() {
    if (this.state.interval) clearInterval(this.state.interval)
    if (this.state.flashTimer) clearInterval(this.state.flashTimer)
    this.stopMorph()
    releaseScreen()
    this.persistSession()
    offGesture()
  }
})
