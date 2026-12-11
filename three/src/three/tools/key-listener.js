export class KeyListener {
  keys;
  caster;
  #boundControlButtons;
  #dragging;
  #activePointerId;
  #lastPointerX;
  #dragDeltaX;

  constructor(caster) {
    this.keys = {};
    this.caster = caster || (() => {});
    this.#boundControlButtons = [];
    this.#dragging = false;
    this.#activePointerId = null;
    this.#lastPointerX = 0;
    this.#dragDeltaX = 0;
  }

  setCaster(caster) {
    this.caster = caster;
  }

  setKeyState(key, pressed) {
    if (!key || Boolean(this.keys[key]) === pressed) {
      return;
    }
    this.keys[key] = pressed;
    this.caster([key, pressed, this.keys]);
  }

  keyDown = (event) => {
    this.setKeyState(event.key, true);
  };

  keyUp = (event) => {
    this.setKeyState(event.key, false);
  };

  clearKeys = () => {
    Object.keys(this.keys).forEach((key) => {
      if (this.keys[key]) {
        this.keys[key] = false;
      }
    });
    this.#dragging = false;
    this.#activePointerId = null;
  };

  #handleControlDown = (event) => {
    const key = event.currentTarget.dataset.key;
    event.preventDefault();
    event.stopPropagation();
    this.setKeyState(key, true);
  };

  #handleControlUp = (event) => {
    const key = event.currentTarget.dataset.key;
    event.stopPropagation();
    this.setKeyState(key, false);
  };

  #handleScenePointerDown = (event) => {
    if (event.target.closest(".controls, .header")) {
      return;
    }
    if (event.button !== 0 && event.pointerType === "mouse") {
      return;
    }
    this.#dragging = true;
    this.#activePointerId = event.pointerId;
    this.#lastPointerX = event.clientX;
  };

  #handleScenePointerMove = (event) => {
    if (!this.#dragging || event.pointerId !== this.#activePointerId) {
      return;
    }
    this.#dragDeltaX += event.clientX - this.#lastPointerX;
    this.#lastPointerX = event.clientX;
  };

  #handleScenePointerUp = (event) => {
    if (event.pointerId !== this.#activePointerId) {
      return;
    }
    this.#dragging = false;
    this.#activePointerId = null;
  };

  consumeDragX() {
    const delta = this.#dragDeltaX;
    this.#dragDeltaX = 0;
    return delta;
  }

  isPressed(keys) {
    return Array.isArray(keys) ? keys.some((key) => this.keys[key]) : Boolean(this.keys[keys]);
  }

  start() {
    this.stop();
    window.addEventListener("keydown", this.keyDown);
    window.addEventListener("keyup", this.keyUp);
    window.addEventListener("blur", this.clearKeys);
    window.addEventListener("pointerdown", this.#handleScenePointerDown);
    window.addEventListener("pointermove", this.#handleScenePointerMove);
    window.addEventListener("pointerup", this.#handleScenePointerUp);
    window.addEventListener("pointercancel", this.#handleScenePointerUp);

    const buttons = document.querySelectorAll(".controls__movement[data-key]");
    buttons.forEach((button) => {
      button.addEventListener("pointerdown", this.#handleControlDown);
      button.addEventListener("pointerup", this.#handleControlUp);
      button.addEventListener("pointercancel", this.#handleControlUp);
      button.addEventListener("pointerleave", this.#handleControlUp);
      this.#boundControlButtons.push(button);
    });
  }

  stop() {
    window.removeEventListener("keydown", this.keyDown);
    window.removeEventListener("keyup", this.keyUp);
    window.removeEventListener("blur", this.clearKeys);
    window.removeEventListener("pointerdown", this.#handleScenePointerDown);
    window.removeEventListener("pointermove", this.#handleScenePointerMove);
    window.removeEventListener("pointerup", this.#handleScenePointerUp);
    window.removeEventListener("pointercancel", this.#handleScenePointerUp);

    this.#boundControlButtons.forEach((button) => {
      button.removeEventListener("pointerdown", this.#handleControlDown);
      button.removeEventListener("pointerup", this.#handleControlUp);
      button.removeEventListener("pointercancel", this.#handleControlUp);
      button.removeEventListener("pointerleave", this.#handleControlUp);
    });
    this.#boundControlButtons = [];
  }
}

export const keyListener = new KeyListener();
