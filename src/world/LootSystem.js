/**
 * LootSystem.js - armas e itens no chão
 */
import * as THREE from 'three';
import { GameConfig } from '../config/GameConfig.js';
import { WeaponsConfig } from '../config/WeaponsConfig.js';
import { ItemsConfig } from '../config/ItemsConfig.js';
import { eventBus } from '../core/EventBus.js';

const WEAPON_POOL = ['M4A1', 'AK47', 'UMP', 'MP40', 'AWM', 'SCAR', 'M1014'];
const ITEM_POOL = ['HELMET_1', 'HELMET_2', 'VEST_1', 'VEST_2', 'MEDKIT', 'GLOO_WALL'];

export class LootSystem {
  constructor(scene, terrain) {
    this.scene = scene;
    this.terrain = terrain;
    this.pickups = [];
    this.group = new THREE.Group();
    this.scene.add(this.group);
    this.pickupRange = 3.2;
  }

  spawnAroundMap(count = 80) {
    this.clear();
    const half = GameConfig.MAP_SIZE / 2 - 20;
    for (let i = 0; i < count; i++) {
      const x = (Math.random() - 0.5) * half * 2;
      const z = (Math.random() - 0.5) * half * 2;
      const y = this.terrain.getHeightAt(x, z) + 0.4;
      const isWeapon = Math.random() < 0.55;
      let def, kind;
      if (isWeapon) {
        const key = WEAPON_POOL[Math.floor(Math.random() * WEAPON_POOL.length)];
        def = WeaponsConfig[key]; kind = 'weapon';
      } else {
        const key = ITEM_POOL[Math.floor(Math.random() * ITEM_POOL.length)];
        def = ItemsConfig[key]; kind = 'item';
      }
      if (!def) continue;
      const mesh = this._makePickupMesh(def, kind);
      mesh.position.set(x, y, z);
      this.group.add(mesh);
      this.pickups.push({ mesh, def, kind, taken: false });
    }
  }

  _makePickupMesh(def, kind) {
    const color = def.color || (kind === 'weapon' ? 0xffcc44 : 0x88ff88);
    const g = new THREE.Group();
    const glow = new THREE.Mesh(
      new THREE.CylinderGeometry(0.55, 0.55, 0.08, 12),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.55 })
    );
    g.add(glow);
    if (kind === 'weapon') {
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(1.1, 0.18, 0.28),
        new THREE.MeshStandardMaterial({ color: 0x333333, metalness: 0.5, roughness: 0.4 })
      );
      body.position.y = 0.25; g.add(body);
      const barrel = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.1, 0.1), new THREE.MeshStandardMaterial({ color: 0x222222 }));
      barrel.position.set(0.6, 0.28, 0); g.add(barrel);
    } else {
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), new THREE.MeshStandardMaterial({ color, roughness: 0.5 }));
      box.position.y = 0.35; g.add(box);
    }
    const light = new THREE.PointLight(color, 0.45, 6);
    light.position.y = 0.5; g.add(light);
    g.userData.bob = Math.random() * Math.PI * 2;
    return g;
  }

  update(delta, playerPos) {
    let nearest = null, nearestDist = this.pickupRange;
    for (const p of this.pickups) {
      if (p.taken) continue;
      p.mesh.userData.bob += delta * 2;
      p.mesh.rotation.y += delta * 1.5;
      const baseY = this.terrain.getHeightAt(p.mesh.position.x, p.mesh.position.z) + 0.4;
      p.mesh.position.y = baseY + Math.sin(p.mesh.userData.bob) * 0.12;
      const d = playerPos.distanceTo(p.mesh.position);
      if (d < nearestDist) { nearestDist = d; nearest = p; }
    }
    return nearest;
  }

  tryPickup(pickup, weapons, player) {
    if (!pickup || pickup.taken) return false;
    pickup.taken = true;
    pickup.mesh.visible = false;
    if (pickup.kind === 'weapon') {
      weapons.pickupWeapon(pickup.def);
      eventBus.emit('LOOT_PICKED', { name: pickup.def.name, type: 'weapon' });
      return true;
    }
    const type = pickup.def.type;
    if (pickup.def.id === 'medkit' || type === 'heal') {
      player.hp = Math.min(200, player.hp + 75);
      eventBus.emit('PLAYER_STATS_CHANGED', { hp: player.hp });
    }
    eventBus.emit('LOOT_PICKED', { name: pickup.def.name, type: pickup.kind });
    return true;
  }

  clear() {
    for (const p of this.pickups) {
      this.group.remove(p.mesh);
      p.mesh.traverse(c => {
        if (c.geometry) c.geometry.dispose();
        if (c.material) {
          if (Array.isArray(c.material)) c.material.forEach(m => m.dispose());
          else c.material.dispose();
        }
      });
    }
    this.pickups = [];
  }
}

export default LootSystem;
