import * as THREE from 'three';
import type { CameraControllerHandle } from './CameraController';

export interface RaycasterHandle {
  handlePointerDown: (clientX: number, clientY: number) => void;
  clearSelection: () => void;
  dispose: () => void;
}

export function createRaycasterInteraction(
  container: HTMLElement,
  cameraController: CameraControllerHandle,
  meshes: THREE.Mesh[]
): RaycasterHandle {
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let selectedMesh: THREE.Mesh | null = null;

  const setHighlight = (mesh: THREE.Mesh, active: boolean) => {
    const mat = mesh.material as THREE.MeshStandardMaterial;
    if (!mat || !mat.emissive) return;
    if (active) {
      mat.emissive.setHex(0xd4af37);
      mat.emissiveIntensity = 0.85;
    } else {
      mat.emissive.setHex(mesh.userData.baseEmissive ?? 0x000000);
      mat.emissiveIntensity = 0;
    }
  };

  const clearSelection = () => {
    if (selectedMesh) {
      setHighlight(selectedMesh, false);
      selectedMesh = null;
    }
    cameraController.resetCamera();
  };

  const handlePointerDown = (clientX: number, clientY: number) => {
    const rect = container.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;

    raycaster.setFromCamera(pointer, cameraController.camera);
    const hits = raycaster.intersectObjects(meshes, false);

    if (hits.length > 0) {
      const hitMesh = hits[0].object as THREE.Mesh;
      if (selectedMesh !== hitMesh) {
        if (selectedMesh) {
          setHighlight(selectedMesh, false);
        }
        selectedMesh = hitMesh;
        setHighlight(selectedMesh, true);
        cameraController.focusOnObject(selectedMesh);
      } else {
        clearSelection();
      }
    } else if (selectedMesh) {
      clearSelection();
    }
  };

  const dispose = () => {
    if (selectedMesh) {
      setHighlight(selectedMesh, false);
      selectedMesh = null;
    }
  };

  return { handlePointerDown, clearSelection, dispose };
}
