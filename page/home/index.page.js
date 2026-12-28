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
import { MODELS, RECALIBRATION_IMAGES } from '../../config/models'
import { loadSession, saveSession } from '../../utils/session'
import { loadSettings, saveSettings } from '../../utils/settings'
import { tick, click, transform, alarm, setVibration } from '../../utils/feedback'
import { keepScreenOn, releaseScreen } from '../../utils/screen'
import { typeStep, isOnTrack, findCode } from '../../utils/secret'
import { getLogger, safeBuild } from '../../utils/log'

const logger = getLogger('omnitrix')

// As artes, os aliens e as regras de cada Omnitrix ficam em config/models.js.
// Fases: standby (ampulheta) -> select (escolha do alien) -> active -> recharge -> standby.
// Códigos secretos digitados na escolha:
// - controle mestre: passa por unlock (desfile dos aliens) e libera a transformação sem limite
//   de tempo, sem falha e sem recarga;
// - recalibração: passa por recalibrate (interior azul e animação) e troca o modelo do Omnitrix.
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
const FRAME_MS = 40 // cada imagem das listas de animação
const MORPH_FRAMES = 12
const SLOW_TICK_MS = 1000 // espera máxima entre checagens quando nada muda na tela
const FAST_TICK_MS = 50
const BLUE_MS = 2000 // interior azul antes de o mostrador mudar de forma
const BLUE_PULSE_MS = 650
const RESHAPE_MS = 1600
const SETTLE_MS = 300 // forma nova ainda em azul, antes de acender em verde
const GREEN = 0x4aee27
const RED = 0xee2727
const BLUE = 0x3c96ff

