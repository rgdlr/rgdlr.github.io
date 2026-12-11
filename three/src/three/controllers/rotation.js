import { keyListener } from "../tools/key-listener.js";

export class RotationController {
  stateRotation;
  characterRotation;
  rotationSpeed;
  dragSensitivity;

  constructor() {
    this.stateRotation = null;
    this.characterRotation = null;
    this.rotationSpeed = 3;
    this.dragSensitivity = 0.008;
  }

  init(characterController) {
    this.stateRotation = characterController.state.rotation;
    this.characterRotation = characterController.character.rotation;
  }

  tick(deltaTime = 1 / 60) {
    const dragX = keyListener.consumeDragX();
    if (dragX !== 0) {
      this.characterRotation.y -= dragX * this.dragSensitivity;
    }
    if (this.stateRotation.y !== 0) {
      this.characterRotation.y += this.stateRotation.y * this.rotationSpeed * deltaTime;
    }
  }
}

export const rotationController = new RotationController();
