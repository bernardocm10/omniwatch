// Visual do app: quais imagens cada tela usa e onde fica cada elemento.
//
// Todas as imagens ficam em assets/bip6.s/ e os caminhos aqui são relativos a essa pasta.
// A tela do Bip 6 tem 390x450. Coordenadas: x/y = canto superior esquerdo, w/h = tamanho.
//
// Para trocar o visual: exporte suas imagens com os mesmos nomes e tamanhos dos
// placeholders em assets/bip6.s/skin/ (eles mostram as áreas de cada elemento).
// Se mudar o layout das suas artes, ajuste as posições aqui.

export const SKIN = {
  home: {
    // fundo da tela inicial (o "dispositivo")
    background: 'skin/home_bg.png',
    // fundo usado enquanto está recarregando
    rechargeBackground: 'skin/home_recharge_bg.png',
    // área de toque que ativa o dispositivo (arrastar para cima abre os Ajustes)
    touch: { x: 75, y: 105, w: 240, h: 240 },
    status: { x: 0, y: 380, w: 390, h: 36, size: 24, color: 0xaaaaaa }
  },

  selector: {
    background: 'skin/selector_bg.png',
    // onde a imagem da forma aparece (tamanho das imagens em forms/)
    form: { x: 95, y: 100, w: 200, h: 200 },
    name: { x: 20, y: 340, w: 350, h: 40, size: 30, color: 0xffffff },
    counter: { x: 0, y: 380, w: 390, h: 28, size: 20, color: 0x888888 },
    hint: { x: 0, y: 412, w: 390, h: 28, size: 20, color: 0x666666 },
    // anel que enche ao segurar (modo Completo)
    holdRing: { cx: 195, cy: 200, r: 128, width: 6, color: 0xffffff }
  },

  active: {
    background: 'skin/active_bg.png',
    form: { x: 95, y: 90, w: 200, h: 200 },
    // anel de contagem regressiva (desenhado por cima do fundo)
    ring: { show: true, cx: 195, cy: 190, r: 132, width: 12 },
    name: { x: 20, y: 334, w: 350, h: 38, size: 28, color: 0xffffff },
    countdown: { x: 0, y: 380, w: 390, h: 36, size: 30 }
  },

  // animação de transformação: quadros skin/transform/frame_00.png ... (390x450)
  transform: {
    frames: 8,
    path: 'skin/transform/frame_',
    fps: 20
  }
}

export function frameSrc(i) {
  return `${SKIN.transform.path}${i < 10 ? '0' : ''}${i}.png`
}
