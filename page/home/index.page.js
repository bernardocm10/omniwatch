import * as hmUI from '@zos/ui'
import {
  onGesture,
  offGesture,
  GESTURE_LEFT,
  GESTURE_RIGHT,
  GESTURE_UP,
  GESTURE_DOWN
} from '@zos/interaction'
import { push } from '@zos/router'
import { FORMS, STANDBY_IMAGE, MORPH_IMAGES, ACTIVE_IMAGE, RECHARGE_IMAGE } from '../../config/forms'
import { loadSession, saveSession } from '../../utils/session'
import { loadSettings, saveSettings } from '../../utils/settings'
import { tick, click, transform, alarm, setVibration } from '../../utils/feedback'
import { keepScreenOn, releaseScreen } from '../../utils/screen'
import { nextStep, isComplete } from '../../utils/secret'
import { getLogger, safeBuild } from '../../utils/log'

const logger = getLogger('omnitrix')

// Cada arte é o mostrador completo 390 × 450: fundo cinza liso,
// losango verde e silhueta do alien.
// Fases: standby (ampulheta) -> select (escolha do alien) -> active -> recharge -> standby.
// O código secreto na escolha passa por unlock (desfile dos aliens) e libera o controle mestre:
// transformação sem limite de tempo, sem falha e sem recarga.
const SCREEN = { width: 390, height: 450 }
const DIAL = { x: 0, y: 0, w: 390, h: 450 }
// Os tempos e efeitos editáveis ficam em config/settings.js.
const HOLD_MS = 5000 // segurar o standby abre as configurações
const DOUBLE_TAP_MS = 430
const SWIPE_MIN_PX = 30
const SWIPE_DEDUPE_MS = 400
const BLINK_MS = 400
const FLASH_MS = 600
const FLASH_STEP_MS = 50
const MORPH_MS = 480
const MORPH_STEP_MS = 40
const UNLOCK_TICK_MS = 50
const GREEN = 0x4aee27
const WHITE = 0xffffff
const RED = 0xee2727

