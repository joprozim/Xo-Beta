/**
 * GameConfig.js
 * Constantes globais do jogo - Free Fire Web 3D
 */

export const GameConfig = {
  // Mundo
  MAP_SIZE: 600,
  TERRAIN_SEGMENTS: 150,
  OCEAN_LEVEL: 0,
  GRAVITY: -28,

  // Player
  PLAYER_HEIGHT_STAND: 1.8,
  PLAYER_HEIGHT_CROUCH: 1.1,
  PLAYER_HEIGHT_PRONE: 0.45,
  PLAYER_SPEED_WALK: 6.5,
  PLAYER_SPEED_SPRINT: 9.2,
  PLAYER_SPEED_CROUCH: 3.5,
  PLAYER_SPEED_PRONE: 1.8,
  PLAYER_JUMP_FORCE: 11,
  PLAYER_MAX_HP: 200,
  PLAYER_MAX_EP: 200,
  EP_TO_HP_RATE: 2,

  // Câmera
  CAMERA_FOV_DEFAULT: 70,
  CAMERA_FOV_ADS: 45,
  CAMERA_FOV_SNIPER: 20,
  CAMERA_OFFSET: { x: 0.65, y: 1.65, z: -3.2 },
  CAMERA_SENSITIVITY_BASE: 0.0022,

  // Avião / Drop
  AIRPLANE_ALTITUDE: 180,
  AIRPLANE_SPEED: 45,
  FREEFALL_MAX_SPEED: 45,
  PARACHUTE_SPEED: 8,
  PARACHUTE_OPEN_HEIGHT: 35,

  // Safe Zone (4 estágios)
  ZONE_STAGES: [
    { wait: 45, shrink: 30, damage: 2 },
    { wait: 35, shrink: 25, damage: 5 },
    { wait: 25, shrink: 20, damage: 10 },
    { wait: 20, shrink: 20, damage: 20 }
  ],
  FINAL_ZONE_RADIUS: 5,

  // Bots
  BOT_COUNT: 19,
  BOT_DETECTION_RANGE: 75,
  BOT_LOOT_RANGE: 40,

  // Gloo Wall
  GLOO_HP: 450,
  GLOO_WIDTH: 3.5,
  GLOO_HEIGHT: 2.2,
  GLOO_DISTANCE: 2.8,

  // Performance
  SHADOW_MAP_SIZE: 2048,
  MAX_PARTICLES: 200,
  OBJECT_POOL_SIZE: 100,

  // Cores
  COLORS: {
    SKY: 0x87CEEB,
    GROUND: 0x556B2F,
    FOG: 0x87A0B0,
    ZONE: 0x9c27b0,
    GLOO: 0x00ffff,
    LOOT_COMMON: 0xaaffaa,
    LOOT_RARE: 0x4488ff,
    LOOT_EPIC: 0xffaa00
  }
};

export default GameConfig;
