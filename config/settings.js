// Ajustes editáveis na tela de configurações. Cada toque passa para a próxima opção de "choices".
// "onlyIf" cita a característica do modelo (config/models.js) sem a qual o ajuste não tem efeito.
export const OPTIONS = [
  {
    section: 'Transformação', // começa um grupo na tela
    key: 'activeMs',
    label: 'Tempo de transformação',
    initial: 120000,
    choices: [[30000, '30 s'], [60000, '1 min'], [120000, '2 min'], [300000, '5 min'], [600000, '10 min']]
  },
  {
    key: 'glitchPct',
    onlyIf: 'glitches',
    label: 'Chance de falha',
    initial: 25,
    choices: [[0, 'Sem falha'], [10, '10%'], [25, '25%'], [50, '50%'], [100, 'Sempre']]
  },
  {
    key: 'rechargeMs',
    label: 'Tempo de recarga',
    initial: 30000,
    choices: [[0, 'Sem recarga'], [10000, '10 s'], [30000, '30 s'], [60000, '1 min'], [120000, '2 min']]
  },
  {
    key: 'warningMs',
    onlyIf: 'warns',
    label: 'Aviso vermelho no fim',
    initial: 10000,
    choices: [[0, 'Desligado'], [5000, '5 s'], [10000, '10 s'], [20000, '20 s']]
  },
  {
    key: 'revealMs',
    label: 'Silhueta após transformar',
    initial: 1600,
    choices: [[1000, '1 s'], [1600, '1,6 s'], [3000, '3 s'], [5000, '5 s']]
  },
  {
    section: 'Escolha',
    key: 'selectMs',
    label: 'Tempo para escolher',
    initial: 15000,
    choices: [[10000, '10 s'], [15000, '15 s'], [30000, '30 s'], [60000, '1 min']]
  },
  {
    key: 'paradeMs',
    label: 'Desfile: tempo por alien',
    initial: 750,
    choices: [[500, '0,5 s'], [750, '0,75 s'], [1000, '1 s'], [1500, '1,5 s']]
  },
  {
    section: 'Tela e vibração',
    key: 'screenMs',
    label: 'Tela acesa, no máximo',
    initial: 120000,
    choices: [[0, 'Padrão do relógio'], [30000, '30 s'], [60000, '1 min'], [120000, '2 min'], [300000, '5 min'], [600000, '10 min']]
  },
  {
    key: 'flashPct',
    label: 'Clarões',
    initial: 100,
    choices: [[0, 'Desligados'], [40, 'Suaves'], [100, 'Fortes']]
  },
  {
    key: 'vibration',
    label: 'Vibração',
    initial: true,
    choices: [[true, 'Ligada'], [false, 'Desligada']]
  }
]
