export class MoveController {
  state;
  character;
  speed;

  constructor() {
    this.state = null;
    this.character = null;
    this.speed = 3;
  }

  init(characterController) {
    this.state = characterController.state;
    this.character = characterController.character;
  }

  tick(deltaTime = 1 / 60) {
    const { x, y } = this.state.translation;
    if (x === 0 && y === 0) {
      return;
    }
    const { position, rotation } = this.character;
    const length = Math.hypot(x, y);
    const step = (this.speed * deltaTime) / length;

    const forwardX = Math.sin(rotation.y);
    const forwardZ = Math.cos(rotation.y);
    const strafeX = Math.sin(rotation.y + Math.PI / 2);
    const strafeZ = Math.cos(rotation.y + Math.PI / 2);

    position.x += (forwardX * y + strafeX * x) * step;
    position.z += (forwardZ * y + strafeZ * x) * step;
  }
}

export const moveController = new MoveController();
