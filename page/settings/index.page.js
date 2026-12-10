import * as hmUI from '@zos/ui'
import { getSettings, getTheme, cycleOption, optionText, OPTION_KEYS } from '../../utils/settings'
import { click } from '../../utils/feedback'
import { getLogger, safeBuild } from '../../utils/log'

const logger = getLogger('settings')

const W = 390
const ROW_H = 50
const GAP = 8
const TOP = 62

Page({
  state: { buttons: {} },

  build() {
    safeBuild(logger, () => this._build())
  },

  _build() {
    const settings = getSettings()
    this.state.settings = settings

    this.state.title = hmUI.createWidget(hmUI.widget.TEXT, {
      x: 0,
      y: 14,
      w: W,
      h: 40,
      text: 'Ajustes',
      text_size: 30,
      color: getTheme(settings).main,
      align_h: hmUI.align.CENTER_H,
      align_v: hmUI.align.CENTER_V
    })

    OPTION_KEYS.forEach((key, i) => {
      this.state.buttons[key] = hmUI.createWidget(hmUI.widget.BUTTON, {
        x: 30,
        y: TOP + i * (ROW_H + GAP),
        w: W - 60,
        h: ROW_H,
        radius: 14,
        text: optionText(settings, key),
        text_size: 24,
        color: 0xffffff,
        normal_color: 0x1c1c1c,
        press_color: 0x3a3a3a,
        click_func: () => this.onTap(key)
      })
    })
  },

  onTap(key) {
    cycleOption(this.state.settings, key)
    click()
    this.state.buttons[key].setProperty(hmUI.prop.TEXT, optionText(this.state.settings, key))
    if (key === 'theme') {
      this.state.title.setProperty(hmUI.prop.MORE, { color: getTheme(this.state.settings).main })
    }
  }
})
