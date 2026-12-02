/**
 * ThirdPersonCamera.js
 * Câmera sobre o ombro direito, colisão de câmera com paredes,
 * Zoom ADS e Shake de disparo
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
    this.lookAtOffset = new THREE.Vector3(0, 1.45, 0);

    this.fovDefault = GameConfig.CAMERA_FOV_DEFAULT;
    this.fovAds = GameConfig.CAMERA_FOV_ADS;
    this.currentFov = this.fovDefault;
    this.isAds = false;
    this.targetFov = this.fovDefault;

    this.shakeIntensity = 0;
    this.shakeDecay = 5;

    this.raycaster = new THREE.Raycaster();
    this.minDistance = 0.6;
    this.collisionLayers = [];
  }

  setCollisionMeshes(meshes) {
    this.collisionLayers = meshes;
  }

  setAds(active, sniper = false) {
    this.isAds = active;
    this.targetFov = active
      ? (sniper ? GameConfig.CAMERA_FOV_SNIPER : this.fovAds)
      : this.fovDefault;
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

    if (this.isAds) {
      desiredOffset.x = 0.45;
      desiredOffset.y = 1.55;
      desiredOffset.z = -1.6;
    }

    if (player.posture === 'crouch') {
      desiredOffset.y -= 0.45;
    } else if (player.posture === 'prone') {
      desiredOffset.y = 0.55;
      desiredOffset.z = -2.2;
    }

    if (player.isFalling) {
      desiredOffset.set(0, 2.5, -6);
      if (player.parachuteOpen) {
        desiredOffset.set(0.3, 2.0, -5);
      }
    }

    this.currentOffset.lerp(desiredOffset, 6 * delta);

    const yaw = player.yaw;
    const pitch = player.pitch;

    const cosYaw = Math.cos(yaw);
    const sinYaw = Math.sin(yaw);
    const cosPitch = Math.cos(pitch);
    const sinPitch = Math.sin(pitch);

    const ox = this.currentOffset.x;
    const oy = this.currentOffset.y;
    const oz = this.currentOffset.z;

    const pitchedY = oy * cosPitch - oz * sinPitch;
    const pitchedZ = oy * sinPitch + oz * cosPitch;

    const worldOffset = new THREE.Vector3(
      ox * cosYaw + pitchedZ * sinYaw,
      pitchedY,
      -ox * sinYaw + pitchedZ * cosYaw
    );

    const eyePos = player.getEyePosition();
    let desiredCamPos = eyePos.clone().add(worldOffset);

    const direction = desiredCamPos.clone().sub(eyePos);
    const distance = direction.length();

    if (distance > 0.01 && this.collisionLayers.length > 0) {
      direction.normalize();
      this.raycaster.set(eyePos, direction);
      this.raycaster.far = distance;

      const hits = this.raycaster.intersectObjects(this.collisionLayers, true);
      if (hits.length > 0) {
        const hitDist = Math.max(this.minDistance, hits[0].distance - 0.15);
        desiredCamPos = eyePos.clone().addScaledVector(direction, hitDist);
      }
    }

    const groundH = this.terrain.getHeightAtFast(desiredCamPos.x, desiredCamPos.z);
    if (desiredCamPos.y < groundH + 0.4) {
      desiredCamPos.y = groundH + 0.4;
    }

    if (this.shakeIntensity > 0.001) {
      desiredCamPos.x += (Math.random() - 0.5) * this.shakeIntensity;
      desiredCamPos.y += (Math.random() - 0.5) * this.shakeIntensity;
      desiredCamPos.z += (Math.random() - 0.5) * this.shakeIntensity;
      this.shakeIntensity *= Math.exp(-this.shakeDecay * delta);
    } else {
      this.shakeIntensity = 0;
    }

    this.camera.position.lerp(desiredCamPos, 12 * delta);

    const lookTarget = eyePos.clone();
    lookTarget.y += this.isAds ? 0.05 : 0.1;

    const lookDir = new THREE.Vector3(
      -Math.sin(yaw) * Math.cos(pitch),
      Math.sin(pitch),
      -Math.cos(yaw) * Math.cos(pitch)
    );
    lookTarget.addScaledVector(lookDir, 5);

    this.camera.lookAt(lookTarget);
  }
}

export default ThirdPersonCamera;
