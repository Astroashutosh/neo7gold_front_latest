import * as THREE from 'three';
import gsap from 'gsap';

export interface CameraControllerHandle {
  camera: THREE.PerspectiveCamera;
  focusOnObject: (obj: THREE.Object3D) => void;
  resetCamera: () => void;
  update: (dt: number, mouse: { x: number; y: number }, enableMouse: boolean, reducedMotion: boolean) => void;
  resize: (width: number, height: number) => void;
  dispose: () => void;
}

export function createCameraController(width: number, height: number, cameraRange = 4.2): CameraControllerHandle {
  const camera = new THREE.PerspectiveCamera(36, width / height, 0.5, 500);
  camera.position.set(0, 0, cameraRange);

  const lookTarget = new THREE.Vector3(0, 0, 0);
  const worldPos = new THREE.Vector3();
  let isFocused = false;

  const focusOnObject = (obj: THREE.Object3D) => {
    isFocused = true;
    obj.getWorldPosition(worldPos);

    gsap.killTweensOf(camera.position);
    gsap.killTweensOf(lookTarget);

    gsap.to(camera.position, {
      x: worldPos.x * 0.85,
      y: worldPos.y * 0.85,
      z: Math.max(2.1, worldPos.z + 2.4),
      duration: 1.0,
      ease: 'power2.inOut',
    });

    gsap.to(lookTarget, {
      x: worldPos.x * 0.65,
      y: worldPos.y * 0.65,
      z: worldPos.z * 0.5,
      duration: 1.0,
      ease: 'power2.inOut',
    });
  };

  const resetCamera = () => {
    isFocused = false;
    gsap.killTweensOf(camera.position);
    gsap.killTweensOf(lookTarget);

    gsap.to(camera.position, {
      x: 0,
      y: 0,
      z: cameraRange,
      duration: 1.0,
      ease: 'power4.inOut',
    });

    gsap.to(lookTarget, {
      x: 0,
      y: 0,
      z: 0,
      duration: 1.0,
      ease: 'power4.inOut',
    });
  };

  const update = (dt: number, mouse: { x: number; y: number }, enableMouse: boolean, reducedMotion: boolean) => {
    // Subtle camera depth parallax when not focused on a clicked object
    if (!isFocused && !gsap.isTweening(camera.position)) {
      const targetX = enableMouse && !reducedMotion ? mouse.x * 0.22 : 0;
      const targetY = enableMouse && !reducedMotion ? mouse.y * 0.14 : 0;
      const alpha = Math.min(1, dt * 3.5);
      camera.position.x += (targetX - camera.position.x) * alpha;
      camera.position.y += (targetY - camera.position.y) * alpha;
    }

    camera.lookAt(lookTarget);
  };

  const resize = (w: number, h: number) => {
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };

  const dispose = () => {
    gsap.killTweensOf(camera.position);
    gsap.killTweensOf(lookTarget);
  };

  return { camera, focusOnObject, resetCamera, update, resize, dispose };
}
