"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import Link from "next/link";
import { siteAsset } from "../site";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RGBELoader } from "three/examples/jsm/loaders/RGBELoader.js";
import { ChevronLeft, ChevronRight, Sparkles, Move3d, ArrowRight } from "lucide-react";
import "./HeroThreeSlider.css";

type MetalColor = "yellow" | "rose" | "white";

const METAL_COLORS: Record<MetalColor, { hex: number; name: string }> = {
  yellow: { hex: 0xf5c862, name: "22K Yellow Gold" },
  rose: { hex: 0xe89f88, name: "18K Rose Gold" },
  white: { hex: 0xe2e8f0, name: "Platinum / White Gold" },
};

type SlideData = {
  id: number;
  eyebrow: string;
  title: string;
  highlight: string;
  description: string;
  tag: string;
  primaryCtaText: string;
  primaryCtaLink: string;
  secondaryCtaText: string;
  secondaryCtaLink: string;
  targetRotation: [number, number, number];
};

const SLIDES: SlideData[] = [
  {
    id: 1,
    eyebrow: "Haute Joaillerie 2026",
    title: "The Eternal",
    highlight: "Solitaire Ring",
    description:
      "Handcrafted in certified 22K gold, showcasing a central round-brilliant diamond flanked by micro-pavé accents. Meticulously cast for timeless heirloom elegance.",
    tag: "22K Solid Gold · VVS1 Certified Solitaire",
    primaryCtaText: "Explore Solitaires",
    primaryCtaLink: "/shop/?category=Rings",
    secondaryCtaText: "Virtual Try-On",
    secondaryCtaLink: "/shop/21/?tryon=true",
    targetRotation: [0.15, 0.4, 0.05],
  },
  {
    id: 2,
    eyebrow: "Atelier Heritage Masterpiece",
    title: "Sovereign Royal",
    highlight: "Diamond Band",
    description:
      "Forged with European precision and certified Swiss assay hallmarks. Engineered with ergonomic comfort-fit contouring and flawless diamond brilliance.",
    tag: "Swiss Vault Assay · 100% Insured Delivery",
    primaryCtaText: "View Collection",
    primaryCtaLink: "/shop/",
    secondaryCtaText: "Atelier Vision",
    secondaryCtaLink: "/about",
    targetRotation: [0.35, -0.65, 0.2],
  },
  {
    id: 3,
    eyebrow: "Bespoke Royal Commission",
    title: "Crown Diamond",
    highlight: "Pavé Architecture",
    description:
      "Architectural cathedral prongs engineered to maximize light refraction across every diamond facet. Available for personalized atelier engraving.",
    tag: "Custom Goldsmithing · Lifetime Warranty",
    primaryCtaText: "Book Video Concierge",
    primaryCtaLink: "/clive-room/preview/",
    secondaryCtaText: "Custom Commission",
    secondaryCtaLink: "/contact",
    targetRotation: [0.65, 0.2, -0.15],
  },
];

