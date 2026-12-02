/**
 * TerrainGenerator.js
 * Malha de terreno 3D com relevo procedural (ruído multi-oitava)
 * e função getHeightAt(x, z) acessível globalmente
 */

import * as THREE from 'three';
import { GameConfig } from '../config/GameConfig.js';

export class TerrainGenerator {
  constructor(scene) {
    this.scene = scene;
    this.size = GameConfig.MAP_SIZE;
    this.segments = GameConfig.TERRAIN_SEGMENTS;
    this.mesh = null;
    this.heightData = null;
    this.seed = 42.137;
  }

  noise(x, z) {
    const s = this.seed;
    let value = 0;
    let amplitude = 1;
    let frequency = 1;
    let maxValue = 0;

    for (let i = 0; i < 5; i++) {
      const nx = x * frequency * 0.01 + s * (i + 1);
      const nz = z * frequency * 0.01 + s * (i + 2.7);
      value += Math.sin(nx) * Math.cos(nz) * amplitude;
      value += Math.sin(nx * 1.7 + 0.5) * Math.cos(nz * 0.9) * amplitude * 0.5;
      maxValue += amplitude * 1.5;
      amplitude *= 0.48;
      frequency *= 2.1;
    }

    return value / maxValue;
  }

  getHeightAt(x, z) {
    const half = this.size / 2;
    if (Math.abs(x) > half || Math.abs(z) > half) {
      return GameConfig.OCEAN_LEVEL - 2;
    }

    const distFromCenter = Math.sqrt(x * x + z * z);
    const edgeFactor = Math.max(0, (distFromCenter - half * 0.72) / (half * 0.28));
    const beachFalloff = Math.pow(edgeFactor, 1.8);

    let h = this.noise(x, z) * 18;

    const plateauNoise = this.noise(x * 0.3 + 100, z * 0.3 + 100);
    if (plateauNoise > 0.35) {
      h = THREE.MathUtils.lerp(h, 6 + plateauNoise * 4, 0.65);
    }

    const hill = this.noise(x * 0.4 - 50, z * 0.4 + 80);
    if (hill > 0.5) {
      h += (hill - 0.5) * 22;
    }

    h = THREE.MathUtils.lerp(h, -1.5, beachFalloff);

    if (beachFalloff < 0.9) {
      h = Math.max(h, 0.3);
    }

    return h;
  }

  generate() {
    const geo = new THREE.PlaneGeometry(
      this.size,
      this.size,
      this.segments,
      this.segments
    );

    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    this.heightData = new Float32Array((this.segments + 1) * (this.segments + 1));

    const half = this.size / 2;
    const step = this.size / this.segments;

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const h = this.getHeightAt(x, z);
      pos.setY(i, h);

      const ix = Math.round((x + half) / step);
      const iz = Math.round((z + half) / step);
      if (ix >= 0 && ix <= this.segments && iz >= 0 && iz <= this.segments) {
        this.heightData[iz * (this.segments + 1) + ix] = h;
      }

      let r, g, b;
      if (h < 0.5) {
        r = 0.76; g = 0.70; b = 0.50;
      } else if (h < 4) {
        r = 0.30; g = 0.52; b = 0.22;
      } else if (h < 12) {
        r = 0.25; g = 0.45; b = 0.18;
      } else if (h < 22) {
        r = 0.42; g = 0.38; b = 0.32;
      } else {
        r = 0.55; g = 0.55; b = 0.52;
      }

      const variation = (this.noise(x * 2, z * 2) * 0.08);
      r = Math.min(1, Math.max(0, r + variation));
      g = Math.min(1, Math.max(0, g + variation));
      b = Math.min(1, Math.max(0, b + variation * 0.5));

      colors[i * 3] = r;
      colors[i * 3 + 1] = g;
      colors[i * 3 + 2] = b;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.88,
      metalness: 0.04,
      flatShading: false
    });

    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.receiveShadow = true;
    this.mesh.castShadow = false;
    this.mesh.name = 'Terrain';
    this.scene.add(this.mesh);

    this._createOcean();
    return this.mesh;
  }

  _createOcean() {
    const oceanSize = this.size * 1.8;
    const oceanGeo = new THREE.PlaneGeometry(oceanSize, oceanSize, 1, 1);
    oceanGeo.rotateX(-Math.PI / 2);

    const oceanMat = new THREE.MeshStandardMaterial({
      color: 0x1a6a8a,
      roughness: 0.3,
      metalness: 0.2,
      transparent: true,
      opacity: 0.85
    });

    const ocean = new THREE.Mesh(oceanGeo, oceanMat);
    ocean.position.y = GameConfig.OCEAN_LEVEL - 0.5;
    ocean.receiveShadow = true;
    ocean.name = 'Ocean';
    this.scene.add(ocean);
  }

  getHeightAtFast(x, z) {
    if (!this.heightData) return this.getHeightAt(x, z);

    const half = this.size / 2;
    const step = this.size / this.segments;
    const fx = (x + half) / step;
    const fz = (z + half) / step;

    const ix = Math.floor(fx);
    const iz = Math.floor(fz);

    if (ix < 0 || iz < 0 || ix >= this.segments || iz >= this.segments) {
      return this.getHeightAt(x, z);
    }

    const tx = fx - ix;
    const tz = fz - iz;
    const row = this.segments + 1;

    const h00 = this.heightData[iz * row + ix];
    const h10 = this.heightData[iz * row + ix + 1];
    const h01 = this.heightData[(iz + 1) * row + ix];
    const h11 = this.heightData[(iz + 1) * row + ix + 1];

    const h0 = h00 * (1 - tx) + h10 * tx;
    const h1 = h01 * (1 - tx) + h11 * tx;
    return h0 * (1 - tz) + h1 * tz;
  }

  dispose() {
    if (this.mesh) {
      this.mesh.geometry.dispose();
      this.mesh.material.dispose();
      this.scene.remove(this.mesh);
    }
  }
}

export default TerrainGenerator;
