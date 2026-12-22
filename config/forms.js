// Cada PNG é o mostrador completo do Omnitrix (fundo cinza + losango + alien).
// Aparecem na escolha do alien; o app começa no standby (ampulheta).
// Ampulheta verde do Omnitrix em standby, sem alien.
export const STANDBY_IMAGE = 'forms/standby.png'

// Quadros da ampulheta (início) se abrindo até virar losango (fim).
export const MORPH_IMAGES = [1, 2, 3, 4, 5, 6, 7].map((n) => `forms/morph_${n}.png`)

// Losango branco e vazio mostrado enquanto a transformação está ativa.
export const ACTIVE_IMAGE = 'forms/active.png'

// Losango vermelho mostrado enquanto o Omnitrix recarrega.
export const RECHARGE_IMAGE = 'forms/recharge.png'

export const FORMS = [
  { name: 'Heatblast', image: 'forms/heatblast.png' },
  { name: 'Wildmutt', image: 'forms/wildmutt.png' },
  { name: 'Diamondhead', image: 'forms/diamondhead.png' },
  { name: 'XLR8', image: 'forms/xlr8.png' },
  { name: 'Grey Matter', image: 'forms/greymatter.png' },
  { name: 'Four Arms', image: 'forms/fourarms.png' },
  { name: 'Stinkfly', image: 'forms/stinkfly.png' },
  { name: 'Ripjaws', image: 'forms/ripjaws.png' },
  { name: 'Upgrade', image: 'forms/upgrade.png' },
  { name: 'Ghostfreak', image: 'forms/ghostfreak.png' }
]
