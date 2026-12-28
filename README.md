# OmniWatch — Amazfit Bip 6

Aplicativo Zepp OS interativo para o Amazfit Bip 6, limitado ao modo Protótipo.

> **Projeto de fã, sem fins comerciais.** Não tem ligação com os detentores dos direitos de Ben 10, nem é patrocinado ou aprovado por eles. Ben 10, Omnitrix, os personagens e as artes pertencem aos respectivos titulares. A origem das imagens está em [ASSET_SOURCES.md](ASSET_SOURCES.md).

## Mostrador Omnitrix em standby

Ao abrir o app, a primeira tela é o **Omnitrix em standby**: a ampulheta verde sobre fundo cinza liso, sem alien. Um toque abre a escolha, com o losango verde e a silhueta do alien.

A tela usa 390 × 450 px. A arte é uma composição completa; não é uma watchface do sistema do Bip 6. É o mostrador do próprio Omnitrix dentro do app.

## Controles

- Tocar na ampulheta abre a escolha do alien; após 15 segundos sem interação, ela volta ao standby.
- A ampulheta se abre até virar o losango; ao voltar ao standby, o losango se fecha.
- Na escolha, deslizar para esquerda/direita troca a silhueta mantendo o mesmo mostrador.
- Na escolha, tocar no mostrador inicia a transformação (2 minutos): clarão verde, silhueta do alien sorteado por cerca de 1 segundo, depois clarão branco, losango todo branco e tela acesa.
- O losango pisca em vermelho nos últimos 10 segundos.
- Dois toques durante a transformação cancelam e voltam ao standby.
- Ao terminar, o losango fica vermelho por 30 segundos (recarga); depois um clarão verde devolve o standby.
- O modo Protótipo mantém 25% de chance de falha na seleção.
- No controle mestre, as regras de tempo, recarga e falha não valem (veja abaixo).
- Fora das configurações, não há botões, nomes, números ou menus; o estado é indicado só por cor e clarão.

## Controle mestre

Na escolha do alien, deslize **↑ ↑ ↓ ↓ → ← → ←** e toque na tela. O Omnitrix passa por todos os aliens (0,75 segundo cada), pulsando em verde, e libera o modo.

- A transformação não tem limite de tempo, falha nem recarga.
- Dois toques encerram a transformação e voltam direto à escolha.
- A tela fica acesa por 2 minutos e depois apaga normalmente; a transformação continua ao reabrir o app.
- O modo continua ligado mesmo fechando o app. Repetir o código desliga, com um clarão vermelho.

## Configurações

Segure o dedo por 5 segundos na tela inicial (ampulheta). Cada toque em uma faixa passa para a próxima opção e já salva; os losangos pequenos mostram qual está valendo. Nos aliens, losango verde aparece na escolha e losango apagado não. Deslize para a direita para voltar.

- **Transformação:** duração, chance de falha, recarga, aviso vermelho no fim e tempo da silhueta.
- **Escolha:** tempo para escolher e quais aliens aparecem (pelo menos um).
- **Controle mestre:** velocidade do desfile. Depois de liberado pelo código, também dá para ligar e desligar o modo aqui.
- **Relógio:** tempo máximo de tela acesa, intensidade dos clarões e vibração.
- **Restaurar padrões:** pede um segundo toque e não apaga o controle mestre.

Os tempos citados no restante deste arquivo são os padrões. As opções ficam em `config/settings.js`. As imagens da tela são geradas por `python3 tools/make_settings_assets.py`.

## Artes dos aliens

O script baixa as dez silhuetas e compõe cada uma dentro do mesmo mostrador: fundo cinza liso e losango geométrico verde. As dez imagens finais são arquivos 390 × 450 independentes, prontos para uso local pelo app.

```bash
python3 -m pip install Pillow numpy
python3 tools/download_assets.py
```

O script sobrescreve as imagens por padrão. Para manter arquivos já existentes:

```bash
python3 tools/download_assets.py --skip-existing
```

Para testar uma arte local:

```bash
python3 tools/download_assets.py --input /caminho/alien.png --output preview_omnitrix_standby.png
```

Todas as imagens já estão no projeto; o script só é necessário para refazê-las.

## Rodar

```bash
zeus dev       # abre no simulador (o Zepp OS Simulator precisa estar aberto)
zeus preview   # gera o QR code para instalar no relógio pelo app Zepp
zeus build     # gera o pacote em dist/
```

### Prévia

`assets/bip6.s/forms/standby.png` é a primeira tela que o app deve mostrar ao abrir.
