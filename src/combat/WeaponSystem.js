/**
 * WeaponSystem.js
 */
import * as THREE from 'three';
import { WeaponsConfig } from '../config/WeaponsConfig.js';
import { inputManager } from '../core/InputManager.js';
import { eventBus } from '../core/EventBus.js';
import { ObjectPool } from '../core/ObjectPool.js';

export class WeaponSystem {
  constructor(player, scene, camera) {
    this.player = player;
    this.scene = scene;
    this.camera = camera;
    this.slots = [
      { weapon: WeaponsConfig.FISTS, ammoInMag: Infinity, reserveAmmo: 0 },
      { weapon: null, ammoInMag: 0, reserveAmmo: 0 },
      { weapon: WeaponsConfig.MACHETE, ammoInMag: Infinity, reserveAmmo: 0 }
    ];
    this.activeSlot = 0;
    this.isReloading = false;
    this.reloadTimer = 0;
    this.fireCooldown = 0;
    this.recoilPitch = 0;
    this.recoilYaw = 0;
    this.currentSpread = 0;
    this.tracerPool = new ObjectPool(
      () => {
        const geo = new THREE.BufferGeometry();
        const positions = new Float32Array(6);
        geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        const mat = new THREE.LineBasicMaterial({ color: 0xffee88, transparent: true, opacity: 0.9, depthWrite: false });
        const line = new THREE.Line(geo, mat);
        line.visible = false; line.frustumCulled = false;
        this.scene.add(line);
        return { line, life: 0, maxLife: 0.08 };
      },
      (obj, start, end) => {
        const pos = obj.line.geometry.attributes.position.array;
        pos[0] = start.x; pos[1] = start.y; pos[2] = start.z;
        pos[3] = end.x; pos[4] = end.y; pos[5] = end.z;
        obj.line.geometry.attributes.position.needsUpdate = true;
        obj.line.visible = true; obj.line.material.opacity = 0.95;
        obj.life = 0; obj.maxLife = 0.07 + Math.random() * 0.04;
      },
      30
    );
    this.activeTracers = [];
    this.raycaster = new THREE.Raycaster();
    this.raycaster.far = 400;
    this.targets = [];
    this.terrainMesh = null;
    eventBus.on('KEY_DOWN', (key) => {
      if (key === 'Digit1') this.switchSlot(0);
      if (key === 'Digit2') this.switchSlot(1);
      if (key === 'Digit3') this.switchSlot(2);
      if (key === 'KeyR') this.startReload();
    });
  }

  setTerrain(mesh) { this.terrainMesh = mesh; }
  setTargets(targets) { this.targets = targets; }
  get current() { return this.slots[this.activeSlot]; }
  get weapon() { return this.current?.weapon || WeaponsConfig.FISTS; }

  switchSlot(index) {
    if (index < 0 || index > 2) return;
    if (this.slots[index].weapon == null && index !== 0) return;
    if (this.isReloading) return;
    this.activeSlot = index;
    this.fireCooldown = 0.12;
    this.currentSpread = this.weapon.spread || 0;
    eventBus.emit('WEAPON_CHANGED', { slot: index, weapon: this.weapon, ammoInMag: this.current.ammoInMag, reserve: this.current.reserveAmmo });
  }

  equipWeapon(weaponId, ammo = null) {
    const weapon = Object.values(WeaponsConfig).find(w => w.id === weaponId);
    if (!weapon) return false;
    if (weapon.category === 'melee') {
      this.slots[2] = { weapon, ammoInMag: Infinity, reserveAmmo: 0 };
      this.switchSlot(2);
      return true;
    }
    let slotIndex = 0;
    if (this.slots[0].weapon && this.slots[0].weapon.id !== 'fists') slotIndex = 1;
    const magSize = weapon.magSize;
    this.slots[slotIndex] = {
      weapon,
      ammoInMag: ammo != null ? Math.min(ammo, magSize) : magSize,
      reserveAmmo: ammo != null ? Math.max(0, ammo - magSize) : magSize * 2
    };
    this.switchSlot(slotIndex);
    return true;
  }

