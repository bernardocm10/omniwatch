import * as hmUI from '@zos/ui'
import { MODELS } from '../../config/models'
import { OPTIONS } from '../../config/settings'
import { defaultSettings, loadSettings, saveSettings } from '../../utils/settings'
import { tick, setVibration } from '../../utils/feedback'
import { getLogger, safeBuild } from '../../utils/log'

const logger = getLogger('settings')

// Mesma linguagem do mostrador: preto nas faixas, verde no que está ativo e a cor do modelo ao fundo.
const BLACK = 0x000000
const WHITE = 0xffffff
const GREEN = 0x4aee27
const RED = 0xff6a5c

const SCREEN_W = 390
const ROW = { x: 12, w: 366, h: 88, gap: 6 } // w e h iguais aos de row_touch.png
const PAD = 16
const PIP = { w: 16, h: 22, step: 19 }

// Os aliens se encaixam em fileiras alternadas de 3 e 2: losangos no Protótipo, círculos no Recalibrado.
const TILE = { w: 118, h: 163 }
const CELL = { w: 124, h: 86 } // igual a tile_touch.png; as áreas de toque não se sobrepõem
const LATTICE_ROWS = [3, 2, 3, 2]

const IMAGES = 'settings/'
const ON_OFF = [[true, 'Ligado'], [false, 'Desligado']]

