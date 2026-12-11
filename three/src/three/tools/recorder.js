export class Recorder {
  #running;
  #callbacks;
  #lastTime;
  #frameId;

  constructor() {
    this.#running = false;
    this.#callbacks = [];
    this.#lastTime = 0;
    this.#frameId = null;
    document.addEventListener("visibilitychange", this.#handleVisibilityChange);
  }

  #handleVisibilityChange = () => {
    if (!document.hidden && this.#running) {
      this.#lastTime = performance.now();
    }
  };

  add(callback) {
    if (this.#callbacks.includes(callback)) {
      return;
    }
    this.#callbacks.push(callback);
  }

  remove(callback) {
    const index = this.#callbacks.indexOf(callback);
    if (index > -1) {
      this.#callbacks.splice(index, 1);
    }
  }

  run = (now = performance.now()) => {
    if (!this.#running) {
      return;
    }
    if (!document.hidden) {
      const rawDelta = (now - this.#lastTime) / 1000;
      const deltaTime = Math.min(Math.max(rawDelta, 0), 0.1);
      this.#lastTime = now;
      this.#callbacks.forEach((callback) => callback(deltaTime));
    }
    this.#frameId = window.requestAnimationFrame(this.run);
  };

  start() {
    if (this.#running) {
      return;
    }
    this.#running = true;
    this.#lastTime = performance.now();
    this.#frameId = window.requestAnimationFrame(this.run);
  }

  stop() {
    this.#running = false;
    if (this.#frameId !== null) {
      window.cancelAnimationFrame(this.#frameId);
      this.#frameId = null;
    }
  }
}

export const recorder = new Recorder();