  pickupWeapon(weaponDef) {
    if (!weaponDef) return false;
    if (!this.slots[0].weapon || this.slots[0].weapon.id === 'fists') {
      this.slots[0] = { weapon: weaponDef, ammoInMag: weaponDef.magSize === Infinity ? Infinity : weaponDef.magSize, reserveAmmo: weaponDef.magSize === Infinity ? Infinity : weaponDef.magSize * 3 };
      this.activeSlot = 0;
    } else if (!this.slots[1].weapon) {
      this.slots[1] = { weapon: weaponDef, ammoInMag: weaponDef.magSize === Infinity ? Infinity : weaponDef.magSize, reserveAmmo: weaponDef.magSize === Infinity ? Infinity : weaponDef.magSize * 3 };
      this.activeSlot = 1;
    } else {
      const i = this.activeSlot === 2 ? 0 : this.activeSlot;
      this.slots[i] = { weapon: weaponDef, ammoInMag: weaponDef.magSize === Infinity ? Infinity : weaponDef.magSize, reserveAmmo: weaponDef.magSize === Infinity ? Infinity : weaponDef.magSize * 2 };
      this.activeSlot = i;
    }
    eventBus.emit('WEAPON_CHANGED', { slot: this.activeSlot, weapon: this.weapon, ammoInMag: this.current.ammoInMag, reserve: this.current.reserveAmmo });
    return true;
  }

  addAmmo(ammoType, amount) {
    for (const slot of this.slots) {
      if (slot.weapon && slot.weapon.ammoType === ammoType) {
        slot.reserveAmmo += amount;
        eventBus.emit('WEAPON_CHANGED', { slot: this.activeSlot, weapon: this.weapon, ammoInMag: this.current.ammoInMag, reserve: this.current.reserveAmmo });
        return true;
      }
    }
    return false;
  }

  startReload() {
    const slot = this.current;
    const w = slot.weapon;
    if (!w || w.magSize === Infinity || this.isReloading) return;
    if (slot.ammoInMag >= w.magSize) return;
    if (slot.reserveAmmo <= 0) return;
    this.isReloading = true;
    this.reloadTimer = w.reloadTime || 2.0;
    eventBus.emit('RELOAD_START', { weapon: w, duration: this.reloadTimer });
  }

  _finishReload() {
    const slot = this.current;
    const w = slot.weapon;
    if (!w) return;
    const needed = w.magSize - slot.ammoInMag;
    const taken = Math.min(needed, slot.reserveAmmo);
    slot.ammoInMag += taken;
    slot.reserveAmmo -= taken;
    this.isReloading = false;
    this.reloadTimer = 0;
    eventBus.emit('RELOAD_END', { weapon: w, ammoInMag: slot.ammoInMag, reserve: slot.reserveAmmo });
    eventBus.emit('WEAPON_CHANGED', { slot: this.activeSlot, weapon: w, ammoInMag: slot.ammoInMag, reserve: slot.reserveAmmo });
  }

  update(delta) {
    if (this.fireCooldown > 0) this.fireCooldown -= delta;
    if (this.isReloading) {
      this.reloadTimer -= delta;
      if (this.reloadTimer <= 0) this._finishReload();
    }
    this.recoilPitch *= Math.exp(-8 * delta);
    this.recoilYaw *= Math.exp(-7 * delta);
    const baseSpread = this.weapon.spread || 0;
    this.currentSpread = THREE.MathUtils.lerp(this.currentSpread, baseSpread, 5 * delta);
    for (let i = this.activeTracers.length - 1; i >= 0; i--) {
      const t = this.activeTracers[i];
      t.life += delta;
      t.line.material.opacity = (1 - t.life / t.maxLife) * 0.9;
      if (t.life >= t.maxLife) {
        t.line.visible = false;
        this.tracerPool.release(t);
        this.activeTracers.splice(i, 1);
      }
    }
    const w = this.weapon;
    if (!w) return;
    const isMelee = w.category === 'melee';
    const wantsFire = inputManager.mouse.left;
    const wantsAds = inputManager.mouse.right && !isMelee;
    eventBus.emit('ADS_CHANGED', { active: wantsAds, sniper: w.category === 'sniper' });
    if (wantsFire && this.fireCooldown <= 0 && !this.isReloading) {
      if (isMelee || this.current.ammoInMag > 0) this._fire();
      else this.startReload();
    }
  }

