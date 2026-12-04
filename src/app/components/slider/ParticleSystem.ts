import * as THREE from 'three';

export interface ParticleSystemHandle {
  group: THREE.Group;
  update: (dt: number, elapsed: number, mouse: { x: number; y: number }, enableMouse: boolean, reducedMotion: boolean) => void;
  dispose: () => void;
}

interface ParticleMeta {
  mesh: THREE.Mesh;
  baseX: number;
  baseY: number;
  baseZ: number;
  rotSpeedX: number;
  rotSpeedY: number;
  rotSpeedZ: number;
  driftSpeed: number;
  phase: number;
  depthFactor: number;
}

function mathRandom(num = 1): number {
  return -Math.random() * num + Math.random() * num;
}

/**
 * Recreates the CodePen's pentagonal 3D particle system adapted to NEOS7 Gold
 * warm gold & champagne-gold tones, with depth-based parallax and continuous drift.
 */
export function createParticleSystem(count: number): ParticleSystemHandle {
  const group = new THREE.Group();
  const geometry = new THREE.CircleGeometry(0.2, 5);

  const palette = [
    { color: 0xd4af37, opacity: 0.78 }, // Classic 24K Gold
    { color: 0xe8c87a, opacity: 0.68 }, // Champagne Gold
    { color: 0xfff1a8, opacity: 0.85 }, // Bright Warm Gold
    { color: 0xc49a45, opacity: 0.55 }, // Antique Gold
  ];

  const materials = palette.map(
    (p) =>
      new THREE.MeshPhysicalMaterial({
        color: p.color,
        emissive: p.color,
        emissiveIntensity: 0.25,
        roughness: 0.3,
        metalness: 0.6,
        transparent: true,
        opacity: p.opacity,
        side: THREE.DoubleSide,
      })
  );

  const particles: ParticleMeta[] = [];

  for (let i = 0; i < count; i++) {
    const mat = materials[i % materials.length];
    const pScale = 0.004 + Math.abs(mathRandom(0.032));
    const mesh = new THREE.Mesh(geometry, mat);

    const bx = mathRandom(3.6);
    const by = mathRandom(2.4);
    const bz = mathRandom(2.8);

    mesh.position.set(bx, by, bz);
    mesh.rotation.set(mathRandom(Math.PI), mathRandom(Math.PI), mathRandom(Math.PI));
    mesh.scale.set(pScale, pScale, pScale);

    const speedVal = mathRandom(1);
    const depthFactor = 0.4 + ((bz + 2.8) / 5.6) * 0.8;

    group.add(mesh);
    particles.push({
      mesh,
      baseX: bx,
      baseY: by,
      baseZ: bz,
      rotSpeedX: speedVal * 0.9,
      rotSpeedY: speedVal * 1.1,
      rotSpeedZ: speedVal * 0.8,
      driftSpeed: 0.25 + Math.random() * 0.45,
      phase: Math.random() * Math.PI * 2,
      depthFactor,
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

    // Continuous 360-degree group rotation
    group.rotation.y += step * 0.12;

    if (enableMouse && !reducedMotion) {
      const targetRotX = -mouse.y * 0.18;
      const targetPosX = mouse.x * 0.15;
      group.rotation.x += (targetRotX - group.rotation.x) * Math.min(1, dt * 4);
      group.position.x += (targetPosX - group.position.x) * Math.min(1, dt * 4);
    } else {
      group.rotation.x += (0 - group.rotation.x) * Math.min(1, dt * 3);
      group.position.x += (0 - group.position.x) * Math.min(1, dt * 3);
    }

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      p.mesh.rotation.x += p.rotSpeedX * step;
      p.mesh.rotation.y += p.rotSpeedY * step;
      p.mesh.rotation.z += p.rotSpeedZ * step;

      if (!reducedMotion) {
        p.mesh.position.y = p.baseY + Math.sin(elapsed * p.driftSpeed + p.phase) * 0.14 * p.depthFactor;
        p.mesh.position.x = p.baseX + Math.cos(elapsed * p.driftSpeed * 0.7 + p.phase) * 0.1 * p.depthFactor;
      }
    }
  };

  const dispose = () => {
    geometry.dispose();
    materials.forEach((m) => m.dispose());
  };

  return { group, update, dispose };
}
