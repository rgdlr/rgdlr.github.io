export const mode = {
  IDLE: 0,
  STEALTH: 1,
  RUNNER: 2,
  SHOOTER: 3,
};

export class ModeController {
  constructor() {
    this.state = null;
  }

  init(characterController) {
    this.state = characterController.state;
    this.state.mode = mode.IDLE;
  }

  tick() {}
}

export const modeController = new ModeController();
