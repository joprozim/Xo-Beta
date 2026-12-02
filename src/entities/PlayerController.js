/**
 * PlayerController.js
 * Física do jogador, estados de postura, Sprint, Pulo e Paraquedas
 */

import * as THREE from 'three';
import { GameConfig } from '../config/GameConfig.js';
import { inputManager } from '../core/InputManager.js';
import { CharacterMeshBuilder } from './CharacterMeshBuilder.js';
import { eventBus } from '../core/EventBus.js';

export class PlayerController {
  constructor(scene, terrain) {
    this.scene = scene;
    this.terrain = terrain;

    this.mesh = CharacterMeshBuilder.build({ shirtColor: 0x2a5caa, isPlayer: true });
    this.scene.add(this.mesh);

    this.position = new THREE.Vector3(0, 10, 0);
    this.velocity = new THREE.Vector3();
    this.yaw = 0;
    this.pitch = 0;
    this.onGround = false;
    this.posture = 'stand';
    this.isSprinting = false;
    this.isAlive = true;

    this.hp = GameConfig.PLAYER_MAX_HP;
    this.ep = GameConfig.PLAYER_MAX_EP;
    this.maxHp = GameConfig.PLAYER_MAX_HP;
    this.maxEp = GameConfig.PLAYER_MAX_EP;

    this.isFalling = false;
    this.hasParachute = false;
    this.parachuteOpen = false;

    this.epRegenTimer = 0;
    this.jumpCooldown = 0;
    this.currentHeight = GameConfig.PLAYER_HEIGHT_STAND;

    this.mesh.position.copy(this.position);
  }

  land() {
    this.isFalling = false;
    this.parachuteOpen = false;
    this.hasParachute = false;
    this.velocity.y = 0;
    this.onGround = true;
  }

  startFreefall(startPos, startYaw) {
    this.position.copy(startPos);
    this.yaw = startYaw;
    this.isFalling = true;
    this.hasParachute = true;
    this.parachuteOpen = false;
    this.velocity.set(0, -5, 0);
    this.onGround = false;
    this.mesh.position.copy(this.position);
  }

  update(delta) {
    if (!this.isAlive) return;

    this.jumpCooldown = Math.max(0, this.jumpCooldown - delta);

    if (inputManager.pointerLocked) {
      this.yaw -= inputManager.mouse.dx * GameConfig.CAMERA_SENSITIVITY_BASE;
      this.pitch -= inputManager.mouse.dy * GameConfig.CAMERA_SENSITIVITY_BASE;
      this.pitch = THREE.MathUtils.clamp(this.pitch, -1.25, 1.25);
    }

    this._updatePosture();

    if (this.isFalling) {
      this._updateFreefall(delta);
    } else {
      this._updateGroundMovement(delta);
    }

    if (!this.isFalling || this.parachuteOpen) {
      this.velocity.y += GameConfig.GRAVITY * delta;
    }

    this.position.addScaledVector(this.velocity, delta);

    const groundH = this.terrain.getHeightAtFast(this.position.x, this.position.z);
    if (this.position.y <= groundH + 0.05) {
      this.position.y = groundH;
      this.velocity.y = Math.max(0, this.velocity.y);
      this.onGround = true;
      if (this.isFalling) this.land();
    } else {
      this.onGround = false;
    }

    const half = GameConfig.MAP_SIZE / 2 - 5;
    this.position.x = THREE.MathUtils.clamp(this.position.x, -half, half);
    this.position.z = THREE.MathUtils.clamp(this.position.z, -half, half);

    this._updateRegen(delta);

    this.mesh.position.copy(this.position);
    this.mesh.rotation.y = this.yaw;

    const isMoving = this.velocity.lengthSq() > 0.5 && this.onGround;
    const animSpeed = this.isSprinting ? 1.4 : 1.0;
    CharacterMeshBuilder.animateWalk(this.mesh, performance.now() * 0.001, animSpeed, isMoving);
    CharacterMeshBuilder.setPosture(this.mesh, this.posture);
  }

  _updatePosture() {
    if (this.isFalling) {
      this.posture = 'stand';
      this.currentHeight = GameConfig.PLAYER_HEIGHT_STAND;
      return;
    }

    if (inputManager.prone && this.onGround) {
      this.posture = 'prone';
      this.currentHeight = GameConfig.PLAYER_HEIGHT_PRONE;
    } else if (inputManager.crouch && this.onGround) {
      this.posture = 'crouch';
      this.currentHeight = GameConfig.PLAYER_HEIGHT_CROUCH;
    } else {
      this.posture = 'stand';
      this.currentHeight = GameConfig.PLAYER_HEIGHT_STAND;
    }

    if (inputManager.jump && this.posture === 'prone') {
      this.posture = 'stand';
      this.currentHeight = GameConfig.PLAYER_HEIGHT_STAND;
    }
  }

