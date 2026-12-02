/**
 * ItemsConfig.js
 * Definições de coletes, capacetes, kits médicos, mochilas, munições e gelo
 */

export const ItemsConfig = {
  HELMET_1: {
    id: 'helmet_1',
    name: 'Capacete Nível 1',
    type: 'helmet',
    level: 1,
    damageReduction: 0.30,
    durability: 100,
    color: 0xaaffaa
  },
  HELMET_2: {
    id: 'helmet_2',
    name: 'Capacete Nível 2',
    type: 'helmet',
    level: 2,
    damageReduction: 0.45,
    durability: 180,
    color: 0x4488ff
  },
  HELMET_3: {
    id: 'helmet_3',
    name: 'Capacete Nível 3',
    type: 'helmet',
    level: 3,
    damageReduction: 0.60,
    durability: 260,
    color: 0xffaa00
  },

  VEST_1: {
    id: 'vest_1',
    name: 'Colete Nível 1',
    type: 'vest',
    level: 1,
    damageReduction: 0.30,
    durability: 150,
    color: 0xaaffaa
  },
  VEST_2: {
    id: 'vest_2',
    name: 'Colete Nível 2',
    type: 'vest',
    level: 2,
    damageReduction: 0.45,
    durability: 220,
    color: 0x4488ff
  },
  VEST_3: {
    id: 'vest_3',
    name: 'Colete Nível 3',
    type: 'vest',
    level: 3,
    damageReduction: 0.60,
    durability: 300,
    color: 0xffaa00
  },

  BACKPACK_1: {
    id: 'backpack_1',
    name: 'Mochila Nível 1',
    type: 'backpack',
    level: 1,
    capacity: 150,
    color: 0xaaffaa
  },
  BACKPACK_2: {
    id: 'backpack_2',
    name: 'Mochila Nível 2',
    type: 'backpack',
    level: 2,
    capacity: 250,
    color: 0x4488ff
  },
  BACKPACK_3: {
    id: 'backpack_3',
    name: 'Mochila Nível 3',
    type: 'backpack',
    level: 3,
    capacity: 350,
    color: 0xffaa00
  },

  MEDKIT: {
    id: 'medkit',
    name: 'Kit Médico',
    type: 'consumable',
    useTime: 3.0,
    healHP: 75,
    healEP: 0,
    cancelOnMove: true,
    weight: 15
  },
  INHALER: {
    id: 'inhaler',
    name: 'Inalador',
    type: 'consumable',
    useTime: 0.8,
    healHP: 25,
    healEP: 25,
    cancelOnMove: false,
    weight: 5
  },
  MUSHROOM_SMALL: {
    id: 'mushroom_s',
    name: 'Cogumelo',
    type: 'consumable',
    useTime: 0.3,
    healHP: 0,
    healEP: 50,
    cancelOnMove: false,
    weight: 2
  },
  MUSHROOM_LARGE: {
    id: 'mushroom_l',
    name: 'Cogumelo Grande',
    type: 'consumable',
    useTime: 0.3,
    healHP: 0,
    healEP: 100,
    cancelOnMove: false,
    weight: 3
  },

  GLOO_WALL: {
    id: 'gloo_wall',
    name: 'Parede de Gel',
    type: 'utility',
    weight: 10,
    maxStack: 5
  }
};

export default ItemsConfig;
