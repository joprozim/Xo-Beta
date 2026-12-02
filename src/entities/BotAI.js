/**
 * BotAI.js - Bots balanceados (não matam no spawn)
 */
import * as THREE from 'three';
import { GameConfig } from '../config/GameConfig.js';
import { CharacterMeshBuilder } from './CharacterMeshBuilder.js';
import { WeaponsConfig } from '../config/WeaponsConfig.js';
import { eventBus } from '../core/EventBus.js';

const BOT_NAMES = [
  'NOBRU_FAKE', 'EL_GATO_BR', 'CAPA_MASTER', 'ZE_CARRINHO', 'PRO_PLAYER_99',
  'XITAOOO', 'LOUDINHO', 'FLUXO_GG', 'FURIA_BOT', 'RRQ_BR',
  'SNIPER_REI', 'GELADO_FF', 'HEADSHOT_BR', 'RUSH_B_BR', 'CAMP_MASTER',
  'NOOB_MASTER', 'TRYHARD_01', 'MOBILE_GOD', 'FF_LEGEND'
];
const SHIRT_COLORS = [0xcc3333, 0x33aa55, 0xaa55cc, 0xddaa22, 0x2288cc, 0xcc55aa, 0x55cccc, 0x888888];

export class BotAI {
  constructor(scene, terrain, index) {
    this.scene = scene;
    this.terrain = terrain;
    this.index = index;
    this.name = BOT_NAMES[index % BOT_NAMES.length];
    this.mesh = CharacterMeshBuilder.build({ shirtColor: SHIRT_COLORS[index % SHIRT_COLORS.length] });
    this.scene.add(this.mesh);
    this.position = new THREE.Vector3((Math.random() - 0.5) * 80, 20, (Math.random() - 0.5) * 80);
    this.velocity = new THREE.Vector3();
    this.yaw = Math.random() * Math.PI * 2;
    this.hp = GameConfig.PLAYER_MAX_HP;
    this.maxHp = GameConfig.PLAYER_MAX_HP;
    this.isAlive = true;
    this.state = 'ROAMING';
    this.target = null;
    this.stateTimer = 0;
    this.fireCooldown = 0;
    this.graceTime = GameConfig.BOT_GRACE_TIME || 25;
    this.weapon = WeaponsConfig.M4A1;
    this.mesh.position.copy(this.position);
  }

  takeDamage(amount) {
    if (!this.isAlive) return 0;
    this.hp = Math.max(0, this.hp - amount);
    if (this.hp <= 0) {
      this.isAlive = false;
      this.mesh.visible = false;
      eventBus.emit('BOT_KILLED', { name: this.name, bot: this });
    }
    if (this.state !== 'ENGAGING' && this.graceTime <= 0) {
      this.state = 'ENGAGING';
      this.stateTimer = 4;
    }
    return amount;
  }

  update(delta, player, zoneInfo) {
    if (!this.isAlive) return;
    this.fireCooldown = Math.max(0, this.fireCooldown - delta);
    this.stateTimer -= delta;
    if (this.graceTime > 0) this.graceTime -= delta;

    if (zoneInfo && zoneInfo.damage > 0) {
      const dx = zoneInfo.center.x - this.position.x;
      const dz = zoneInfo.center.z - this.position.z;
      const dist = Math.sqrt(dx * dx + dz * dz);
      if (dist > zoneInfo.radius - 3) this.state = 'FLEE_ZONE';
    }

    if (player && player.isAlive && this.state !== 'FLEE_ZONE' && this.graceTime <= 0) {
      const dist = player.position.distanceTo(this.position);
      if (dist < GameConfig.BOT_DETECTION_RANGE) {
        this.state = 'ENGAGING';
        this.target = player;
        this.stateTimer = 3;
      }
    }

    if (this.state === 'FLEE_ZONE') this._fleeZone(delta, zoneInfo);
    else if (this.state === 'ENGAGING') this._engage(delta, player);
    else if (this.state === 'HEALING') this._heal(delta);
    else this._roam(delta, zoneInfo);

    this.velocity.y += GameConfig.GRAVITY * delta;
    this.position.addScaledVector(this.velocity, delta);
    const groundH = this.terrain.getHeightAtFast(this.position.x, this.position.z);
    if (this.position.y <= groundH + 0.05) {
      this.position.y = groundH;
      this.velocity.y = 0;
    }
    const half = GameConfig.MAP_SIZE / 2 - 8;
    this.position.x = THREE.MathUtils.clamp(this.position.x, -half, half);
    this.position.z = THREE.MathUtils.clamp(this.position.z, -half, half);
    this.mesh.position.copy(this.position);
    this.mesh.rotation.y = this.yaw;
    CharacterMeshBuilder.animateWalk(this.mesh, performance.now() * 0.001 + this.index, 1, this.velocity.lengthSq() > 0.3);

    if (this.hp < this.maxHp * 0.4 && this.state === 'ROAMING') {
      this.state = 'HEALING';
      this.stateTimer = 2.5;
    }
  }

