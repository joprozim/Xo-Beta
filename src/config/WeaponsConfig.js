/**
 * WeaponsConfig.js
 * Tabela completa de status de todas as armas
 */

export const WeaponsConfig = {
  FISTS: {
    id: 'fists',
    name: 'Punhos',
    category: 'melee',
    ammoType: null,
    damage: 25,
    headshotMult: 1.5,
    rpm: 120,
    magSize: Infinity,
    range: 2.0,
    recoil: { vertical: 0, horizontal: 0 },
    spread: 0,
    reloadTime: 0,
    adsFov: 70,
    moveSpeedMult: 1.0
  },

  AK47: {
    id: 'ak47',
    name: 'AK-47',
    category: 'ar',
    ammoType: 'ar',
    damage: 38,
    headshotMult: 2.5,
    rpm: 520,
    magSize: 30,
    range: 120,
    recoil: { vertical: 1.8, horizontal: 0.6 },
    spread: 0.035,
    reloadTime: 2.4,
    adsFov: 50,
    moveSpeedMult: 0.92
  },

  M4A1: {
    id: 'm4a1',
    name: 'M4A1',
    category: 'ar',
    ammoType: 'ar',
    damage: 29,
    headshotMult: 2.5,
    rpm: 650,
    magSize: 30,
    range: 130,
    recoil: { vertical: 1.1, horizontal: 0.35 },
    spread: 0.022,
    reloadTime: 2.2,
    adsFov: 48,
    moveSpeedMult: 0.94
  },

  SCAR: {
    id: 'scar',
    name: 'SCAR',
    category: 'ar',
    ammoType: 'ar',
    damage: 31,
    headshotMult: 2.5,
    rpm: 620,
    magSize: 30,
    range: 125,
    recoil: { vertical: 1.3, horizontal: 0.4 },
    spread: 0.025,
    reloadTime: 2.3,
    adsFov: 49,
    moveSpeedMult: 0.93
  },

  MP40: {
    id: 'mp40',
    name: 'MP40',
    category: 'smg',
    ammoType: 'smg',
    damage: 22,
    headshotMult: 2.2,
    rpm: 950,
    magSize: 25,
    range: 45,
    recoil: { vertical: 0.7, horizontal: 0.5 },
    spread: 0.04,
    reloadTime: 1.9,
    adsFov: 55,
    moveSpeedMult: 0.98
  },

  UMP: {
    id: 'ump',
    name: 'UMP',
    category: 'smg',
    ammoType: 'smg',
    damage: 25,
    headshotMult: 2.2,
    rpm: 720,
    magSize: 30,
    range: 60,
    recoil: { vertical: 0.9, horizontal: 0.4 },
    spread: 0.032,
    reloadTime: 2.0,
    adsFov: 53,
    vestPenetration: 0.15,
    moveSpeedMult: 0.96
  },

  M1014: {
    id: 'm1014',
    name: 'M1014',
    category: 'sg',
    ammoType: 'sg',
    damage: 18,
    pellets: 8,
    headshotMult: 2.0,
    rpm: 110,
    magSize: 6,
    range: 20,
    recoil: { vertical: 3.5, horizontal: 1.2 },
    spread: 0.12,
    reloadTime: 3.2,
    adsFov: 58,
    moveSpeedMult: 0.90
  },

  AWM: {
    id: 'awm',
    name: 'AWM',
    category: 'sniper',
    ammoType: 'sniper',
    damage: 115,
    headshotMult: 3.0,
    rpm: 45,
    magSize: 5,
    range: 300,
    recoil: { vertical: 4.5, horizontal: 0.8 },
    spread: 0.005,
    reloadTime: 3.8,
    adsFov: 20,
    scopeZoom: 8,
    moveSpeedMult: 0.85
  },

  MACHETE: {
    id: 'machete',
    name: 'Machete',
    category: 'melee',
    ammoType: null,
    damage: 65,
    headshotMult: 1.5,
    rpm: 90,
    magSize: Infinity,
    range: 2.5,
    recoil: { vertical: 0, horizontal: 0 },
    spread: 0,
    reloadTime: 0,
    adsFov: 70,
    moveSpeedMult: 1.05
  }
};

export const AmmoTypes = {
  ar: { name: 'Munição AR', maxStack: 120 },
  smg: { name: 'Munição SMG', maxStack: 150 },
  sg: { name: 'Cartuchos SG', maxStack: 40 },
  sniper: { name: 'Munição Sniper', maxStack: 30 }
};

export default WeaponsConfig;
