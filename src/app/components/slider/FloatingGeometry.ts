import * as THREE from 'three';

export interface FloatingGeometryHandle {
  parallaxGroup: THREE.Group;
  autoGroup: THREE.Group;
  meshes: THREE.Mesh[];
  update: (
    dt: number,
    elapsed: number,
    mouse: { x: number; y: number },
    enableMouse: boolean,
    reducedMotion: boolean
  ) => void;
  dispose: () => void;
}

interface CubeMeta {
  mesh: THREE.Mesh;
  posX: number;
  posY: number;
  posZ: number;
  rotSpeedX: number;
  rotSpeedY: number;
  rotSpeedZ: number;
  depthFactor: number;
}

function mathRandom(num = 1): number {
  return -Math.random() * num + Math.random() * num;
}

/**
 * Recreates the CodePen's 30 floating Icosahedron objects with NEOS7 Gold
 * charcoal, obsidian, and dark bronze materials, independent 360-degree XYZ
 * rotation, delta-time animation, and depth-based mouse parallax.
 */
export function createFloatingGeometry(count: number): FloatingGeometryHandle {
  const parallaxGroup = new THREE.Group();
  const autoGroup = new THREE.Group();
  parallaxGroup.add(autoGroup);

  const geometry = new THREE.IcosahedronGeometry(1, 0);
  const basePalette = [
    { color: 0x111111, roughness: 0.35, metalness: 0.72 }, // Deep Charcoal
    { color: 0x0a0908, roughness: 0.28, metalness: 0.82 }, // Obsidian Black
    { color: 0x241a10, roughness: 0.38, metalness: 0.78 }, // Dark Bronze
    { color: 0x1a150e, roughness: 0.32, metalness: 0.76 }, // Warm Charcoal Bronze
  ];

  const meshes: THREE.Mesh[] = [];
  const cubes: CubeMeta[] = [];

  for (let i = 0; i < count; i++) {
    const style = basePalette[i % basePalette.length];
    // Each mesh gets its own material instance so Raycaster selection can highlight individually
    const material = new THREE.MeshStandardMaterial({
      color: style.color,
      roughness: style.roughness,
      metalness: style.metalness,
      flatShading: true,
      emissive: new THREE.Color(0x000000),
      emissiveIntensity: 0,
    });

    const mesh = new THREE.Mesh(geometry, material);
    const scaleVal = 0.04 + Math.abs(mathRandom(0.11));

    const px = mathRandom(2.1);
    const py = mathRandom(1.35);
    const pz = mathRandom(1.5);

    mesh.scale.set(scaleVal, scaleVal, scaleVal);
    mesh.rotation.set(
      mathRandom(Math.PI),
      mathRandom(Math.PI),
      mathRandom(Math.PI)
    );
    mesh.position.set(px, py, pz);
    mesh.userData.baseEmissive = 0x000000;

    autoGroup.add(mesh);
    meshes.push(mesh);

    const dirX = Math.random() > 0.5 ? 1 : -1;
    const dirY = Math.random() > 0.5 ? 1 : -1;
    const dirZ = Math.random() > 0.5 ? 1 : -1;

    cubes.push({
      mesh,
      posX: px === 0 ? 0.35 : px,
      posY: py === 0 ? 0.35 : py,
      posZ: pz === 0 ? 0.35 : pz,
      rotSpeedX: dirX * (0.28 + Math.random() * 0.42),
      rotSpeedY: dirY * (0.22 + Math.random() * 0.38),
      rotSpeedZ: dirZ * (0.16 + Math.random() * 0.32),
      depthFactor: 0.6 + ((pz + 1.4) / 2.8) * 0.6,
    });
  }

  const update = (
    dt: number,
    elapsed: number,
    mouse: { x: number; y: number },
    enableMouse: boolean,
    reducedMotion: boolean
  ) => {
    const step = reducedMotion ? dt * 0.15 : dt;
    const t = elapsed * 0.45;

    // Continuous 360-degree environment group rotation (never interrupted by mouse)
    autoGroup.rotation.y += step * 0.08;
    autoGroup.rotation.x += step * 0.025;

    // Individual object continuous 360-degree rotation & slow orbital floating
    for (let i = 0; i < cubes.length; i++) {
      const c = cubes[i];
      c.mesh.rotation.x += c.rotSpeedX * step;
      c.mesh.rotation.y += c.rotSpeedY * step;
      c.mesh.rotation.z += c.rotSpeedZ * step;

      if (!reducedMotion) {
        c.mesh.position.x = Math.sin(t * c.posZ) * c.posY * c.depthFactor;
        c.mesh.position.y = Math.cos(t * c.posX) * c.posZ * c.depthFactor;
        c.mesh.position.z = Math.sin(t * c.posY) * c.posX * c.depthFactor;
      }
    }

    // Smooth mouse-responsive parallax on outer parallaxGroup (returns naturally when idle)
    const lerpAlpha = Math.min(1, dt * 4.5);
    if (enableMouse && !reducedMotion) {
      const targetY = -mouse.x * 0.55;
      const targetX = mouse.y * 0.42;
      parallaxGroup.rotation.y += (targetY - parallaxGroup.rotation.y) * lerpAlpha;
      parallaxGroup.rotation.x += (targetX - parallaxGroup.rotation.x) * lerpAlpha;
    } else {
      parallaxGroup.rotation.y += (0 - parallaxGroup.rotation.y) * lerpAlpha;
      parallaxGroup.rotation.x += (0 - parallaxGroup.rotation.x) * lerpAlpha;
    }
  };

  const dispose = () => {
    geometry.dispose();
    meshes.forEach((m) => {
      if (Array.isArray(m.material)) {
        m.material.forEach((mat) => mat.dispose());
      } else {
        m.material.dispose();
      }
    });
  };

  return { parallaxGroup, autoGroup, meshes, update, dispose };
}
