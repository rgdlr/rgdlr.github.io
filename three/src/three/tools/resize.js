import { perspectiveCamera } from "./camera.js";

export class Resize {
  #renderer;
  #boundResize;

  constructor() {
    this.#boundResize = this.resize.bind(this);
  }

  start(renderer) {
    this.#renderer = renderer;
    window.addEventListener("resize", this.#boundResize);
  }

  stop() {
    window.removeEventListener("resize", this.#boundResize);
  }

  resize() {
    perspectiveCamera.aspect = window.innerWidth / window.innerHeight;
    perspectiveCamera.updateProjectionMatrix();
    this.#renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.#renderer.setSize(window.innerWidth, window.innerHeight);
  }
}

export const resize = new Resize();
