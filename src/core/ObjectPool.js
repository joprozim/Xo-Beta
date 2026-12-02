/**
 * ObjectPool.js
 * Pool de objetos reutilizáveis para projéteis, partículas, números de dano e decals
 */

export class ObjectPool {
  constructor(factory, resetFn, initialSize = 20) {
    this.factory = factory;
    this.resetFn = resetFn;
    this.pool = [];
    this.active = new Set();

    for (let i = 0; i < initialSize; i++) {
      this.pool.push(this.factory());
    }
  }

  acquire(...args) {
    let obj;
    if (this.pool.length > 0) {
      obj = this.pool.pop();
    } else {
      obj = this.factory();
    }
    this.resetFn(obj, ...args);
    this.active.add(obj);
    return obj;
  }

  release(obj) {
    if (!this.active.has(obj)) return;
    this.active.delete(obj);
    this.pool.push(obj);
  }

  releaseAll() {
    for (const obj of this.active) {
      this.pool.push(obj);
    }
    this.active.clear();
  }

  get activeCount() {
    return this.active.size;
  }

  get poolSize() {
    return this.pool.length;
  }
}

export default ObjectPool;
