/**
 * AirplaneSystem.js
 */
import * as THREE from 'three';
import { GameConfig } from '../config/GameConfig.js';
import { eventBus } from '../core/EventBus.js';

export class AirplaneSystem {
  constructor(scene) {
    this.scene = scene;
    this.mesh = null;
    this.active = false;
    this.progress = 0;
    this.pathLength = GameConfig.MAP_SIZE * 1.4;
    this.start = new THREE.Vector3(-this.pathLength / 2, GameConfig.AIRPLANE_ALTITUDE, 0);
    this.end = new THREE.Vector3(this.pathLength / 2, GameConfig.AIRPLANE_ALTITUDE, 0);
    this.position = this.start.clone();
    this.yaw = 0;
    this.dropped = false;
    this.autoDropTimer = 18;
    this._buildMesh();
  }

  _buildMesh() {
    const g = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0xdddddd, roughness: 0.4, metalness: 0.3 });
    const accentMat = new THREE.MeshStandardMaterial({ color: 0xff5722, roughness: 0.5 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(18, 3.2, 3.5), bodyMat);
    g.add(body);
    const nose = new THREE.Mesh(new THREE.BoxGeometry(4, 2.2, 2.8), accentMat);
    nose.position.set(10, 0.2, 0);
    g.add(nose);
    const wing = new THREE.Mesh(new THREE.BoxGeometry(4, 0.35, 22), bodyMat);
    wing.position.set(0, -0.3, 0);
    g.add(wing);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(2, 3.5, 0.4), accentMat);
    tail.position.set(-8, 2, 0);
    g.add(tail);
    const stab = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.25, 6), bodyMat);
    stab.position.set(-8, 0.5, 0);
    g.add(stab);
    g.visible = false;
    this.scene.add(g);
    this.mesh = g;
  }

  start() {
    this.active = true;
    this.dropped = false;
    this.progress = 0;
    this.autoDropTimer = 18;
    this.position.copy(this.start);
    this.yaw = Math.atan2(this.end.x - this.start.x, this.end.z - this.start.z);
    this.mesh.visible = true;
    this.mesh.position.copy(this.position);
    this.mesh.rotation.y = this.yaw;
    eventBus.emit('AIRPLANE_START');
  }

  update(delta, wantDrop) {
    if (!this.active) return false;
    this.progress += (GameConfig.AIRPLANE_SPEED * delta) / this.pathLength;
    this.autoDropTimer -= delta;
    const t = Math.min(1, this.progress);
    this.position.lerpVectors(this.start, this.end, t);
    this.mesh.position.copy(this.position);
    this.mesh.rotation.y = this.yaw;
    this.mesh.rotation.z = Math.sin(performance.now() * 0.002) * 0.03;
    const canDrop = t > 0.08 && t < 0.92;
    const shouldDrop = canDrop && (wantDrop || this.autoDropTimer <= 0);
    if (shouldDrop && !this.dropped) {
      this.dropped = true;
      eventBus.emit('PLAYER_JUMPED', { position: this.position.clone(), yaw: this.yaw });
      return true;
    }
    if (t >= 1) {
      this.active = false;
      this.mesh.visible = false;
    }
    return false;
  }

  getDropPosition() { return this.position.clone(); }
  getYaw() { return this.yaw; }
}

export default AirplaneSystem;
