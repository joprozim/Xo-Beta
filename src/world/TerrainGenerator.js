/**
 * TerrainGenerator.js
 */
import * as THREE from 'three';
import { GameConfig } from '../config/GameConfig.js';

export class TerrainGenerator {
  constructor(scene) {
    this.scene = scene;
    this.size = GameConfig.MAP_SIZE;
    const isMobile = typeof window !== 'undefined' && ('ontouchstart' in window || navigator.maxTouchPoints > 0);
    this.segments = isMobile ? 48 : GameConfig.TERRAIN_SEGMENTS;
    this.mesh = null;
    this.heightData = null;
  }

  generate() {
    const geo = new THREE.PlaneGeometry(this.size, this.size, this.segments, this.segments);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position;
    this.heightData = new Float32Array((this.segments + 1) * (this.segments + 1));
    const step = this.size / this.segments;
    const half = this.size / 2;

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const h = this._height(x, z);
      pos.setY(i, h);
      const ix = Math.round((x + half) / step);
      const iz = Math.round((z + half) / step);
      if (ix >= 0 && ix <= this.segments && iz >= 0 && iz <= this.segments) {
        this.heightData[iz * (this.segments + 1) + ix] = h;
      }
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();

    // vertex colors simples
    const colors = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      let r, g, b;
      if (y < 1.5) { r = 0.76; g = 0.70; b = 0.50; }
      else if (y < 12) { r = 0.28; g = 0.55; b = 0.22; }
      else if (y < 28) { r = 0.35; g = 0.45; b = 0.28; }
      else { r = 0.75; g = 0.75; b = 0.78; }
      colors[i*3] = r; colors[i*3+1] = g; colors[i*3+2] = b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.receiveShadow = true;
    this.scene.add(this.mesh);

    // chão oceano simples
    const ocean = new THREE.Mesh(
      new THREE.PlaneGeometry(this.size * 2, this.size * 2),
      new THREE.MeshBasicMaterial({ color: 0x1a6a9a, transparent: true, opacity: 0.7 })
    );
    ocean.rotation.x = -Math.PI / 2;
    ocean.position.y = GameConfig.OCEAN_LEVEL - 0.5;
    this.scene.add(ocean);

    return this.mesh;
  }

  _height(x, z) {
    const n1 = Math.sin(x * 0.02) * Math.cos(z * 0.02) * 8;
    const n2 = Math.sin(x * 0.05 + 1.3) * Math.cos(z * 0.04) * 4;
    const n3 = Math.sin(x * 0.01) * Math.sin(z * 0.015) * 14;
    const island = Math.max(0, 1 - Math.sqrt(x*x + z*z) / (this.size * 0.42));
    return Math.max(0.2, (n1 + n2 + n3 + 6) * island);
  }

  getHeightAt(x, z) {
    return this.getHeightAtFast(x, z);
  }

  getHeightAtFast(x, z) {
    if (!this.heightData) return this._height(x, z);
    const half = this.size / 2;
    const step = this.size / this.segments;
    const fx = (x + half) / step;
    const fz = (z + half) / step;
    const ix = Math.floor(fx);
    const iz = Math.floor(fz);
    if (ix < 0 || iz < 0 || ix >= this.segments || iz >= this.segments) {
      return this._height(x, z);
    }
    const tx = fx - ix, tz = fz - iz;
    const row = this.segments + 1;
    const h00 = this.heightData[iz * row + ix];
    const h10 = this.heightData[iz * row + ix + 1];
    const h01 = this.heightData[(iz + 1) * row + ix];
    const h11 = this.heightData[(iz + 1) * row + ix + 1];
    const h0 = h00 * (1 - tx) + h10 * tx;
    const h1 = h01 * (1 - tx) + h11 * tx;
    return h0 * (1 - tz) + h1 * tz;
  }
}

export default TerrainGenerator;
