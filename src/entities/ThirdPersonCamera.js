/**
 * ThirdPersonCamera.js
 */
import * as THREE from 'three';
import { GameConfig } from '../config/GameConfig.js';

export class ThirdPersonCamera {
  constructor(camera, player, terrain) {
    this.camera = camera;
    this.player = player;
    this.terrain = terrain;
    this.offset = new THREE.Vector3(
      GameConfig.CAMERA_OFFSET.x,
      GameConfig.CAMERA_OFFSET.y,
      GameConfig.CAMERA_OFFSET.z
    );
    this.currentOffset = this.offset.clone();
    this.fovDefault = GameConfig.CAMERA_FOV_DEFAULT;
    this.fovAds = GameConfig.CAMERA_FOV_ADS;
    this.currentFov = this.fovDefault;
    this.isAds = false;
    this.targetFov = this.fovDefault;
    this.shakeIntensity = 0;
    this.shakeDecay = 5;
    this.collisionLayers = [];
  }

  setCollisionMeshes(meshes) { this.collisionLayers = meshes; }

  snap() {
    if (!this.player) return;
    const player = this.player;
    const yaw = player.yaw;
    const ox = this.offset.x, oy = this.offset.y, oz = this.offset.z;
    const cosYaw = Math.cos(yaw), sinYaw = Math.sin(yaw);
    const worldOffset = new THREE.Vector3(
      ox * cosYaw + oz * sinYaw, oy, -ox * sinYaw + oz * cosYaw
    );
    const eye = player.getEyePosition();
    this.camera.position.copy(eye).add(worldOffset);
    this.camera.lookAt(eye.x, eye.y, eye.z);
    this.currentOffset.copy(this.offset);
    this.currentFov = this.fovDefault;
    this.camera.fov = this.fovDefault;
    this.camera.updateProjectionMatrix();
  }

  setAds(active, sniper = false) {
    this.isAds = active;
    this.targetFov = active ? (sniper ? GameConfig.CAMERA_FOV_SNIPER : this.fovAds) : this.fovDefault;
  }

  addShake(intensity = 0.08) {
    this.shakeIntensity = Math.min(0.25, this.shakeIntensity + intensity);
  }

  update(delta) {
    const player = this.player;
    if (!player) return;

    const targetFov = this.isAds ? (this.targetFov || this.fovAds) : this.fovDefault;
    this.currentFov = THREE.MathUtils.lerp(this.currentFov, targetFov, 8 * delta);
    this.camera.fov = this.currentFov;
    this.camera.updateProjectionMatrix();

    let desiredOffset = this.offset.clone();
    if (this.isAds) { desiredOffset.set(0.45, 1.55, -1.6); }
    if (player.posture === 'crouch') desiredOffset.y -= 0.45;
    else if (player.posture === 'prone') { desiredOffset.y = 0.55; desiredOffset.z = -2.2; }
    if (player.isFalling) {
      desiredOffset.set(0, 2.5, -6);
      if (player.parachuteOpen) desiredOffset.set(0.3, 2.0, -5);
    }
    this.currentOffset.lerp(desiredOffset, 6 * delta);

    const yaw = player.yaw, pitch = player.pitch;
    const cosYaw = Math.cos(yaw), sinYaw = Math.sin(yaw);
    const cosPitch = Math.cos(pitch), sinPitch = Math.sin(pitch);
    const ox = this.currentOffset.x, oy = this.currentOffset.y, oz = this.currentOffset.z;
    const pitchedY = oy * cosPitch - oz * sinPitch;
    const pitchedZ = oy * sinPitch + oz * cosPitch;
    const worldOffset = new THREE.Vector3(
      ox * cosYaw + pitchedZ * sinYaw, pitchedY, -ox * sinYaw + pitchedZ * cosYaw
    );

    const eyePos = player.getEyePosition();
    let desiredCamPos = eyePos.clone().add(worldOffset);

    const groundH = this.terrain.getHeightAtFast(desiredCamPos.x, desiredCamPos.z);
    if (desiredCamPos.y < groundH + 0.8) desiredCamPos.y = groundH + 0.8;

    if (this.shakeIntensity > 0.001) {
      desiredCamPos.x += (Math.random() - 0.5) * this.shakeIntensity;
      desiredCamPos.y += (Math.random() - 0.5) * this.shakeIntensity;
      desiredCamPos.z += (Math.random() - 0.5) * this.shakeIntensity;
      this.shakeIntensity *= Math.exp(-this.shakeDecay * delta);
    } else this.shakeIntensity = 0;

    this.camera.position.lerp(desiredCamPos, 14 * delta);

    const lookTarget = eyePos.clone();
    lookTarget.y += this.isAds ? 0.05 : 0.1;
    const lookDir = new THREE.Vector3(
      -Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)
    );
    lookTarget.addScaledVector(lookDir, 5);
    this.camera.lookAt(lookTarget);
  }
}

export default ThirdPersonCamera;
