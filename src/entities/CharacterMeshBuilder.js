/**
 * CharacterMeshBuilder.js
 * Construtor procedural de bonecos articulados
 */

import * as THREE from 'three';

const SKIN_COLOR = 0xe0b090;
const SHIRT_COLOR = 0x2a5caa;
const PANTS_COLOR = 0x1e2433;
const BOOT_COLOR = 0x222222;
const HELMET_COLORS = [0xaacc99, 0x4488ff, 0xffaa00];
const VEST_COLORS = [0x88aa77, 0x3366cc, 0xdd9900];

export class CharacterMeshBuilder {
  static build(options = {}) {
    const shirtColor = options.shirtColor || SHIRT_COLOR;
    const group = new THREE.Group();
    group.name = 'Character';

    const skinMat = new THREE.MeshStandardMaterial({ color: SKIN_COLOR, roughness: 0.75, metalness: 0.05 });
    const shirtMat = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.7, metalness: 0.08 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: PANTS_COLOR, roughness: 0.8, metalness: 0.05 });
    const bootMat = new THREE.MeshStandardMaterial({ color: BOOT_COLOR, roughness: 0.6, metalness: 0.15 });

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.62, 0.24), shirtMat);
    torso.position.y = 1.18;
    torso.castShadow = true;
    torso.name = 'Torso';
    group.add(torso);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.28, 0.26), skinMat);
    head.position.y = 1.68;
    head.castShadow = true;
    head.name = 'Head';
    group.add(head);

    const eyeMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.4 });
    const leftEye = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, 0.04), eyeMat);
    leftEye.position.set(-0.07, 1.70, 0.13);
    group.add(leftEye);
    const rightEye = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, 0.04), eyeMat);
    rightEye.position.set(0.07, 1.70, 0.13);
    group.add(rightEye);

    const leftUpperArm = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.32, 0.11), shirtMat);
    leftUpperArm.position.set(-0.30, 1.28, 0);
    leftUpperArm.castShadow = true;
    leftUpperArm.name = 'LeftUpperArm';
    group.add(leftUpperArm);

    const leftForearm = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.30, 0.10), skinMat);
    leftForearm.position.set(-0.30, 0.98, 0);
    leftForearm.castShadow = true;
    leftForearm.name = 'LeftForearm';
    group.add(leftForearm);

    const rightUpperArm = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.32, 0.11), shirtMat);
    rightUpperArm.position.set(0.30, 1.28, 0);
    rightUpperArm.castShadow = true;
    rightUpperArm.name = 'RightUpperArm';
    group.add(rightUpperArm);

    const rightForearm = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.30, 0.10), skinMat);
    rightForearm.position.set(0.30, 0.98, 0);
    rightForearm.castShadow = true;
    rightForearm.name = 'RightForearm';
    group.add(rightForearm);

    const leftThigh = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.36, 0.14), pantsMat);
    leftThigh.position.set(-0.11, 0.72, 0);
    leftThigh.castShadow = true;
    leftThigh.name = 'LeftThigh';
    group.add(leftThigh);

    const leftShin = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.34, 0.12), pantsMat);
    leftShin.position.set(-0.11, 0.38, 0);
    leftShin.castShadow = true;
    leftShin.name = 'LeftShin';
    group.add(leftShin);

    const leftBoot = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.10, 0.18), bootMat);
    leftBoot.position.set(-0.11, 0.16, 0.02);
    leftBoot.castShadow = true;
    leftBoot.name = 'LeftBoot';
    group.add(leftBoot);

    const rightThigh = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.36, 0.14), pantsMat);
    rightThigh.position.set(0.11, 0.72, 0);
    rightThigh.castShadow = true;
    rightThigh.name = 'RightThigh';
    group.add(rightThigh);

    const rightShin = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.34, 0.12), pantsMat);
    rightShin.position.set(0.11, 0.38, 0);
    rightShin.castShadow = true;
    rightShin.name = 'RightShin';
    group.add(rightShin);

    const rightBoot = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.10, 0.18), bootMat);
    rightBoot.position.set(0.11, 0.16, 0.02);
    rightBoot.castShadow = true;
    rightBoot.name = 'RightBoot';
    group.add(rightBoot);

    const helmet = new THREE.Mesh(
      new THREE.BoxGeometry(0.30, 0.16, 0.30),
      new THREE.MeshStandardMaterial({ color: HELMET_COLORS[0], roughness: 0.5, metalness: 0.3 })
    );
    helmet.position.y = 1.82;
    helmet.visible = false;
    helmet.name = 'Helmet';
    helmet.castShadow = true;
    group.add(helmet);

    const vest = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.42, 0.28),
      new THREE.MeshStandardMaterial({ color: VEST_COLORS[0], roughness: 0.6, metalness: 0.2 })
    );
    vest.position.y = 1.22;
    vest.visible = false;
    vest.name = 'Vest';
    vest.castShadow = true;
    group.add(vest);

    const backpack = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.40, 0.16),
      new THREE.MeshStandardMaterial({ color: 0x445544, roughness: 0.7 })
    );
    backpack.position.set(0, 1.25, -0.20);
    backpack.visible = false;
    backpack.name = 'Backpack';
    backpack.castShadow = true;
    group.add(backpack);

    group.userData.parts = {
      head, torso, leftUpperArm, leftForearm, rightUpperArm, rightForearm,
      leftThigh, leftShin, rightThigh, rightShin, helmet, vest, backpack
    };

    group.userData.hitboxes = {
      head: { y: 1.68, radius: 0.16, height: 0.28 },
      body: { y: 1.15, radius: 0.28, height: 0.70 },
      legs: { y: 0.45, radius: 0.22, height: 0.80 }
    };

    return group;
  }

  static setHelmet(character, level) {
    const helmet = character.userData.parts.helmet;
    if (!helmet) return;
    if (level <= 0) { helmet.visible = false; return; }
    helmet.visible = true;
    helmet.material.color.setHex(HELMET_COLORS[Math.min(level - 1, 2)]);
  }

  static setVest(character, level) {
    const vest = character.userData.parts.vest;
    if (!vest) return;
    if (level <= 0) { vest.visible = false; return; }
    vest.visible = true;
    vest.material.color.setHex(VEST_COLORS[Math.min(level - 1, 2)]);
  }

  static setBackpack(character, level) {
    const bp = character.userData.parts.backpack;
    if (!bp) return;
    bp.visible = level > 0;
  }

  static animateWalk(character, time, speed = 1, isMoving = false) {
    const parts = character.userData.parts;
    if (!parts) return;

    if (!isMoving) {
      const breath = Math.sin(time * 2) * 0.015;
      parts.torso.position.y = 1.18 + breath;
      parts.head.position.y = 1.68 + breath;
      parts.leftUpperArm.rotation.x = Math.sin(time * 1.5) * 0.04;
      parts.rightUpperArm.rotation.x = Math.sin(time * 1.5 + 1) * 0.04;
      parts.leftThigh.rotation.x = 0;
      parts.rightThigh.rotation.x = 0;
      return;
    }

    const cycle = time * 8 * speed;
    const swing = Math.sin(cycle) * 0.45;
    const swingOpp = Math.sin(cycle + Math.PI) * 0.45;

    parts.leftThigh.rotation.x = swing;
    parts.rightThigh.rotation.x = swingOpp;
    parts.leftShin.rotation.x = Math.max(0, -swing * 0.6);
    parts.rightShin.rotation.x = Math.max(0, -swingOpp * 0.6);

    parts.leftUpperArm.rotation.x = swingOpp * 0.7;
    parts.rightUpperArm.rotation.x = swing * 0.7;
    parts.leftForearm.rotation.x = Math.min(0, swingOpp * 0.3);
    parts.rightForearm.rotation.x = Math.min(0, swing * 0.3);
  }

  static setPosture(character, posture) {
    const scaleY = posture === 'crouch' ? 0.72 : posture === 'prone' ? 0.28 : 1.0;
    character.scale.y = scaleY;
    if (posture === 'prone') {
      character.rotation.x = -Math.PI / 2 + 0.15;
    } else {
      character.rotation.x = 0;
    }
  }
}

export default CharacterMeshBuilder;
