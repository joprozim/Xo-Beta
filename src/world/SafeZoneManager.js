/**
 * SafeZoneManager.js
 * Círculos da Safe Zone, cilindro 3D do gás e dano contínuo
 */

import * as THREE from 'three';
import { GameConfig } from '../config/GameConfig.js';
import { eventBus } from '../core/EventBus.js';

export class SafeZoneManager {
  constructor(scene) {
    this.scene = scene;
    this.stages = GameConfig.ZONE_STAGES;
    this.stageIndex = 0;
    this.phase = 'wait';
    this.timer = 0;
    this.mapHalf = GameConfig.MAP_SIZE / 2;
    this.currentCenter = new THREE.Vector3(0, 0, 0);
    this.nextCenter = new THREE.Vector3(0, 0, 0);
    this.currentRadius = this.mapHalf * 0.95;
    this.nextRadius = this.currentRadius;
    this.startRadius = this.currentRadius;
    this.shrinkProgress = 0;
    this.damage = 0;
    this.active = false;
    this.gasMesh = null;
    this.ringMesh = null;
    this.nextRingMesh = null;
    this._shrinkStartCenter = null;
    this._createVisuals();
  }

  _createVisuals() {
    const h = 80;
    const geo = new THREE.CylinderGeometry(1, 1, h, 64, 1, true);
    const mat = new THREE.MeshBasicMaterial({
      color: GameConfig.COLORS.ZONE, transparent: true, opacity: 0.28,
      side: THREE.DoubleSide, depthWrite: false
    });
    this.gasMesh = new THREE.Mesh(geo, mat);
    this.gasMesh.position.y = h / 2 - 5;
    this.gasMesh.visible = false;
    this.scene.add(this.gasMesh);

    const ringGeo = new THREE.RingGeometry(0.98, 1.02, 64);
    ringGeo.rotateX(-Math.PI / 2);
    this.ringMesh = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({
      color: 0xffffff, transparent: true, opacity: 0.7, side: THREE.DoubleSide
    }));
    this.ringMesh.position.y = 0.3;
    this.ringMesh.visible = false;
    this.scene.add(this.ringMesh);

    this.nextRingMesh = new THREE.Mesh(ringGeo.clone(), new THREE.MeshBasicMaterial({
      color: 0x4488ff, transparent: true, opacity: 0.5, side: THREE.DoubleSide
    }));
    this.nextRingMesh.position.y = 0.35;
    this.nextRingMesh.visible = false;
    this.scene.add(this.nextRingMesh);
  }

  start() {
    this.active = true;
    this.stageIndex = 0;
    this.phase = 'wait';
    this.timer = this.stages[0].wait;
    this.currentRadius = this.mapHalf * 0.92;
    this._pickNextZone();
    this.gasMesh.visible = true;
    this.ringMesh.visible = true;
    this.nextRingMesh.visible = true;
    this._updateVisuals();
    eventBus.emit('ZONE_START', { stage: 0 });
  }

  _pickNextZone() {
    const shrinkFactor = this.stageIndex === this.stages.length - 1
      ? GameConfig.FINAL_ZONE_RADIUS / this.currentRadius
      : 0.55 - this.stageIndex * 0.05;
    this.nextRadius = Math.max(GameConfig.FINAL_ZONE_RADIUS, this.currentRadius * Math.max(0.35, shrinkFactor));
    const maxOffset = Math.max(0, this.currentRadius - this.nextRadius - 5);
    const angle = Math.random() * Math.PI * 2;
    const dist = Math.random() * maxOffset;
    this.nextCenter.set(
      this.currentCenter.x + Math.cos(angle) * dist, 0,
      this.currentCenter.z + Math.sin(angle) * dist
    );
    this.startRadius = this.currentRadius;
    this.shrinkProgress = 0;
    this.damage = this.stages[this.stageIndex].damage;
    this._shrinkStartCenter = this.currentCenter.clone();
  }

  update(delta, playerPosition) {
    if (!this.active) return { inZone: true, damage: 0, center: this.currentCenter, radius: this.currentRadius };

    this.timer -= delta;

    if (this.phase === 'wait') {
      if (this.timer <= 0) {
        this.phase = 'shrink';
        this.timer = this.stages[this.stageIndex].shrink;
        this._shrinkStartCenter = this.currentCenter.clone();
        eventBus.emit('ZONE_SHRINK_START', { stage: this.stageIndex });
      }
    } else if (this.phase === 'shrink') {
      const total = this.stages[this.stageIndex].shrink;
      this.shrinkProgress = 1 - Math.max(0, this.timer) / total;
      this.currentRadius = THREE.MathUtils.lerp(this.startRadius, this.nextRadius, this.shrinkProgress);
      if (this._shrinkStartCenter) {
        this.currentCenter.lerpVectors(this._shrinkStartCenter, this.nextCenter, this.shrinkProgress);
      }
      if (this.timer <= 0) {
        this.currentRadius = this.nextRadius;
        this.currentCenter.copy(this.nextCenter);
        this._shrinkStartCenter = null;
        this.stageIndex++;
        if (this.stageIndex >= this.stages.length) {
          this.phase = 'final';
          this.timer = 9999;
          this.damage = this.stages[this.stages.length - 1].damage;
        } else {
          this.phase = 'wait';
          this.timer = this.stages[this.stageIndex].wait;
          this._pickNextZone();
        }
        eventBus.emit('ZONE_STAGE', { stage: this.stageIndex });
      }
    }

    this._updateVisuals();

    const dx = playerPosition.x - this.currentCenter.x;
    const dz = playerPosition.z - this.currentCenter.z;
    const dist = Math.sqrt(dx * dx + dz * dz);
    const inZone = dist <= this.currentRadius;

    return {
      inZone, damage: inZone ? 0 : this.damage,
      radius: this.currentRadius, center: this.currentCenter,
      nextRadius: this.nextRadius, nextCenter: this.nextCenter,
      phase: this.phase, timer: Math.max(0, this.timer), stage: this.stageIndex
    };
  }

  _updateVisuals() {
    if (!this.gasMesh) return;
    const r = Math.max(1, this.currentRadius);
    this.gasMesh.scale.set(r, 1, r);
    this.gasMesh.position.x = this.currentCenter.x;
    this.gasMesh.position.z = this.currentCenter.z;
    this.gasMesh.material.opacity = 0.22 + Math.sin(performance.now() * 0.003) * 0.06;
    this.ringMesh.scale.set(r, 1, r);
    this.ringMesh.position.x = this.currentCenter.x;
    this.ringMesh.position.z = this.currentCenter.z;
    const nr = Math.max(1, this.nextRadius);
    this.nextRingMesh.scale.set(nr, 1, nr);
    this.nextRingMesh.position.x = this.nextCenter.x;
    this.nextRingMesh.position.z = this.nextCenter.z;
  }
}

export default SafeZoneManager;
