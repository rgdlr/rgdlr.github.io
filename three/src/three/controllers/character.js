import { recorder } from "../tools/recorder.js";

export class CharacterController {
  character;
  state;
  controllers;

  constructor() {
    this.character = null;
    this.state = {};
    this.controllers = {};
  }

  setCharacter(character) {
    this.character = character;
  }

  add(controller) {
    this.controllers[controller.constructor.name] = controller;
  }

  remove(controller) {
    delete this.controllers[controller.constructor.name];
  }

  start() {
    if (!this.character) {
      return;
    }
    Object.keys(this.controllers).forEach((key) => {
      this.controllers[key].init(this);
    });
    recorder.add(this.tick);
  }

  tick = (deltaTime) => {
    Object.keys(this.controllers).forEach((key) => {
      this.controllers[key].tick(deltaTime);
    });
  };
}

export const characterController = new CharacterController();
