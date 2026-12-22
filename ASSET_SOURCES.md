# Artes do OmniWatch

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

## O que cada imagem final contém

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

As artes e personagens pertencem aos respectivos titulares. Confirme as permissões aplicáveis antes de redistribuir/publicar o aplicativo ou as imagens.
