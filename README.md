# OmniWatch — Amazfit Bip 6

O Omnitrix no seu pulso: um app Zepp OS interativo para o Amazfit Bip 6, com dois modelos, o **Protótipo** (série clássica) e o **Recalibrado** (Força Alienígena).

> **Projeto de fã, sem fins comerciais.** Não tem ligação com os detentores dos direitos de Ben 10, nem é patrocinado ou aprovado por eles. Ben 10, Omnitrix, os personagens e as artes pertencem aos respectivos titulares. A origem das imagens está em [ASSET_SOURCES.md](ASSET_SOURCES.md).

| | Standby | Escolha | Transformado | Recarga |
|---|---|---|---|---|
| **Protótipo** | <img src="assets/bip6.s/forms/standby.png" width="130" alt="Ampulheta verde sobre fundo cinza"> | <img src="assets/bip6.s/forms/heatblast.png" width="130" alt="Losango verde com a silhueta do Heatblast"> | <img src="assets/bip6.s/forms/active.png" width="130" alt="Losango branco"> | <img src="assets/bip6.s/forms/recharge.png" width="130" alt="Losango vermelho"> |
| **Recalibrado** | <img src="assets/bip6.s/recalibrated/standby.png" width="130" alt="Mostrador redondo com a ampulheta verde"> | <img src="assets/bip6.s/recalibrated/swampfire.png" width="130" alt="Holograma do Swampfire sobre um disco de luz"> | <img src="assets/bip6.s/recalibrated/active.png" width="130" alt="Ampulheta verde com o aro aceso"> | <img src="assets/bip6.s/recalibrated/recharge.png" width="130" alt="Ampulheta vermelha"> |

É um app, não um mostrador do sistema: ele abre pela lista de aplicativos do relógio.

## Como usar

1. **Abrir a escolha:** toque na ampulheta. Depois de 15 segundos sem interação, ela volta ao standby.
2. **Escolher o alien:** deslize para a esquerda ou para a direita.
3. **Transformar:** toque no mostrador. O alien aparece por cerca de 1 segundo e a transformação dura 2 minutos.
4. **Cancelar:** toque duas vezes durante a transformação.
5. **Recarregar:** quando o tempo acaba, o mostrador fica vermelho por 30 segundos e depois volta ao standby.

Fora das configurações, não há botões, nomes nem números: o estado é indicado só por imagem, cor, clarão e vibração. Os tempos citados neste arquivo são os padrões e podem ser mudados nas [configurações](#configurações).

## Modelos

O app começa no Protótipo. Os controles são os mesmos nos dois; o que muda é isto:

| | Protótipo | Recalibrado |
|---|---|---|
| Aliens | Heatblast, Wildmutt, Diamondhead, XLR8, Grey Matter, Four Arms, Stinkfly, Ripjaws, Upgrade e Ghostfreak | Swampfire, Echo Echo, Humungousaur, Jetray, Big Chill, Chromastone, Brainstorm, Spidermonkey, Goop e Alien X |
| Escolha | silhueta preta no losango | holograma que sobe de um disco de luz |
| Falha na seleção | 25% de chance de sair outro alien | nunca |
| Aviso antes do fim | pisca em vermelho nos últimos 10 segundos | nenhum, como na série |

## Códigos secretos

Os códigos são digitados na escolha do alien. Deslize na ordem indicada e termine com um toque. Se errar, é só recomeçar a sequência; tocar antes de completá-la transforma normalmente.

| Código | Efeito |
|---|---|
| **↑ ↑ ↓ ↓ → ← → ←** e toque | liga ou desliga o controle mestre |
| **← ← → → ↑ ↓ ↑ ↓** e toque | troca entre o Protótipo e o Recalibrado |

### Controle mestre

Ao ligar, o Omnitrix passa por todos os aliens (0,75 segundo cada), pulsando em verde. Ao desligar, dá um clarão vermelho.

- A transformação não tem limite de tempo, falha nem recarga.
- Dois toques encerram a transformação e voltam direto à escolha.
- A tela fica acesa por até 2 minutos e depois apaga normalmente; a transformação continua ao reabrir o app.
- O modo vale para os dois modelos e continua ligado mesmo fechando o app.

### Recalibração

O interior fica azul por 2 segundos, o mostrador muda de forma e acende em verde. O caminho de volta é o mesmo, ao contrário. O modelo escolhido continua valendo ao reabrir o app; se o app for fechado no meio da animação, nada muda.

## Configurações

Segure o dedo por 5 segundos na ampulheta. Cada toque em uma faixa passa para a próxima opção e já salva; os losangos pequenos mostram qual está valendo. Deslize para a direita para voltar.

- **Transformação:** duração, chance de falha, recarga, aviso vermelho e tempo em que o alien aparece. Falha e aviso só existem no Protótipo.
- **Escolha:** tempo para escolher e velocidade do desfile do controle mestre.
- **Tela e vibração:** tempo máximo de tela acesa, intensidade dos clarões e vibração.
- **Controle mestre:** só aparece quando o modo está ligado.
- **Aliens na escolha:** verde participa, apagado não. Pelo menos um precisa ficar ligado.
- **Restaurar padrões:** pede um segundo toque. Não muda o modelo nem desliga o controle mestre.

## Rodar

```bash
npm install    # tipos do Zepp OS para o editor
zeus dev       # abre no simulador (o Zepp OS Simulator precisa estar aberto)
zeus preview   # gera o QR code para instalar no relógio pelo app Zepp
zeus build     # gera o pacote em dist/
```

O `zeus build` leva cerca de um minuto e meio: converter imagens de 256 cores é demorado, mas cada mostrador ocupa metade do espaço no relógio (181 KB em vez de 360 KB).

## Estrutura

| Caminho | O que tem |
|---|---|
| `config/models.js` | artes, aliens e regras de cada modelo |
| `config/settings.js` | ajustes da tela de configurações, com opções e padrões |
| `page/home/` | o Omnitrix: fases, toques, animações e timers |
| `page/settings/` | a tela de configurações |
| `utils/secret.js` | os códigos secretos |
| `utils/storage.js` | leitura e gravação; `session.js` e `settings.js` usam este |
| `assets/bip6.s/forms/` | mostradores do Protótipo |
| `assets/bip6.s/recalibrated/` | mostradores do Recalibrado e quadros da recalibração |
| `assets/bip6.s/settings/` | imagens da tela de configurações |

## Refazer as imagens

Todas as imagens já estão no projeto; os scripts só são necessários para refazê-las. As fontes estão em [ASSET_SOURCES.md](ASSET_SOURCES.md).

```bash
python3 -m pip install Pillow numpy
python3 tools/download_assets.py            # mostradores do Protótipo
python3 tools/make_settings_assets.py       # tela de configurações, a partir dos mostradores do Protótipo
python3 tools/make_recalibrated_assets.py   # tudo do Recalibrado
```
