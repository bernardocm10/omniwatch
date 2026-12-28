// Cada modelo de Omnitrix traz suas artes, seus aliens e suas regras.
// Os PNGs são mostradores completos de 390 × 450; "background" é a cor de fundo deles.
const morph = (folder) => [1, 2, 3, 4, 5, 6, 7].map((n) => `${folder}/morph_${n}.png`)
const forms = (folder, list) => list.map(([name, file]) => ({ name, image: `${folder}/${file}.png` }))

export const MODELS = {
  prototype: {
    background: 0x676465,
    settingsColor: 0x676465,
    logo: { image: 'settings/logo.png', w: 42, h: 58 },
    standby: 'forms/standby.png', // ampulheta
    morph: morph('forms'), // da ampulheta até o losango
    active: 'forms/active.png', // losango branco
    recharge: 'forms/recharge.png', // losango vermelho
    revealColor: 0xffffff,
    morphBack: true, // termina em losango, que se fecha até a ampulheta
    glitches: true, // pode sair um alien diferente do escolhido
    warns: true, // pisca em vermelho antes de acabar
    forms: forms('forms', [
      ['Heatblast', 'heatblast'],
      ['Wildmutt', 'wildmutt'],
      ['Diamondhead', 'diamondhead'],
      ['XLR8', 'xlr8'],
      ['Grey Matter', 'greymatter'],
      ['Four Arms', 'fourarms'],
      ['Stinkfly', 'stinkfly'],
      ['Ripjaws', 'ripjaws'],
      ['Upgrade', 'upgrade'],
      ['Ghostfreak', 'ghostfreak']
    ])
  },

  // Força Alienígena: sempre sai o alien escolhido e o tempo acaba sem aviso.
  recalibrated: {
    background: 0x000000,
    settingsColor: 0x145a26,
    logo: { image: 'settings/logo_recalibrated.png', w: 58, h: 58 },
    standby: 'recalibrated/standby.png', // ampulheta verde entre triângulos pretos
    morph: morph('recalibrated'), // os triângulos recuam enquanto o disco de luz acende
    core: 'recalibrated/core.png', // disco de luz sem alien
    coreFlash: 'recalibrated/core_flash.png', // o mesmo, mais forte, na troca de alien
    active: 'recalibrated/active.png', // aro aceso, como o símbolo no peito dos aliens
    recharge: 'recalibrated/recharge.png', // ampulheta vermelha
    revealColor: 0x3af05c,
    morphBack: false, // já termina em ampulheta
    glitches: false,
    warns: false,
    forms: forms('recalibrated', [
      ['Swampfire', 'swampfire'],
      ['Echo Echo', 'echoecho'],
      ['Humungousaur', 'humungousaur'],
      ['Jetray', 'jetray'],
      ['Big Chill', 'bigchill'],
      ['Chromastone', 'chromastone'],
      ['Brainstorm', 'brainstorm'],
      ['Spidermonkey', 'spidermonkey'],
      ['Goop', 'goop'],
      ['Alien X', 'alienx']
    ]).map((form) => ({
      ...form,
      rise: [1, 2].map((n) => form.image.replace('.png', `_rise_${n}.png`)) // subindo do disco
    }))
  }
}

// Recalibração: do Protótipo em azul (primeiro quadro) ao Recalibrado em azul (último).
// Na volta para o Protótipo, os quadros tocam de trás para frente.
export const RECALIBRATION_IMAGES = Array.from({ length: 16 }, (_, n) => `recalibrated/transition_${n}.png`)