Page({
  state: {
    settings: null,
    model: null,
    refreshers: [],
    resetArmed: false
  },

  build() {
    safeBuild(logger, () => this._build())
  },

  // A lista é mais alta que a tela; a própria página rola na vertical.
  _build() {
    hmUI.setStatusBarVisible(false)
    this.state.settings = loadSettings()
    const model = MODELS[this.state.settings.model]
    this.state.model = model
    this.state.refreshers = []
    this.state.resetArmed = false
    setVibration(this.state.settings.vibration)

    // O fundo precisa cobrir a página inteira, cuja altura só se sabe no fim.
    const background = hmUI.createWidget(hmUI.widget.FILL_RECT, {
      x: 0, y: 0, w: SCREEN_W, h: 450, color: model.settingsColor
    })

    const { image, w, h } = model.logo
    this.addImage((SCREEN_W - w) / 2, 22, w, h, image)
    this.addText(0, 86, SCREEN_W, 44, 'Configurações', 34, WHITE, hmUI.align.CENTER_H)
    let y = 130

    OPTIONS.filter(({ onlyIf }) => !onlyIf || model[onlyIf]).forEach((option) => {
      if (option.section) y = this.addSection(y, option.section)
      y = this.addChoice(y, option)
    })

    // O código continua secreto: a opção só aparece para quem já liberou o modo.
    if (this.state.settings.masterControl) {
      y = this.addSection(y, 'Controle mestre')
      y = this.addChoice(y, { key: 'masterControl', label: 'Transformação sem limite', choices: ON_OFF })
    }

    y = this.addSection(y, 'Aliens na escolha')
    y = this.addLattice(y + 4)
    y = this.addReset(y + 28)

    // A folga evita que o último botão caia nos cantos arredondados da tela.
    background.setProperty(hmUI.prop.MORE, { x: 0, y: 0, w: SCREEN_W, h: y + 40, color: model.settingsColor })
  },

  addText(x, y, w, h, text, size, color, align = hmUI.align.LEFT) {
    return hmUI.createWidget(hmUI.widget.TEXT, {
      x, y, w, h, text, text_size: size, color, align_h: align, align_v: hmUI.align.CENTER_V
    })
  },

  addImage(x, y, w, h, src) {
    return hmUI.createWidget(hmUI.widget.IMG, { x, y, w, h, src })
  },

  addSection(y, title) {
    this.addText(ROW.x + PAD, y + 18, ROW.w - PAD, 36, title, 26, WHITE)
    return y + 60
  },

  addSlab(y) {
    hmUI.createWidget(hmUI.widget.FILL_RECT, {
      x: ROW.x, y, w: ROW.w, h: ROW.h, radius: 12, color: BLACK
    })
  },

  // Criada depois do conteúdo, a camada transparente recebe o toque da área toda.
  addTouch(x, y, w, h, normal, press, onPress) {
    hmUI.createWidget(hmUI.widget.BUTTON, {
      x, y, w, h,
      text: '',
      normal_src: `${IMAGES}${normal}.png`,
      press_src: `${IMAGES}${press}.png`,
      click_func: () => this.press(onPress)
    })
  },

  press(action) {
    if (action !== this.reset) this.state.resetArmed = false
    action.call(this)
    saveSettings(this.state.settings)
    setVibration(this.state.settings.vibration)
    this.state.refreshers.forEach((refresh) => refresh())
    tick()
  },

  // Os losangos à direita mostram quantas opções há e qual está valendo.
  addChoice(y, option) {
    const { choices, label } = option
    const pipsX = ROW.x + ROW.w - PAD - choices.length * PIP.step + (PIP.step - PIP.w)
    const textX = ROW.x + PAD
    const current = () => choices.findIndex(([value]) => value === this.state.settings[option.key])
    let shown = current()

    this.addSlab(y)
    this.addText(textX, y + 10, ROW.w - 2 * PAD, 30, label, 22, WHITE)
    const value = this.addText(textX, y + 40, pipsX - textX - 4, 38, choices[shown][1], 26, GREEN)
    const pips = choices.map((_, index) =>
      this.addImage(pipsX + index * PIP.step, y + 49, PIP.w, PIP.h, `${IMAGES}pip_${index === shown ? 'on' : 'off'}.png`)
    )
    this.addTouch(ROW.x, y, ROW.w, ROW.h, 'row_touch', 'row_press', () => this.nextChoice(option))

    this.state.refreshers.push(() => {
      const index = current()
      if (index === shown) return
      pips[shown].setProperty(hmUI.prop.SRC, `${IMAGES}pip_off.png`)
      pips[index].setProperty(hmUI.prop.SRC, `${IMAGES}pip_on.png`)
      value.setProperty(hmUI.prop.TEXT, choices[index][1])
      shown = index
    })
    return y + ROW.h + ROW.gap
  },

  addLattice(y) {
    const cells = []
    LATTICE_ROWS.forEach((count, row) => {
      const left = (SCREEN_W - count * CELL.w) / 2
      for (let column = 0; column < count; column++) {
        cells.push({ x: left + column * CELL.w, y: y + Math.round((TILE.h - CELL.h) / 2) + row * CELL.h })
      }
    })
    // As imagens vizinhas se cruzam; por isso as camadas de toque vêm depois de todos eles.
    this.state.model.forms.forEach((form, index) => this.addTile(form, cells[index]))
    this.state.model.forms.forEach(({ name }, index) => {
      const { x, y: top } = cells[index]
      this.addTouch(x, top, CELL.w, CELL.h, 'tile_touch', 'tile_touch', () => this.toggleForm(name))
    })
    return y + TILE.h + (LATTICE_ROWS.length - 1) * CELL.h
  },

  // x e y são os da célula de toque; a imagem fica centralizada nela e passa da altura.
  addTile({ name, image }, { x, y }) {
    const file = image.split('/').pop().replace('.png', '')
    const src = (on) => `${IMAGES}${file}_${on ? 'on' : 'off'}.png`
    const isOn = () => !this.state.settings.disabledForms.includes(name)
    let shown = isOn()
    const tile = this.addImage(
      x + (CELL.w - TILE.w) / 2,
      Math.round(y - (TILE.h - CELL.h) / 2),
      TILE.w,
      TILE.h,
      src(shown)
    )
    this.state.refreshers.push(() => {
      if (isOn() === shown) return
      shown = !shown
      tile.setProperty(hmUI.prop.SRC, src(shown))
    })
  },

  addReset(y) {
    const text = () => (this.state.resetArmed ? 'Toque de novo para restaurar' : 'Restaurar padrões')
    this.addSlab(y)
    const label = this.addText(ROW.x, y, ROW.w, ROW.h, text(), 24, RED, hmUI.align.CENTER_H)
    this.addTouch(ROW.x, y, ROW.w, ROW.h, 'row_touch', 'row_press', this.reset)
    this.state.refreshers.push(() => label.setProperty(hmUI.prop.TEXT, text()))
    return y + ROW.h
  },

  nextChoice({ key, choices }) {
    const index = choices.findIndex(([value]) => value === this.state.settings[key])
    this.state.settings[key] = choices[(index + 1) % choices.length][0]
  },

  toggleForm(name) {
    const disabled = this.state.settings.disabledForms // guarda os aliens dos dois modelos
    const enabledCount = this.state.model.forms.filter((form) => !disabled.includes(form.name)).length
    if (disabled.includes(name)) {
      this.state.settings.disabledForms = disabled.filter((item) => item !== name)
    } else if (enabledCount > 1) {
      // Pelo menos um alien precisa continuar na escolha.
      this.state.settings.disabledForms = disabled.concat(name)
    }
  },

  // Pede um segundo toque; o modelo e o controle mestre já liberado não mudam.
  reset() {
    if (!this.state.resetArmed) {
      this.state.resetArmed = true
      return
    }
    this.state.resetArmed = false
    const { model, masterControl } = this.state.settings
    this.state.settings = { ...defaultSettings(), model, masterControl }
    logger.log('padrões restaurados')
  }
})