  _fire() {
    const w = this.weapon;
    const slot = this.current;
    const isMelee = w.category === 'melee';
    if (!isMelee && w.magSize !== Infinity) slot.ammoInMag--;
    this.fireCooldown = 60 / (w.rpm || 300);
    const recoilV = (w.recoil?.vertical || 0) * 0.012;
    const recoilH = (w.recoil?.horizontal || 0) * 0.008 * (Math.random() - 0.5);
    this.recoilPitch += recoilV;
    this.recoilYaw += recoilH;
    this.currentSpread = Math.min((w.spread || 0) * 3.5, this.currentSpread + (w.spread || 0) * 0.6);
    this.player.pitch += recoilV * 0.9;
    this.player.yaw += recoilH;
    const origin = this.player.getEyePosition();
    const forward = new THREE.Vector3(
      -Math.sin(this.player.yaw) * Math.cos(this.player.pitch),
      Math.sin(this.player.pitch),
      -Math.cos(this.player.yaw) * Math.cos(this.player.pitch)
    ).normalize();
    const spread = this.currentSpread * (this.player.isSprinting ? 1.6 : this.player.posture === 'crouch' ? 0.7 : 1.0);
    const right = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize();
    const up = new THREE.Vector3().crossVectors(right, forward).normalize();
    const dir = forward.clone().addScaledVector(right, (Math.random() - 0.5) * spread * 2).addScaledVector(up, (Math.random() - 0.5) * spread * 2).normalize();
    const pellets = w.pellets || 1;
    let anyHit = false, headshot = false, totalDamage = 0;
    for (let p = 0; p < pellets; p++) {
      let pelletDir = dir;
      if (pellets > 1) {
        pelletDir = forward.clone().addScaledVector(right, (Math.random() - 0.5) * (w.spread || 0.1) * 1.5).addScaledVector(up, (Math.random() - 0.5) * (w.spread || 0.1) * 1.5).normalize();
      }
      const result = this._raycast(origin, pelletDir, w.range || 100);
      if (result) {
        anyHit = true;
        if (result.isHeadshot) headshot = true;
        totalDamage += result.damage;
        this._spawnTracer(origin, result.point);
      } else {
        this._spawnTracer(origin, origin.clone().addScaledVector(pelletDir, w.range || 100));
      }
    }
    eventBus.emit('WEAPON_FIRED', { weapon: w, ammoInMag: slot.ammoInMag, reserve: slot.reserveAmmo, hit: anyHit, headshot, damage: totalDamage });
    eventBus.emit('WEAPON_CHANGED', { slot: this.activeSlot, weapon: w, ammoInMag: slot.ammoInMag, reserve: slot.reserveAmmo });
    if (anyHit) eventBus.emit('HITMARKER', { headshot });
  }

  _raycast(origin, direction, maxRange) {
    this.raycaster.set(origin, direction);
    this.raycaster.far = maxRange;
    const targetMeshes = [];
    for (const t of this.targets) {
      if (t.mesh && t.isAlive !== false) targetMeshes.push(t.mesh);
    }
    if (targetMeshes.length > 0) {
      const hits = this.raycaster.intersectObjects(targetMeshes, true);
      if (hits.length > 0) {
        const hit = hits[0];
        const target = this.targets.find(t => {
          let obj = hit.object;
          while (obj) { if (obj === t.mesh) return true; obj = obj.parent; }
          return false;
        });
        if (target) {
          const localY = hit.point.y - (target.position?.y || target.mesh.position.y);
          const isHeadshot = localY > 1.45;
          const mult = isHeadshot ? (this.weapon.headshotMult || 2.0) : 1.0;
          const damage = (this.weapon.damage || 20) * mult;
          if (typeof target.takeDamage === 'function') target.takeDamage(damage, isHeadshot);
          return { point: hit.point.clone(), distance: hit.distance, target, isHeadshot, damage };
        }
      }
    }
    if (this.terrainMesh) {
      const hits = this.raycaster.intersectObject(this.terrainMesh, false);
      if (hits.length > 0) return { point: hits[0].point.clone(), distance: hits[0].distance, target: null, isHeadshot: false, damage: 0 };
    }
    return null;
  }

  _spawnTracer(start, end) {
    const tracer = this.tracerPool.acquire(start, end);
    this.activeTracers.push(tracer);
  }

  giveStarterLoadout() {
    this.equipWeapon('m4a1');
    this.slots[0].reserveAmmo = 90;
    this.equipWeapon('ump');
    this.switchSlot(0);
  }
}

export default WeaponSystem;
