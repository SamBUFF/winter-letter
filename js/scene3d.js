import * as THREE from 'three';
import { THEME_PRESETS } from './state.js';

const PARTICLE_VERT = /* glsl */ `
  attribute float aSize;
  attribute float aPhase;
  attribute float aAlpha;
  attribute vec3 aColor;

  uniform float uTime;
  uniform float uPixelRatio;

  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vColor = aColor;
    float twinkle = 0.68 + 0.32 * sin(uTime * 2.6 + aPhase);
    vAlpha = aAlpha * twinkle;

    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    float dist = max(1.2, -mvPosition.z);
    gl_PointSize = clamp(aSize * uPixelRatio * (22.0 / dist), 1.0, 64.0);
  }
`;

const PARTICLE_FRAG = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    if (d > 0.5) discard;

    float core = smoothstep(0.5, 0.04, d);
    float hotspot = smoothstep(0.24, 0.0, d);
    float alpha = (core * 0.78 + hotspot * 0.52) * vAlpha;

    vec3 col = mix(vColor, vec3(1.0, 0.98, 0.94), hotspot * 0.45);
    gl_FragColor = vec4(col, alpha);
  }
`;

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function easeOutCubic(t) {
  const x = clamp(t, 0, 1);
  return 1 - Math.pow(1 - x, 3);
}

function seededRand(seed) {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function createGlowTexture(inner = '#fff8e1', mid = 'rgba(255,212,120,0.45)') {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(128, 128, 2, 128, 128, 128);
  grad.addColorStop(0, inner);
  grad.addColorStop(0.28, mid);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildPolaroidCanvasTexture(photo) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 610;
  const ctx = canvas.getContext('2d');

  // Crisp Polaroid matte card
  ctx.fillStyle = '#faf6ee';
  ctx.fillRect(0, 0, 512, 610);
  ctx.strokeStyle = 'rgba(180, 158, 128, 0.4)';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 508, 606);

  // Placeholder photo square while image loads
  ctx.fillStyle = '#181420';
  ctx.fillRect(32, 32, 448, 448);

  // Caption on Polaroid chin
  ctx.fillStyle = '#2d2327';
  ctx.font = '500 28px "Ma Shan Zheng", "Microsoft YaHei", serif';
  ctx.textAlign = 'center';
  ctx.fillText((photo.caption || '冬日记忆').slice(0, 14), 256, 542);

  ctx.fillStyle = '#9b8b7b';
  ctx.font = '500 16px "Cormorant Garamond", serif';
  ctx.fillText((photo.stamp || 'WINTER MEMORY').slice(0, 20), 256, 578);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    const iw = img.naturalWidth || img.width;
    const ih = img.naturalHeight || img.height;
    const minSide = Math.min(iw, ih);
    const sx = (iw - minSide) / 2;
    const sy = (ih - minSide) / 2;
    ctx.drawImage(img, sx, sy, minSide, minSide, 32, 32, 448, 448);
    tex.needsUpdate = true;
  };
  img.src = photo.dataUrl;

  return tex;
}

export class ChristmasTreeScene {
  constructor(canvas, { onPhotoClick, onTitleReveal } = {}) {
    this.canvas = canvas;
    this.onPhotoClick = onPhotoClick || (() => {});
    this.onTitleReveal = onTitleReveal || (() => {});

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance'
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.setClearColor(0x03030a, 1);

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x03030a, 0.011);

    this.camera = new THREE.PerspectiveCamera(46, 1, 0.1, 220);

    // Camera spherical orbit state
    this.orbit = {
      theta: 0.25,
      phi: 1.36,
      radius: 26.5,
      targetTheta: 0.25,
      targetPhi: 1.36,
      targetRadius: 26.5
    };
    this.lookTarget = new THREE.Vector3(0, 0.5, 0);

    this.worldGroup = new THREE.Group();
    this.scene.add(this.worldGroup);

    this.themeKey = 'rose-gold';
    this.isRunning = false;
    this.isPaused = false;
    this.isScattered = false;
    this.scatterMix = 0;
    this.timeline = 0;
    this.globalTime = 0;
    this.titleRevealed = false;
    this.lastFrameTs = 0;
    this.rafId = 0;

    this.photos = [];
    this.polaroidGroup = new THREE.Group();
    this.worldGroup.add(this.polaroidGroup);
    this.polaroidMeshes = [];
    this.hoveredMesh = null;

    this.raycaster = new THREE.Raycaster();
    this.pointerNDC = new THREE.Vector2(-9, -9);
    this.dragState = {
      active: false,
      startX: 0,
      startY: 0,
      lastX: 0,
      lastY: 0,
      movedDist: 0
    };

    this.initAmbientStars();
    this.initSnowfall();
    this.initComet();
    this.initGalaxyFloor();
    this.initTreeParticles();
    this.initSpiralRibbons();
    this.initApexStar();

    this.bindEvents();
    this.resize();
  }

  createShaderMaterial(blending = THREE.AdditiveBlending) {
    return new THREE.ShaderMaterial({
      vertexShader: PARTICLE_VERT,
      fragmentShader: PARTICLE_FRAG,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) }
      },
      transparent: true,
      depthWrite: false,
      blending
    });
  }

  initAmbientStars() {
    const count = 1600;
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const size = new Float32Array(count);
    const phase = new Float32Array(count);
    const alpha = new Float32Array(count);

    const c = new THREE.Color();
    for (let i = 0; i < count; i += 1) {
      const r = 34 + seededRand(i * 3 + 1) * 58;
      const theta = seededRand(i * 3 + 2) * Math.PI * 2;
      const phi = Math.acos(2 * seededRand(i * 3 + 3) - 1);
      pos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      pos[i * 3 + 1] = r * Math.cos(phi) * 0.72 + 4;
      pos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

      c.setHSL(0.11 + seededRand(i + 50) * 0.08, 0.35, 0.72 + seededRand(i + 90) * 0.25);
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;

      size[i] = 1.6 + seededRand(i + 120) * 3.4;
      phase[i] = seededRand(i + 150) * Math.PI * 2;
      alpha[i] = 0.28 + seededRand(i + 180) * 0.62;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1));
    geo.setAttribute('aAlpha', new THREE.BufferAttribute(alpha, 1));

    this.starMat = this.createShaderMaterial();
    this.starsPoints = new THREE.Points(geo, this.starMat);
    this.scene.add(this.starsPoints);
  }

  initSnowfall() {
    const count = 420;
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const size = new Float32Array(count);
    const phase = new Float32Array(count);
    const alpha = new Float32Array(count);
    this.snowMeta = new Float32Array(count * 2);

    for (let i = 0; i < count; i += 1) {
      pos[i * 3] = (seededRand(i * 5 + 1) - 0.5) * 34;
      pos[i * 3 + 1] = -8 + seededRand(i * 5 + 2) * 24;
      pos[i * 3 + 2] = (seededRand(i * 5 + 3) - 0.5) * 34;

      col[i * 3] = 0.96;
      col[i * 3 + 1] = 0.95;
      col[i * 3 + 2] = 1.0;

      size[i] = 2.0 + seededRand(i * 5 + 4) * 4.5;
      phase[i] = seededRand(i * 5 + 5) * Math.PI * 2;
      alpha[i] = 0.25 + seededRand(i + 400) * 0.45;
      this.snowMeta[i * 2] = 0.45 + seededRand(i + 500) * 0.9;
      this.snowMeta[i * 2 + 1] = 0.25 + seededRand(i + 600) * 0.6;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1));
    geo.setAttribute('aAlpha', new THREE.BufferAttribute(alpha, 1));

    this.snowMat = this.createShaderMaterial();
    this.snowPoints = new THREE.Points(geo, this.snowMat);
    this.scene.add(this.snowPoints);
  }

  initComet() {
    this.cometGroup = new THREE.Group();
    this.scene.add(this.cometGroup);

    const glowTex = createGlowTexture('#ffffff', 'rgba(255, 224, 158, 0.55)');
    const spriteMat = new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xffe8b0,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    this.cometHead = new THREE.Sprite(spriteMat);
    this.cometHead.scale.set(2.2, 2.2, 1);
    this.cometGroup.add(this.cometHead);

    // Ground anchor star
    const baseMat = spriteMat.clone();
    this.baseAnchorStar = new THREE.Sprite(baseMat);
    this.baseAnchorStar.position.set(0, -6.5, 0);
    this.baseAnchorStar.scale.set(1.6, 1.6, 1);
    this.cometGroup.add(this.baseAnchorStar);

    // Comet trail particles
    const trailCount = 260;
    const pos = new Float32Array(trailCount * 3);
    const col = new Float32Array(trailCount * 3);
    const size = new Float32Array(trailCount);
    const phase = new Float32Array(trailCount);
    const alpha = new Float32Array(trailCount);

    for (let i = 0; i < trailCount; i += 1) {
      col[i * 3] = 1.0;
      col[i * 3 + 1] = 0.92 - (i / trailCount) * 0.25;
      col[i * 3 + 2] = 0.72 - (i / trailCount) * 0.28;
      size[i] = Math.max(0.8, (1 - i / trailCount) * 5.2);
      phase[i] = i * 0.3;
      alpha[i] = Math.pow(1 - i / trailCount, 1.6) * 0.95;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1));
    geo.setAttribute('aAlpha', new THREE.BufferAttribute(alpha, 1));

    this.cometTrailMat = this.createShaderMaterial();
    this.cometTrail = new THREE.Points(geo, this.cometTrailMat);
    this.cometGroup.add(this.cometTrail);
  }

  initGalaxyFloor() {
    const count = 9200;
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const size = new Float32Array(count);
    const phase = new Float32Array(count);
    const alpha = new Float32Array(count);

    this.galaxyTarget = new Float32Array(count * 3);
    this.galaxyColorIdx = new Uint8Array(count);
    this.galaxyRadiusRatio = new Float32Array(count);

    for (let i = 0; i < count; i += 1) {
      const arm = i % 4;
      const rNorm = Math.pow(seededRand(i * 4 + 1), 0.72);
      const radius = 0.25 + rNorm * 16.5;
      const spiralAngle = radius * 0.56 + (arm * Math.PI * 2) / 4;
      const spread = (seededRand(i * 4 + 2) - 0.5) * (0.65 + rNorm * 1.45);
      const angle = spiralAngle + spread;

      this.galaxyTarget[i * 3] = Math.cos(angle) * radius;
      this.galaxyTarget[i * 3 + 1] = -6.9 + (seededRand(i * 4 + 3) - 0.5) * (0.65 * (1 - rNorm * 0.5));
      this.galaxyTarget[i * 3 + 2] = Math.sin(angle) * radius;

      this.galaxyColorIdx[i] = i % 4;
      this.galaxyRadiusRatio[i] = rNorm;

      size[i] = 1.6 + (1 - rNorm) * 2.8 + seededRand(i * 4 + 4) * 2.4;
      phase[i] = seededRand(i + 900) * Math.PI * 2;
      alpha[i] = 0.0;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1));
    geo.setAttribute('aAlpha', new THREE.BufferAttribute(alpha, 1));

    this.galaxyMat = this.createShaderMaterial();
    this.galaxyPoints = new THREE.Points(geo, this.galaxyMat);
    this.worldGroup.add(this.galaxyPoints);
    this.applyGalaxyColors();
  }

  initTreeParticles() {
    const count = 14800;
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const size = new Float32Array(count);
    const phase = new Float32Array(count);
    const alpha = new Float32Array(count);

    this.treeTarget = new Float32Array(count * 3);
    this.treeScatter = new Float32Array(count * 3);
    this.treeStart = new Float32Array(count * 3);
    this.treeHeightRatio = new Float32Array(count);
    this.treeColorIdx = new Uint8Array(count);

    for (let i = 0; i < count; i += 1) {
      // h in [0..1] from bottom (-6.6) to top (7.9)
      const h = Math.pow(seededRand(i * 7 + 1), 0.85);
      const y = -6.6 + h * 14.5;

      // Multi-tiered scalloped pine silhouette
      const baseCone = Math.pow(1 - h, 0.9) * 5.65;
      const tierWave = 1 + 0.14 * Math.sin(h * Math.PI * 10.5);
      const angle = seededRand(i * 7 + 2) * Math.PI * 2;
      const boughLobe = 1 + 0.1 * Math.cos(angle * 7 + h * 12);
      const radialShell = 0.28 + 0.72 * Math.pow(seededRand(i * 7 + 3), 0.45);
      const radius = Math.max(0.06, baseCone * tierWave * boughLobe * radialShell);

      const tx = Math.cos(angle) * radius;
      const tz = Math.sin(angle) * radius;

      this.treeTarget[i * 3] = tx;
      this.treeTarget[i * 3 + 1] = y;
      this.treeTarget[i * 3 + 2] = tz;
      this.treeHeightRatio[i] = h;

      // Starting vortex point on floor
      const startR = 0.8 + seededRand(i * 7 + 4) * 11;
      const startA = angle - 2.4;
      this.treeStart[i * 3] = Math.cos(startA) * startR;
      this.treeStart[i * 3 + 1] = -6.9;
      this.treeStart[i * 3 + 2] = Math.sin(startA) * startR;

      // Scattered nebula destination
      const sTheta = seededRand(i * 7 + 5) * Math.PI * 2;
      const sPhi = Math.acos(2 * seededRand(i * 7 + 6) - 1);
      const sR = 7.5 + seededRand(i * 7 + 7) * 14.5;
      this.treeScatter[i * 3] = sR * Math.sin(sPhi) * Math.cos(sTheta);
      this.treeScatter[i * 3 + 1] = sR * Math.cos(sPhi) * 0.7 + 1.0;
      this.treeScatter[i * 3 + 2] = sR * Math.sin(sPhi) * Math.sin(sTheta);

      this.treeColorIdx[i] = i % 5;
      size[i] = 1.8 + seededRand(i + 1400) * 3.2 + (i % 17 === 0 ? 2.4 : 0);
      phase[i] = seededRand(i + 1900) * Math.PI * 2;
      alpha[i] = 0;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1));
    geo.setAttribute('aAlpha', new THREE.BufferAttribute(alpha, 1));

    this.treeMat = this.createShaderMaterial();
    this.treePoints = new THREE.Points(geo, this.treeMat);
    this.worldGroup.add(this.treePoints);
    this.applyTreeColors();
  }

  initSpiralRibbons() {
    const count = 4200;
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const size = new Float32Array(count);
    const phase = new Float32Array(count);
    const alpha = new Float32Array(count);

    this.ribbonTarget = new Float32Array(count * 3);
    this.ribbonScatter = new Float32Array(count * 3);
    this.ribbonT = new Float32Array(count);
    this.ribbonColorIdx = new Uint8Array(count);

    const turns = 4.6;
    for (let i = 0; i < count; i += 1) {
      const strand = i % 2;
      const t = (i / count);
      const y = -6.4 + t * 14.1;
      const coneR = Math.pow(1 - t, 0.88) * 6.05 + 0.35;
      const baseAngle = t * Math.PI * 2 * turns + strand * Math.PI;
      const jitterR = (seededRand(i * 4 + 1) - 0.5) * 0.34;
      const jitterY = (seededRand(i * 4 + 2) - 0.5) * 0.24;

      const r = coneR + jitterR;
      this.ribbonTarget[i * 3] = Math.cos(baseAngle) * r;
      this.ribbonTarget[i * 3 + 1] = y + jitterY;
      this.ribbonTarget[i * 3 + 2] = Math.sin(baseAngle) * r;

      const sR = 9 + seededRand(i * 4 + 3) * 13;
      const sA = baseAngle + 1.8;
      this.ribbonScatter[i * 3] = Math.cos(sA) * sR;
      this.ribbonScatter[i * 3 + 1] = (seededRand(i * 4 + 4) - 0.5) * 16;
      this.ribbonScatter[i * 3 + 2] = Math.sin(sA) * sR;

      this.ribbonT[i] = t;
      this.ribbonColorIdx[i] = i % 3;
      size[i] = 2.4 + seededRand(i + 2500) * 3.6;
      phase[i] = t * 18.0 + seededRand(i + 2600) * 2.0;
      alpha[i] = 0;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1));
    geo.setAttribute('aAlpha', new THREE.BufferAttribute(alpha, 1));

    this.ribbonMat = this.createShaderMaterial();
    this.ribbonPoints = new THREE.Points(geo, this.ribbonMat);
    this.worldGroup.add(this.ribbonPoints);
    this.applyRibbonColors();
  }

  initApexStar() {
    this.starGroup = new THREE.Group();
    this.starGroup.position.set(0, 8.35, 0);
    this.worldGroup.add(this.starGroup);

    // 3D Octahedron star core
    const starShape = new THREE.Shape();
    const spikes = 5;
    const outerR = 0.88;
    const innerR = 0.36;
    for (let i = 0; i < spikes * 2; i += 1) {
      const r = i % 2 === 0 ? outerR : innerR;
      const a = (i * Math.PI) / spikes - Math.PI / 2;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) starShape.moveTo(x, y);
      else starShape.lineTo(x, y);
    }
    starShape.closePath();

    const extrudeGeo = new THREE.ExtrudeGeometry(starShape, {
      depth: 0.16,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.06,
      bevelSegments: 2
    });
    extrudeGeo.center();

    this.starMeshMat = new THREE.MeshBasicMaterial({
      color: 0xffe494,
      transparent: true,
      opacity: 0
    });
    this.starMesh = new THREE.Mesh(extrudeGeo, this.starMeshMat);
    this.starGroup.add(this.starMesh);

    const glowTex = createGlowTexture('#fffdf2', 'rgba(255, 215, 118, 0.55)');
    this.starGlowSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: 0xffe08a,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    this.starGlowSprite.scale.set(5.4, 5.4, 1);
    this.starGroup.add(this.starGlowSprite);
  }

  applyThemeColorsToAttr(geo, idxArr, paletteHex) {
    const palette = paletteHex.map((hex) => new THREE.Color(hex));
    const colAttr = geo.getAttribute('aColor');
    const arr = colAttr.array;
    for (let i = 0; i < idxArr.length; i += 1) {
      const c = palette[idxArr[i] % palette.length];
      arr[i * 3] = c.r;
      arr[i * 3 + 1] = c.g;
      arr[i * 3 + 2] = c.b;
    }
    colAttr.needsUpdate = true;
  }

  applyGalaxyColors() {
    const preset = THEME_PRESETS[this.themeKey] || THEME_PRESETS['rose-gold'];
    this.applyThemeColorsToAttr(this.galaxyPoints.geometry, this.galaxyColorIdx, preset.galaxyColors);
  }

  applyTreeColors() {
    const preset = THEME_PRESETS[this.themeKey] || THEME_PRESETS['rose-gold'];
    this.applyThemeColorsToAttr(this.treePoints.geometry, this.treeColorIdx, preset.treeColors);
  }

  applyRibbonColors() {
    const preset = THEME_PRESETS[this.themeKey] || THEME_PRESETS['rose-gold'];
    this.applyThemeColorsToAttr(this.ribbonPoints.geometry, this.ribbonColorIdx, preset.ribbonColors);
  }

  setTheme(themeKey) {
    if (!THEME_PRESETS[themeKey]) return;
    this.themeKey = themeKey;
    const preset = THEME_PRESETS[themeKey];
    this.applyGalaxyColors();
    this.applyTreeColors();
    this.applyRibbonColors();
    this.starMeshMat.color.set(preset.starColor);
    this.starGlowSprite.material.color.set(preset.starColor);
  }

  updatePhotos(photos) {
    this.photos = Array.isArray(photos) ? photos : [];

    // Dispose old meshes & textures
    this.polaroidMeshes.forEach((mesh) => {
      this.polaroidGroup.remove(mesh);
      mesh.geometry.dispose();
      if (mesh.material.map) mesh.material.map.dispose();
      mesh.material.dispose();
    });
    this.polaroidMeshes = [];

    const count = this.photos.length;
    if (count === 0) return;

    const planeGeo = new THREE.PlaneGeometry(1.85, 2.2);
    const turns = 3.2;

    this.photos.forEach((photo, index) => {
      const tex = buildPolaroidCanvasTexture(photo);
      const mat = new THREE.MeshBasicMaterial({
        map: tex,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0
      });
      const mesh = new THREE.Mesh(planeGeo.clone(), mat);

      // Distribute along the spiral ribbon levels around the tree
      const t = 0.16 + ((index + 0.5) / count) * 0.66;
      const y = -6.0 + t * 13.4;
      const r = Math.pow(1 - t, 0.88) * 6.05 + 1.05;
      const angle = t * Math.PI * 2 * turns + index * 1.15;

      mesh.userData = {
        index,
        basePos: new THREE.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r),
        scatterPos: new THREE.Vector3(
          Math.cos(angle) * (r + 5.8),
          y * 0.85,
          Math.sin(angle) * (r + 5.8)
        ),
        bobPhase: index * 1.4,
        hoverScale: 1
      };

      mesh.position.copy(mesh.userData.basePos);
      this.polaroidGroup.add(mesh);
      this.polaroidMeshes.push(mesh);
    });
  }

  setPaused(paused) {
    this.isPaused = Boolean(paused);
  }

  toggleScatter() {
    this.isScattered = !this.isScattered;
    return this.isScattered;
  }

  setScattered(scattered) {
    this.isScattered = Boolean(scattered);
  }

  replay() {
    this.timeline = 0;
    this.titleRevealed = false;
    this.isScattered = false;
    this.scatterMix = 0;
    this.orbit.targetTheta = 0.25;
    this.orbit.targetPhi = 1.36;
    this.orbit.targetRadius = 26.5;
  }

  start() {
    if (this.isRunning) return;
    this.isRunning = true;
    this.lastFrameTs = performance.now();
    const tick = (ts) => {
      if (!this.isRunning) return;
      const dt = Math.min(0.05, Math.max(0.001, (ts - this.lastFrameTs) / 1000));
      this.lastFrameTs = ts;
      this.update(dt);
      this.renderer.render(this.scene, this.camera);
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  stop() {
    this.isRunning = false;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
  }

  update(dt) {
    this.globalTime += dt;
    this.timeline += dt;

    // Smooth camera orbit interpolation
    if (!this.isPaused && !this.dragState.active) {
      this.orbit.targetTheta += dt * 0.22;
    }
    this.orbit.theta += (this.orbit.targetTheta - this.orbit.theta) * Math.min(1, dt * 7);
    this.orbit.phi += (this.orbit.targetPhi - this.orbit.phi) * Math.min(1, dt * 7);
    this.orbit.radius += (this.orbit.targetRadius - this.orbit.radius) * Math.min(1, dt * 7);

    const sinPhi = Math.sin(this.orbit.phi);
    this.camera.position.set(
      this.orbit.radius * sinPhi * Math.cos(this.orbit.theta),
      this.orbit.radius * Math.cos(this.orbit.phi) + 0.8,
      this.orbit.radius * sinPhi * Math.sin(this.orbit.theta)
    );
    this.camera.lookAt(this.lookTarget);

    // Smooth scatter / gather mix
    const scatterTarget = this.isScattered ? 1 : 0;
    this.scatterMix += (scatterTarget - this.scatterMix) * Math.min(1, dt * 3.6);

    const t = this.timeline;
    this.starMat.uniforms.uTime.value = this.globalTime;
    this.snowMat.uniforms.uTime.value = this.globalTime;
    this.cometTrailMat.uniforms.uTime.value = this.globalTime;
    this.galaxyMat.uniforms.uTime.value = this.globalTime;
    this.treeMat.uniforms.uTime.value = this.globalTime;
    this.ribbonMat.uniforms.uTime.value = this.globalTime;

    this.updateSnow(dt);
    this.updateComet(t);
    this.updateGalaxyFloor(t);
    this.updateTree(t);
    this.updateRibbons(t);
    this.updateApexStar(t);
    this.updatePolaroids(t, dt);

    if (!this.titleRevealed && t > 5.6) {
      this.titleRevealed = true;
      this.onTitleReveal();
    }
  }

  updateSnow(dt) {
    const pos = this.snowPoints.geometry.getAttribute('position');
    const arr = pos.array;
    const count = arr.length / 3;
    for (let i = 0; i < count; i += 1) {
      const speed = this.snowMeta[i * 2];
      const sway = this.snowMeta[i * 2 + 1];
      arr[i * 3 + 1] -= speed * dt;
      arr[i * 3] += Math.sin(this.globalTime * 0.8 + i) * sway * dt;
      if (arr[i * 3 + 1] < -8.5) {
        arr[i * 3 + 1] = 15.5;
      }
    }
    pos.needsUpdate = true;
  }

  updateComet(t) {
    // Active during 0.0 -> 3.0s, then fades into galaxy
    const cometFade = 1 - smoothstep(2.4, 3.2, t);
    this.cometGroup.visible = cometFade > 0.01;
    if (!this.cometGroup.visible) return;

    const p = clamp(t / 2.6, 0, 1);
    const getCometPos = (u, out) => {
      const angle = -0.6 + u * Math.PI * 3.2;
      const radius = 5.4 * (1 - u * 0.82) + Math.sin(u * Math.PI) * 1.6;
      const y = 9.2 - u * 15.8;
      out.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
    };

    const headPos = new THREE.Vector3();
    getCometPos(p, headPos);
    this.cometHead.position.copy(headPos);
    this.cometHead.material.opacity = cometFade * 0.95;

    const anchorPulse = 0.7 + 0.3 * Math.sin(t * 5.0);
    this.baseAnchorStar.material.opacity = cometFade * anchorPulse;
    this.baseAnchorStar.scale.setScalar(1.3 + anchorPulse * 0.6);

    const trailPos = this.cometTrail.geometry.getAttribute('position');
    const arr = trailPos.array;
    const count = arr.length / 3;
    const temp = new THREE.Vector3();
    for (let i = 0; i < count; i += 1) {
      const u = Math.max(0, p - (i / count) * 0.42);
      getCometPos(u, temp);
      arr[i * 3] = temp.x;
      arr[i * 3 + 1] = temp.y;
      arr[i * 3 + 2] = temp.z;
    }
    trailPos.needsUpdate = true;

    const alphaAttr = this.cometTrail.geometry.getAttribute('aAlpha');
    for (let i = 0; i < count; i += 1) {
      alphaAttr.array[i] = Math.pow(1 - i / count, 1.5) * cometFade;
    }
    alphaAttr.needsUpdate = true;
  }

  updateGalaxyFloor(t) {
    const progress = easeOutCubic((t - 2.0) / 2.0);
    const posAttr = this.galaxyPoints.geometry.getAttribute('position');
    const alphaAttr = this.galaxyPoints.geometry.getAttribute('aAlpha');
    const pos = posAttr.array;
    const alpha = alphaAttr.array;
    const count = alpha.length;

    const spin = this.globalTime * 0.14;
    const cosS = Math.cos(spin);
    const sinS = Math.sin(spin);

    for (let i = 0; i < count; i += 1) {
      const rNorm = this.galaxyRadiusRatio[i];
      const localP = easeOutCubic(clamp((progress - rNorm * 0.32) / 0.68, 0, 1));
      const tx = this.galaxyTarget[i * 3];
      const ty = this.galaxyTarget[i * 3 + 1];
      const tz = this.galaxyTarget[i * 3 + 2];

      const rx = (tx * cosS - tz * sinS) * localP;
      const rz = (tx * sinS + tz * cosS) * localP;

      pos[i * 3] = rx;
      pos[i * 3 + 1] = ty;
      pos[i * 3 + 2] = rz;
      alpha[i] = localP * (0.42 + (1 - rNorm) * 0.52);
    }

    posAttr.needsUpdate = true;
    alphaAttr.needsUpdate = true;
  }

  updateTree(t) {
    const progress = clamp((t - 3.0) / 2.6, 0, 1);
    const posAttr = this.treePoints.geometry.getAttribute('position');
    const alphaAttr = this.treePoints.geometry.getAttribute('aAlpha');
    const pos = posAttr.array;
    const alpha = alphaAttr.array;
    const count = alpha.length;
    const mix = this.scatterMix;

    for (let i = 0; i < count; i += 1) {
      const h = this.treeHeightRatio[i];
      const localP = easeOutCubic(clamp((progress - h * 0.48) / 0.52, 0, 1));

      const sx = this.treeStart[i * 3];
      const sy = this.treeStart[i * 3 + 1];
      const sz = this.treeStart[i * 3 + 2];

      const tx = this.treeTarget[i * 3];
      const ty = this.treeTarget[i * 3 + 1];
      const tz = this.treeTarget[i * 3 + 2];

      // Swirl interpolation while rising
      const swirl = (1 - localP) * 2.1;
      const cs = Math.cos(swirl);
      const sn = Math.sin(swirl);

      let bx = sx + (tx - sx) * localP;
      let by = sy + (ty - sy) * localP;
      let bz = sz + (tz - sz) * localP;

      if (localP > 0 && localP < 1) {
        const rx = bx * cs - bz * sn;
        const rz = bx * sn + bz * cs;
        bx = rx;
        bz = rz;
      }

      if (mix > 0.001) {
        bx += (this.treeScatter[i * 3] - bx) * mix;
        by += (this.treeScatter[i * 3 + 1] - by) * mix;
        bz += (this.treeScatter[i * 3 + 2] - bz) * mix;
      }

      pos[i * 3] = bx;
      pos[i * 3 + 1] = by;
      pos[i * 3 + 2] = bz;
      alpha[i] = localP * (0.68 + h * 0.25);
    }

    posAttr.needsUpdate = true;
    alphaAttr.needsUpdate = true;
  }

  updateRibbons(t) {
    const progress = clamp((t - 3.6) / 2.3, 0, 1);
    const posAttr = this.ribbonPoints.geometry.getAttribute('position');
    const alphaAttr = this.ribbonPoints.geometry.getAttribute('aAlpha');
    const pos = posAttr.array;
    const alpha = alphaAttr.array;
    const count = alpha.length;
    const mix = this.scatterMix;

    for (let i = 0; i < count; i += 1) {
      const rt = this.ribbonT[i];
      const visible = progress >= rt ? smoothstep(rt, rt + 0.08, progress) : 0;

      let tx = this.ribbonTarget[i * 3];
      let ty = this.ribbonTarget[i * 3 + 1];
      let tz = this.ribbonTarget[i * 3 + 2];

      if (mix > 0.001) {
        tx += (this.ribbonScatter[i * 3] - tx) * mix;
        ty += (this.ribbonScatter[i * 3 + 1] - ty) * mix;
        tz += (this.ribbonScatter[i * 3 + 2] - tz) * mix;
      }

      pos[i * 3] = tx;
      pos[i * 3 + 1] = ty;
      pos[i * 3 + 2] = tz;

      const wave = 0.72 + 0.28 * Math.sin(rt * 18 - this.globalTime * 4.5);
      alpha[i] = visible * wave * 0.95;
    }

    posAttr.needsUpdate = true;
    alphaAttr.needsUpdate = true;
  }

  updateApexStar(t) {
    const p = easeOutCubic((t - 5.3) / 1.1);
    this.starMeshMat.opacity = p * (1 - this.scatterMix * 0.45);
    this.starGlowSprite.material.opacity = p * (0.78 + 0.2 * Math.sin(this.globalTime * 3.0));
    this.starGroup.rotation.y = this.globalTime * 0.65;
    const scale = (0.35 + p * 0.65) * (1 + 0.05 * Math.sin(this.globalTime * 2.5));
    this.starGroup.scale.setScalar(scale);
  }

  updatePolaroids(t, dt) {
    const p = easeOutCubic((t - 5.7) / 1.3);
    if (this.polaroidMeshes.length === 0) return;

    // Raycast hover check
    this.raycaster.setFromCamera(this.pointerNDC, this.camera);
    const hits = p > 0.5 ? this.raycaster.intersectObjects(this.polaroidMeshes, false) : [];
    const hovered = hits.length > 0 ? hits[0].object : null;
    this.hoveredMesh = hovered;
    this.canvas.classList.toggle('is-hovering-photo', Boolean(hovered));

    this.polaroidMeshes.forEach((mesh) => {
      const { basePos, scatterPos, bobPhase } = mesh.userData;
      const targetPos = new THREE.Vector3().lerpVectors(basePos, scatterPos, this.scatterMix);
      targetPos.y += Math.sin(this.globalTime * 1.4 + bobPhase) * 0.18;

      mesh.position.copy(targetPos);
      mesh.lookAt(this.camera.position);

      const targetHover = mesh === hovered ? 1.18 : 1.0;
      mesh.userData.hoverScale += (targetHover - mesh.userData.hoverScale) * Math.min(1, dt * 10);
      const scale = p * mesh.userData.hoverScale;
      mesh.scale.setScalar(Math.max(0.001, scale));
      mesh.material.opacity = p;
    });
  }

  bindEvents() {
    this._onResize = () => this.resize();
    window.addEventListener('resize', this._onResize);

    this._onPointerDown = (e) => {
      this.dragState.active = true;
      this.dragState.startX = e.clientX;
      this.dragState.startY = e.clientY;
      this.dragState.lastX = e.clientX;
      this.dragState.lastY = e.clientY;
      this.dragState.movedDist = 0;
    };

    this._onPointerMove = (e) => {
      const rect = this.canvas.getBoundingClientRect();
      this.pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      if (!this.dragState.active) return;
      const dx = e.clientX - this.dragState.lastX;
      const dy = e.clientY - this.dragState.lastY;
      this.dragState.lastX = e.clientX;
      this.dragState.lastY = e.clientY;
      this.dragState.movedDist += Math.hypot(dx, dy);

      this.orbit.targetTheta += dx * 0.0065;
      this.orbit.targetPhi = clamp(this.orbit.targetPhi - dy * 0.005, 0.52, 1.88);
    };

    this._onPointerUp = () => {
      if (!this.dragState.active) return;
      this.dragState.active = false;
      if (this.dragState.movedDist < 6) {
        this.raycaster.setFromCamera(this.pointerNDC, this.camera);
        const hits = this.raycaster.intersectObjects(this.polaroidMeshes, false);
        if (hits.length > 0 && hits[0].object.material.opacity > 0.4) {
          this.onPhotoClick(hits[0].object.userData.index);
        }
      }
    };

    this._onWheel = (e) => {
      e.preventDefault();
      this.orbit.targetRadius = clamp(this.orbit.targetRadius + e.deltaY * 0.015, 13.5, 42);
    };

    this.canvas.addEventListener('pointerdown', this._onPointerDown);
    window.addEventListener('pointermove', this._onPointerMove);
    window.addEventListener('pointerup', this._onPointerUp);
    this.canvas.addEventListener('wheel', this._onWheel, { passive: false });
  }

  resize() {
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    const pr = Math.min(window.devicePixelRatio || 1, 2);
    this.renderer.setPixelRatio(pr);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();

    [this.starMat, this.snowMat, this.cometTrailMat, this.galaxyMat, this.treeMat, this.ribbonMat].forEach((m) => {
      if (m) m.uniforms.uPixelRatio.value = pr;
    });
  }

  dispose() {
    this.stop();
    window.removeEventListener('resize', this._onResize);
    this.canvas.removeEventListener('pointerdown', this._onPointerDown);
    window.removeEventListener('pointermove', this._onPointerMove);
    window.removeEventListener('pointerup', this._onPointerUp);
    this.canvas.removeEventListener('wheel', this._onWheel);
    this.renderer.dispose();
  }
}
