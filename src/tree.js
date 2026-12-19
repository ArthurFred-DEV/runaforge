// The only authored geometry is the polar layout of one sector.
// Each tuple contains parent index, radius, angle offset, cost, local attribute bonuses.
const sector = [
  [-1, 91,   0, 1,  5, 2, 0],
  [ 0,151, -27, 1,  4, 0, 3],
  [ 0,151,  27, 1,  6, 1, 0],
  [ 1,222, -43, 2,  9, 0, 7],
  [ 1,222, -15, 1,  6, 0, 0],
  [ 2,222,  15, 1,  4, 3, 2],
  [ 2,222,  43, 2, 10, 5, 0],
  [ 3,296, -49, 2, 10, 0,11],
  [ 4,296, -30, 2, 14, 0, 4],
  [ 4,296, -10, 3, 29, 0, 0],
  [ 5,296,  10, 3, 18, 8, 7],
  [ 5,296,  30, 2,  9, 8, 3],
  [ 6,296,  49, 2, 12, 9, 0],
];

export const schools = [
  {
    label: 'Arcano', stat: 'Poder arcano', color: '#bc97ff', symbol: 'star',
    names: ['Centelha','Luz velada','Feitiço','Véu da noite','Oráculo','Foco','Ruptura',
      'Lua de prata','Visão etérea','Supernova','Singularidade','Presciência','Eclipse'],
    icons: 'star moon gem eye spark sun bolt moon eye star spiral sun gem',
  },
  {
    label: 'Fúria', stat: 'Ataque', color: '#ff956a', symbol: 'sword',
    names: ['Faísca','Brasa','Ímpeto','Clarão','Chama','Aço vivo','Duelo',
      'Chuva de fogo','Fornalha','Cataclismo','Fênix','Guardião solar','Espada do alvorecer'],
    icons: 'sword flame bolt sun sword axe target bolt flame sun wing axe sword',
  },
  {
    label: 'Égide', stat: 'Defesa', color: '#56decc', symbol: 'shield',
    names: ['Orvalho','Trégua','Bastião','Casca de ferro','Raiz','Névoa','Reflexo',
      'Retaliação','Pedra antiga','Fortaleza','Árvore da vida','Regeneração','Espelho glacial'],
    icons: 'shield leaf tower shield leaf drop gem axe tower shield leaf drop gem',
  },
];

export const tree = [{ id: 0, parent: null, cost: 0, bonus: [0,0,0], x: 0, y: 0, name: 'Origem' }];
schools.forEach(({ names, icons }, school) => {
  const offset = tree.length;
  sector.forEach(([parent, radius, delta, cost, ...local], n) => {
    const radians = (school * 120 + delta - 90) * Math.PI / 180;
    const bonus = local.map((_, i) => local[(i - school + 3) % 3]);
    tree.push({
      id: tree.length, parent: parent === -1 ? 0 : offset + parent,
      name: names[n], icon: icons.split(' ')[n], school, cost, bonus,
      x: radius * Math.cos(radians), y: radius * Math.sin(radians),
    });
  });
});
export const maxCost = tree.reduce((total, node) => total + node.cost, 0);
export const goals = {
  balanced: [1, 1, 1], magic: [5, 1, 1], attack: [1, 5, 1], defense: [1, 1, 5],
};
