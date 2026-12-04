'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { createParticleSystem } from './ParticleSystem';
import { createFloatingGeometry } from './FloatingGeometry';
import { createCameraController } from './CameraController';
import { createRaycasterInteraction } from './RaycasterInteraction';

interface ThreeBackgroundProps {
  sectionRef: React.RefObject<HTMLElement | null>;
  mouseRef: React.MutableRefObject<{ x: number; y: number }>;
  lastMouseMoveRef: React.MutableRefObject<number>;
}

const INTERACTIVE_UI_SELECTOR =
  'a, button, input, select, textarea, [role="button"], .luxury-capsule-btn, .luxury-slider-arrow, .luxury-pagination-pill';

/**
 * Transparent Three.js 3D background layer for LuxuryHeroSlider.
 * Runs independently of slide transitions and preserves all slider UI interactions.
 */
export default function ThreeBackground({
  sectionRef,
  mouseRef,
  lastMouseMoveRef,
}: ThreeBackgroundProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || 640;

    // 1. WebGL availability guard
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.setClearColor(0x070707, 1);
    renderer.shadowMap.enabled = false;
    container.appendChild(renderer.domElement);

    // 2. Scene & Depth Fog (NEOS7 Deep Atelier Black)
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x070707);
    scene.fog = new THREE.Fog(0x070707, 2.8, 7.2);

    // 3. Responsive density & reduced-motion settings
    const viewportW = window.innerWidth;
    const isMobile = viewportW < 768;
    const isTablet = viewportW >= 768 && viewportW < 1024;
    const particleCount = isMobile ? 80 : isTablet ? 140 : 230;
    const geometryCount = isMobile ? 10 : isTablet ? 18 : 30;
    const enableMouse = !isMobile;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reducedMotion = motionQuery.matches;
    const onMotionChange = (e: MediaQueryListEvent) => {
      reducedMotion = e.matches;
    };
    motionQuery.addEventListener?.('change', onMotionChange);

    // 4. Camera, Particles & Floating 3D Geometric Objects
    const cameraController = createCameraController(width, height, 4.2);
    const particleSystem = createParticleSystem(particleCount);
    const floatingGeometry = createFloatingGeometry(geometryCount);

    const sceneGroup = new THREE.Group();
    sceneGroup.add(particleSystem.group);
    scene.add(sceneGroup);
    scene.add(floatingGeometry.parallaxGroup);

    // 5. NEOS7 Gold Luxury Lighting (Champagne Gold, Warm Gold, Dark Bronze)
    const ambientLight = new THREE.AmbientLight(0xfff4d6, 0.28);
    scene.add(ambientLight);

    const spotLight = new THREE.SpotLight(0xfff1a8, 16, 20, Math.PI / 4, 0.5);
    spotLight.position.set(4.5, 5, 3.5);
    scene.add(spotLight);

    const goldRimLight = new THREE.PointLight(0xd4af37, 6.5, 14);
    goldRimLight.position.set(-2.5, -2.2, 1.5);
    scene.add(goldRimLight);

    const bronzeBackLight = new THREE.PointLight(0x9c6b24, 4.5, 12);
    bronzeBackLight.position.set(1.5, 2.0, -2.0);
    scene.add(bronzeBackLight);

    // 6. Raycaster Interaction (delegated safely from sectionRef without blocking UI)
    const raycasterInteraction = createRaycasterInteraction(
      container,
      cameraController,
      floatingGeometry.meshes
    );

    const sectionEl = sectionRef.current;
    const onSectionPointerDown = (e: PointerEvent) => {
      if (isMobile) return;
      const target = e.target as HTMLElement | null;
      if (target && target.closest(INTERACTIVE_UI_SELECTOR)) {
        return; // Never interfere with Explore Now button, arrows, or dots
      }
      raycasterInteraction.handlePointerDown(e.clientX, e.clientY);
    };

    sectionEl?.addEventListener('pointerdown', onSectionPointerDown);

    // 7. ResizeObserver
    const resizeObserver = new ResizeObserver(() => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || 640;
      cameraController.resize(w, h);
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    // 8. Visibility Pause (IntersectionObserver)
    let isVisible = true;
    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.05 }
    );
    intersectionObserver.observe(container);

    // 9. Frame-rate-independent animation loop (Delta Time)
    let animId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    const animate = (now: number) => {
      animId = requestAnimationFrame(animate);
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;

      if (!isVisible) return;

      // Clamp delta time to prevent jumps after tab switch
      const dt = Math.min(rawDt, 0.05);
      elapsed += dt;

      // Return naturally toward idle orientation if mouse is idle > 2.5s
      if (enableMouse && now - lastMouseMoveRef.current > 2500) {
        mouseRef.current.x += (0 - mouseRef.current.x) * Math.min(1, dt * 1.5);
        mouseRef.current.y += (0 - mouseRef.current.y) * Math.min(1, dt * 1.5);
      }

      particleSystem.update(dt, elapsed, mouseRef.current, enableMouse, reducedMotion);
      floatingGeometry.update(dt, elapsed, mouseRef.current, enableMouse, reducedMotion);
      cameraController.update(dt, mouseRef.current, enableMouse, reducedMotion);

      renderer.render(scene, cameraController.camera);
    };

    animId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(animId);
      sectionEl?.removeEventListener('pointerdown', onSectionPointerDown);
      motionQuery.removeEventListener?.('change', onMotionChange);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();

      raycasterInteraction.dispose();
      cameraController.dispose();
      particleSystem.dispose();
      floatingGeometry.dispose();
      renderer.dispose();

      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [sectionRef, mouseRef, lastMouseMoveRef]);

  return <div ref={containerRef} className="luxury-stars-canvas-layer" aria-hidden="true" />;
}