Page({
  state: {
    selectedIndex: 1,
    activeFormIndex: 1,
    phase: 'standby',
    endAt: 0,
    revealUntil: 0,
    settings: null,
    holdTimer: null,
    held: false,
    codeProgress: 0,
    unlockStep: 0,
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

    this.applySettings()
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
        this.startHold()
      })
      widget.addEventListener(hmUI.event.MOVE, (info) => {
        const start = this.state.touchStart
        if (start && Math.max(Math.abs(info.x - start.x), Math.abs(info.y - start.y)) >= SWIPE_MIN_PX) {
          this.stopHold()
        }
      })
      widget.addEventListener(hmUI.event.MOVE_OUT, () => this.stopHold())
      widget.addEventListener(hmUI.event.CLICK_UP, (info) => this.onRelease(info))
    })

    this.listenGestures()

    if (this.state.phase !== 'standby') {
      if (this.state.phase === 'active') {
        this.holdScreen()
      }
      this.startTimer()
      this.updateTimer()
    }

    logger.log(`Mostrador Omnitrix em standby; fase=${this.state.phase}; alien=${this.state.selectedIndex}`)
  },

  listenGestures() {
    offGesture()
    onGesture({
      callback: (event) => {
        if (event === GESTURE_LEFT) {
          this.swipe('left')
          return true
        }
        if (event === GESTURE_RIGHT) {
          this.swipe('right')
          return true
        }
        // Na vertical, o deslize só interessa ao código secreto.
        if (this.state.phase === 'select' && (event === GESTURE_UP || event === GESTURE_DOWN)) {
          this.swipe(event === GESTURE_UP ? 'up' : 'down')
          return true
        }
        return false
      }
    })
  },

  applySettings() {
    this.state.settings = loadSettings()
    setVibration(this.state.settings.vibration)
  },

  setMasterControl(on) {
    this.state.settings.masterControl = on
    saveSettings(this.state.settings)
  },

  isEnabled(index) {
    return !this.state.settings.disabledForms.includes(FORMS[index].name)
  },

  // Mantém a tela acesa durante a transformação, até o limite escolhido nas configurações.
  holdScreen() {
    const { masterControl, screenMs } = this.state.settings
    if (screenMs === 0) return
    keepScreenOn(masterControl ? screenMs : Math.min(screenMs, this.state.endAt - Date.now()))
  },

  startHold() {
    this.stopHold()
    this.state.held = false
    // Durante um clarão, o fim do toque pode se perder quando ele some.
    if (this.state.phase !== 'standby' || this.state.flashTimer) return
    this.state.holdTimer = setTimeout(() => {
      this.state.holdTimer = null
      if (this.state.phase !== 'standby') return
      this.state.held = true
      this.openSettings()
    }, HOLD_MS)
  },

  stopHold() {
    if (this.state.holdTimer) clearTimeout(this.state.holdTimer)
    this.state.holdTimer = null
  },

  openSettings() {
    transform()
    offGesture() // senão o deslize para voltar ficaria preso nesta página
    logger.log('abrindo configurações')
    push({ url: 'page/settings/index.page' })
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

    if (saved.phase === 'active' && this.state.settings.masterControl) {
      this.state.phase = 'active'
      this.state.endAt = 0
      return
    }

    if (saved.phase === 'active' && Number(saved.endAt) > now) {
      this.state.phase = 'active'
      this.state.endAt = Number(saved.endAt)
      return
    }

    if (saved.phase === 'active' && Number(saved.endAt) <= now) {
      // Se a transformação acabou enquanto o app estava fechado, inicia a recarga.
      // Com "sem recarga", ela termina no primeiro ciclo do timer.
      this.state.phase = 'recharge'
      this.state.endAt = now + this.state.settings.rechargeMs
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
      const now = Date.now()
      // Primeiro mostra em qual alien se transformou (pode ser outro, pela falha do protótipo).
      if (now < this.state.revealUntil) return (FORMS[this.state.activeFormIndex] || FORMS[0]).image
      if (this.state.settings.masterControl) return ACTIVE_IMAGE
      const left = this.state.endAt - now
      const blink = left < this.state.settings.warningMs && Math.floor(left / BLINK_MS) % 2 === 0
      return blink ? RECHARGE_IMAGE : ACTIVE_IMAGE
    }
    if (this.state.phase === 'unlock') {
      return FORMS[(this.state.selectedIndex + this.state.unlockStep) % FORMS.length].image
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
    const strength = (alpha * this.state.settings.flashPct) / 100
    if (strength === 0) return
    const flash = this.state.flash
    const startedAt = Date.now()
    flash.setProperty(hmUI.prop.COLOR, color)
    flash.setProperty(hmUI.prop.ALPHA, Math.round(strength))
    flash.setProperty(hmUI.prop.VISIBLE, true)
    this.state.flashTimer = setInterval(() => {
      const progress = (Date.now() - startedAt) / FLASH_MS
      if (progress >= 1) {
        this.stopFlash()
        return
      }
      flash.setProperty(hmUI.prop.ALPHA, Math.round(strength * (1 - progress)))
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
    this.stopHold()
    if (this.state.held) {
      // Soltar o dedo depois de abrir as configurações não conta como toque.
      this.state.held = false
      return
    }
    // CLICK_DOWN zera lastSwipeAt: se há valor, o gesto deste mesmo toque já foi contado.
    if (start && this.state.lastSwipeAt) return
    if (Date.now() - this.state.lastSwipeAt < SWIPE_DEDUPE_MS) return

    const dx = start ? info.x - start.x : 0
    const dy = start ? info.y - start.y : 0
    if (Math.abs(dx) < SWIPE_MIN_PX && Math.abs(dy) < SWIPE_MIN_PX) {
      this.onTap()
    } else if (Math.abs(dx) > Math.abs(dy)) {
      this.swipe(dx < 0 ? 'left' : 'right')
    } else {
      this.swipe(dy < 0 ? 'up' : 'down')
    }
  },

  // O mesmo deslize pode chegar pelo gesto e pelo CLICK_UP; conta só uma vez.
  swipe(direction) {
    const now = Date.now()
    if (now - this.state.lastSwipeAt < SWIPE_DEDUPE_MS) return
    this.state.lastSwipeAt = now
    this.stopHold()
    if (this.state.phase !== 'select') return

    this.state.codeProgress = nextStep(this.state.codeProgress, direction)
    if (direction === 'left' || direction === 'right') {
      this.move(direction === 'left' ? 1 : -1)
      return
    }
    this.state.endAt = now + this.state.settings.selectMs
    if (this.state.codeProgress > 0) tick()
  },

  move(step) {
    this.stopMorph()
    this.state.endAt = Date.now() + this.state.settings.selectMs
    const total = FORMS.length
    do {
      this.state.selectedIndex = (this.state.selectedIndex + step + total) % total
    } while (!this.isEnabled(this.state.selectedIndex))
    this.render()
    this.persistSession()
    tick()
  },

  onTap() {
    const now = Date.now()

    if (this.state.phase === 'unlock') return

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

    if (isComplete(this.state.codeProgress)) {
      if (this.state.settings.masterControl) this.disableMasterControl()
      else this.startUnlock()
      return
    }

    this.startTransform()
  },

  // Desfile por todos os aliens, com um pulso verde em cada um.
  startUnlock() {
    this.stopMorph()
    this.state.phase = 'unlock'
    this.state.codeProgress = 0
    this.state.unlockStep = 0
    this.state.endAt = Date.now() + FORMS.length * this.state.settings.paradeMs
    keepScreenOn(FORMS.length * this.state.settings.paradeMs + this.state.settings.selectMs)
    this.render()
    this.playFlash(GREEN, 180)
    click()
    this.startTimer(UNLOCK_TICK_MS)
    logger.log('código aceito; liberando controle mestre')
  },

  updateUnlock(left) {
    if (left <= 0) {
      this.finishUnlock()
      return
    }
    const step = FORMS.length - Math.ceil(left / this.state.settings.paradeMs)
    if (step === this.state.unlockStep) return
    this.state.unlockStep = step
    this.render()
    this.playFlash(GREEN, 180)
    tick()
  },

  finishUnlock() {
    this.setMasterControl(true)
    this.returnToSelection()
    this.playFlash(GREEN)
    transform()
    logger.log('controle mestre ligado')
  },

  disableMasterControl() {
    this.setMasterControl(false)
    this.returnToSelection()
    this.playFlash(RED)
    transform()
    logger.log('controle mestre desligado')
  },

  returnToSelection() {
    const now = Date.now()
    this.state.phase = 'select'
    this.state.endAt = now + this.state.settings.selectMs
    this.state.lastTap = now // um toque logo em seguida não transforma por acidente
    this.state.codeProgress = 0
    this.render()
    releaseScreen()
    this.persistSession()
    this.startTimer()
  },

  openSelection() {
    const now = Date.now()
    // Ao voltar das configurações, o sistema pode manter esta página em vez de recriá-la.
    this.applySettings()
    this.listenGestures()
    while (!this.isEnabled(this.state.selectedIndex)) {
      this.state.selectedIndex = (this.state.selectedIndex + 1) % FORMS.length
    }
    this.state.phase = 'select'
    this.state.endAt = now + this.state.settings.selectMs
    this.state.lastTap = now
    this.state.codeProgress = 0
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

    // Modo Protótipo: chance (25% por padrão) de o Omnitrix escolher outro alien.
    const alternatives = FORMS.map((_, index) => index).filter(
      (index) => index !== activeIndex && this.isEnabled(index)
    )
    const chance = this.state.settings.masterControl ? 0 : this.state.settings.glitchPct / 100
    if (alternatives.length > 0 && Math.random() < chance) {
      activeIndex = alternatives[Math.floor(Math.random() * alternatives.length)]
      glitch = true
    }

    this.state.phase = 'active'
    this.state.activeFormIndex = activeIndex
    this.state.endAt = this.state.settings.masterControl ? 0 : Date.now() + this.state.settings.activeMs
    this.state.revealUntil = Date.now() + this.state.settings.revealMs
    this.state.lastTap = 0
    this.state.whitePending = true
    this.stopMorph()
    this.render()
    this.playFlash(GREEN)
    this.holdScreen()
    this.persistSession()

    transform()
    this.startTimer()
    logger.log(`transformação iniciada: ${FORMS[activeIndex].name}${glitch ? ' (falha do protótipo)' : ''}`)
  },

  startTimer(everyMs = 200) {
    if (this.state.interval) clearInterval(this.state.interval)
    this.state.interval = setInterval(() => this.updateTimer(), everyMs)
  },

  updateTimer() {
    const left = this.state.endAt - Date.now()

    if (this.state.phase === 'unlock') {
      this.updateUnlock(left)
      return
    }

    this.render()

    if (this.state.phase === 'active' && this.state.whitePending && Date.now() >= this.state.revealUntil) {
      this.state.whitePending = false
      this.playFlash(WHITE)
    }

    if (this.state.phase === 'active' && this.state.settings.masterControl) {
      // Sem limite de tempo: depois da revelação não há mais nada a acompanhar.
      if (!this.state.whitePending) {
        clearInterval(this.state.interval)
        this.state.interval = null
      }
      return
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
    if (this.state.settings.rechargeMs === 0) {
      releaseScreen()
      alarm()
      this.finishRecharge()
      return
    }
    this.state.phase = 'recharge'
    this.state.endAt = Date.now() + this.state.settings.rechargeMs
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
    if (this.state.settings.masterControl) {
      // No controle mestre, volta direto à escolha para trocar de alien.
      this.returnToSelection()
      this.playFlash(GREEN, 120)
      click()
      logger.log('transformação encerrada; escolha aberta')
      return
    }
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
    this.stopHold()
    if (this.state.interval) clearInterval(this.state.interval)
    if (this.state.flashTimer) clearInterval(this.state.flashTimer)
    this.stopMorph()
    releaseScreen()
    this.persistSession()
    offGesture()
  }
})