  _roam(delta, zoneInfo) {
    let tx = 0, tz = 0;
    if (zoneInfo) {
      tx = zoneInfo.center.x + (Math.random() - 0.5) * zoneInfo.radius * 0.5;
      tz = zoneInfo.center.z + (Math.random() - 0.5) * zoneInfo.radius * 0.5;
    }
    const dx = tx - this.position.x;
    const dz = tz - this.position.z;
    const dist = Math.sqrt(dx * dx + dz * dz);
    if (dist > 4) {
      this.yaw = Math.atan2(-dx, -dz);
      this.velocity.x = -Math.sin(this.yaw) * 5.5;
      this.velocity.z = -Math.cos(this.yaw) * 5.5;
    } else {
      this.velocity.x *= 0.9;
      this.velocity.z *= 0.9;
    }
  }

  _engage(delta, player) {
    if (!player || !player.isAlive) { this.state = 'ROAMING'; return; }
    const toPlayer = player.position.clone().sub(this.position);
    const dist = toPlayer.length();
    this.yaw = Math.atan2(-toPlayer.x, -toPlayer.z);
    const strafe = Math.sin(performance.now() * 0.003 + this.index) * 3.5;
    const forward = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    const right = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0));
    if (dist > 28) {
      this.velocity.x = forward.x * 6 + right.x * strafe;
      this.velocity.z = forward.z * 6 + right.z * strafe;
    } else if (dist < 12) {
      this.velocity.x = -forward.x * 4 + right.x * strafe;
      this.velocity.z = -forward.z * 4 + right.z * strafe;
    } else {
      this.velocity.x = right.x * strafe * 1.2;
      this.velocity.z = right.z * strafe * 1.2;
    }

    if (this.graceTime > 0) {
      // proteção inicial
    } else if (this.fireCooldown <= 0 && dist < 55) {
      const rate = (this.weapon.rpm || 400) * (GameConfig.BOT_FIRE_RATE_MULT || 0.25);
      this.fireCooldown = 60 / Math.max(40, rate);
      const base = GameConfig.BOT_ACCURACY_BASE || 0.08;
      const accuracy = base + (1 - Math.min(dist / 55, 1)) * 0.12;
      if (Math.random() < accuracy) {
        const isHeadshot = Math.random() < 0.06;
        const mult = GameConfig.BOT_DAMAGE_MULT || 0.35;
        const dmg = this.weapon.damage * (isHeadshot ? 1.4 : 1) * mult;
        player.takeDamage(dmg, isHeadshot);
      }
    }

    if (this.stateTimer <= 0 && dist > GameConfig.BOT_DETECTION_RANGE) {
      this.state = 'ROAMING';
    }
  }

  _fleeZone(delta, zoneInfo) {
    if (!zoneInfo) { this.state = 'ROAMING'; return; }
    const dx = zoneInfo.center.x - this.position.x;
    const dz = zoneInfo.center.z - this.position.z;
    this.yaw = Math.atan2(-dx, -dz);
    this.velocity.x = -Math.sin(this.yaw) * 7.5;
    this.velocity.z = -Math.cos(this.yaw) * 7.5;
    if (Math.sqrt(dx * dx + dz * dz) < zoneInfo.radius - 8) this.state = 'ROAMING';
  }

  _heal(delta) {
    this.velocity.x *= 0.85;
    this.velocity.z *= 0.85;
    if (this.stateTimer <= 0) {
      this.hp = Math.min(this.maxHp, this.hp + 60);
      this.state = 'ROAMING';
    }
  }
}

export function spawnBots(scene, terrain, count = GameConfig.BOT_COUNT) {
  const bots = [];
  for (let i = 0; i < count; i++) {
    const bot = new BotAI(scene, terrain, i);
    const angle = (i / count) * Math.PI * 2 + Math.random() * 0.5;
    const dist = 90 + Math.random() * 160;
    const x = Math.cos(angle) * dist;
    const z = Math.sin(angle) * dist;
    const h = terrain.getHeightAt(x, z);
    bot.position.set(x, h + 1, z);
    bot.mesh.position.copy(bot.position);
    bots.push(bot);
  }
  return bots;
}

export default BotAI;