Page({
  state: {
    selectedIndex: 1,
    activeFormIndex: 1,
    phase: 'standby',
    endAt: 0,
    revealUntil: 0,
    settings: null,
    model: null,
    holdTimer: null,
    settingsOpened: false,
    held: false,
    typed: [],
    recalibrationStep: 0,
    unlockStep: 0,
    timer: null,
    lastTap: 0,
    touchStart: null,
    lastSwipeAt: 0,
    shownImage: '',
    flashTimer: null,
    animation: null,
    animationTimer: null,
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

    this.state.background = hmUI.createWidget(hmUI.widget.FILL_RECT, {
      x: 0,
      y: 0,
      w: SCREEN.width,
      h: SCREEN.height,
      color: this.state.model.background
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
    this.state.model = MODELS[this.state.settings.model]
    setVibration(this.state.settings.vibration)
  },

  setMasterControl(on) {
    this.state.settings.masterControl = on
    saveSettings(this.state.settings)
  },

  isEnabled(index) {
    return !this.state.settings.disabledForms.includes(this.state.model.forms[index].name)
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
    this.state.settingsOpened = true
    push({ url: 'page/settings/index.page' })
  },

  restoreSession() {
    const saved = loadSession()
    const now = Date.now()
    const maxIndex = this.state.model.forms.length - 1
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
    if (this.state.animation) return this.animationImage()
    if (this.state.phase === 'standby') return this.state.model.standby
    if (this.state.phase === 'recharge') return this.state.model.recharge
    if (this.state.phase === 'active') {
      const now = Date.now()
      // Primeiro mostra em qual alien se transformou (pode ser outro, pela falha do protótipo).
      if (now < this.state.revealUntil) return (this.state.model.forms[this.state.activeFormIndex] || this.state.model.forms[0]).image
      if (this.state.settings.masterControl) return this.state.model.active
      const left = this.state.endAt - now
      const blink = this.state.model.warns && left < this.state.settings.warningMs && Math.floor(left / BLINK_MS) % 2 === 0
      return blink ? this.state.model.recharge : this.state.model.active
    }
    if (this.state.phase === 'recalibrate') return this.recalibrationImage()
    if (this.state.phase === 'unlock') {
      return this.state.model.forms[(this.state.selectedIndex + this.state.unlockStep) % this.state.model.forms.length].image
    }
    return (this.state.model.forms[this.state.selectedIndex] || this.state.model.forms[0]).image
  },

  // Atualiza o mostrador conforme a fase; só troca a imagem quando ela muda.
  render() {
    const image = this.currentImage()
    if (image === this.state.shownImage) return
    this.state.shownImage = image
    this.state.face.setProperty(hmUI.prop.SRC, image)
  },

  // Toca uma lista com uma imagem a cada FRAME_MS. A posição sai do relógio, então a duração
  // é a mesma ainda que o aparelho pule quadros.
  play(frames) {
    this.stopAnimation()
    this.state.animation = { frames, startedAt: Date.now() }
    this.render()
    this.state.animationTimer = setInterval(() => {
      if (Date.now() - this.state.animation.startedAt >= frames.length * FRAME_MS) this.stopAnimation()
      this.render()
    }, FRAME_MS)
  },

  stopAnimation() {
    if (this.state.animationTimer) clearInterval(this.state.animationTimer)
    this.state.animationTimer = null
    this.state.animation = null
  },

  animationImage() {
    const { frames, startedAt } = this.state.animation
    const index = Math.floor((Date.now() - startedAt) / FRAME_MS)
    return frames[Math.max(0, Math.min(frames.length - 1, index))]
  },

  // Da ampulheta ao mostrador aberto, acelerando no meio.
  openingFrames() {
    const images = this.state.model.morph
    return Array.from({ length: MORPH_FRAMES }, (_, index) => {
      const t = index / (MORPH_FRAMES - 1)
      return images[Math.round(t * t * (3 - 2 * t) * (images.length - 1))]
    })
  },

  // O alien sobe do disco de luz. O Protótipo não tem disco: a silhueta aparece direto.
  risingFrames(index) {
    const { rise = [] } = this.state.model.forms[index]
    return rise.reduce((frames, image) => frames.concat(image, image), [])
  },

  playOpening() {
    const { core } = this.state.model
    this.play(
      this.openingFrames().concat(core ? [core, core] : [], this.risingFrames(this.state.selectedIndex))
    )
  },

  playClosing() {
    const { core } = this.state.model
    const rising = this.risingFrames(this.state.selectedIndex)
    this.play(this.openingFrames().concat(core ? [core] : [], rising).reverse())
  },

  // Mostra um alien; no Recalibrado, a luz pisca e ele sobe do disco.
  playForm(index) {
    const { coreFlash } = this.state.model
    if (coreFlash) {
      this.play([coreFlash, coreFlash].concat(this.risingFrames(index)))
    } else {
      this.stopAnimation()
      this.render()
    }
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

    this.state.typed = typeStep(this.state.typed, direction)
    if (direction === 'left' || direction === 'right') {
      this.move(direction === 'left' ? 1 : -1)
      return
    }
    this.state.endAt = now + this.state.settings.selectMs
    if (isOnTrack(this.state.typed)) tick()
  },

  move(step) {
    this.stopAnimation()
    this.state.endAt = Date.now() + this.state.settings.selectMs
    const total = this.state.model.forms.length
    do {
      this.state.selectedIndex = (this.state.selectedIndex + step + total) % total
    } while (!this.isEnabled(this.state.selectedIndex))
    this.playForm(this.state.selectedIndex)
    this.persistSession()
    tick()
  },

  onTap() {
    const now = Date.now()

    if (this.state.phase === 'unlock' || this.state.phase === 'recalibrate') return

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

    const code = findCode(this.state.typed)
    if (code === 'recalibrate') {
      this.startRecalibration()
      return
    }
    if (code === 'masterControl') {
      if (this.state.settings.masterControl) this.disableMasterControl()
      else this.startUnlock()
      return
    }

    this.startTransform()
  },

  // Desfile por todos os aliens, com um pulso verde em cada um.
  startUnlock() {
    this.stopAnimation()
    this.state.phase = 'unlock'
    this.state.typed = []
    this.state.unlockStep = 0
    this.state.endAt = Date.now() + this.state.model.forms.length * this.state.settings.paradeMs
    keepScreenOn(this.state.model.forms.length * this.state.settings.paradeMs + this.state.settings.selectMs)
    this.render()
    this.playFlash(GREEN, 180)
    click()
    this.startTimer()
    logger.log('código aceito; liberando controle mestre')
  },

  updateUnlock(left) {
    if (left <= 0) {
      this.finishUnlock()
      return
    }
    const step = this.state.model.forms.length - Math.ceil(left / this.state.settings.paradeMs)
    if (step === this.state.unlockStep) return
    this.state.unlockStep = step
    this.playForm((this.state.selectedIndex + step) % this.state.model.forms.length)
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

  // O interior fica azul, pulsando, e depois o mostrador toma a forma do outro modelo.
  startRecalibration() {
    const total = BLUE_MS + RESHAPE_MS + SETTLE_MS
    this.stopAnimation()
    this.state.phase = 'recalibrate'
    this.state.typed = []
    this.state.recalibrationStep = 0
    this.state.endAt = Date.now() + total
    keepScreenOn(total + this.state.settings.selectMs)
    this.render()
    this.playFlash(BLUE)
    transform()
    this.startTimer()
    logger.log('código aceito; recalibrando')
  },

  recalibrationImage() {
    const elapsed = BLUE_MS + RESHAPE_MS + SETTLE_MS - (this.state.endAt - Date.now())
    const t = Math.min(1, Math.max(0, (elapsed - BLUE_MS) / RESHAPE_MS))
    const last = RECALIBRATION_IMAGES.length - 1
    const frame = Math.round(t * t * (3 - 2 * t) * last)
    return RECALIBRATION_IMAGES[this.state.settings.model === 'prototype' ? frame : last - frame]
  },

  updateRecalibration(left) {
    if (left <= 0) {
      this.finishRecalibration()
      return
    }
    this.render()

    // Um pulso a cada BLUE_PULSE_MS enquanto está parado em azul; o último passo é a mudança de forma.
    const elapsed = BLUE_MS + RESHAPE_MS + SETTLE_MS - left
    const reshaping = elapsed >= BLUE_MS
    const step = Math.floor(Math.min(elapsed, BLUE_MS) / BLUE_PULSE_MS) + (reshaping ? 1 : 0)
    if (step === this.state.recalibrationStep) return
    this.state.recalibrationStep = step
    if (reshaping) {
      transform()
    } else {
      this.playFlash(BLUE, 130)
      tick()
    }
  },

  finishRecalibration() {
    this.stopTimer()
    this.state.settings.model = this.state.settings.model === 'prototype' ? 'recalibrated' : 'prototype'
    saveSettings(this.state.settings)
    this.state.model = MODELS[this.state.settings.model]
    this.state.background.setProperty(hmUI.prop.COLOR, this.state.model.background)
    this.state.phase = 'standby'
    this.state.endAt = 0
    this.state.lastTap = 0
    this.render()
    this.playFlash(GREEN)
    releaseScreen()
    this.persistSession()
    alarm()
    logger.log(`modelo atual: ${this.state.settings.model}`)
  },

  returnToSelection() {
    const now = Date.now()
    this.state.phase = 'select'
    this.state.endAt = now + this.state.settings.selectMs
    this.state.lastTap = now // um toque logo em seguida não transforma por acidente
    this.state.typed = []
    this.playForm(this.state.selectedIndex)
    releaseScreen()
    this.persistSession()
    this.startTimer()
  },

  openSelection() {
    const now = Date.now()
    if (this.state.settingsOpened) {
      // Ao voltar das configurações, o sistema pode manter esta página em vez de recriá-la.
      this.state.settingsOpened = false
      this.applySettings()
      this.listenGestures()
    }
    while (!this.isEnabled(this.state.selectedIndex)) {
      this.state.selectedIndex = (this.state.selectedIndex + 1) % this.state.model.forms.length
    }
    this.state.phase = 'select'
    this.state.endAt = now + this.state.settings.selectMs
    this.state.lastTap = now
    this.state.typed = []
    this.playOpening()
    click()
    this.startTimer()
    logger.log('escolha do alien aberta')
  },

  // Volta ao standby depois da transformação ou da recarga.
  showStandby() {
    if (this.state.model.morphBack) {
      this.playClosing()
      return
    }
    this.stopAnimation()
    this.render()
  },

  closeSelection() {
    this.stopTimer()
    this.state.phase = 'standby'
    this.state.endAt = 0
    this.playClosing()
    this.persistSession()
    logger.log('escolha encerrada; standby')
  },

  startTransform() {
    let activeIndex = this.state.selectedIndex
    let glitch = false

    // Modo Protótipo: chance (25% por padrão) de o Omnitrix escolher outro alien.
    const alternatives = this.state.model.forms.map((_, index) => index).filter(
      (index) => index !== activeIndex && this.isEnabled(index)
    )
    const canGlitch = this.state.model.glitches && !this.state.settings.masterControl
    const chance = canGlitch ? this.state.settings.glitchPct / 100 : 0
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
    this.stopAnimation()
    this.render()
    this.playFlash(GREEN)
    this.holdScreen()
    this.persistSession()

    transform()
    this.startTimer()
    logger.log(`transformação iniciada: ${this.state.model.forms[activeIndex].name}${glitch ? ' (falha do protótipo)' : ''}`)
  },

  // Dorme até a próxima mudança, em vez de checar várias vezes por segundo.
  startTimer() {
    this.stopTimer()
    const wait = this.nextTick()
    if (wait === null) return
    this.state.timer = setTimeout(() => {
      this.state.timer = null
      this.updateTimer()
      if (!this.state.timer) this.startTimer()
    }, wait)
  },

  stopTimer() {
    if (this.state.timer) clearTimeout(this.state.timer)
    this.state.timer = null
  },

  // Tempo até a próxima checagem, ou null se a fase não depende do relógio.
  nextTick() {
    const { phase, endAt, revealUntil, whitePending, model, settings } = this.state
    const upTo = (ms) => Math.max(FAST_TICK_MS, Math.min(SLOW_TICK_MS, ms))
    const left = endAt - Date.now()

    if (phase === 'unlock' || phase === 'recalibrate') return FAST_TICK_MS
    if (phase === 'select' || phase === 'recharge') return upTo(left)
    if (phase !== 'active') return null
    if (whitePending) return upTo(revealUntil - Date.now())
    if (settings.masterControl) return null
    const warning = model.warns ? settings.warningMs : 0
    return left <= warning ? BLINK_MS / 2 : upTo(left - warning)
  },

  updateTimer() {
    const left = this.state.endAt - Date.now()

    if (this.state.phase === 'unlock') {
      this.updateUnlock(left)
      return
    }

    if (this.state.phase === 'recalibrate') {
      this.updateRecalibration(left)
      return
    }

    this.render()

    if (this.state.phase === 'active' && this.state.whitePending && Date.now() >= this.state.revealUntil) {
      this.state.whitePending = false
      this.playFlash(this.state.model.revealColor)
    }

    // No controle mestre, a transformação não tem hora para acabar.
    if (this.state.phase === 'active' && this.state.settings.masterControl) return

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
    this.stopTimer()
    this.state.phase = 'standby'
    this.state.endAt = 0
    this.state.lastTap = 0
    this.showStandby()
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
    this.stopTimer()
    this.state.phase = 'standby'
    this.state.endAt = 0
    this.state.lastTap = 0
    this.showStandby()
    this.playFlash(GREEN, 120)
    releaseScreen()
    this.persistSession()
    click()
    logger.log('transformação cancelada')
  },

  onDestroy() {
    this.stopHold()
    this.stopTimer()
    if (this.state.flashTimer) clearInterval(this.state.flashTimer)
    this.stopAnimation()
    releaseScreen()
    offGesture()
  }
})