  _updateGroundMovement(delta) {
    const inputDir = new THREE.Vector3();
    if (inputManager.forward) inputDir.z -= 1;
    if (inputManager.backward) inputDir.z += 1;
    if (inputManager.left) inputDir.x -= 1;
    if (inputManager.right) inputDir.x += 1;

    if (inputDir.lengthSq() > 0) {
      inputDir.normalize();
      const sin = Math.sin(this.yaw);
      const cos = Math.cos(this.yaw);
      const worldDir = new THREE.Vector3(
        inputDir.x * cos + inputDir.z * sin,
        0,
        -inputDir.x * sin + inputDir.z * cos
      );

      let speed = GameConfig.PLAYER_SPEED_WALK;
      this.isSprinting = false;

      if (this.posture === 'prone') {
        speed = GameConfig.PLAYER_SPEED_PRONE;
      } else if (this.posture === 'crouch') {
        speed = GameConfig.PLAYER_SPEED_CROUCH;
      } else if (inputManager.sprint && inputManager.forward) {
        speed = GameConfig.PLAYER_SPEED_SPRINT;
        this.isSprinting = true;
      }

      this.velocity.x = worldDir.x * speed;
      this.velocity.z = worldDir.z * speed;
    } else {
      this.velocity.x *= 0.8;
      this.velocity.z *= 0.8;
      if (Math.abs(this.velocity.x) < 0.01) this.velocity.x = 0;
      if (Math.abs(this.velocity.z) < 0.01) this.velocity.z = 0;
      this.isSprinting = false;
    }

    if (inputManager.jump && this.onGround && this.jumpCooldown <= 0 && this.posture === 'stand') {
      this.velocity.y = GameConfig.PLAYER_JUMP_FORCE;
      this.onGround = false;
      this.jumpCooldown = 0.35;
    }
  }

  _updateFreefall(delta) {
    const inputDir = new THREE.Vector3();
    if (inputManager.forward) inputDir.z -= 1;
    if (inputManager.backward) inputDir.z += 1;
    if (inputManager.left) inputDir.x -= 1;
    if (inputManager.right) inputDir.x += 1;

    if (inputDir.lengthSq() > 0) {
      inputDir.normalize();
      const sin = Math.sin(this.yaw);
      const cos = Math.cos(this.yaw);
      const worldDir = new THREE.Vector3(
        inputDir.x * cos + inputDir.z * sin,
        0,
        -inputDir.x * sin + inputDir.z * cos
      );

      if (inputManager.forward) {
        this.velocity.y = Math.max(this.velocity.y - 25 * delta, -GameConfig.FREEFALL_MAX_SPEED);
        this.velocity.x += worldDir.x * 18 * delta;
        this.velocity.z += worldDir.z * 18 * delta;
      } else {
        this.velocity.x += worldDir.x * 12 * delta;
        this.velocity.z += worldDir.z * 12 * delta;
      }
    }

    const groundH = this.terrain.getHeightAtFast(this.position.x, this.position.z);
    const heightAboveGround = this.position.y - groundH;

    if (!this.parachuteOpen && this.hasParachute) {
      if (heightAboveGround <= GameConfig.PARACHUTE_OPEN_HEIGHT || inputManager.jump) {
        this.parachuteOpen = true;
        eventBus.emit('PARACHUTE_OPEN');
      }
    }

    if (this.parachuteOpen) {
      this.velocity.y = THREE.MathUtils.lerp(this.velocity.y, -GameConfig.PARACHUTE_SPEED, 3 * delta);
      this.velocity.x *= 0.98;
      this.velocity.z *= 0.98;
    } else {
      this.velocity.y = Math.max(this.velocity.y + GameConfig.GRAVITY * 1.4 * delta, -GameConfig.FREEFALL_MAX_SPEED);
    }
  }

  _updateRegen(delta) {
    if (this.ep > 0 && this.hp < this.maxHp) {
      this.epRegenTimer += delta;
      if (this.epRegenTimer >= 1.0) {
        this.epRegenTimer = 0;
        const amount = Math.min(GameConfig.EP_TO_HP_RATE, this.ep, this.maxHp - this.hp);
        this.ep -= amount;
        this.hp += amount;
        eventBus.emit('PLAYER_STATS_CHANGED', { hp: this.hp, ep: this.ep });
      }
    }
  }

  takeDamage(amount, isHeadshot = false) {
    if (!this.isAlive) return 0;
    this.hp = Math.max(0, this.hp - amount);
    eventBus.emit('PLAYER_STATS_CHANGED', { hp: this.hp, ep: this.ep });
    eventBus.emit('PLAYER_DAMAGED', { amount, isHeadshot });
    if (this.hp <= 0) {
      this.isAlive = false;
      eventBus.emit('PLAYER_DIED');
    }
    return amount;
  }

  getEyePosition() {
    const eyeHeight = this.posture === 'prone' ? 0.25 :
                      this.posture === 'crouch' ? 0.85 : 1.65;
    return new THREE.Vector3(
      this.position.x,
      this.position.y + eyeHeight,
      this.position.z
    );
  }

  getForward() {
    return new THREE.Vector3(
      -Math.sin(this.yaw),
      0,
      -Math.cos(this.yaw)
    );
  }
}

export default PlayerController;
