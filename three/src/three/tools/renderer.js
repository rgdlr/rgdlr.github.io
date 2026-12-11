import { WebGLRenderer } from "../three.module.js";

export const webGlRenderer = new WebGLRenderer({ antialias: true });
export const webGlCanvas = webGlRenderer.domElement;

webGlRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
webGlRenderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(webGlCanvas);
