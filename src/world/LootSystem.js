/**
 * LootSystem.js - sem PointLight (leve)
 */
import * as THREE from 'three';
import { GameConfig } from '../config/GameConfig.js';
import { WeaponsConfig } from '../config/WeaponsConfig.js';
import { ItemsConfig } from '../config/ItemsConfig.js';
import { eventBus } from '../core/EventBus.js';

const WEAPON_POOL = ['M4A1','AK47','UMP','MP40','AWM','SCAR','M1014'];
const ITEM_POOL = ['HELMET_1','VEST_1','MEDKIT','GLOO_WALL'];

export class LootSystem {
  constructor(scene, terrain) {
    this.scene = scene;
    this.terrain = terrain;
    this.pickups = [];
    this.group = new THREE.Group();
    this.scene.add(this.group);
    this.pickupRange = 3.2;
  }

  spawnAroundMap(count = 22) {
    this.clear();
    const half = GameConfig.MAP_SIZE / 2 - 25;
    for (let i = 0; i < count; i++) {
      const x = (Math.random() - 0.5) * half * 2;
      const z = (Math.random() - 0.5) * half * 2;
      const y = this.terrain.getHeightAt(x, z) + 0.4;
      const isWeapon = Math.random() < 0.55;
      let def, kind;
      if (isWeapon) {
        def = WeaponsConfig[WEAPON_POOL[Math.floor(Math.random()*WEAPON_POOL.length)]];
        kind = 'weapon';
      } else {
        def = ItemsConfig[ITEM_POOL[Math.floor(Math.random()*ITEM_POOL.length)]];
        kind = 'item';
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
      new THREE.CylinderGeometry(0.5, 0.5, 0.06, 8),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.5 })
    );
    g.add(glow);
    if (kind === 'weapon') {
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(1.0, 0.16, 0.24),
        new THREE.MeshBasicMaterial({ color: 0x333333 })
      );
      body.position.y = 0.22; g.add(body);
    } else {
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(0.45, 0.45, 0.45),
        new THREE.MeshBasicMaterial({ color })
      );
      box.position.y = 0.3; g.add(box);
    }
    g.userData.bob = Math.random() * 6;
    return g;
  }

  update(delta, playerPos) {
    let nearest = null, nearestDist = this.pickupRange;
    for (const p of this.pickups) {
      if (p.taken) continue;
      const d = playerPos.distanceTo(p.mesh.position);
      if (d < 35) {
        p.mesh.userData.bob += delta * 2;
        p.mesh.rotation.y += delta;
        const baseY = this.terrain.getHeightAtFast ? this.terrain.getHeightAtFast(p.mesh.position.x, p.mesh.position.z) + 0.4 : p.mesh.position.y;
        p.mesh.position.y = baseY + Math.sin(p.mesh.userData.bob) * 0.1;
      }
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
    if (pickup.def.id === 'medkit' || pickup.def.type === 'heal') {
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
        if (c.material) c.material.dispose();
      });
    }
    this.pickups = [];
  }
}

export default LootSystem;
