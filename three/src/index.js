import { animationController } from "./three/controllers/animation.js";
import { characterController } from "./three/controllers/character.js";
import { keyController } from "./three/controllers/key.js";
import { modeController } from "./three/controllers/mode.js";
import { moveController } from "./three/controllers/move.js";
import { rotationController } from "./three/controllers/rotation.js";
import { standardBox } from "./three/figures/box.js";
import { basicPlane } from "./three/figures/plane.js";
import { loadBot } from "./three/models/characters/bot/bot-loader.js";
import { Vector3 } from "./three/three.module.js";
import { perspectiveCamera } from "./three/tools/camera.js";
import { keyListener } from "./three/tools/key-listener.js";
import { ambientDirectionalLight } from "./three/tools/light.js";
import { recorder } from "./three/tools/recorder.js";
import { webGlRenderer } from "./three/tools/renderer.js";
import { resize } from "./three/tools/resize.js";
import { scene } from "./three/tools/scene.js";

const INTERACT_DISTANCE = 2.2;
const CUBE_BASE_Y = 1.0;

const statusEl = document.getElementById("scene-status");
const cubePromptEl = document.getElementById("cube-prompt");
const cubePromptLabelEl = document.getElementById("cube-prompt-label");
const cameraTarget = new Vector3();
const lookTarget = new Vector3();

let botCharacter = null;
let isNearCube = false;
let isCubeRotating = false;
let levitationTime = 0;

function updatePromptLabel() {
  if (cubePromptLabelEl) {
    cubePromptLabelEl.textContent = isCubeRotating ? "Detener cubo" : "Rotar cubo";
  }
}

function toggleCubeRotation() {
  if (!isNearCube) {
    return;
  }
  isCubeRotating = !isCubeRotating;
  updatePromptLabel();
}

standardBox.name = "main-cube";
standardBox.position.set(0, CUBE_BASE_Y, 2);

scene.add(ambientDirectionalLight);
scene.add(standardBox);
scene.add(basicPlane);

ambientDirectionalLight.position.set(0, 3, -5);
perspectiveCamera.position.set(0, 3, -3);
perspectiveCamera.lookAt(standardBox.position);

if (cubePromptEl) {
  cubePromptEl.addEventListener("click", toggleCubeRotation);
}

window.addEventListener("keydown", (event) => {
  if (!event.repeat && (event.key === "e" || event.key === "E")) {
    toggleCubeRotation();
  }
});

loadBot()
  .then((bot) => {
    botCharacter = bot;
    scene.add(bot);

    characterController.setCharacter(bot);
    characterController.add(keyController);
    characterController.add(moveController);
    characterController.add(animationController);
    characterController.add(modeController);
    characterController.add(rotationController);
    characterController.start();

    recorder.add((deltaTime) => {
      const { x, y, z } = bot.position;
      const yaw = bot.rotation.y;
      cameraTarget.set(x - Math.sin(yaw) * 3.5, y + 2.5, z - Math.cos(yaw) * 3.5);
      const smoothing = 1 - Math.exp(-8 * deltaTime);
      perspectiveCamera.position.lerp(cameraTarget, smoothing);
      lookTarget.set(x, y + 1, z);
      perspectiveCamera.lookAt(lookTarget);
    });

    if (statusEl) {
      statusEl.hidden = true;
    }
  })
  .catch(() => {
    if (statusEl) {
      statusEl.dataset.state = "error";
      statusEl.textContent = "Could not load 3D character. Reload to retry.";
    }
  });

recorder.add((deltaTime) => {
  levitationTime += deltaTime;
  standardBox.position.y = CUBE_BASE_Y + Math.sin(levitationTime * 2.4) * 0.15;

  if (isCubeRotating) {
    standardBox.rotation.y += 1.8 * deltaTime;
    standardBox.rotation.x += 0.6 * deltaTime;
  }

  if (botCharacter && cubePromptEl) {
    const distance = Math.hypot(
      botCharacter.position.x - standardBox.position.x,
      botCharacter.position.z - standardBox.position.z
    );
    const near = distance <= INTERACT_DISTANCE;
    if (near !== isNearCube) {
      isNearCube = near;
      cubePromptEl.hidden = !isNearCube;
    }
  }

  webGlRenderer.render(scene, perspectiveCamera);
});

resize.start(webGlRenderer);
recorder.start();
keyListener.start();
