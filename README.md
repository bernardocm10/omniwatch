# omniwatch

Simulador de dispositivo de transformação para o **Amazfit Bip 6** (Zepp OS 5, tela 390×450).

## Rodar

```bash
zeus dev       # abre no simulador (precisa do Zepp OS Simulator instalado)
zeus preview   # gera QR code para instalar no relógio (app Zepp > Perfil > Bip 6 > modo desenvolvedor)
zeus build     # gera o pacote .zab em dist/
```

## Trocar as formas e imagens

1. Coloque seus PNGs (200×200, fundo transparente) em `assets/bip6.s/forms/`.
2. Edite `config/forms.js`: nome, imagem e, se quiser, `timer` em segundos por forma.
3. Para regenerar os placeholders: `python3 tools/make_placeholders.py --force`.

## Trocar o visual (skin)

Todo o visual vem de imagens em `assets/bip6.s/skin/`, e as posições ficam em `config/skin.js`.

| Arquivo | Tamanho | Uso |
|---|---|---|
| `skin/home_bg.png` | 390×450 | tela inicial |
| `skin/home_recharge_bg.png` | 390×450 | tela inicial durante a recarga |
| `skin/selector_bg.png` | 390×450 | seletor de formas |
| `skin/active_bg.png` | 390×450 | tela transformado |
| `skin/transform/frame_00.png` … | 390×450 | animação de transformação (quantidade e fps em `config/skin.js`) |

Os placeholders são moldes: as linhas tracejadas mostram onde o app desenha a forma,
os textos e a área de toque, com posição e tamanho. Para regenerar: `python3 tools/make_skin_placeholders.py --force`.

Se sua arte já tiver as setas desenhadas, use `arrows.show: false`; se já tiver o anel, use `ring.show: false`.

## Como funciona

- **Início:** relógio e dispositivo. Toque no dispositivo para abrir o seletor.
- **Seletor:** deslize para os lados, toque nas setas ou use os botões para trocar de forma.
- **Modos (em Ajustes):**
  - *Protótipo*: toque para transformar; 25% de chance de sair outra forma.
  - *Recalibrado*: toque para transformar, sempre sai a forma escolhida.
  - *Completo*: segure para transformar; sem limite de tempo.
- **Transformado:** contagem regressiva com anel; amarelo nos 10s finais, vermelho e vibração nos 5s finais.
  Ao acabar o tempo, entra em recarga.
- **Ajustes:** modo, 12/24h, tema, vibração, timer padrão e tempo de recarga.
