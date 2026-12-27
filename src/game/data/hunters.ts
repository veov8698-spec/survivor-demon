import { PowerId } from '../types';

export type HunterId = 'kael' | 'lyra' | 'brutus' | 'nyx' | 'victor' | 'seraphine' | 'ryu' | 'morgana' | 'dorian' | 'raven';

export interface Hunter {
  id: HunterId;
  name: string;
  title: string;
  gender: 'M' | 'F';
  color: string;
  lore: string;
  weaponId: string;
  powerId: PowerId;
  skill: { name: string; desc: string; cooldown: number };
  /** modificadores aplicados sobre o traje equipado */
  hp: number;
  speed: number;
  damage: number;
  armor: number;
  crit: number;
}

const H = (h: Hunter) => h;

export const HUNTERS: Hunter[] = [
  H({ id: 'kael', name: 'Kael Varn', title: 'O Veterano', gender: 'M', color: '#ef4444', lore: 'Enterrou a própria ordem. Não sorri desde então.', weaponId: 'espingarda_infernal', powerId: 'fire_nova', skill: { name: 'Chuva de Chumbo', desc: 'Dispara a espingarda nas 8 direções de uma vez.', cooldown: 14 }, hp: 10, speed: 1, damage: 1.05, armor: 1, crit: 0 }),
  H({ id: 'lyra', name: 'Lyra Frost', title: 'A Lâmina Branca', gender: 'F', color: '#f87171', lore: 'Conta cada bala. Nunca precisou da segunda.', weaponId: 'revolver_demoniaco', powerId: 'blade_sentinel', skill: { name: 'Olhar Mortal', desc: 'Por 6 s todo disparo é crítico e a cadência sobe 30%.', cooldown: 18 }, hp: -10, speed: 1.07, damage: 1, armor: 0, crit: 0.1 }),
  H({ id: 'brutus', name: 'Padre Brutus', title: 'O Exorcista de Ferro', gender: 'M', color: '#d6a35c', lore: 'Sua fé pesa sessenta quilos e tem rebites.', weaponId: 'canhao_pressao', powerId: 'mech_shield', skill: { name: 'Muralha Sagrada', desc: 'Ganha 90 de escudo e repele tudo ao redor.', cooldown: 20 }, hp: 55, speed: 0.9, damage: 1, armor: 5, crit: 0 }),
  H({ id: 'nyx', name: 'Nyx', title: 'A Sombra Violeta', gender: 'F', color: '#a855f7', lore: 'O último demônio que a viu chegar estava enganado.', weaponId: 'lanca_estacas', powerId: 'spinning_saws', skill: { name: 'Passo Sombrio', desc: 'Atravessa o campo, fica intocável e explode o ponto de partida.', cooldown: 10 }, hp: -15, speed: 1.14, damage: 1.06, armor: 0, crit: 0.06 }),
  H({ id: 'victor', name: 'Victor Hale', title: 'O Engenheiro', gender: 'M', color: '#22d3ee', lore: 'Trocou o braço por um que não treme.', weaponId: 'metralhadora_industrial', powerId: 'auto_turret', skill: { name: 'Sobrecarga', desc: 'Por 6 s as armas atiram 80% mais rápido sem recarregar.', cooldown: 22 }, hp: 15, speed: 0.97, damage: 1, armor: 2, crit: 0 }),
  H({ id: 'seraphine', name: 'Seraphine', title: 'A Inquisidora', gender: 'F', color: '#fbbf24', lore: 'Julga primeiro. Reza depois.', weaponId: 'rifle_mecanico', powerId: 'holy_pillar', skill: { name: 'Juízo Divino', desc: 'Fulmina todos os inimigos próximos e cura 25%.', cooldown: 26 }, hp: 10, speed: 1.02, damage: 1, armor: 2, crit: 0.03 }),
  H({ id: 'ryu', name: 'Ryu Kagemori', title: 'O Oni Negro', gender: 'M', color: '#fb923c', lore: 'Usa o rosto do demônio que matou seu clã.', weaponId: 'lancador_ossos', powerId: 'orbital_skulls', skill: { name: 'Corte do Oni', desc: 'Um golpe em arco devasta tudo à frente.', cooldown: 9 }, hp: 5, speed: 1.08, damage: 1.08, armor: 1, crit: 0.04 }),
  H({ id: 'morgana', name: 'Dra. Morgana', title: 'A Médica da Peste', gender: 'F', color: '#4ade80', lore: 'A cura que ela traz só funciona em cadáveres.', weaponId: 'canhao_acido', powerId: 'toxic_cloud', skill: { name: 'Jardim Pestilento', desc: 'Cerca a área de poças corrosivas.', cooldown: 16 }, hp: 5, speed: 1, damage: 1.1, armor: 1, crit: 0 }),
  H({ id: 'dorian', name: 'Conde Dorian', title: 'O Exilado', gender: 'M', color: '#f43f5e', lore: 'Caça a própria espécie. A sede continua.', weaponId: 'pistola_sangue', powerId: 'blood_burst', skill: { name: 'Banquete Carmesim', desc: 'Drena os inimigos próximos e recupera vida por alvo.', cooldown: 18 }, hp: 0, speed: 1.05, damage: 1.04, armor: 0, crit: 0.05 }),
  H({ id: 'raven', name: 'Raven Volt', title: 'A Tempestade', gender: 'F', color: '#60a5fa', lore: 'Onde ela pisa, o céu responde.', weaponId: 'rifle_eletrico', powerId: 'storm_call', skill: { name: 'Tempestade Viva', desc: 'Raios caem em até 14 inimigos ao mesmo tempo.', cooldown: 15 }, hp: -5, speed: 1.08, damage: 1.05, armor: 0, crit: 0.04 }),
];

export const getHunter = (id?: string): Hunter => HUNTERS.find((h) => h.id === id) ?? HUNTERS[0];