export default function HeroThreeSlider() {
  const mountRef = useRef<HTMLDivElement>(null);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [metalColor, setMetalColor] = useState<MetalColor>("yellow");
  const [isLoaded, setIsLoaded] = useState(false);
  const [isTransitioning, setIsTransitioning] = useState(false);

  // Three.js object references
  const ringGroupRef = useRef<THREE.Group | null>(null);
  const metalMaterialRef = useRef<THREE.MeshPhysicalMaterial | null>(null);
  const diamondMaterialRef = useRef<THREE.MeshPhysicalMaterial | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const targetRotationRef = useRef<[number, number, number]>(SLIDES[0].targetRotation);

  // Auto-play timer ref
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Setup auto-play
  const nextSlide = useCallback(() => {
    setIsTransitioning(true);
    setCurrentSlide((prev) => (prev + 1) % SLIDES.length);
    setTimeout(() => setIsTransitioning(false), 500);
  }, []);

  const prevSlide = useCallback(() => {
    setIsTransitioning(true);
    setCurrentSlide((prev) => (prev - 1 + SLIDES.length) % SLIDES.length);
    setTimeout(() => setIsTransitioning(false), 500);
  }, []);

  const goToSlide = (index: number) => {
    if (index === currentSlide) return;
    setIsTransitioning(true);
    setCurrentSlide(index);
    setTimeout(() => setIsTransitioning(false), 500);
  };

  // Update target rotation when slide changes
  useEffect(() => {
    targetRotationRef.current = SLIDES[currentSlide].targetRotation;
  }, [currentSlide]);

  // Update metal color in real-time
  const handleMetalColorChange = (color: MetalColor) => {
    setMetalColor(color);
    if (metalMaterialRef.current) {
      metalMaterialRef.current.color.setHex(METAL_COLORS[color].hex);
      metalMaterialRef.current.needsUpdate = true;
    }
  };

  // Slide Auto-advance (every 6 seconds)
  useEffect(() => {
    timerRef.current = setInterval(() => {
      nextSlide();
    }, 6000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [nextSlide]);

  // Initialize Three.js Scene confined strictly inside mountRef
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth;
    const height = container.clientHeight;

    // 1. Scene
    const scene = new THREE.Scene();

    // 2. Camera
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.set(0, 0, 4.2);

    // 3. Renderer with high-DPI handling and ACESFilmic tonemapping
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.35;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(renderer.domElement);

    // 4. OrbitControls (interactive mouse/touch rotation)
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.enableZoom = false; // Prevent zoom from interfering with page scroll
    controls.enablePan = false;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.8;
    controls.minPolarAngle = Math.PI * 0.25;
    controls.maxPolarAngle = Math.PI * 0.75;
    controlsRef.current = controls;

    // 5. Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 1.2);
    scene.add(ambientLight);

    const dirLight1 = new THREE.DirectionalLight(0xfff5e6, 2.8);
    dirLight1.position.set(5, 8, 4);
    scene.add(dirLight1);

    const dirLight2 = new THREE.DirectionalLight(0xd4af37, 2.0);
    dirLight2.position.set(-6, -3, 3);
    scene.add(dirLight2);

    const pointLight = new THREE.PointLight(0xffffff, 3.5, 20);
    pointLight.position.set(0, 3, 2);
    scene.add(pointLight);

    // 6. Luxury Physical Materials for Gold & Diamond
    const goldMaterial = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(METAL_COLORS.yellow.hex),
      metalness: 1.0,
      roughness: 0.14,
      clearcoat: 0.8,
      clearcoatRoughness: 0.1,
      reflectivity: 1.0,
      envMapIntensity: 2.2,
    });
    metalMaterialRef.current = goldMaterial;

    const diamondMaterial = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(0xffffff),
      metalness: 0.02,
      roughness: 0.03,
      transmission: 0.95,
      ior: 2.417, // True diamond refractive index
      reflectivity: 1.0,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      envMapIntensity: 3.5,
    });
    diamondMaterialRef.current = diamondMaterial;

    // 7. Load HDR Environment Reflection Map
    const rgbeLoader = new RGBELoader();
    rgbeLoader.load(
      siteAsset("studio_small_08_1k.hdr"),
      (texture) => {
        texture.mapping = THREE.EquirectangularReflectionMapping;
        scene.environment = texture;
      },
      undefined,
      () => {
        // Fallback lighting if HDR load fails
      }
    );

    // 8. Load 3D Ring GLB Model
    const gltfLoader = new GLTFLoader();
    const ringGroup = new THREE.Group();
    scene.add(ringGroup);
    ringGroupRef.current = ringGroup;

    gltfLoader.load(
      siteAsset("ring2_webgi.glb"),
      (gltf) => {
        const model = gltf.scene;

        // Traverse and apply materials
        model.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            const mesh = child as THREE.Mesh;
            const name = (mesh.name || "").toLowerCase();
            if (name.includes("dia") || name.includes("gem") || name.includes("object")) {
              mesh.material = diamondMaterial;
            } else {
              mesh.material = goldMaterial;
            }
            mesh.castShadow = true;
            mesh.receiveShadow = true;
          }
        });

        // Center and scale model
        const box = new THREE.Box3().setFromObject(model);
        const center = box.getCenter(new THREE.Vector3());
        model.position.sub(center);

        // Position model on the right half on desktop, center on mobile
        const isMobile = window.innerWidth < 768;
        if (!isMobile) {
          model.position.x += 0.55;
          model.position.y += 0.05;
        } else {
          model.position.y += 0.35;
        }

        const scale = isMobile ? 1.4 : 1.75;
        model.scale.set(scale, scale, scale);

        ringGroup.add(model);
        setIsLoaded(true);
      },
      undefined,
      (error) => {
        console.error("Three.js: Error loading 3D ring model:", error);
        setIsLoaded(true); // Hide loader even if model fails so fallback shows
      }
    );

    // 9. Resize Handler
    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);

      // Adjust model offset for mobile / desktop
      if (ringGroup.children[0]) {
        const isMobile = w < 768;
        ringGroup.children[0].position.x = isMobile ? 0 : 0.55;
        ringGroup.children[0].position.y = isMobile ? 0.35 : 0.05;
        const s = isMobile ? 1.4 : 1.75;
        ringGroup.children[0].scale.set(s, s, s);
      }
    };
    window.addEventListener("resize", handleResize);

    // 10. Animation Loop
    let animationFrameId: number;
    const clock = new THREE.Clock();

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);

      // Smoothly interpolate towards current slide's target rotation
      if (ringGroupRef.current) {
        const [tx, ty, tz] = targetRotationRef.current;
        ringGroupRef.current.rotation.x = THREE.MathUtils.lerp(
          ringGroupRef.current.rotation.x,
          tx,
          0.04
        );
        ringGroupRef.current.rotation.z = THREE.MathUtils.lerp(
          ringGroupRef.current.rotation.z,
          tz,
          0.04
        );

        // Gentle ambient floating wobble
        const time = clock.getElapsedTime();
        ringGroupRef.current.position.y = Math.sin(time * 1.5) * 0.04;
      }

      controls.update();
      renderer.render(scene, camera);
    };

    animate();

    // 11. Cleanup
    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener("resize", handleResize);
      controls.dispose();
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const activeSlideData = SLIDES[currentSlide];

  return (
    <section className="hero-three-slider-container" aria-label="Haute Joaillerie 3D Showcase">
      {/* 3D Canvas Mount Point */}
      <div className="hero-3d-canvas-wrapper" ref={mountRef} />

      {/* Ambient Radial Golden Glow */}
      <div className="hero-slider-ambient-glow" />

      {/* Floating 3D Interaction Badge */}
      <div className="hero-3d-hint">
        <Move3d size={14} />
        <span>360° Interactive Orbit</span>
      </div>

      {/* Luxury Loading Spinner */}
      <div className={`hero-3d-loader ${isLoaded ? "hidden" : ""}`}>
        <div className="hero-3d-spinner" />
        <span className="text-xs font-mono tracking-widest uppercase">
          Crafting Atelier 3D View...
        </span>
      </div>

      {/* Slide Typography & Information Overlay */}
      <div className="hero-slider-content-overlay">
        <div className={`hero-slide-info ${isTransitioning ? "entering" : "active"}`}>
          <div className="hero-slide-eyebrow">
            <span className="sparkle">✦</span>
            <span>{activeSlideData.eyebrow}</span>
          </div>

          <h1 className="hero-slide-title">
            <span>{activeSlideData.title}</span>{" "}
            <span className="gold-accent">{activeSlideData.highlight}</span>
          </h1>

          <p className="hero-slide-desc">{activeSlideData.description}</p>

          <div className="hero-slide-tags">
            <span className="hero-tag-pill">
              <Sparkles size={12} className="text-amber-400" />
              <span>{activeSlideData.tag}</span>
            </span>
          </div>

          <div className="hero-slide-actions">
            <Link href={activeSlideData.primaryCtaLink} className="hero-btn-primary">
              <span>{activeSlideData.primaryCtaText}</span>
              <ArrowRight size={15} />
            </Link>

            <Link href={activeSlideData.secondaryCtaLink} className="hero-btn-secondary">
              <span>{activeSlideData.secondaryCtaText}</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Bottom Slider Controls: Arrows & Progress Dots */}
      <div className="hero-slider-bottom-bar">
        <div className="hero-nav-arrows">
          <button
            type="button"
            className="hero-arrow-btn"
            onClick={prevSlide}
            aria-label="Previous slide"
            title="Previous collection"
          >
            <ChevronLeft size={20} />
          </button>

          <button
            type="button"
            className="hero-arrow-btn"
            onClick={nextSlide}
            aria-label="Next slide"
            title="Next collection"
          >
            <ChevronRight size={20} />
          </button>
        </div>

        <div className="hero-pagination">
          {SLIDES.map((slide, idx) => (
            <button
              key={slide.id}
              type="button"
              className={`hero-dot-btn ${idx === currentSlide ? "active" : ""}`}
              onClick={() => goToSlide(idx)}
              aria-label={`Go to slide ${idx + 1}`}
            >
              <span className="hero-dot-num">0{idx + 1}</span>
              <div className="hero-dot-pill">
                {idx === currentSlide && <div className="hero-dot-progress" key={currentSlide} />}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Live 3D Material / Metal Color Switcher */}
      <div className="hero-material-selector" aria-label="Customize Ring Metal">
        <span className="hero-material-label">Alloy:</span>
        <button
          type="button"
          className={`hero-material-btn ${metalColor === "yellow" ? "active" : ""}`}
          onClick={() => handleMetalColorChange("yellow")}
          title="22K Yellow Gold"
        >
          <span className="material-swatch swatch-yellow" />
          <span>Yellow</span>
        </button>

        <button
          type="button"
          className={`hero-material-btn ${metalColor === "rose" ? "active" : ""}`}
          onClick={() => handleMetalColorChange("rose")}
          title="18K Rose Gold"
        >
          <span className="material-swatch swatch-rose" />
          <span>Rose</span>
        </button>

        <button
          type="button"
          className={`hero-material-btn ${metalColor === "white" ? "active" : ""}`}
          onClick={() => handleMetalColorChange("white")}
          title="White Gold / Platinum"
        >
          <span className="material-swatch swatch-white" />
          <span>Platinum</span>
        </button>
      </div>
    </section>
  );
}
