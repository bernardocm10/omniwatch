# Artes do OmniWatch

## Protótipo

Fonte das silhuetas: https://ben-10-watch.vercel.app/

O script `tools/download_assets.py` baixa as dez artes públicas do diretório `/trans/` e converte cada uma em um mostrador completo para o Amazfit Bip 6 (390 × 450 px).

| Alien | Arquivo local | Origem |
|---|---|---|
| Heatblast | `heatblast.png` | `trans/Heatblast.png` |
| Wildmutt | `wildmutt.png` | `trans/Wildmutt.png` |
| Diamondhead | `diamondhead.png` | `trans/Diamondhead.png` |
| XLR8 | `xlr8.png` | `trans/XLR8.png` |
| Grey Matter | `greymatter.png` | `trans/Greymatter.png` |
| Four Arms | `fourarms.png` | `trans/Fourarms.png` |
| Stinkfly | `stinkfly.png` | `trans/Stingfly.png` |
| Ripjaws | `ripjaws.png` | `trans/Ripjaws.png` |
| Upgrade | `upgrade.png` | `trans/Upgrade.png` |
| Ghostfreak | `ghostfreak.png` | `trans/Ghostfreak.png` |

### O que cada imagem final contém

- Fundo cinza liso, sem disco nem aro em volta do losango.
- Losango verde com bevel escuro, encostando no topo e na base da tela, usando os mesmos vértices e proporções em todas as formas.
- Silhueta preta extraída da arte de cada alien e preservada sem deformação.
- Nenhum fundo xadrez, moldura circular original da imagem-fonte ou placeholder numérico.

O projeto já inclui todas as imagens. O script também desenha as que não têm alien: `standby.png` (ampulheta), `morph_1.png` a `morph_7.png` (transição), `active.png` (losango branco) e `recharge.png` (losango vermelho).

```bash
python3 -m pip install Pillow numpy
python3 tools/download_assets.py
```

Por padrão, os arquivos são sobrescritos. Use `--skip-existing` para preservar os que já existem. Para testar uma arte local:

```bash
python3 tools/download_assets.py --input imagem.png --output preview_omnitrix_standby.png
```

## Recalibrado

Fonte das artes dos aliens: https://github.com/MrPowerUp82/omnitrix-tizen-wearable (pasta `imgs/`, commit `0312f63`), um Omnitrix Recalibrado para Tizen.

O script `tools/make_recalibrated_assets.py` baixa `swampfire`, `echoecho`, `humungousaur`, `jetray`, `bigchill`, `chromastone`, `brainstorm`, `spidermonkey`, `goop` e `alienx` e pinta cada arte como um holograma verde projetado por um disco de luz, inteiro e em dois quadros de subida. O disco, o feixe, o mostrador, a transição, a recarga e o símbolo aceso são desenhados pelo próprio script.

As regras do modelo (holograma, cores de cada modo, fim sem aviso) seguem a página [Omnitrix (Original)](https://ben10.fandom.com/wiki/Omnitrix_(Original)) da Ben 10 Wiki.

Licença do repositório de origem:

```text
MIT License

Copyright (c) 2025 MrPowerUp - www.github.com/MrPowerUp82

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.
```

## Tela de configurações

As imagens em `assets/bip6.s/settings/` são derivadas das artes acima: as do Protótipo por `tools/make_settings_assets.py` e as do Recalibrado por `tools/make_recalibrated_assets.py`.

## Direitos

As artes e personagens pertencem aos respectivos titulares. Confirme as permissões aplicáveis antes de redistribuir/publicar o aplicativo ou as imagens.
