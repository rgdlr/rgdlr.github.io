import { animationBehavior } from "../animations/animation-behavior.js";
import { TransitionHandler } from "../animations/transition-handler.js";
import { mode } from "./mode.js";

const IDLE_ACTIONS = {
  strafeLeft: animationBehavior.strafeLeft,
  strafeRight: animationBehavior.strafeRight,
  runForward: animationBehavior.runForward,
  runBackward: animationBehavior.runBackward,
  idle: animationBehavior.idle,
};

const SHOOTER_ACTIONS = {
  strafeLeft: animationBehavior.shooterStrafeLeft,
  strafeRight: animationBehavior.shooterStrafeRight,
  runForward: animationBehavior.shooterRunForward,
  runBackward: animationBehavior.shooterRunBackward,
  idle: animationBehavior.shooterIdle,
};

export class AnimationController {
  state;
  transitionHandler;

  constructor() {
    this.state = null;
    this.transitionHandler = null;
  }

  init(characterController) {
    this.state = characterController.state;
    if (!this.transitionHandler) {
      this.transitionHandler = new TransitionHandler(characterController.character);
    }
    this.transitionHandler.start();
  }

  stop() {
    if (this.transitionHandler) {
      this.transitionHandler.stop();
    }
  }

  tick() {
    const speed = 1.2;
    const actions = this.state.mode === mode.SHOOTER ? SHOOTER_ACTIONS : IDLE_ACTIONS;
    const { x, y } = this.state.translation;

    if (x === 1) {
      this.transitionHandler.action(actions.strafeLeft, speed);
    } else if (x === -1) {
      this.transitionHandler.action(actions.strafeRight, speed);
    } else if (y === 1) {
      this.transitionHandler.action(actions.runForward, speed);
    } else if (y === -1) {
      this.transitionHandler.action(actions.runBackward, speed);
    } else {
      this.transitionHandler.action(actions.idle);
    }
  }
}

export const animationController = new AnimationController();
