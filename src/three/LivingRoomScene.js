import * as THREE from 'three';
import gsap from 'gsap';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import {
  createWalnutFloorTextures,
  createCedarWallTextures,
  createFireplaceBrickTextures,
  createHearthRugTexture,
  createPineFoliageTexture,
  createOrnamentGlassTexture,
  createGiftWrapTexture,
  createSoftGlowTexture,
} from './textures.js';

// Tree centerpiece world coordinates (proportioned so the ENTIRE tree — from wrapped gifts
// at the rug up through all 15 ornaments to the Big Star — fits cleanly in frame!)
const TREE_POS = new THREE.Vector3(0.35, 0, -0.75);
const TREE_BASE_Y = 0.58;
const TREE_TOP_Y = 5.68;
const STAR_Y = 6.06;

// Entryway & Hero camera poses (48° architectural lens framing the full floor-to-star tree)
const ENTRY_POS = new THREE.Vector3(0.2, 2.35, 11.4);
const ENTRY_TARGET = new THREE.Vector3(0.2, 2.75, -0.75);
const HERO_POS = new THREE.Vector3(0.55, 3.05, 9.85);
const HERO_TARGET = new THREE.Vector3(0.15, 3.08, -0.75);

/**
 * Custom GLSL Volumetric Dancing Fireplace Flame Shader
 */
const FLAME_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  uniform float uTime;
  uniform float uSeed;

  void main() {
    vUv = uv;
    vec3 pos = position;
    float sway = sin(uTime * 4.2 + pos.y * 5.2 + uSeed) * 0.055 * pow(uv.y, 1.3);
    float flutter = cos(uTime * 7.6 + pos.y * 8.4 + uSeed * 1.7) * 0.024 * uv.y;
    pos.x += sway + flutter;
    pos.z += sin(uTime * 5.3 + pos.y * 4.5 + uSeed * 2.1) * 0.03 * uv.y;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const FLAME_FRAGMENT_SHADER = /* glsl */ `
  varying vec2 vUv;
  uniform float uTime;
  uniform float uSeed;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = rot * p * 2.06;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 uv = vUv;
    float t = uTime * 2.45 + uSeed * 3.1;

    // Centered coordinates with organic upward taper
    float x = (uv.x - 0.5) * 2.0;
    float y = uv.y;

    // Rising turbulent distortion
    float n1 = fbm(vec2(uv.x * 3.4 + uSeed, uv.y * 3.6 - t * 1.15));
    float n2 = fbm(vec2(uv.x * 6.8 - uSeed * 0.6, uv.y * 7.0 - t * 2.1));
    float turb = (n1 * 0.65 + n2 * 0.35);

    // Teardrop silhouette widening near logs and tapering into dancing tongues
    float width = mix(0.86, 0.08, pow(y, 0.82));
    float warpedX = x + (turb - 0.5) * (0.45 + 0.55 * y);
    float dist = abs(warpedX) / max(width, 0.04);

    float verticalFade = smoothstep(0.0, 0.14, y) * smoothstep(1.0, 0.22, y + (turb - 0.5) * 0.42);
    float shape = smoothstep(1.0, 0.08, dist) * verticalFade;
    float intensity = clamp(shape * (0.68 + turb * 0.95), 0.0, 1.0);

    if (intensity < 0.02) discard;

    // Blackbody-inspired warm flame gradient (deep crimson -> amber -> incandescent gold-white core)
    vec3 colOuter = vec3(0.72, 0.12, 0.02);
    vec3 colMid   = vec3(1.18, 0.46, 0.06);
    vec3 colCore  = vec3(1.68, 1.24, 0.58);

    vec3 color = mix(colOuter, colMid, smoothstep(0.12, 0.55, intensity));
    color = mix(color, colCore, smoothstep(0.56, 0.92, intensity) * (1.0 - y * 0.55));

    float alpha = smoothstep(0.04, 0.58, intensity) * 0.92;
    gl_FragColor = vec4(color, alpha);
  }
`;

/**
 * Custom GLSL Incandescent Micro Fairy Lights Shader
 */
const FAIRY_VERTEX_SHADER = /* glsl */ `
  attribute float aPhase;
  attribute float aSize;
  attribute vec3 aColor;
  uniform float uTime;
  uniform float uPixelRatio;
  varying vec3 vColor;
  varying float vTwinkle;

  void main() {
    float wave = 0.68 + 0.32 * sin(uTime * 1.85 + aPhase) * cos(uTime * 0.72 + aPhase * 1.7);
    vTwinkle = wave;
    vColor = aColor;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPos;
    gl_PointSize = aSize * uPixelRatio * (18.0 / max(-mvPos.z, 1.2)) * (0.88 + 0.24 * wave);
  }
`;

const FAIRY_FRAGMENT_SHADER = /* glsl */ `
  varying vec3 vColor;
  varying float vTwinkle;

  void main() {
    vec2 c = gl_PointCoord - vec2(0.5);
    float d = length(c) * 2.0;
    if (d > 1.0) discard;

    float core = exp(-d * d * 9.5);
    float halo = exp(-d * d * 2.6) * 0.45;
    float brightness = (core * 1.48 + halo * 0.72) * vTwinkle;
    vec3 col = vColor * brightness;
    float alpha = clamp(core + halo * 0.8, 0.0, 1.0);
    gl_FragColor = vec4(col, alpha);
  }
`;

/**
 * Custom GLSL Stardust Spiral Shader (illuminates segment-by-segment as games are played)
 */
const STARDUST_VERTEX_SHADER = /* glsl */ `
  attribute float aPhase;
  attribute float aLit;
  attribute float aSize;
  uniform float uTime;
  uniform float uPixelRatio;
  varying float vLit;
  varying float vPulse;

  void main() {
    vLit = aLit;
    vPulse = 0.65 + 0.35 * sin(uTime * 2.6 + aPhase);
    vec3 p = position;
    p.y += sin(uTime * 1.4 + aPhase) * 0.018;
    vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mvPos;
    float sizeMul = mix(0.65, 1.35, aLit);
    gl_PointSize = aSize * sizeMul * uPixelRatio * (16.0 / max(-mvPos.z, 1.2));
  }
`;

const STARDUST_FRAGMENT_SHADER = /* glsl */ `
  varying float vLit;
  varying float vPulse;

  void main() {
    vec2 c = gl_PointCoord - vec2(0.5);
    float d = length(c) * 2.0;
    if (d > 1.0) discard;

    float glow = exp(-d * d * 7.5);
    vec3 dormant = vec3(0.55, 0.42, 0.22) * 0.38;
    vec3 radiant = vec3(0.95, 0.72, 0.30) * 0.72;
    vec3 col = mix(dormant, radiant, vLit) * (0.75 + 0.25 * vPulse);
    float alpha = glow * mix(0.12, 0.44, vLit) * vPulse;
    gl_FragColor = vec4(col, alpha);
  }
`;

/**
 * Custom GLSL Midnight Winter Sky Backdrop Shader (seen through the frosted window)
 */
const WINTER_SKY_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const WINTER_SKY_FRAGMENT_SHADER = /* glsl */ `
  varying vec2 vUv;
  uniform float uTime;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }

  void main() {
    vec2 uv = vUv;
    vec3 zenith  = vec3(0.018, 0.042, 0.11);
    vec3 horizon = vec3(0.075, 0.145, 0.27);
    vec3 col = mix(horizon, zenith, smoothstep(0.05, 0.92, uv.y));

    // Soft pale silver winter moon + atmospheric halo
    vec2 moonPos = vec2(0.72, 0.76);
    float aspect = 1.35;
    float md = length((uv - moonPos) * vec2(aspect, 1.0));
    float moonDisk = smoothstep(0.068, 0.052, md);
    float moonHalo = exp(-md * 5.2) * 0.42;
    col += vec3(0.75, 0.86, 1.0) * moonHalo;
    col = mix(col, vec3(1.22, 1.28, 1.38), moonDisk);

    // Subtle winter starfield
    vec2 grid = floor(uv * vec2(52.0, 38.0));
    float rnd = hash(grid);
    if (rnd > 0.962 && uv.y > 0.25) {
      vec2 cell = fract(uv * vec2(52.0, 38.0)) - 0.5;
      float star = smoothstep(0.18, 0.0, length(cell));
      float tw = 0.55 + 0.45 * sin(uTime * (1.8 + rnd * 3.0) + rnd * 40.0);
      col += vec3(0.85, 0.92, 1.0) * star * tw * 0.75;
    }

    // Distant softly silhouetted snowy hillside ridge
    float hill = 0.16 + 0.05 * sin(uv.x * 5.5 + 0.6) + 0.025 * cos(uv.x * 11.0);
    if (uv.y < hill) {
      float ridgeRim = smoothstep(hill - 0.018, hill, uv.y);
      vec3 hillCol = mix(vec3(0.03, 0.055, 0.105), vec3(0.15, 0.22, 0.34), ridgeRim);
      col = hillCol;
    }

    gl_FragColor = vec4(col, 1.0);
  }
`;

export class LivingRoomScene {
  constructor(container, callbacks = {}) {
    this.container = container;
    this.callbacks = callbacks;

    this.disposed = false;
    this.paused = false;
    this.clock = new THREE.Clock();
    this.elapsed = 0;
    this.rafId = null;

    // Camera & GSAP state
    this.activeCamTween = null;
    this.controlsEnabled = false;
    this.isWalkingIn = false;

    // Touch / mobile detection for responsive portrait camera & smooth mobile performance
    this.isTouchDevice =
      typeof window !== 'undefined' &&
      (window.matchMedia?.('(pointer: coarse)').matches || 'ontouchstart' in window);
    this.isPortrait = false;
    this.raycaster = new THREE.Raycaster();
    this.pointerNDC = new THREE.Vector2(-10, -10);
    this.pointerClient = { x: 0, y: 0 };
    this.pointerDownPos = { x: 0, y: 0 };
    this.isPointerDown = false;
    this.hoveredTarget = null;
    this.interactionBlocked = false;
    this.lastHoverRaycastMs = 0;
    this.keysPressed = new Set();

    // Scene collections
    this.ornamentEntries = [];
    this.ornamentGroup = new THREE.Group();
    this.hitMeshes = [];
    this.envHitMeshes = [];
    this.playedIds = new Set();
    this.games = [];

    // Interactive room state
    this.roomState = {
      lampOn: true,
      candlesOn: true,
      chandelierOn: true,
      fireBoost: 0,
      blizzardBoost: 0,
      stockingEnergy: 0,
      giftBounce: 0,
    };
    this.stockingGroups = [];
    this.giftGroups = [];
    this.tableLampLight = null;
    this.tableLampShadeMat = null;
    this.chandelierLight = null;
    this.chandelierBulbMats = [];
    this.candleLight = null;
    this.cocoaPos = new THREE.Vector3();
    this.cookiesPos = new THREE.Vector3();

    // Animated references
    this.flameUniforms = [];
    this.candleFlames = [];
    this.emberPoints = null;
    this.emberData = null;
    this.snowPoints = null;
    this.snowData = null;
    this.fairyUniforms = null;
    this.stardustUniforms = null;
    this.stardustGeo = null;
    this.stardustPointSegments = [];
    this.stardustCurve = null;
    this.fireflyPoints = null;
    this.fireflyData = null;
    this.skyUniforms = null;
    this.starGroup = null;
    this.starHitMesh = null;
    this.starHaloSprite = null;
    this.starOuterMesh = null;
    this.starInnerMesh = null;
    this.starLight = null;
    this.fireplaceLight = null;
    this.fireplaceCoreLight = null;
    this.fireplaceBasePos = new THREE.Vector3();
    this.hoverLight = null;
    this.hoverLightTargetPos = new THREE.Vector3(0.4, 3.0, 0.5);
    this.hoverLightTargetIntensity = 0;

    // Dynamic celebration particles & outdoor fireworks
    this.celebrationBursts = [];
    this.fireworkTimers = [];

    // Soft glow shared sprite texture
    this.softGlowTex = createSoftGlowTexture('#fff5dc', '#f5b858', 'rgba(245, 160, 50, 0)');
    this.emberGlowTex = createSoftGlowTexture('#fff2cc', '#ff7b24', 'rgba(255, 70, 10, 0)');
    this.snowGlowTex = createSoftGlowTexture('#ffffff', '#cfe4ff', 'rgba(180, 215, 255, 0)');

    this._initRendererAndScene();
    this._initLighting();
    this._buildRoomArchitecture();
    this._buildFireplace();
    this._buildFrostedWindowAndExterior();
    this._buildCozyTouchesAndGifts();
    this._buildOppositeSideFurniture();
    this._buildChristmasTree();
    this._buildBigStar();

    this.scene.add(this.ornamentGroup);

    this._bindEvents();
    this._animate();
  }

  _prepTexture(tex, repeatX = 1, repeatY = 1, isColor = true) {
    if (!tex) return null;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
    if (isColor) {
      tex.colorSpace = THREE.SRGBColorSpace;
    }
    tex.needsUpdate = true;
    return tex;
  }

  _initRendererAndScene() {
    const width = Math.max(1, this.container.clientWidth || window.innerWidth);
    const height = Math.max(1, this.container.clientHeight || window.innerHeight);

    this.isPortrait = width / height < 0.85;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0b0705);
    this.scene.fog = new THREE.FogExp2(0x110a06, 0.0175);

    this.camera = new THREE.PerspectiveCamera(this.isPortrait ? 58 : 48, width / height, 0.15, 65);
    this.camera.position.copy(this._getEntryPos());

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isTouchDevice,
      powerPreference: 'high-performance',
    });
    // Cap pixel ratio cleanly (1.2 on phones for smooth 60 FPS & cool battery, 1.35 on desktop)
    const pr = Math.min(window.devicePixelRatio || 1, this.isTouchDevice ? 1.2 : 1.35);
    this.renderer.setPixelRatio(pr);
    this.renderer.setSize(width, height);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.88;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.touchAction = 'none';
    this.renderer.domElement.style.cursor = 'grab';
    this.container.appendChild(this.renderer.domElement);

    // Subtle interior environment reflection map for blown-glass ornaments & brushed brass
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;
    this.scene.environmentIntensity = 0.3;
    pmrem.dispose();

    // Post-processing: restrained film-grade optical bloom
    // High threshold (0.90) ensures ONLY fairy filaments, flames, embers & Big Star gently bloom
    this.composer = new EffectComposer(this.renderer);
    this.renderPass = new RenderPass(this.scene, this.camera);
    this.composer.addPass(this.renderPass);

    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(Math.floor(width * 0.5), Math.floor(height * 0.5)),
      0.16, // crisp subtle sparkle only — keeps ornaments & star razor-sharp!
      0.32,
      0.96
    );
    this.composer.addPass(this.bloomPass);

    this.outputPass = new OutputPass();
    this.composer.addPass(this.outputPass);

    // OrbitControls — silky damping & safe indoor boundaries
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.copy(ENTRY_TARGET);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.055;
    this.controls.enablePan = true;
    this.controls.panSpeed = 0.55;
    this.controls.rotateSpeed = 0.62;
    this.controls.zoomSpeed = 0.78;
    this.controls.minDistance = 1.9;
    this.controls.maxDistance = 13.4;
    this.controls.minPolarAngle = 0.36;
    this.controls.maxPolarAngle = Math.PI * 0.535;
    this.controls.touches = {
      ONE: THREE.TOUCH.ROTATE,
      TWO: THREE.TOUCH.DOLLY_PAN,
    };
    this.controls.enabled = false;
    this.controls.update();

    // Interrupt ANY active GSAP camera flight (including walk-in!) the instant user grabs/scrolls the scene
    this._onControlsStart = () => {
      if (this.activeCamTween) {
        this._killCameraTween();
      }
      this.renderer.domElement.style.cursor = 'grabbing';
    };
    this._onControlsEnd = () => {
      this.renderer.domElement.style.cursor = this.hoveredTarget ? 'pointer' : 'grab';
    };
    this.controls.addEventListener('start', this._onControlsStart);
    this.controls.addEventListener('end', this._onControlsEnd);
  }

  _initLighting() {
    // Rich dark-chocolate interior shadow base
    const ambient = new THREE.AmbientLight(0x2d1d13, 0.24);
    this.scene.add(ambient);

    // Warm-floor / cool-moonlit-ceiling hemisphere balance
    const hemi = new THREE.HemisphereLight(0x4b5f82, 0x2a170c, 0.30);
    this.scene.add(hemi);

    // Subtle warm interior candlelight tucked inside the spruce canopy (never washes out ornaments!)
    const treeLowGlow = new THREE.PointLight(0xffb85c, 4.5, 6.5, 1.8);
    treeLowGlow.position.set(TREE_POS.x, 1.65, TREE_POS.z + 0.35);
    this.scene.add(treeLowGlow);

    const treeMidGlow = new THREE.PointLight(0xffcb7a, 4.8, 7.0, 1.8);
    treeMidGlow.position.set(TREE_POS.x, 3.15, TREE_POS.z + 0.38);
    this.scene.add(treeMidGlow);

    const treeHighGlow = new THREE.PointLight(0xffdfa0, 3.2, 5.5, 1.8);
    treeHighGlow.position.set(TREE_POS.x, 4.75, TREE_POS.z + 0.25);
    this.scene.add(treeHighGlow);

    // Restrained warm gallery fill so jewel-toned ornaments & pine needles stay rich and crisp
    const softRoomFill = new THREE.PointLight(0xffdfb8, 6.5, 16, 1.6);
    softRoomFill.position.set(0.8, 5.8, 5.4);
    this.scene.add(softRoomFill);

    // Dynamic hover spotlight that glides to hovered ornaments
    this.hoverLight = new THREE.PointLight(0xffe2a3, 0, 3.8, 1.7);
    this.hoverLight.position.copy(this.hoverLightTargetPos);
    this.scene.add(this.hoverLight);
  }

  /**
   * Cozy Brown Home Interior Architecture (14w × 9.2h × 14d+ corridor)
   */
  _buildRoomArchitecture() {
    const roomGroup = new THREE.Group();

    const floorTex = createWalnutFloorTextures();
    const wallTex = createCedarWallTextures();

    const floorMat = new THREE.MeshStandardMaterial({
      map: this._prepTexture(floorTex?.map, 4, 5, true),
      bumpMap: this._prepTexture(floorTex?.bumpMap, 4, 5, false),
      roughnessMap: this._prepTexture(floorTex?.roughnessMap, 4, 5, false),
      bumpScale: 0.028,
      roughness: 0.72,
      metalness: 0.05,
      color: new THREE.Color(0xffffff),
    });

    const wallMat = new THREE.MeshStandardMaterial({
      map: this._prepTexture(wallTex?.map, 4, 2.5, true),
      bumpMap: this._prepTexture(wallTex?.bumpMap, 4, 2.5, false),
      bumpScale: 0.032,
      roughness: 0.8,
      metalness: 0.04,
      color: new THREE.Color(0xffffff),
    });

    const trimWoodMat = new THREE.MeshStandardMaterial({
      color: 0x361f12,
      roughness: 0.56,
      metalness: 0.08,
    });

    const ceilingMat = new THREE.MeshStandardMaterial({
      color: 0x2c190f,
      roughness: 0.85,
      metalness: 0.02,
    });

    // Room spans x: -7..+7 (14w), y: 0..9.2 (9.2h), z: -6.2..+12.2 (extended slightly behind camera so entryway walk-in never clips)
    const roomW = 14.0;
    const roomH = 9.2;
    const zBack = -6.2;
    const zFront = 14.2;
    const roomD = zFront - zBack;
    const zMid = (zBack + zFront) * 0.5;

    // 1. Dark walnut hardwood floor
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(roomW, roomD), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, 0, zMid);
    floor.receiveShadow = true;
    roomGroup.add(floor);

    // 2. Ceiling + exposed dark walnut ceiling beams
    const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(roomW, roomD), ceilingMat);
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.set(0, roomH, zMid);
    roomGroup.add(ceiling);

    const beamGeo = new THREE.BoxGeometry(roomW, 0.34, 0.32);
    for (let z = -4.8; z <= 9.6; z += 2.8) {
      const beam = new THREE.Mesh(beamGeo, trimWoodMat);
      beam.position.set(0, roomH - 0.16, z);
      roomGroup.add(beam);
    }

    // 3. Left & Right tongue-and-groove timber walls
    const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(roomD, roomH), wallMat);
    leftWall.rotation.y = Math.PI / 2;
    leftWall.position.set(-roomW / 2, roomH / 2, zMid);
    leftWall.receiveShadow = true;
    roomGroup.add(leftWall);

    const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(roomD, roomH), wallMat);
    rightWall.rotation.y = -Math.PI / 2;
    rightWall.position.set(roomW / 2, roomH / 2, zMid);
    rightWall.receiveShadow = true;
    roomGroup.add(rightWall);

    // Front cabin wall (encloses all 360° so turning around reveals the rustic wooden entryway door & holiday wreath!)
    const frontWall = new THREE.Mesh(new THREE.PlaneGeometry(roomW, roomH), wallMat);
    frontWall.rotation.y = Math.PI;
    frontWall.position.set(0, roomH / 2, zFront);
    roomGroup.add(frontWall);

    const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(2.3, 4.4, 0.16), trimWoodMat);
    doorFrame.position.set(0, 2.2, zFront - 0.08);
    roomGroup.add(doorFrame);
    const doorPanel = new THREE.Mesh(
      new THREE.BoxGeometry(2.0, 4.15, 0.12),
      new THREE.MeshStandardMaterial({ color: 0x452615, roughness: 0.72 })
    );
    doorPanel.position.set(0, 2.1, zFront - 0.12);
    roomGroup.add(doorPanel);
    const wreath = new THREE.Mesh(
      new THREE.TorusGeometry(0.42, 0.12, 10, 24),
      new THREE.MeshStandardMaterial({ color: 0x1b4d2e, roughness: 0.85 })
    );
    wreath.position.set(0, 3.0, zFront - 0.22);
    roomGroup.add(wreath);

    // 4. Back Wall with genuine recessed window cutout on the back-right
    // Window aperture: x in [2.35, 5.55] (center 3.95, width 3.2), y in [2.15, 5.95] (center 4.05, height 3.8)
    const winLeft = 2.35;
    const winRight = 5.55;
    const winBottom = 2.15;
    const winTop = 5.95;

    const addBackPanel = (x1, x2, y1, y2) => {
      const w = x2 - x1;
      const h = y2 - y1;
      const geo = new THREE.PlaneGeometry(w, h);
      // Keep UV scale consistent across panels so tongue-and-groove planks align seamlessly
      const uv = geo.attributes.uv;
      for (let i = 0; i < uv.count; i++) {
        const px = x1 + uv.getX(i) * w;
        const py = y1 + uv.getY(i) * h;
        uv.setXY(i, (px + roomW / 2) / roomW, py / roomH);
      }
      const mesh = new THREE.Mesh(geo, wallMat);
      mesh.position.set((x1 + x2) * 0.5, (y1 + y2) * 0.5, zBack);
      mesh.receiveShadow = true;
      roomGroup.add(mesh);
    };

    addBackPanel(-roomW / 2, winLeft, 0, roomH);       // Left of window (wide main span behind tree)
    addBackPanel(winRight, roomW / 2, 0, roomH);       // Right of window
    addBackPanel(winLeft, winRight, 0, winBottom);     // Below windowsill
    addBackPanel(winLeft, winRight, winTop, roomH);    // Above window header

    // 5. Baseboards, chair-rail & crown molding
    const backBaseboard = new THREE.Mesh(new THREE.BoxGeometry(roomW, 0.28, 0.08), trimWoodMat);
    backBaseboard.position.set(0, 0.14, zBack + 0.04);
    roomGroup.add(backBaseboard);

    const backCrown = new THREE.Mesh(new THREE.BoxGeometry(roomW, 0.24, 0.14), trimWoodMat);
    backCrown.position.set(0, roomH - 0.12, zBack + 0.06);
    roomGroup.add(backCrown);

    const sideBaseGeo = new THREE.BoxGeometry(0.08, 0.28, roomD);
    const leftBase = new THREE.Mesh(sideBaseGeo, trimWoodMat);
    leftBase.position.set(-roomW / 2 + 0.04, 0.14, zMid);
    roomGroup.add(leftBase);

    const rightBase = new THREE.Mesh(sideBaseGeo, trimWoodMat);
    rightBase.position.set(roomW / 2 - 0.04, 0.14, zMid);
    roomGroup.add(rightBase);

    // Subtle timber wainscoting pilasters on back wall for authentic craftsmanship
    const pilasterGeo = new THREE.BoxGeometry(0.18, roomH, 0.12);
    [-6.9, -2.5, 1.9, 6.9].forEach((px) => {
      const pilaster = new THREE.Mesh(pilasterGeo, trimWoodMat);
      pilaster.position.set(px, roomH / 2, zBack + 0.05);
      roomGroup.add(pilaster);
    });

    // Subtle framed winter landscape painting hanging on the back-left cedar wall
    const frameGroup = new THREE.Group();
    frameGroup.position.set(-2.6, 4.35, zBack + 0.08);
    const artFrame = new THREE.Mesh(
      new THREE.BoxGeometry(1.72, 1.24, 0.08),
      new THREE.MeshStandardMaterial({ color: 0x5d4123, roughness: 0.42, metalness: 0.35 })
    );
    frameGroup.add(artFrame);
    const artCanvas = new THREE.Mesh(
      new THREE.PlaneGeometry(1.5, 1.02),
      new THREE.MeshStandardMaterial({ color: 0x202d38, roughness: 0.88 })
    );
    artCanvas.position.z = 0.045;
    frameGroup.add(artCanvas);
    roomGroup.add(frameGroup);

    // 6. Heirloom Crimson-Gold Hearth Rug centered beneath the tree & extending toward the hearth
    const rugTex = createHearthRugTexture();
    if (rugTex) {
      rugTex.colorSpace = THREE.SRGBColorSpace;
      rugTex.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
    }
    const rugMat = new THREE.MeshStandardMaterial({
      map: rugTex,
      roughness: 0.94,
      metalness: 0.02,
      color: new THREE.Color(0xdfcfc0),
    });
    const rug = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.026, 5.8), rugMat);
    rug.position.set(-0.25, 0.014, -0.55);
    rug.receiveShadow = true;
    roomGroup.add(rug);

    // Subtle rug woven tassels along left & right edges
    const fringeMat = new THREE.MeshStandardMaterial({ color: 0xbda47c, roughness: 0.95 });
    const fringeL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.012, 5.75), fringeMat);
    fringeL.position.set(-0.25 - 3.87, 0.008, -0.55);
    roomGroup.add(fringeL);
    const fringeR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.012, 5.75), fringeMat);
    fringeR.position.set(-0.25 + 3.87, 0.008, -0.55);
    roomGroup.add(fringeR);

    this.scene.add(roomGroup);
  }

  /**
   * Left Side — Rustic Stone/Brick Fireplace with GLSL Volumetric Flames,
   * Rising Glowing Embers, Flickering Shadow-Casting Light, Mantel, Stockings & Candlesticks
   */
  _buildFireplace() {
    const fpGroup = new THREE.Group();
    // Angled gently (~24°) along the left wall so the entire brick hearth,
    // glowing firebox, mantel, stockings & candles frame the left third of the hero shot!
    fpGroup.position.set(-5.25, 0, -1.05);
    fpGroup.rotation.y = Math.PI * 0.36;

    const brickTex = createFireplaceBrickTextures();
    const brickMat = new THREE.MeshStandardMaterial({
      map: this._prepTexture(brickTex?.map, 2.2, 3.0, true),
      bumpMap: this._prepTexture(brickTex?.bumpMap, 2.2, 3.0, false),
      bumpScale: 0.055,
      roughness: 0.88,
      metalness: 0.04,
      color: new THREE.Color(0xf2e8e2),
    });

    const slateMat = new THREE.MeshStandardMaterial({
      color: 0x3b3532,
      roughness: 0.78,
      metalness: 0.08,
    });

    const sootMat = new THREE.MeshStandardMaterial({
      color: 0x100b09,
      roughness: 0.96,
      metalness: 0.02,
    });

    const ironMat = new THREE.MeshStandardMaterial({
      color: 0x1b1918,
      roughness: 0.52,
      metalness: 0.78,
    });

    const mantelWoodMat = new THREE.MeshStandardMaterial({
      color: 0x2f190d,
      roughness: 0.48,
      metalness: 0.08,
    });

    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xd9a84e,
      roughness: 0.24,
      metalness: 0.88,
    });

    // 1. Raised Slate Hearth Slab
    const hearthSlab = new THREE.Mesh(new THREE.BoxGeometry(3.45, 0.22, 1.55), slateMat);
    hearthSlab.position.set(0, 0.11, 0.32);
    hearthSlab.receiveShadow = true;
    hearthSlab.castShadow = true;
    fpGroup.add(hearthSlab);

    // 2. Brick Surround & Recessed Firebox Architecture
    // Left brick pier, right brick pier, lintel & upper chimney breast rising to ceiling
    const pierLeft = new THREE.Mesh(new THREE.BoxGeometry(0.76, 2.38, 1.15), brickMat);
    pierLeft.position.set(-1.12, 1.38, -0.05);
    pierLeft.castShadow = true;
    pierLeft.receiveShadow = true;
    fpGroup.add(pierLeft);

    const pierRight = new THREE.Mesh(new THREE.BoxGeometry(0.76, 2.38, 1.15), brickMat);
    pierRight.position.set(1.12, 1.38, -0.05);
    pierRight.castShadow = true;
    pierRight.receiveShadow = true;
    fpGroup.add(pierRight);

    const lintel = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.68, 1.15), brickMat);
    lintel.position.set(0, 2.26, -0.05);
    lintel.castShadow = true;
    lintel.receiveShadow = true;
    fpGroup.add(lintel);

    const chimneyBreast = new THREE.Mesh(new THREE.BoxGeometry(2.58, 6.7, 1.0), brickMat);
    chimneyBreast.position.set(0, 5.9, -0.12);
    chimneyBreast.receiveShadow = true;
    fpGroup.add(chimneyBreast);

    // Dark recessed firebox interior walls
    const fireboxBack = new THREE.Mesh(new THREE.BoxGeometry(1.65, 1.85, 0.14), sootMat);
    fireboxBack.position.set(0, 1.1, -0.54);
    fpGroup.add(fireboxBack);

    const fireboxFloor = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.08, 1.05), sootMat);
    fireboxFloor.position.set(0, 0.24, -0.05);
    fpGroup.add(fireboxFloor);

    // 3. Dark Wrought-Iron Grate & Andirons
    const grateBase = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.06, 0.56), ironMat);
    grateBase.position.set(0, 0.36, -0.06);
    fpGroup.add(grateBase);

    for (let i = -3; i <= 3; i++) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.16, 0.62), ironMat);
      bar.position.set(i * 0.16, 0.41, -0.04);
      fpGroup.add(bar);
    }

    [-0.58, 0.58].forEach((ax) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.042, 0.42, 10), ironMat);
      post.position.set(ax, 0.44, 0.25);
      fpGroup.add(post);
      const finial = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 12), brassMat);
      finial.position.set(ax, 0.68, 0.25);
      fpGroup.add(finial);
    });

    // 4. Glowing Bed of Coals & Stacked Charred Logs
    const coalBedMat = new THREE.MeshStandardMaterial({
      color: 0x260904,
      emissive: new THREE.Color(0xff420a),
      emissiveIntensity: 1.35,
      roughness: 0.92,
    });
    const coalBed = new THREE.Mesh(new THREE.SphereGeometry(0.48, 14, 10), coalBedMat);
    coalBed.scale.set(1.25, 0.22, 0.72);
    coalBed.position.set(0, 0.36, -0.08);
    fpGroup.add(coalBed);

    const logMat = new THREE.MeshStandardMaterial({
      color: 0x23140c,
      emissive: new THREE.Color(0x882004),
      emissiveIntensity: 0.55,
      roughness: 0.94,
    });

    const logSpecs = [
      { pos: [-0.08, 0.49, -0.08], rot: [0.06, 0.18, Math.PI / 2 - 0.12], len: 1.05, r: 0.11 },
      { pos: [0.12, 0.48, 0.06], rot: [-0.08, -0.26, Math.PI / 2 + 0.08], len: 0.95, r: 0.095 },
      { pos: [0.0, 0.63, -0.04], rot: [0.15, 0.45, Math.PI / 2 - 0.24], len: 0.88, r: 0.085 },
    ];
    logSpecs.forEach(({ pos, rot, len, r }) => {
      const log = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.92, r, len, 10), logMat);
      log.position.set(...pos);
      log.rotation.set(...rot);
      fpGroup.add(log);
    });

    // 5. Custom GLSL Volumetric Dancing Fireplace Flames (5 layered flame tongues)
    const flameConfigs = [
      { pos: [0.0, 1.02, -0.04], scale: [1.18, 1.26, 1], rotY: 0.0, seed: 1.1 },
      { pos: [-0.26, 0.94, 0.02], scale: [0.78, 1.02, 1], rotY: 0.42, seed: 3.7 },
      { pos: [0.27, 0.92, -0.02], scale: [0.76, 0.98, 1], rotY: -0.45, seed: 6.4 },
      { pos: [0.04, 0.98, -0.14], scale: [0.95, 1.12, 1], rotY: 0.95, seed: 9.2 },
      { pos: [-0.06, 0.88, 0.08], scale: [0.68, 0.82, 1], rotY: -0.92, seed: 12.6 },
    ];
    const flamePlaneGeo = new THREE.PlaneGeometry(1, 1, 8, 14);
    flameConfigs.forEach(({ pos, scale, rotY, seed }) => {
      const uniforms = {
        uTime: { value: 0 },
        uSeed: { value: seed },
      };
      this.flameUniforms.push(uniforms);

      const mat = new THREE.ShaderMaterial({
        vertexShader: FLAME_VERTEX_SHADER,
        fragmentShader: FLAME_FRAGMENT_SHADER,
        uniforms,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      });

      const flameMesh = new THREE.Mesh(flamePlaneGeo, mat);
      flameMesh.position.set(...pos);
      flameMesh.scale.set(...scale);
      flameMesh.rotation.y = rotY;
      fpGroup.add(flameMesh);
    });

    // 6. Rising Glowing Orange Ember Particles inside & above firebox
    const emberCount = 68;
    const emberPositions = new Float32Array(emberCount * 3);
    const emberData = [];
    for (let i = 0; i < emberCount; i++) {
      const item = {
        x: (Math.random() - 0.5) * 0.95,
        y: 0.45 + Math.random() * 1.35,
        z: (Math.random() - 0.5) * 0.42,
        vy: 0.42 + Math.random() * 0.65,
        phase: Math.random() * Math.PI * 2,
        amp: 0.08 + Math.random() * 0.14,
      };
      emberData.push(item);
      emberPositions[i * 3] = item.x;
      emberPositions[i * 3 + 1] = item.y;
      emberPositions[i * 3 + 2] = item.z;
    }
    const emberGeo = new THREE.BufferGeometry();
    emberGeo.setAttribute('position', new THREE.BufferAttribute(emberPositions, 3));
    const emberMat = new THREE.PointsMaterial({
      map: this.emberGlowTex,
      color: new THREE.Color(1.6, 0.72, 0.18), // HDR warm orange triggers gentle bloom
      size: 0.095,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.emberPoints = new THREE.Points(emberGeo, emberMat);
    this.emberData = emberData;
    fpGroup.add(this.emberPoints);

    // 7. Heavy Dark Walnut Mantelpiece & Corbels
    const mantel = new THREE.Mesh(new THREE.BoxGeometry(3.38, 0.24, 0.92), mantelWoodMat);
    mantel.position.set(0, 2.7, 0.16);
    mantel.castShadow = true;
    mantel.receiveShadow = true;
    fpGroup.add(mantel);

    [-1.18, 1.18].forEach((cx) => {
      const corbel = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.36, 0.66), mantelWoodMat);
      corbel.position.set(cx, 2.42, 0.22);
      fpGroup.add(corbel);
    });

    // Subtle pine garland swag resting along the mantelpiece + cascading down the right fireplace side (Country Living inspo!)
    const garlandMat = new THREE.MeshStandardMaterial({ color: 0x194729, roughness: 0.86 });
    for (let i = 0; i < 20; i++) {
      const t = i / 19;
      const gx = -1.52 + t * 3.04;
      const sag = Math.sin(t * Math.PI) * 0.05;
      const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(0.115, 0), garlandMat);
      puff.position.set(gx, 2.84 - sag * 0.4, 0.52);
      puff.scale.set(1.25, 0.75, 0.88);
      puff.rotation.set(i * 0.4, i * 0.7, 0);
      fpGroup.add(puff);
    }
    // Cascading evergreen garland drape down the right fireplace column toward the tree
    for (let i = 0; i < 16; i++) {
      const t = i / 15;
      const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(0.12 - t * 0.025, 0), garlandMat);
      puff.position.set(1.48 + Math.sin(t * 4) * 0.03, 2.74 - t * 2.2, 0.56);
      puff.scale.set(1.05, 1.35, 0.82);
      puff.rotation.set(i * 0.6, i * 0.3, 0);
      fpGroup.add(puff);
    }

    // Stoneware Ceramic Kindling Crock filled with birch sticks beside the hearth (Country Living inspo!)
    const crockGroup = new THREE.Group();
    crockGroup.position.set(1.45, 0.22, 0.78);
    const crockBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.21, 0.48, 18),
      new THREE.MeshStandardMaterial({ color: 0xd9cdb8, roughness: 0.55 })
    );
    crockBody.position.y = 0.24;
    crockGroup.add(crockBody);
    const stickMat = new THREE.MeshStandardMaterial({ color: 0x4b3120, roughness: 0.92 });
    for (let s = 0; s < 14; s++) {
      const sa = (s / 14) * Math.PI * 2;
      const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, 0.56 + (s % 3) * 0.1, 6), stickMat);
      stick.position.set(Math.cos(sa) * 0.11, 0.48, Math.sin(sa) * 0.11);
      stick.rotation.set((Math.sin(sa) * 0.22), 0, (-Math.cos(sa) * 0.22));
      crockGroup.add(stick);
    }
    fpGroup.add(crockGroup);

    // 8. Three Velvet Knit Christmas Stockings Hanging from the Mantel
    const stockingColors = [0x8f1826, 0x16523b, 0x7a1a35];
    const furMat = new THREE.MeshStandardMaterial({ color: 0xf2e8d5, roughness: 0.95 });
    const stockingXs = [-0.72, 0.0, 0.72];

    stockingXs.forEach((sx, idx) => {
      const stGroup = new THREE.Group();
      stGroup.position.set(sx, 2.58, 0.62);
      stGroup.rotation.z = (idx - 1) * 0.05;

      const velvetMat = new THREE.MeshStandardMaterial({
        color: stockingColors[idx],
        roughness: 0.86,
        metalness: 0.05,
      });

      const hook = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.008, 8, 14), brassMat);
      hook.position.set(0, 0.04, 0);
      stGroup.add(hook);

      const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.12, 0.14, 14), furMat);
      cuff.position.set(0, -0.07, 0);
      stGroup.add(cuff);

      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.11, 0.42, 14), velvetMat);
      leg.position.set(0, -0.34, 0);
      stGroup.add(leg);

      const foot = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.18, 6, 12), velvetMat);
      foot.rotation.z = Math.PI * 0.42;
      foot.position.set(0.08, -0.56, 0.02);
      stGroup.add(foot);

      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.112, 0.112, 0.028, 14), brassMat);
      band.position.set(0, -0.15, 0);
      stGroup.add(band);

      this.stockingGroups.push({ group: stGroup, baseRot: (idx - 1) * 0.05, phase: idx * 1.4 });
      fpGroup.add(stGroup);
    });

    // 9. Six Warm Ivory Pillar Candles along the Mantel Garland (Country Living inspo!)
    const waxMat = new THREE.MeshStandardMaterial({
      color: 0xf7eedc,
      roughness: 0.38,
      emissive: new THREE.Color(0x52300e),
      emissiveIntensity: 0.32,
    });
    const candleSpecs = [
      { x: -1.18, h: 0.34, r: 0.052 },
      { x: -0.92, h: 0.22, r: 0.048 },
      { x: -0.34, h: 0.30, r: 0.050 },
      { x: -0.08, h: 0.42, r: 0.054 },
      { x: 0.72, h: 0.26, r: 0.048 },
      { x: 1.06, h: 0.38, r: 0.052 },
    ];
    candleSpecs.forEach(({ x, h, r }, idx) => {
      const cGroup = new THREE.Group();
      cGroup.position.set(x, 2.82, 0.26);

      const wax = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.03, h, 12), waxMat);
      wax.position.y = h * 0.5;
      cGroup.add(wax);

      const flameMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(1.75, 1.18, 0.44),
      });
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.085, 8), flameMat);
      flame.position.y = h + 0.048;
      cGroup.add(flame);

      const halo = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: this.softGlowTex,
          color: 0xffc86e,
          transparent: true,
          opacity: 0.52,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      halo.scale.set(0.32, 0.32, 1);
      halo.position.copy(flame.position);
      cGroup.add(halo);

      this.candleFlames.push({ flame, halo, phase: idx * 2.1 + 0.6 });
      fpGroup.add(cGroup);
    });

    // Soft local mantel candle glow
    this.candleLight = new THREE.PointLight(0xffbe68, 6.2, 6.0, 1.7);
    this.candleLight.position.set(0, 3.55, 0.48);
    fpGroup.add(this.candleLight);

    // Interactive invisible hitboxes for Fireplace, Mantel Candles, Stockings & Kindling Crock!
    const envHitMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
    const addFpHit = (size, pos, envId, title, subtitle, hint) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(...size), envHitMat);
      m.position.set(...pos);
      m.userData = { type: 'env', envId, title, subtitle, hint };
      fpGroup.add(m);
      this.envHitMeshes.push(m);
    };
    addFpHit([1.65, 1.45, 0.9], [0, 0.95, 0.05], 'fireplace', 'Crackling Hearth Fireplace', 'Warm timber fire', 'Click to stoke the flames 🔥');
    addFpHit([2.7, 0.65, 0.7], [0, 3.12, 0.28], 'candles', 'Mantel Pillar Candles', 'Beeswax candlelight', 'Click to toggle candlelight 🕯️');
    addFpHit([2.0, 0.72, 0.4], [0, 2.25, 0.64], 'stockings', 'Holiday Mantel Stockings', 'Hung with care', 'Click to jingle the stockings 🧦');
    addFpHit([0.58, 0.85, 0.58], [1.45, 0.58, 0.78], 'kindling', 'Birch Kindling Crock', 'Seasoned firewood', 'Click to toss kindling on fire 🪵');

    this.scene.add(fpGroup);

    // 10. Real Warm Flickering Shadow-Casting Fireplace Light (fast 512x512 shadow map for 60 FPS!)
    fpGroup.updateMatrixWorld(true);
    const localLightPos = new THREE.Vector3(0, 1.05, 0.65);
    localLightPos.applyMatrix4(fpGroup.matrixWorld);
    this.fireplaceBasePos.copy(localLightPos);

    this.fireplaceLight = new THREE.PointLight(0xff8432, 42, 18, 1.45);
    this.fireplaceLight.position.copy(localLightPos);
    this.fireplaceLight.castShadow = true;
    this.fireplaceLight.shadow.mapSize.set(512, 512);
    this.fireplaceLight.shadow.bias = -0.0012;
    this.fireplaceLight.shadow.normalBias = 0.03;
    this.scene.add(this.fireplaceLight);

    const localCorePos = new THREE.Vector3(0, 0.82, 0.05).applyMatrix4(fpGroup.matrixWorld);
    this.fireplaceCoreLight = new THREE.PointLight(0xff6218, 18, 6.5, 1.6);
    this.fireplaceCoreLight.position.copy(localCorePos);
    this.scene.add(this.fireplaceCoreLight);
  }

  /**
   * Back-Right Wall — Frosted Mullioned Wood Window looking onto Midnight Winter Sky,
   * Drifting Exterior Snowflakes, and Silvery-Blue Moonlight Contrast
   */
  _buildFrostedWindowAndExterior() {
    const winGroup = new THREE.Group();
    const winX = 3.95;
    const winY = 4.05;
    const winZ = -6.18;
    const winW = 3.2;
    const winH = 3.8;

    const frameMat = new THREE.MeshStandardMaterial({
      color: 0x331d10,
      roughness: 0.54,
      metalness: 0.06,
    });

    // Outer deep recessed window casing
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(winW + 0.34, 0.18, 0.34), frameMat);
    topBar.position.set(winX, winY + winH / 2 + 0.06, winZ + 0.06);
    winGroup.add(topBar);

    const sill = new THREE.Mesh(new THREE.BoxGeometry(winW + 0.44, 0.16, 0.44), frameMat);
    sill.position.set(winX, winY - winH / 2 - 0.04, winZ + 0.12);
    sill.receiveShadow = true;
    winGroup.add(sill);

    [-1, 1].forEach((side) => {
      const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.18, winH + 0.24, 0.32), frameMat);
      jamb.position.set(winX + side * (winW / 2 + 0.06), winY, winZ + 0.06);
      winGroup.add(jamb);
    });

    // Crisp timber grid mullions (2 columns × 3 rows)
    const vMullion = new THREE.Mesh(new THREE.BoxGeometry(0.075, winH, 0.12), frameMat);
    vMullion.position.set(winX, winY, winZ + 0.02);
    winGroup.add(vMullion);

    [-0.62, 0.62].forEach((yOff) => {
      const hMullion = new THREE.Mesh(new THREE.BoxGeometry(winW, 0.07, 0.12), frameMat);
      hMullion.position.set(winX, winY + yOff, winZ + 0.02);
      winGroup.add(hMullion);
    });

    // Subtle frosted glass pane with delicate icy tint & specular reflection
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xbad4f5,
      transparent: true,
      opacity: 0.15,
      roughness: 0.22,
      metalness: 0.05,
      clearcoat: 0.8,
      clearcoatRoughness: 0.2,
      depthWrite: false,
    });
    const glassPane = new THREE.Mesh(new THREE.PlaneGeometry(winW, winH), glassMat);
    glassPane.position.set(winX, winY, winZ - 0.02);
    winGroup.add(glassPane);

    // Subtle frosty snow ledge resting on the exterior sill
    const sillSnowMat = new THREE.MeshStandardMaterial({
      color: 0xc2d4eb,
      roughness: 0.85,
      metalness: 0.02,
    });
    const sillSnow = new THREE.Mesh(new THREE.BoxGeometry(winW - 0.08, 0.09, 0.16), sillSnowMat);
    sillSnow.position.set(winX, winY - winH / 2 + 0.06, winZ - 0.12);
    winGroup.add(sillSnow);

    // Midnight-blue winter sky plane outside the window
    this.skyUniforms = { uTime: { value: 0 } };
    const skyMat = new THREE.ShaderMaterial({
      vertexShader: WINTER_SKY_VERTEX_SHADER,
      fragmentShader: WINTER_SKY_FRAGMENT_SHADER,
      uniforms: this.skyUniforms,
      depthWrite: false,
    });
    const skyPlane = new THREE.Mesh(new THREE.PlaneGeometry(16, 12), skyMat);
    skyPlane.position.set(winX + 0.4, winY + 0.3, -13.2);
    winGroup.add(skyPlane);

    // Gently drifting exterior winter snowflakes visible through the window panes
    const snowCount = 190;
    const snowPos = new Float32Array(snowCount * 3);
    const snowData = [];
    for (let i = 0; i < snowCount; i++) {
      const flake = {
        x: winX + (Math.random() - 0.5) * 6.8,
        y: 1.0 + Math.random() * 6.6,
        z: -6.7 - Math.random() * 4.2,
        vy: 0.32 + Math.random() * 0.48,
        vx: (Math.random() - 0.5) * 0.18,
        phase: Math.random() * Math.PI * 2,
      };
      snowData.push(flake);
      snowPos[i * 3] = flake.x;
      snowPos[i * 3 + 1] = flake.y;
      snowPos[i * 3 + 2] = flake.z;
    }
    const snowGeo = new THREE.BufferGeometry();
    snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
    const snowMat = new THREE.PointsMaterial({
      map: this.snowGlowTex,
      color: 0xcfe4ff,
      size: 0.13,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.snowPoints = new THREE.Points(snowGeo, snowMat);
    this.snowData = snowData;
    winGroup.add(this.snowPoints);

    // Gentle silvery-blue moonlight streaming softly across windowsill (subtle contrast, never cyan glare)
    const moonSpot = new THREE.SpotLight(0x88b8ff, 18, 18, 0.54, 0.85, 1.6);
    moonSpot.position.set(winX + 1.4, winY + 2.2, -9.8);
    moonSpot.target.position.set(1.6, 1.4, -0.8);
    winGroup.add(moonSpot);
    winGroup.add(moonSpot.target);

    // Delicate moonlight rim directional light
    const moonRim = new THREE.DirectionalLight(0x8eb8f5, 0.22);
    moonRim.position.set(6.5, 6.2, -8.5);
    moonRim.target.position.set(TREE_POS.x, 3.2, TREE_POS.z);
    winGroup.add(moonRim);
    winGroup.add(moonRim.target);

    // Interactive Frosted Window hitbox
    const winHit = new THREE.Mesh(
      new THREE.PlaneGeometry(winW, winH),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
    );
    winHit.position.set(winX, winY, winZ + 0.1);
    winHit.userData = {
      type: 'env',
      envId: 'window',
      title: 'Frosted Winter Window',
      subtitle: 'Midnight alpine snow outside',
      hint: 'Click to trigger snow flurry & sky fireworks ❄️',
    };
    winGroup.add(winHit);
    this.envHitMeshes.push(winHit);

    this.scene.add(winGroup);
  }

  /**
   * Cozy Home Touches: Warm Wooden Side Table with Glowing Table Lamp +
   * 14 Richly Wrapped Realistic Gifts with Metallic Satin Ribbons & Bows
   */
  _buildCozyTouchesAndGifts() {
    const cozyGroup = new THREE.Group();

    // 1. Warm Wooden Accent Side Table near the frosted window
    const tableGroup = new THREE.Group();
    tableGroup.position.set(4.55, 0, -3.55);

    const tableWoodMat = new THREE.MeshStandardMaterial({
      color: 0x452615,
      roughness: 0.48,
      metalness: 0.08,
    });

    const tableTop = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.65, 0.075, 24), tableWoodMat);
    tableTop.position.y = 1.28;
    tableTop.castShadow = true;
    tableTop.receiveShadow = true;
    tableGroup.add(tableTop);

    const lowerShelf = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.05, 20), tableWoodMat);
    lowerShelf.position.y = 0.42;
    tableGroup.add(lowerShelf);

    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.026, 1.26, 10), tableWoodMat);
      leg.position.set(Math.cos(a) * 0.46, 0.63, Math.sin(a) * 0.46);
      leg.castShadow = true;
      tableGroup.add(leg);
    }

    // Tiny Glowing Table Lamp
    const lampBase = new THREE.Mesh(
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(0.14, 0),
          new THREE.Vector2(0.13, 0.06),
          new THREE.Vector2(0.07, 0.14),
          new THREE.Vector2(0.105, 0.28),
          new THREE.Vector2(0.05, 0.40),
        ],
        18
      ),
      new THREE.MeshStandardMaterial({ color: 0xb88b3d, roughness: 0.28, metalness: 0.82 })
    );
    lampBase.position.set(0.05, 1.32, -0.05);
    tableGroup.add(lampBase);

    const shadeMat = new THREE.MeshStandardMaterial({
      color: 0xf7dfba,
      emissive: new THREE.Color(0xffb85c),
      emissiveIntensity: 0.92,
      roughness: 0.72,
      side: THREE.DoubleSide,
    });
    this.tableLampShadeMat = shadeMat;
    const lampShade = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.27, 0.32, 20, 1, true), shadeMat);
    lampShade.position.set(0.05, 1.84, -0.05);
    tableGroup.add(lampShade);

    const lampLight = new THREE.PointLight(0xffc97a, 11.5, 8.5, 1.7);
    lampLight.position.set(0.05, 1.72, -0.05);
    this.tableLampLight = lampLight;
    tableGroup.add(lampLight);

    // Cozy ceramic holiday cocoa mug on the side table
    const mug = new THREE.Mesh(
      new THREE.CylinderGeometry(0.068, 0.058, 0.13, 14),
      new THREE.MeshStandardMaterial({ color: 0x99242e, roughness: 0.35 })
    );
    mug.position.set(-0.28, 1.38, 0.22);
    tableGroup.add(mug);
    this.cocoaPos.set(4.55 - 0.28, 1.48, -3.55 + 0.22);

    // Interactive hitboxes for Table Lamp & Steaming Cocoa Mug
    const tableHitMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
    const lampHit = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.75, 10), tableHitMat);
    lampHit.position.set(0.05, 1.72, -0.05);
    lampHit.userData = {
      type: 'env',
      envId: 'lamp',
      title: 'Warm Linen Table Lamp',
      subtitle: 'Cozy corner reading light',
      hint: 'Click to toggle lamp on / off 💡',
    };
    tableGroup.add(lampHit);
    this.envHitMeshes.push(lampHit);

    const cocoaHit = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 10), tableHitMat);
    cocoaHit.position.set(-0.28, 1.42, 0.22);
    cocoaHit.userData = {
      type: 'env',
      envId: 'cocoa',
      title: 'Spiced Hot Cocoa',
      subtitle: 'Fresh from the kitchen',
      hint: 'Click for a cozy sip & steam puff ☕',
    };
    tableGroup.add(cocoaHit);
    this.envHitMeshes.push(cocoaHit);

    cozyGroup.add(tableGroup);

    // 2. Fourteen Richly Wrapped Realistic Gifts around the tree skirt
    const giftSpecs = [
      { a: -2.55, r: 1.95, w: 0.72, h: 0.52, d: 0.64, col: '#9e1b28', pat: 'plaid', rib: 0xe6be68, rot: 0.28 },
      { a: -2.05, r: 2.38, w: 0.56, h: 0.68, d: 0.54, col: '#1c5c43', pat: 'stripes', rib: 0xd9a84e, rot: -0.42 },
      { a: -1.55, r: 1.85, w: 0.82, h: 0.44, d: 0.62, col: '#203b63', pat: 'dots', rib: 0xe8d5a8, rot: 0.18 },
      { a: -1.05, r: 2.48, w: 0.58, h: 0.56, d: 0.58, col: '#b87a24', pat: 'dots', rib: 0x8f1a28, rot: -0.25 },
      { a: -0.58, r: 2.15, w: 0.68, h: 0.48, d: 0.52, col: '#87182c', pat: 'stripes', rib: 0xf0c975, rot: 0.35 },
      { a: -0.08, r: 2.55, w: 0.54, h: 0.38, d: 0.52, col: '#1b4f3a', pat: 'plaid', rib: 0xdfa742, rot: -0.15 },
      { a: 0.42, r: 2.25, w: 0.76, h: 0.54, d: 0.60, col: '#b22234', pat: 'dots', rib: 0xf2d282, rot: 0.48 },
      { a: 0.92, r: 2.65, w: 0.52, h: 0.64, d: 0.48, col: '#2a4b6e', pat: 'stripes', rib: 0xe5c16c, rot: -0.32 },
      { a: 1.42, r: 2.02, w: 0.66, h: 0.46, d: 0.66, col: '#7d2638', pat: 'dots', rib: 0xe6be68, rot: 0.22 },
      { a: 1.98, r: 2.42, w: 0.62, h: 0.52, d: 0.50, col: '#266148', pat: 'plaid', rib: 0xcf9b3a, rot: -0.52 },
      { a: 2.52, r: 2.08, w: 0.74, h: 0.44, d: 0.58, col: '#a86522', pat: 'plaid', rib: 0x8c1927, rot: 0.14 },
      { a: 3.05, r: 2.35, w: 0.58, h: 0.58, d: 0.52, col: '#941e2f', pat: 'dots', rib: 0xf0cc7a, rot: -0.22 },
      // Two charming stacked accent parcels on top of wide boxes
      { a: -1.55, r: 1.85, w: 0.42, h: 0.34, d: 0.42, col: '#c79332', pat: 'stripes', rib: 0x8f1a28, rot: 0.68, yBase: 0.44 },
      { a: 0.42, r: 2.25, w: 0.40, h: 0.32, d: 0.38, col: '#1f5e45', pat: 'dots', rib: 0xf2d282, rot: -0.38, yBase: 0.54 },
    ];

    giftSpecs.forEach((g) => {
      const gift = new THREE.Group();
      const gx = TREE_POS.x + Math.sin(g.a) * g.r;
      const gz = TREE_POS.z + Math.cos(g.a) * g.r;
      const baseY = 0.026 + (g.yBase || 0);
      gift.position.set(gx, baseY, gz);
      gift.rotation.y = g.rot;

      const wrapTex = createGiftWrapTexture(g.col, g.pat);
      if (wrapTex) {
        wrapTex.colorSpace = THREE.SRGBColorSpace;
        wrapTex.anisotropy = Math.min(4, this.renderer.capabilities.getMaxAnisotropy());
      }

      const boxMat = new THREE.MeshStandardMaterial({
        map: wrapTex,
        roughness: 0.56,
        metalness: 0.08,
      });

      const box = new THREE.Mesh(new THREE.BoxGeometry(g.w, g.h, g.d), boxMat);
      box.position.y = g.h * 0.5;
      box.castShadow = true;
      box.receiveShadow = true;
      gift.add(box);

      // Metallic satin crossed ribbons
      const ribMat = new THREE.MeshStandardMaterial({
        color: g.rib,
        roughness: 0.28,
        metalness: 0.58,
      });
      const rw = Math.min(g.w, g.d) * 0.14;
      const bandX = new THREE.Mesh(new THREE.BoxGeometry(g.w + 0.012, g.h + 0.012, rw), ribMat);
      bandX.position.y = g.h * 0.5;
      gift.add(bandX);

      const bandZ = new THREE.Mesh(new THREE.BoxGeometry(rw, g.h + 0.012, g.d + 0.012), ribMat);
      bandZ.position.y = g.h * 0.5;
      gift.add(bandZ);

      // Sculpted satin bow loops on top
      const bowGroup = new THREE.Group();
      bowGroup.position.y = g.h + 0.015;
      const loopGeo = new THREE.TorusGeometry(rw * 0.72, rw * 0.24, 8, 16);
      for (let k = 0; k < 4; k++) {
        const loop = new THREE.Mesh(loopGeo, ribMat);
        const la = (k / 4) * Math.PI * 2 + Math.PI / 4;
        loop.position.set(Math.cos(la) * rw * 0.58, rw * 0.42, Math.sin(la) * rw * 0.58);
        loop.rotation.y = -la;
        loop.rotation.x = 0.55;
        bowGroup.add(loop);
      }
      const knot = new THREE.Mesh(new THREE.SphereGeometry(rw * 0.42, 10, 10), ribMat);
      knot.position.y = rw * 0.35;
      bowGroup.add(knot);
      gift.add(bowGroup);
      this.giftGroups.push({ group: gift, baseY, phase: giftSpecs.indexOf(g) * 0.7 });
      cozyGroup.add(gift);
    });

    // Interactive hitbox ring around the Wrapped Gifts Pile under the tree
    const giftsHit = new THREE.Mesh(
      new THREE.CylinderGeometry(2.45, 2.65, 0.65, 16),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
    );
    giftsHit.position.set(TREE_POS.x, 0.35, TREE_POS.z);
    giftsHit.userData = {
      type: 'env',
      envId: 'gifts',
      title: 'Wrapped Christmas Presents',
      subtitle: 'Tucked around the brass tree collar',
      hint: 'Click to shake gifts & launch a surprise game 🎁',
    };
    cozyGroup.add(giftsHit);
    this.envHitMeshes.push(giftsHit);

    this.scene.add(cozyGroup);
  }

  /**
   * Furnish the Opposite Side & Right Wall of the Cozy Cabin (360° Lived-In Living Room!):
   * - Plush brown leather cabin sofa facing the tree & fireplace + plaid throw & pillows
   * - Walnut coffee table with Santa's gingerbread cookies & milk (interactive!) + storybook + hurricane lantern
   * - Cozy woven lounge rug
   * - Right-wall dark walnut bookshelf filled with vintage books + leather wingback armchair & ottoman
   * - Hanging wrought-iron cabin chandelier (interactive light switch!)
   * - Front entryway sconces & bench flanking the wreath door
   */
  _buildOppositeSideFurniture() {
    const furnGroup = new THREE.Group();

    const leatherMat = new THREE.MeshStandardMaterial({ color: 0x4b2818, roughness: 0.52, metalness: 0.08 });
    const leatherDark = new THREE.MeshStandardMaterial({ color: 0x351b0f, roughness: 0.58, metalness: 0.06 });
    const walnutMat = new THREE.MeshStandardMaterial({ color: 0x3a2012, roughness: 0.52, metalness: 0.06 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xd4a448, roughness: 0.28, metalness: 0.86 });
    const ironMat = new THREE.MeshStandardMaterial({ color: 0x1d1a18, roughness: 0.55, metalness: 0.78 });
    const hitMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });

    // 1. Lounge Area Rug grounding the opposite sofa & coffee table
    const loungeRug = new THREE.Mesh(
      new THREE.BoxGeometry(5.6, 0.024, 4.2),
      new THREE.MeshStandardMaterial({ color: 0x4b2b1d, roughness: 0.94 })
    );
    loungeRug.position.set(-0.2, 0.012, 7.2);
    loungeRug.receiveShadow = true;
    furnGroup.add(loungeRug);
    const loungeBorder = new THREE.Mesh(
      new THREE.BoxGeometry(5.2, 0.026, 3.8),
      new THREE.MeshStandardMaterial({ color: 0x6b1d26, roughness: 0.92 })
    );
    loungeBorder.position.set(-0.2, 0.014, 7.2);
    furnGroup.add(loungeBorder);

    // 2. Plush Tufted Brown Leather Cabin Sofa facing the Tree & Fireplace (z = 8.95)
    const sofa = new THREE.Group();
    sofa.position.set(-0.2, 0, 8.95);

    // Base frame & turned walnut legs
    const sofaBase = new THREE.Mesh(new THREE.BoxGeometry(3.7, 0.34, 1.35), leatherDark);
    sofaBase.position.y = 0.34;
    sofa.add(sofaBase);
    [[-1.65, -0.52], [1.65, -0.52], [-1.65, 0.52], [1.65, 0.52]].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.038, 0.2, 8), walnutMat);
      leg.position.set(lx, 0.1, lz);
      sofa.add(leg);
    });
    // Backrest & rolled armrests
    const sofaBack = new THREE.Mesh(new THREE.BoxGeometry(3.7, 1.05, 0.32), leatherMat);
    sofaBack.position.set(0, 0.98, 0.52);
    sofa.add(sofaBack);
    [-1.72, 1.72].forEach((ax) => {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.72, 1.35), leatherMat);
      arm.position.set(ax, 0.72, 0);
      sofa.add(arm);
    });
    // Three plush seat cushions
    [-1.08, 0, 1.08].forEach((cx) => {
      const cush = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.24, 1.05), leatherMat);
      cush.position.set(cx, 0.62, -0.08);
      sofa.add(cush);
    });
    // Draped crimson-plaid throw blanket over right arm & cushion
    const plaidTex = createGiftWrapTexture('#8e1b26', 'plaid');
    if (plaidTex) plaidTex.colorSpace = THREE.SRGBColorSpace;
    const throwBlanket = new THREE.Mesh(
      new THREE.BoxGeometry(0.76, 0.08, 1.24),
      new THREE.MeshStandardMaterial({ map: plaidTex, roughness: 0.9 })
    );
    throwBlanket.position.set(1.22, 0.76, -0.06);
    throwBlanket.rotation.z = -0.14;
    sofa.add(throwBlanket);

    // Two cozy knit pillows (forest green & cream wool)
    const p1 = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.44, 0.18),
      new THREE.MeshStandardMaterial({ color: 0x194a34, roughness: 0.92 })
    );
    p1.position.set(-1.26, 0.92, 0.22);
    p1.rotation.set(-0.22, 0.32, 0.12);
    sofa.add(p1);
    const p2 = new THREE.Mesh(
      new THREE.BoxGeometry(0.44, 0.42, 0.18),
      new THREE.MeshStandardMaterial({ color: 0xdccbb2, roughness: 0.92 })
    );
    p2.position.set(1.18, 0.92, 0.22);
    p2.rotation.set(-0.2, -0.35, -0.1);
    sofa.add(p2);
    furnGroup.add(sofa);

    // 3. Rustic Dark Walnut Coffee Table (in front of sofa at z = 6.35)
    const coffeeTable = new THREE.Group();
    coffeeTable.position.set(-0.2, 0, 6.35);
    const ctTop = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.1, 1.15), walnutMat);
    ctTop.position.y = 0.66;
    ctTop.receiveShadow = true;
    coffeeTable.add(ctTop);
    const ctShelf = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.06, 0.88), walnutMat);
    ctShelf.position.y = 0.24;
    coffeeTable.add(ctShelf);
    [[-1.02, -0.45], [1.02, -0.45], [-1.02, 0.45], [1.02, 0.45]].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.64, 0.09), walnutMat);
      leg.position.set(lx, 0.32, lz);
      coffeeTable.add(leg);
    });

    // Santa's Plate of Gingerbread Cookies & Glass of Milk on the Coffee Table (Interactive!)
    const plate = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.19, 0.03, 18),
      new THREE.MeshStandardMaterial({ color: 0xf4eee2, roughness: 0.25 })
    );
    plate.position.set(0.22, 0.725, 0.05);
    coffeeTable.add(plate);
    const cookieMat = new THREE.MeshStandardMaterial({ color: 0x9b5a28, roughness: 0.85 });
    [[-0.07, -0.04], [0.06, -0.05], [0.0, 0.07]].forEach(([cx, cz]) => {
      const ck = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.024, 12), cookieMat);
      ck.position.set(0.22 + cx, 0.75, 0.05 + cz);
      coffeeTable.add(ck);
    });
    const milk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.046, 0.18, 14),
      new THREE.MeshStandardMaterial({ color: 0xfbf8f2, roughness: 0.18 })
    );
    milk.position.set(0.56, 0.80, -0.06);
    coffeeTable.add(milk);
    this.cookiesPos.set(0.02, 0.84, 6.4);

    // Vintage red holiday storybook on coffee table
    const book = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.06, 0.32),
      new THREE.MeshStandardMaterial({ color: 0x7c1622, roughness: 0.7 })
    );
    book.position.set(-0.62, 0.74, 0.08);
    book.rotation.y = 0.24;
    coffeeTable.add(book);

    // Small glowing hurricane candle lantern on coffee table
    const ctLantern = new THREE.Mesh(
      new THREE.CylinderGeometry(0.085, 0.085, 0.22, 12),
      new THREE.MeshStandardMaterial({ color: 0xffe4aa, emissive: new THREE.Color(0xffb44c), emissiveIntensity: 0.85, transparent: true, opacity: 0.85 })
    );
    ctLantern.position.set(-0.18, 0.82, -0.22);
    coffeeTable.add(ctLantern);

    const cookiesHit = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.38, 0.62), hitMat);
    cookiesHit.position.set(0.32, 0.82, 0.02);
    cookiesHit.userData = {
      type: 'env',
      envId: 'cookies',
      title: "Santa's Cookies & Milk",
      subtitle: 'Fresh gingerbread on the coffee table',
      hint: 'Click to sneak a crunchy cookie 🍪',
    };
    coffeeTable.add(cookiesHit);
    this.envHitMeshes.push(cookiesHit);
    furnGroup.add(coffeeTable);

    // 4. Right Wall — Tall Built-In Wooden Bookshelf (x = 6.52, z = 2.6)
    const shelf = new THREE.Group();
    shelf.position.set(6.52, 0, 2.6);
    shelf.rotation.y = -Math.PI / 2;

    const shelfBack = new THREE.Mesh(new THREE.BoxGeometry(2.8, 5.2, 0.12), walnutMat);
    shelfBack.position.set(0, 2.6, -0.24);
    shelf.add(shelfBack);
    [-1.36, 1.36].forEach((sx) => {
      const side = new THREE.Mesh(new THREE.BoxGeometry(0.14, 5.2, 0.62), walnutMat);
      side.position.set(sx, 2.6, 0);
      shelf.add(side);
    });
    const bookColors = [0x7e1d26, 0x1a4734, 0x22385c, 0x8a5b24, 0x522a3d, 0x3b2c20, 0x993524];
    for (let row = 0; row < 5; row++) {
      const sy = 0.45 + row * 1.05;
      const plank = new THREE.Mesh(new THREE.BoxGeometry(2.72, 0.09, 0.6), walnutMat);
      plank.position.set(0, sy, 0);
      shelf.add(plank);
      if (row < 4) {
        let bx = -1.14;
        for (let b = 0; b < 13 && bx < 1.12; b++) {
          const bw = 0.09 + ((b * 7 + row * 3) % 4) * 0.022;
          const bh = 0.42 + ((b * 5 + row * 11) % 5) * 0.06;
          const bk = new THREE.Mesh(
            new THREE.BoxGeometry(bw, bh, 0.34),
            new THREE.MeshStandardMaterial({ color: bookColors[(b + row * 2) % bookColors.length], roughness: 0.72 })
          );
          bk.position.set(bx + bw * 0.5, sy + 0.045 + bh * 0.5, 0.04);
          shelf.add(bk);
          bx += bw + 0.03;
        }
      }
    }
    const shelfCrown = new THREE.Mesh(new THREE.BoxGeometry(2.96, 0.18, 0.72), walnutMat);
    shelfCrown.position.set(0, 5.24, 0.04);
    shelf.add(shelfCrown);
    furnGroup.add(shelf);

    // 5. Cozy Leather Wingback Reading Armchair & Ottoman near Right Wall (x = 4.35, z = 4.2)
    const chair = new THREE.Group();
    chair.position.set(4.35, 0, 4.2);
    chair.rotation.y = -Math.PI * 0.72;
    const chSeat = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.36, 1.1), leatherMat);
    chSeat.position.y = 0.44;
    chair.add(chSeat);
    const chBack = new THREE.Mesh(new THREE.BoxGeometry(1.18, 1.15, 0.28), leatherMat);
    chBack.position.set(0, 1.05, 0.42);
    chair.add(chBack);
    [-0.54, 0.54].forEach((ax) => {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.65, 1.08), leatherDark);
      arm.position.set(ax, 0.68, 0);
      chair.add(arm);
    });
    // Ottoman footrest in front of armchair
    const ottoman = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.34, 0.64), leatherDark);
    ottoman.position.set(0, 0.26, -1.02);
    chair.add(ottoman);
    furnGroup.add(chair);

    // 6. Entryway Bench & Glowing Brass Wall Sconces flanking the Front Door (z = 13.75)
    [-1.75, 1.75].forEach((sx) => {
      const scPlate = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.42, 0.06), brassMat);
      scPlate.position.set(sx, 3.2, 14.12);
      furnGroup.add(scPlate);
      const scBulb = new THREE.Mesh(
        new THREE.SphereGeometry(0.1, 10, 10),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(1.45, 1.05, 0.52) })
      );
      scBulb.position.set(sx, 3.32, 13.94);
      furnGroup.add(scBulb);
    });
    const entryLight = new THREE.PointLight(0xffbe68, 10, 12, 1.5);
    entryLight.position.set(0, 3.6, 12.6);
    furnGroup.add(entryLight);

    const bench = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.1, 0.58), walnutMat);
    bench.position.set(-3.6, 0.65, 13.6);
    furnGroup.add(bench);
    [-4.35, -2.85].forEach((bx) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.64, 0.52), walnutMat);
      leg.position.set(bx, 0.32, 13.6);
      furnGroup.add(leg);
    });

    // 7. Overhead Hanging Wrought-Iron & Warm-Bulb Cabin Chandelier (Interactive!)
    const chand = new THREE.Group();
    chand.position.set(0.0, 7.15, 3.6);

    const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 2.05, 8), ironMat);
    chain.position.y = 1.02;
    chand.add(chain);

    const ironRing = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.042, 8, 28), ironMat);
    ironRing.rotation.x = Math.PI / 2;
    chand.add(ironRing);

    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1.05, 6), ironMat);
      spoke.rotation.z = Math.PI / 2;
      spoke.rotation.y = a;
      spoke.position.set(Math.cos(a) * 0.52, 0.06, -Math.sin(a) * 0.52);
      chand.add(spoke);

      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.04, 0.08, 10), brassMat);
      cup.position.set(Math.cos(a) * 1.05, 0.08, Math.sin(a) * 1.05);
      chand.add(cup);

      const bMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.45, 1.08, 0.55) });
      this.chandelierBulbMats.push(bMat);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), bMat);
      bulb.position.set(Math.cos(a) * 1.05, 0.19, Math.sin(a) * 1.05);
      chand.add(bulb);
    }

    this.chandelierLight = new THREE.PointLight(0xffcb82, 8.5, 16, 1.6);
    this.chandelierLight.position.set(0, -0.2, 0);
    chand.add(this.chandelierLight);

    const chandHit = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.25, 0.7, 12), hitMat);
    chandHit.userData = {
      type: 'env',
      envId: 'chandelier',
      title: 'Wrought-Iron Cabin Chandelier',
      subtitle: 'Warm overhead cabin lighting',
      hint: 'Click to switch chandelier ON / OFF 💡',
    };
    chand.add(chandHit);
    this.envHitMeshes.push(chandHit);
    furnGroup.add(chand);

    this.scene.add(furnGroup);
  }

  /**
   * Shared evergreen profile helper: lush classic Nordmann Fir silhouette
   */
  _treeRadiusAtY(y) {
    const t = THREE.MathUtils.clamp((y - TREE_BASE_Y) / (TREE_TOP_Y - TREE_BASE_Y), 0, 1);
    return 0.09 + 2.28 * Math.pow(1 - t, 1.06);
  }

  /**
   * True 3-Plane Volumetric 3D Pine-Bough Cluster with spherical-curved outward normals
   * so warm firelight, internal fairy glow, and moonlight sculpt every branch naturally
   */
  _createPineSprigGeometry() {
    const positions = [];
    const normals = [];
    const uvs = [];
    const indices = [];

    const addCard = (angleY, tiltX, rollZ, width, height, bend) => {
      const baseIndex = positions.length / 3;
      const cosY = Math.cos(angleY);
      const sinY = Math.sin(angleY);
      const cosX = Math.cos(tiltX);
      const sinX = Math.sin(tiltX);
      const cosZ = Math.cos(rollZ);
      const sinZ = Math.sin(rollZ);

      const cols = 2;
      const rows = 2;
      for (let iy = 0; iy <= rows; iy++) {
        const v = iy / rows;
        for (let ix = 0; ix <= cols; ix++) {
          const u = ix / cols;
          const ux = u - 0.5;
          let lx = ux * width;
          // Gentle natural arch + slight cup across width
          let ly = -v * v * bend + (0.25 - ux * ux) * 0.08;
          let lz = v * height;

          // Roll around Z for volumetric V-splay
          const rlx = lx * cosZ - ly * sinZ;
          const rly = lx * sinZ + ly * cosZ;
          lx = rlx;
          ly = rly;

          // Tilt around X
          const ty = ly * cosX - lz * sinX;
          const tz = ly * sinX + lz * cosX;

          // Yaw around Y
          const rx = lx * cosY + tz * sinY;
          const rz = -lx * sinY + tz * cosY;

          positions.push(rx, ty, rz);

          // Outward-and-upward sculpted normal for rich 3D lighting across the bough
          const nx = sinY * 0.42 + ux * 0.45 * cosY;
          const ny = 0.72 + (1 - v) * 0.25;
          const nz = cosY * 0.42 - ux * 0.45 * sinY;
          const invLen = 1 / Math.hypot(nx, ny, nz);
          normals.push(nx * invLen, ny * invLen, nz * invLen);
          uvs.push(u, v);
        }
      }

      const stride = cols + 1;
      for (let iy = 0; iy < rows; iy++) {
        for (let ix = 0; ix < cols; ix++) {
          const a = baseIndex + iy * stride + ix;
          const b = a + 1;
          const c = a + stride;
          const d = c + 1;
          indices.push(a, c, b, b, c, d);
        }
      }
    };

    // Lightweight 2-plane curved pine bough spray (crisp feathery fir look + 3x faster GPU performance!)
    addCard(0.0, 0.02, 0.0, 0.96, 1.12, 0.14);
    addCard(0.0, -0.04, 0.72, 0.84, 1.02, 0.10);

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    return geo;
  }

  /**
   * Country-Living Inspired Hyper-Realistic Balsam Fir Christmas Tree (Optimized for 60 FPS):
   * - Flared brushed-brass metallic tree collar at base (straight from inspo photo!)
   * - Cedar trunk + real radiating woody branch limbs in irregular natural whorls
   * - ~1,450 crisp, layered, feathered Balsam Fir pine sprays with natural dark negative-space pockets
   * - Draped crimson-tartan diagonal ribbon garland + gleaming antique-gold bead garland
   * - 520 warm pinpoint golden incandescent fairy lights nestled deep along every branch
   */
  _buildChristmasTree() {
    const treeGroup = new THREE.Group();
    treeGroup.position.copy(TREE_POS);

    // 1. Flared Brushed-Brass Metallic Tree Collar (straight from Country Living inspo!)
    const collarMat = new THREE.MeshStandardMaterial({
      color: 0xd4a448,
      roughness: 0.28,
      metalness: 0.86,
    });
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.60, 0.48, 28), collarMat);
    collar.position.y = 0.25;
    collar.castShadow = true;
    collar.receiveShadow = true;
    treeGroup.add(collar);

    const collarLip = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.018, 8, 28), collarMat);
    collarLip.rotation.x = Math.PI / 2;
    collarLip.position.y = 0.49;
    treeGroup.add(collarLip);

    // 2. Textured Cedar Trunk
    const trunkMat = new THREE.MeshStandardMaterial({
      color: 0x3b2214,
      roughness: 0.92,
      metalness: 0.02,
    });
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.22, 5.4, 12), trunkMat);
    trunk.position.y = 2.8;
    trunk.castShadow = true;
    treeGroup.add(trunk);

    // 3. Slim Dark Shadowed Interior Core (casts soft tree shadow cheaply while leaving organic gaps at outer tips!)
    const corePoints = [];
    for (let i = 0; i <= 12; i++) {
      const t = i / 12;
      const y = TREE_BASE_Y + 0.08 + t * (TREE_TOP_Y - TREE_BASE_Y - 0.16);
      const r = Math.max(0.03, this._treeRadiusAtY(y) * 0.46);
      corePoints.push(new THREE.Vector2(r, y));
    }
    corePoints.push(new THREE.Vector2(0.015, TREE_TOP_Y - 0.05));
    const coreGeo = new THREE.LatheGeometry(corePoints, 14);
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0x05140b,
      roughness: 0.96,
      metalness: 0.0,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    coreMesh.castShadow = true;
    treeGroup.add(coreMesh);

    // Deterministic seeded PRNG
    let seed = 20261225;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    // 4. Real Radiating Woody Branch Limbs (visible authentic structure inside the boughs!)
    const limbGeo = new THREE.CylinderGeometry(0.012, 0.036, 1.0, 6);
    limbGeo.rotateX(Math.PI / 2);
    limbGeo.translate(0, 0, 0.5);
    const limbTransforms = [];
    const dummy = new THREE.Object3D();

    // 5. Crisp Feathered Balsam Fir Bough Clusters (~1,420 instances -> 60 FPS & super realistic silhouette!)
    const pineTex = createPineFoliageTexture();
    if (pineTex) {
      pineTex.colorSpace = THREE.SRGBColorSpace;
      pineTex.anisotropy = 4;
    }

    const sprigGeo = this._createPineSprigGeometry();
    const sprigMat = new THREE.MeshStandardMaterial({
      map: pineTex,
      alphaTest: 0.34,
      side: THREE.DoubleSide,
      roughness: 0.64,
      metalness: 0.03,
    });

    const transforms = [];
    const colors = [];
    const tmpColor = new THREE.Color();

    const cDeep = new THREE.Color(0.42, 0.50, 0.42);
    const cMid = new THREE.Color(0.72, 0.82, 0.70);
    const cTip = new THREE.Color(0.92, 0.98, 0.84);

    // 17 distinct irregular real-fir branch whorls (distinct layered tiers with natural air pockets!)
    const numWhorls = 17;
    for (let w = 0; w < numWhorls; w++) {
      const wt = w / (numWhorls - 1);
      const whorlY = THREE.MathUtils.lerp(TREE_BASE_Y + 0.04, TREE_TOP_Y - 0.08, wt);
      const maxR = this._treeRadiusAtY(whorlY);

      // Primary limbs radiating around this whorl
      const numLimbs = Math.max(5, Math.round(13 - wt * 7));
      for (let l = 0; l < numLimbs; l++) {
        const limbAngle = (l / numLimbs) * Math.PI * 2 + w * 0.57 + (rand() - 0.5) * 0.24;
        const limbLen = maxR * (0.86 + rand() * 0.24);
        const limbPitch = THREE.MathUtils.lerp(0.16, -0.34, Math.pow(wt, 0.82)) + (rand() - 0.5) * 0.14;

        // Add wooden branch limb
        dummy.position.set(0, whorlY + (rand() - 0.5) * 0.08, 0);
        dummy.rotation.set(0, 0, 0);
        dummy.rotateY(limbAngle);
        dummy.rotateX(limbPitch);
        dummy.scale.set(1 - wt * 0.55, 1 - wt * 0.55, limbLen * 0.82);
        dummy.updateMatrix();
        limbTransforms.push(dummy.matrix.clone());

        // Clothe each limb with 4 to 7 layered feathery pine sprays radiating outward & slightly upturned at the tips!
        const spraysOnLimb = Math.max(3, Math.round((7.5 - wt * 3.8) * (0.85 + rand() * 0.3)));
        for (let s = 0; s < spraysOnLimb; s++) {
          const st = (s + 0.35) / spraysOnLimb; // 0 = near trunk, 1 = outer irregular feathery tip
          const r = limbLen * (0.28 + st * 0.68);
          const sideFan = (s % 2 === 0 ? 1 : -1) * (0.26 * (1 - st * 0.5)) + (rand() - 0.5) * 0.18;
          const a = limbAngle + sideFan;
          const droopDrop = Math.sin(limbPitch) * r * 0.65;
          const py = whorlY - droopDrop + (st > 0.72 ? 0.05 : 0) + (rand() - 0.5) * 0.12;

          dummy.position.set(Math.sin(a) * r * 0.68, py, Math.cos(a) * r * 0.68);
          dummy.rotation.set(0, 0, 0);
          dummy.rotateY(a);
          // Real Fraser/Balsam fir tips gently upturn at the very end of each bough!
          const tipUpturn = st > 0.7 ? -0.18 : 0.06;
          dummy.rotateX(limbPitch + tipUpturn + (rand() - 0.5) * 0.22);
          dummy.rotateZ((rand() - 0.5) * 0.42);

          const scaleBase = THREE.MathUtils.lerp(1.18, 0.38, Math.pow(wt, 0.85)) * (0.76 + (1 - st * 0.22) * 0.36);
          dummy.scale.set(scaleBase * (0.86 + rand() * 0.34), scaleBase, scaleBase * (0.82 + rand() * 0.36));
          dummy.updateMatrix();
          transforms.push(dummy.matrix.clone());

          const ao = THREE.MathUtils.clamp(st * 0.78 + wt * 0.22 + (rand() - 0.5) * 0.14, 0, 1);
          tmpColor.copy(cDeep).lerp(cMid, Math.min(1, ao * 1.25));
          if (ao > 0.62) tmpColor.lerp(cTip, (ao - 0.62) * 1.5);
          colors.push(tmpColor.clone());
        }
      }
    }

    // Lush apical crown shoots beneath the golden Bethlehem star
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2 + rand() * 0.3;
      const py = TREE_TOP_Y - 0.28 + rand() * 0.3;
      const r = 0.02 + rand() * 0.09;
      dummy.position.set(Math.sin(a) * r, py, Math.cos(a) * r);
      dummy.rotation.set(0, 0, 0);
      dummy.rotateY(a);
      dummy.rotateX(-0.78 - rand() * 0.3);
      dummy.scale.setScalar(0.35 + rand() * 0.14);
      dummy.updateMatrix();
      transforms.push(dummy.matrix.clone());
      colors.push(cMid.clone().lerp(cTip, rand() * 0.65));
    }

    const limbMesh = new THREE.InstancedMesh(limbGeo, trunkMat, limbTransforms.length);
    limbTransforms.forEach((m, i) => limbMesh.setMatrixAt(i, m));
    limbMesh.instanceMatrix.needsUpdate = true;
    treeGroup.add(limbMesh);

    const foliageMesh = new THREE.InstancedMesh(sprigGeo, sprigMat, transforms.length);
    // Skipping alpha-tested shadow map pass on foliage gives a HUGE 60 FPS speedup while coreMesh casts the floor shadow!
    foliageMesh.castShadow = false;
    foliageMesh.receiveShadow = false;
    for (let i = 0; i < transforms.length; i++) {
      foliageMesh.setMatrixAt(i, transforms[i]);
      foliageMesh.setColorAt(i, colors[i]);
    }
    foliageMesh.instanceMatrix.needsUpdate = true;
    if (foliageMesh.instanceColor) foliageMesh.instanceColor.needsUpdate = true;
    treeGroup.add(foliageMesh);

    // 6. Draped Crimson-Tartan Ribbon Garland weaving diagonally through the branches (straight from inspo photo!)
    const ribbonPts = [];
    const ribbonSteps = 72;
    for (let i = 0; i <= ribbonSteps; i++) {
      const u = i / ribbonSteps;
      const ry = THREE.MathUtils.lerp(1.02, 5.25, u);
      const ra = u * Math.PI * 2 * 4.2 + 0.4;
      const rr = this._treeRadiusAtY(ry) * (0.94 + Math.sin(u * Math.PI * 16) * 0.07) + 0.05;
      ribbonPts.push(new THREE.Vector3(Math.sin(ra) * rr, ry, Math.cos(ra) * rr));
    }
    const ribbonCurve = new THREE.CatmullRomCurve3(ribbonPts);
    const ribbonGeo = new THREE.TubeGeometry(ribbonCurve, 120, 0.036, 5, false);
    const ribbonTex = createGiftWrapTexture('#9c1b28', 'plaid');
    if (ribbonTex) {
      ribbonTex.wrapS = ribbonTex.wrapT = THREE.RepeatWrapping;
      ribbonTex.repeat.set(28, 1);
      ribbonTex.colorSpace = THREE.SRGBColorSpace;
    }
    const ribbonMat = new THREE.MeshStandardMaterial({
      map: ribbonTex,
      roughness: 0.62,
      metalness: 0.08,
    });
    const ribbonMesh = new THREE.Mesh(ribbonGeo, ribbonMat);
    treeGroup.add(ribbonMesh);

    // 7. Subtle Deep-Nested Accent Mini-Baubles & Silver Tin Stars (Country Living inspo!)
    const miniGeo = new THREE.SphereGeometry(0.064, 10, 8);
    const miniMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.16,
      metalness: 0.68,
      clearcoat: 0.8,
    });
    const miniCount = 38;
    const miniMesh = new THREE.InstancedMesh(miniGeo, miniMat, miniCount);
    const miniPalette = [
      new THREE.Color(0xdcb45c), // antique gold
      new THREE.Color(0xa61d2e), // festive holly red
      new THREE.Color(0xd87b92), // vintage rose pink accent (from inspo!)
      new THREE.Color(0xb8c0c8), // rustic brushed pewter
    ];
    for (let i = 0; i < miniCount; i++) {
      const mt = i / (miniCount - 1);
      const my = THREE.MathUtils.lerp(0.95, 5.08, mt) + (rand() - 0.5) * 0.14;
      const ma = i * 2.39996 + 0.7;
      const mr = this._treeRadiusAtY(my) * (0.84 + rand() * 0.11);
      dummy.position.set(Math.sin(ma) * mr, my, Math.cos(ma) * mr);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(0.82 + rand() * 0.38);
      dummy.updateMatrix();
      miniMesh.setMatrixAt(i, dummy.matrix);
      miniMesh.setColorAt(i, miniPalette[i % miniPalette.length]);
    }
    miniMesh.instanceMatrix.needsUpdate = true;
    if (miniMesh.instanceColor) miniMesh.instanceColor.needsUpdate = true;
    treeGroup.add(miniMesh);

    // 8. 520 Warm Pinpoint Golden Fairy Lights woven deeply along every branch
    const fairyCount = 520;
    const fairyPos = new Float32Array(fairyCount * 3);
    const fairyPhase = new Float32Array(fairyCount);
    const fairySize = new Float32Array(fairyCount);
    const fairyCol = new Float32Array(fairyCount * 3);

    const warmBulbPalette = [
      new THREE.Color(1.0, 0.90, 0.70),
      new THREE.Color(1.0, 0.81, 0.50),
      new THREE.Color(1.0, 0.95, 0.82),
      new THREE.Color(1.0, 0.75, 0.42),
    ];

    for (let i = 0; i < fairyCount; i++) {
      const t = i / (fairyCount - 1);
      const y = THREE.MathUtils.lerp(0.72, 5.54, Math.pow(t, 0.88)) + (rand() - 0.5) * 0.14;
      const maxR = this._treeRadiusAtY(y);
      const spiralAngle = t * Math.PI * 2 * 15.5 + (i % 2 === 0 ? 0 : Math.PI) + (rand() - 0.5) * 0.48;
      const depthBand = i % 3 === 0 ? (0.68 + rand() * 0.16) : (0.86 + rand() * 0.14);
      const r = maxR * depthBand;

      fairyPos[i * 3] = Math.sin(spiralAngle) * r;
      fairyPos[i * 3 + 1] = y;
      fairyPos[i * 3 + 2] = Math.cos(spiralAngle) * r;

      fairyPhase[i] = rand() * Math.PI * 2;
      fairySize[i] = (i % 3 === 0 ? 5.2 : 4.2) + rand() * 2.8;

      const c = warmBulbPalette[Math.floor(rand() * warmBulbPalette.length)];
      fairyCol[i * 3] = c.r;
      fairyCol[i * 3 + 1] = c.g;
      fairyCol[i * 3 + 2] = c.b;
    }

    const fairyGeo = new THREE.BufferGeometry();
    fairyGeo.setAttribute('position', new THREE.BufferAttribute(fairyPos, 3));
    fairyGeo.setAttribute('aPhase', new THREE.BufferAttribute(fairyPhase, 1));
    fairyGeo.setAttribute('aSize', new THREE.BufferAttribute(fairySize, 1));
    fairyGeo.setAttribute('aColor', new THREE.BufferAttribute(fairyCol, 3));

    this.fairyUniforms = {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 1.35) },
    };

    const fairyMat = new THREE.ShaderMaterial({
      vertexShader: FAIRY_VERTEX_SHADER,
      fragmentShader: FAIRY_FRAGMENT_SHADER,
      uniforms: this.fairyUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const fairyPoints = new THREE.Points(fairyGeo, fairyMat);
    treeGroup.add(fairyPoints);

    this.scene.add(treeGroup);
  }

  /**
   * Sculpted 3D Brushed-Gold & Crystal Big Star perched atop the tree crown (y = 7.08)
   */
  _buildBigStar() {
    const starGroup = new THREE.Group();
    starGroup.position.set(TREE_POS.x, STAR_Y, TREE_POS.z);

    // Helper to create beveled 3D extruded multi-point star shape
    const makeStarGeo = (points, outerR, innerR, depth, bevel) => {
      const shape = new THREE.Shape();
      for (let i = 0; i < points * 2; i++) {
        const a = (i / (points * 2)) * Math.PI * 2 + Math.PI / 2;
        const r = i % 2 === 0 ? outerR : innerR;
        const x = Math.cos(a) * r;
        const y = Math.sin(a) * r;
        if (i === 0) shape.moveTo(x, y);
        else shape.lineTo(x, y);
      }
      shape.closePath();

      const geo = new THREE.ExtrudeGeometry(shape, {
        depth,
        bevelEnabled: true,
        bevelThickness: bevel,
        bevelSize: bevel * 0.85,
        bevelSegments: 3,
      });
      geo.center();
      return geo;
    };

    // Coiled brushed-gold tree topper finial base (crisp sculpted gold — NOT blown-out white!)
    const goldMat = new THREE.MeshPhysicalMaterial({
      color: 0xe8b648,
      emissive: new THREE.Color(0x8a5410),
      emissiveIntensity: 0.34,
      roughness: 0.22,
      metalness: 0.90,
      clearcoat: 0.8,
    });

    const finialCoil = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.12, 0.36, 14), goldMat);
    finialCoil.position.y = -0.34;
    starGroup.add(finialCoil);

    // Primary sculpted 5-point Bethlehem brushed-gold star
    const outerStarGeo = makeStarGeo(5, 0.48, 0.19, 0.08, 0.045);
    this.starOuterMesh = new THREE.Mesh(outerStarGeo, goldMat);
    starGroup.add(this.starOuterMesh);

    // Secondary radiant cut-crystal 8-point starburst nested inside (warm champagne gold, clearly visible facets!)
    const crystalMat = new THREE.MeshPhysicalMaterial({
      color: 0xffe49c,
      emissive: new THREE.Color(0xd99b32),
      emissiveIntensity: 0.48,
      roughness: 0.14,
      metalness: 0.45,
      clearcoat: 1.0,
    });
    const innerStarGeo = makeStarGeo(8, 0.31, 0.11, 0.11, 0.03);
    this.starInnerMesh = new THREE.Mesh(innerStarGeo, crystalMat);
    starGroup.add(this.starInnerMesh);

    // Subtle golden halo behind the Big Star so every star point remains crisp & legible
    this.starHaloSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this.softGlowTex,
        color: 0xf5c869,
        transparent: true,
        opacity: 0.24,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this.starHaloSprite.scale.set(1.22, 1.22, 1);
    starGroup.add(this.starHaloSprite);

    // Gentle crown accent light illuminating just the top pine tips
    this.starLight = new THREE.PointLight(0xffd27a, 4.5, 5.0, 1.8);
    this.starLight.position.set(0, 0.15, 0.25);
    starGroup.add(this.starLight);

    // Generous invisible raycast hit sphere (visible=true, opacity=0 so Raycaster hits it!)
    const hitMat = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    this.starHitMesh = new THREE.Mesh(new THREE.SphereGeometry(0.68, 12, 12), hitMat);
    this.starHitMesh.userData = { type: 'star' };
    starGroup.add(this.starHitMesh);

    this.starGroup = starGroup;
    this.scene.add(starGroup);
  }

  /**
   * Build sculpted 3D ornament body geometry based on game.style:
   * 'bauble' | 'finial' | 'crystal' | 'lantern' | 'bell'
   */
  _createOrnamentBody(style, glassMat, brassMat) {
    const bodyGroup = new THREE.Group();

    switch (style) {
      case 'finial': {
        const pts = [
          new THREE.Vector2(0.005, -0.27),
          new THREE.Vector2(0.035, -0.19),
          new THREE.Vector2(0.115, -0.10),
          new THREE.Vector2(0.165, 0.0),
          new THREE.Vector2(0.145, 0.10),
          new THREE.Vector2(0.085, 0.17),
          new THREE.Vector2(0.045, 0.21),
        ];
        const mesh = new THREE.Mesh(new THREE.LatheGeometry(pts, 24), glassMat);
        bodyGroup.add(mesh);

        const collar = new THREE.Mesh(new THREE.TorusGeometry(0.162, 0.011, 8, 24), brassMat);
        collar.rotation.x = Math.PI / 2;
        bodyGroup.add(collar);
        break;
      }

      case 'crystal': {
        const outer = new THREE.Mesh(new THREE.OctahedronGeometry(0.185, 0), glassMat);
        outer.scale.set(0.84, 1.28, 0.84);
        bodyGroup.add(outer);

        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.01, 8, 20), brassMat);
        ring.rotation.x = Math.PI / 2;
        bodyGroup.add(ring);
        break;
      }

      case 'lantern': {
        const core = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.105, 0.26, 8), glassMat);
        bodyGroup.add(core);

        const capTop = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.11, 8), brassMat);
        capTop.position.y = 0.175;
        bodyGroup.add(capTop);

        const capBot = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.09, 0.045, 8), brassMat);
        capBot.position.y = -0.145;
        bodyGroup.add(capBot);

        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * Math.PI * 2;
          const rib = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.28, 6), brassMat);
          rib.position.set(Math.cos(a) * 0.128, 0, Math.sin(a) * 0.128);
          bodyGroup.add(rib);
        }
        break;
      }

      case 'bell': {
        const bellPts = [
          new THREE.Vector2(0.185, -0.16),
          new THREE.Vector2(0.155, -0.12),
          new THREE.Vector2(0.12, -0.02),
          new THREE.Vector2(0.105, 0.08),
          new THREE.Vector2(0.075, 0.16),
          new THREE.Vector2(0.035, 0.19),
        ];
        const bell = new THREE.Mesh(new THREE.LatheGeometry(bellPts, 24), glassMat);
        bodyGroup.add(bell);

        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.012, 8, 24), brassMat);
        rim.rotation.x = Math.PI / 2;
        rim.position.y = -0.155;
        bodyGroup.add(rim);

        const clapper = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 12), brassMat);
        clapper.position.y = -0.17;
        bodyGroup.add(clapper);
        break;
      }

      case 'bauble':
      default: {
        const sphere = new THREE.Mesh(new THREE.SphereGeometry(0.178, 28, 24), glassMat);
        bodyGroup.add(sphere);

        const equator = new THREE.Mesh(new THREE.TorusGeometry(0.179, 0.009, 8, 28), brassMat);
        equator.rotation.x = Math.PI / 2;
        bodyGroup.add(equator);
        break;
      }
    }

    // Shared brushed-gold fluted ornament cap & hanging hook loop at top
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.056, 0.062, 14), brassMat);
    cap.position.y = 0.205;
    bodyGroup.add(cap);

    const loop = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.0075, 8, 16), brassMat);
    loop.position.y = 0.255;
    bodyGroup.add(loop);

    return bodyGroup;
  }

  /**
   * Populate the 15 Jewel-Toned Blown-Glass Ornaments spiraling smoothly from bottom (y=1.35)
   * to top (y=6.05), plus the Golden Stardust Spiral & Rising Fireflies!
   */
  setGames(games = [], playedIdsInput = []) {
    const playedSet =
      playedIdsInput instanceof Set
        ? new Set(playedIdsInput)
        : new Set(Array.isArray(playedIdsInput) ? playedIdsInput : []);

    // If same game list is already mounted, fast-update played state without rebuilding meshes
    const sameGames =
      this.games.length === games.length &&
      this.games.every((g, i) => g.id === games[i]?.id);

    if (sameGames && this.ornamentEntries.length > 0) {
      this.updatePlayedState(playedSet);
      return;
    }

    this._clearOrnamentsAndStardust();
    this.games = Array.isArray(games) ? [...games] : [];
    this.playedIds = playedSet;

    if (this.games.length === 0) return;

    const brassMat = new THREE.MeshPhysicalMaterial({
      color: 0xe3b85e,
      roughness: 0.22,
      metalness: 0.9,
      clearcoat: 0.6,
    });

    const hitMat = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });

    const count = this.games.length;
    const spiralAnchorPoints = [];

    this.games.forEach((game, idx) => {
      const t = count > 1 ? idx / (count - 1) : 0.5;
      const y = THREE.MathUtils.lerp(1.08, 5.18, t);
      // Graceful 2.35-turn ascending spiral starting front-left (-0.36 rad) facing both hero camera & hearth
      const angle = -0.36 + t * Math.PI * 2 * 2.35;
      const r = this._treeRadiusAtY(y) + 0.15;

      const worldPos = new THREE.Vector3(
        TREE_POS.x + Math.sin(angle) * r,
        y,
        TREE_POS.z + Math.cos(angle) * r
      );

      // Anchor point slightly outside ornament for golden stardust spiral
      const spiralPos = new THREE.Vector3(
        TREE_POS.x + Math.sin(angle) * (r + 0.16),
        y - 0.04,
        TREE_POS.z + Math.cos(angle) * (r + 0.16)
      );
      spiralAnchorPoints.push(spiralPos);

      // Pivot positioned at top hanging hook so ornament swings like a real pendulum
      const pivotGroup = new THREE.Group();
      pivotGroup.position.set(worldPos.x, worldPos.y + 0.26, worldPos.z);

      const accentColor = new THREE.Color(game.accent || '#b81d2c');
      const texStyleMap = {
        bauble: 'filigree',
        finial: 'fluted',
        crystal: 'stars',
        lantern: 'filigree',
        bell: 'fluted',
      };
      const glassTex = createOrnamentGlassTexture(
        game.accent || '#b81d2c',
        texStyleMap[game.style] || 'filigree'
      );
      if (glassTex) {
        glassTex.colorSpace = THREE.SRGBColorSpace;
      }

      const isPlayed = this.playedIds.has(game.id);
      const glassMat = new THREE.MeshPhysicalMaterial({
        map: glassTex,
        color: new THREE.Color(0xffffff),
        emissive: accentColor.clone(),
        emissiveIntensity: isPlayed ? 0.24 : 0.08,
        clearcoat: 1.0,
        clearcoatRoughness: 0.06,
        roughness: 0.10,
        metalness: 0.26,
        reflectivity: 0.95,
      });

      const body = this._createOrnamentBody(game.style || 'bauble', glassMat, brassMat);
      body.position.y = -0.26;
      pivotGroup.add(body);

      // Delicate subtle rim aura (never washes out the blown-glass ornament details!)
      const glowSprite = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: this.softGlowTex,
          color: isPlayed ? 0xf5cc72 : accentColor,
          transparent: true,
          opacity: isPlayed ? 0.22 : 0.06,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      glowSprite.position.y = -0.26;
      glowSprite.scale.set(0.46, 0.46, 1);
      pivotGroup.add(glowSprite);

      // Generous invisible raycast hit sphere
      const hitMesh = new THREE.Mesh(new THREE.SphereGeometry(0.36, 12, 12), hitMat);
      hitMesh.position.y = -0.26;
      hitMesh.userData = { type: 'ornament', index: idx, game };
      pivotGroup.add(hitMesh);

      this.ornamentGroup.add(pivotGroup);
      this.hitMeshes.push(hitMesh);

      this.ornamentEntries.push({
        index: idx,
        game,
        pivotGroup,
        body,
        glassMat,
        glowSprite,
        hitMesh,
        worldCenter: worldPos.clone(),
        radialAngle: angle,
        accentColor,
        swayPhase: idx * 0.92 + 0.4,
        hoverEnergy: 0,
        spinOffset: 0,
      });
    });

    // Connect top ornament seamlessly up to the Big Star
    spiralAnchorPoints.push(new THREE.Vector3(TREE_POS.x, STAR_Y - 0.12, TREE_POS.z));
    this._buildGoldenStardustSpiral(spiralAnchorPoints);
    this.updatePlayedState(this.playedIds);
  }

  _buildGoldenStardustSpiral(anchorPoints) {
    if (anchorPoints.length < 2) return;

    this.stardustCurve = new THREE.CatmullRomCurve3(anchorPoints, false, 'centripetal', 0.45);
    const totalPoints = 320;
    const positions = new Float32Array(totalPoints * 3);
    const phases = new Float32Array(totalPoints);
    const lits = new Float32Array(totalPoints);
    const sizes = new Float32Array(totalPoints);
    const segIndices = new Int16Array(totalPoints);

    const numSegments = Math.max(1, this.games.length);

    for (let i = 0; i < totalPoints; i++) {
      const u = i / (totalPoints - 1);
      const pt = this.stardustCurve.getPointAt(u);
      const scatter = 0.028;
      positions[i * 3] = pt.x + (Math.sin(i * 12.7) * 0.5) * scatter;
      positions[i * 3 + 1] = pt.y + (Math.cos(i * 9.3) * 0.5) * scatter;
      positions[i * 3 + 2] = pt.z + (Math.sin(i * 7.1) * 0.5) * scatter;

      phases[i] = i * 0.18;
      sizes[i] = 1.6 + (i % 4) * 0.42;
      segIndices[i] = Math.min(numSegments - 1, Math.floor(u * numSegments));
      lits[i] = 0;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    geo.setAttribute('aLit', new THREE.BufferAttribute(lits, 1));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));

    this.stardustGeo = geo;
    this.stardustPointSegments = segIndices;

    this.stardustUniforms = {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
    };

    const mat = new THREE.ShaderMaterial({
      vertexShader: STARDUST_VERTEX_SHADER,
      fragmentShader: STARDUST_FRAGMENT_SHADER,
      uniforms: this.stardustUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const stardustPoints = new THREE.Points(geo, mat);
    this.ornamentGroup.add(stardustPoints);

    // 46 Rising Golden Fireflies drifting gracefully up the spiral from base to summit
    const ffCount = 46;
    const ffPositions = new Float32Array(ffCount * 3);
    const ffData = [];
    for (let i = 0; i < ffCount; i++) {
      const u = Math.random();
      const pt = this.stardustCurve.getPointAt(u);
      ffData.push({
        u,
        speed: 0.018 + Math.random() * 0.022,
        phase: Math.random() * Math.PI * 2,
        radialOff: 0.06 + Math.random() * 0.14,
      });
      ffPositions[i * 3] = pt.x;
      ffPositions[i * 3 + 1] = pt.y;
      ffPositions[i * 3 + 2] = pt.z;
    }
    const ffGeo = new THREE.BufferGeometry();
    ffGeo.setAttribute('position', new THREE.BufferAttribute(ffPositions, 3));
    const ffMat = new THREE.PointsMaterial({
      map: this.softGlowTex,
      color: new THREE.Color(1.0, 0.82, 0.42),
      size: 0.075,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.fireflyPoints = new THREE.Points(ffGeo, ffMat);
    this.fireflyData = ffData;
    this.ornamentGroup.add(this.fireflyPoints);
  }

  /**
   * Update ornament played glows & golden stardust spiral illumination live
   */
  updatePlayedState(playedIdsInput) {
    this.playedIds =
      playedIdsInput instanceof Set
        ? new Set(playedIdsInput)
        : new Set(Array.isArray(playedIdsInput) ? playedIdsInput : []);

    this.ornamentEntries.forEach((entry) => {
      const isPlayed = this.playedIds.has(entry.game.id);
      entry.glassMat.emissiveIntensity = isPlayed ? 0.24 : 0.08;
      entry.glowSprite.material.color.set(isPlayed ? 0xf5cc72 : entry.accentColor);
      entry.glowSprite.material.opacity = isPlayed ? 0.22 : 0.06;
    });

    if (this.stardustGeo && this.stardustPointSegments.length > 0) {
      const litAttr = this.stardustGeo.attributes.aLit;
      for (let i = 0; i < litAttr.count; i++) {
        const segIdx = this.stardustPointSegments[i];
        const game = this.games[segIdx];
        litAttr.setX(i, game && this.playedIds.has(game.id) ? 1.0 : 0.0);
      }
      litAttr.needsUpdate = true;
    }

    // Subtle warm intensification on Big Star aura without washing out its sculpted facets
    if (this.starHaloSprite && this.games.length > 0) {
      const progress = this.playedIds.size / this.games.length;
      this.starHaloSprite.material.opacity = 0.20 + progress * 0.18;
    }
  }

  _clearOrnamentsAndStardust() {
    while (this.ornamentGroup.children.length > 0) {
      const child = this.ornamentGroup.children[0];
      this.ornamentGroup.remove(child);
      child.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
    }
    this.ornamentEntries = [];
    this.hitMeshes = [];
    this.stardustGeo = null;
    this.stardustUniforms = null;
    this.stardustPointSegments = [];
    this.stardustCurve = null;
    this.fireflyPoints = null;
    this.fireflyData = null;
  }

  // ============================================================================
  // CINEMATIC GSAP CAMERA WALK-IN & FLIGHTS
  // ============================================================================

  _killCameraTween() {
    if (this.activeCamTween) {
      this.activeCamTween.kill();
      this.activeCamTween = null;
    }
    this.isWalkingIn = false;
  }

  _flyCamera(toPos, toTarget, duration = 1.25, ease = 'power3.inOut', onDone) {
    this._killCameraTween();
    const proxy = {
      px: this.camera.position.x,
      py: this.camera.position.y,
      pz: this.camera.position.z,
      tx: this.controls.target.x,
      ty: this.controls.target.y,
      tz: this.controls.target.z,
    };

    this.activeCamTween = gsap.to(proxy, {
      px: toPos.x,
      py: toPos.y,
      pz: toPos.z,
      tx: toTarget.x,
      ty: toTarget.y,
      tz: toTarget.z,
      duration,
      ease,
      onUpdate: () => {
        this.camera.position.set(proxy.px, proxy.py, proxy.pz);
        this.controls.target.set(proxy.tx, proxy.ty, proxy.tz);
        this.controls.update();
      },
      onComplete: () => {
        this.activeCamTween = null;
        if (typeof onDone === 'function') onDone();
      },
    });
  }

  _getEntryPos() {
    return this.isPortrait
      ? new THREE.Vector3(0.35, 2.75, 13.2)
      : ENTRY_POS.clone();
  }

  _getHeroPos() {
    // On narrow portrait phones, pull camera back & center directly on the full tree so zero boughs crop!
    return this.isPortrait
      ? new THREE.Vector3(0.35, 3.15, 12.1)
      : HERO_POS.clone();
  }

  _getHeroTarget() {
    return this.isPortrait
      ? new THREE.Vector3(TREE_POS.x, 3.12, TREE_POS.z)
      : HERO_TARGET.clone();
  }

  /**
   * Smooth, immediately-interruptible 1.9s GSAP first-person walk-in into the cozy living room.
   * OrbitControls & WASD stay enabled the entire time so dragging, scrolling, or walking works INSTANTLY!
   */
  playWalkIn(onComplete) {
    this._killCameraTween();
    this.isWalkingIn = true;
    this.interactionBlocked = false;
    this.controls.enabled = true;
    this.controlsEnabled = true;

    const entryPos = this._getEntryPos();
    const heroPos = this._getHeroPos();
    const heroTarget = this._getHeroTarget();

    this.camera.position.copy(entryPos);
    this.controls.target.copy(ENTRY_TARGET);
    this.controls.update();

    const state = {
      px: entryPos.x,
      py: entryPos.y,
      pz: entryPos.z,
      tx: ENTRY_TARGET.x,
      ty: ENTRY_TARGET.y,
      tz: ENTRY_TARGET.z,
      bob: 0,
    };

    const applyState = () => {
      const walkBob = Math.sin(state.bob * Math.PI * 2.0) * 0.035 * (1 - state.bob * 0.85);
      this.camera.position.set(state.px, state.py + walkBob, state.pz);
      this.controls.target.set(state.tx, state.ty, state.tz);
      this.controls.update();
    };

    const tl = gsap.timeline({
      onUpdate: applyState,
      onComplete: () => {
        this.isWalkingIn = false;
        this.activeCamTween = null;
        this.controls.enabled = true;
        this.controlsEnabled = true;
        if (typeof onComplete === 'function') onComplete();
      },
    });

    tl.to(
      state,
      {
        px: heroPos.x,
        py: heroPos.y,
        pz: heroPos.z,
        tx: heroTarget.x,
        ty: heroTarget.y,
        tz: heroTarget.z,
        bob: 1.0,
        duration: 1.9,
        ease: 'power2.out',
      },
      0
    );

    this.activeCamTween = tl;
  }

  skipToHero() {
    this._killCameraTween();
    this.camera.position.copy(this._getHeroPos());
    this.controls.target.copy(this._getHeroTarget());
    this.controls.enabled = true;
    this.controlsEnabled = true;
    this.controls.update();
  }

  focusOverview() {
    this.controls.enabled = true;
    this.controlsEnabled = true;
    this._flyCamera(this._getHeroPos(), this._getHeroTarget(), 1.3, 'power3.inOut');
  }

  focusBase() {
    this.controls.enabled = true;
    this.controlsEnabled = true;
    this._flyCamera(
      new THREE.Vector3(0.95, 1.75, 5.2),
      new THREE.Vector3(0.35, 1.25, -0.65),
      1.2,
      'power3.inOut'
    );
  }

  focusFireplace() {
    this.controls.enabled = true;
    this.controlsEnabled = true;
    this._flyCamera(
      new THREE.Vector3(-0.35, 2.15, 2.95),
      new THREE.Vector3(-4.55, 1.75, -0.95),
      1.3,
      'power3.inOut'
    );
  }

  focusOrnament(index, dist = 3.4) {
    const entry = this.ornamentEntries[index];
    if (!entry) return;
    this.controls.enabled = true;
    this.controlsEnabled = true;

    const target = entry.worldCenter.clone();
    const outDir = new THREE.Vector3(
      target.x - TREE_POS.x,
      0,
      target.z - TREE_POS.z
    ).normalize();

    const dest = target
      .clone()
      .addScaledVector(outDir, dist)
      .add(new THREE.Vector3(0, 0.24, 0));

    // Clamp camera safely inside living room walls
    dest.x = THREE.MathUtils.clamp(dest.x, -5.4, 5.8);
    dest.y = THREE.MathUtils.clamp(dest.y, 1.15, 7.6);
    dest.z = THREE.MathUtils.clamp(dest.z, -4.6, 8.8);

    // Give the focused ornament a gentle tactile recoil sway
    entry.hoverEnergy = 1.0;

    this._flyCamera(dest, target, 1.15, 'power3.inOut');
  }

  focusStar() {
    this.controls.enabled = true;
    this.controlsEnabled = true;
    this._flyCamera(
      new THREE.Vector3(0.95, 5.85, 3.15),
      new THREE.Vector3(TREE_POS.x, STAR_Y - 0.06, TREE_POS.z),
      1.35,
      'power3.inOut'
    );
  }

  // ============================================================================
  // CELEBRATION SPARKLES (INDOOR) & WINTER FIREWORKS (OUTSIDE WINDOW)
  // ============================================================================

  launchCelebrationSparkles() {
    // 1. Indoor warm champagne-gold sparkle burst cascading around the Big Star & crown
    this._spawnParticleBurst({
      origin: new THREE.Vector3(TREE_POS.x, STAR_Y + 0.05, TREE_POS.z),
      count: 170,
      speedMin: 0.7,
      speedMax: 2.8,
      gravity: 1.15,
      drag: 0.975,
      size: 0.16,
      life: 3.1,
      palette: [
        new THREE.Color(1.65, 1.32, 0.65),
        new THREE.Color(1.55, 1.12, 0.42),
        new THREE.Color(1.6, 1.48, 1.15),
      ],
      tex: this.softGlowTex,
    });

    // 2. Three staggered winter fireworks bursts visible outside the back-right frosted window
    const fwSpecs = [
      {
        delay: 180,
        origin: new THREE.Vector3(3.35, 4.95, -9.8),
        palette: [
          new THREE.Color(1.75, 0.45, 0.55),
          new THREE.Color(1.65, 1.32, 0.62),
          new THREE.Color(1.6, 1.45, 1.25),
        ],
      },
      {
        delay: 720,
        origin: new THREE.Vector3(4.65, 4.25, -10.5),
        palette: [
          new THREE.Color(0.58, 1.18, 1.85),
          new THREE.Color(1.45, 1.55, 1.85),
          new THREE.Color(1.65, 1.35, 0.72),
        ],
      },
      {
        delay: 1320,
        origin: new THREE.Vector3(3.95, 5.25, -10.2),
        palette: [
          new THREE.Color(1.7, 1.25, 0.48),
          new THREE.Color(0.42, 1.55, 0.98),
          new THREE.Color(1.7, 1.55, 1.2),
        ],
      },
    ];

    fwSpecs.forEach(({ delay, origin, palette }) => {
      const id = window.setTimeout(() => {
        if (this.disposed) return;
        this._spawnParticleBurst({
          origin,
          count: 135,
          speedMin: 1.4,
          speedMax: 4.2,
          gravity: 1.65,
          drag: 0.965,
          size: 0.24,
          life: 2.4,
          palette,
          tex: this.softGlowTex,
        });
        this.callbacks.onFireworkPop?.();
      }, delay);
      this.fireworkTimers.push(id);
    });
  }

  _spawnParticleBurst({ origin, count, speedMin, speedMax, gravity, drag, size, life, palette, tex }) {
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const velocities = [];

    for (let i = 0; i < count; i++) {
      // Uniform spherical shell distribution
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const spd = speedMin + Math.random() * (speedMax - speedMin);

      velocities.push(
        new THREE.Vector3(
          Math.sin(phi) * Math.cos(theta) * spd,
          Math.cos(phi) * spd + 0.55,
          Math.sin(phi) * Math.sin(theta) * spd
        )
      );

      positions[i * 3] = origin.x;
      positions[i * 3 + 1] = origin.y;
      positions[i * 3 + 2] = origin.z;

      const c = palette[Math.floor(Math.random() * palette.length)];
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.PointsMaterial({
      map: tex,
      size,
      vertexColors: true,
      transparent: true,
      opacity: 1.0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const points = new THREE.Points(geo, mat);
    this.scene.add(points);

    this.celebrationBursts.push({
      points,
      geo,
      mat,
      velocities,
      gravity,
      drag,
      age: 0,
      life,
    });
  }

  // ============================================================================
  // POINTER INTERACTION & RAYCASTING
  // ============================================================================

  setPaused(paused) {
    const next = !!paused;
    if (this.paused === next || this.disposed) return;
    this.paused = next;
    if (next) {
      if (this.rafId) {
        window.cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
    } else {
      this.clock.getDelta(); // reset delta so animations don't jump after resuming
      this._animate();
    }
  }

  setInteractionBlocked(blocked) {
    this.interactionBlocked = !!blocked;
    if (this.controls) {
      this.controls.enabled = !blocked;
    }
    if (blocked) {
      this.keysPressed.clear();
      if (this.hoveredTarget) {
        this.hoveredTarget = null;
        this.hoverLightTargetIntensity = 0;
        this.callbacks.onHover?.(null);
      }
    }
  }

  _handleEnvInteraction(envId) {
    if (envId === 'fireplace' || envId === 'kindling') {
      this.roomState.fireBoost = 1.0;
      this._spawnParticleBurst({
        origin: this.fireplaceBasePos.clone().add(new THREE.Vector3(0, 0.2, 0)),
        count: 75,
        speedMin: 0.8,
        speedMax: 2.2,
        gravity: -1.1,
        drag: 0.96,
        size: 0.12,
        life: 1.9,
        palette: [new THREE.Color(1.8, 0.95, 0.25), new THREE.Color(1.6, 0.5, 0.1)],
        tex: this.emberGlowTex,
      });
      this.callbacks.onEnvInteract?.(envId, {
        message: envId === 'kindling'
          ? '🪵 Tossed fresh birch kindling into the hearth!'
          : '🔥 Stoked the fireplace — feel the cozy warmth!',
      });
    } else if (envId === 'candles') {
      this.roomState.candlesOn = !this.roomState.candlesOn;
      this.candleFlames.forEach((cf) => {
        cf.flame.visible = this.roomState.candlesOn;
        cf.halo.visible = this.roomState.candlesOn;
      });
      if (this.candleLight) this.candleLight.intensity = this.roomState.candlesOn ? 6.2 : 0;
      this.callbacks.onEnvInteract?.(envId, {
        isOn: this.roomState.candlesOn,
        message: this.roomState.candlesOn
          ? '🕯️ Mantel pillar candles lit!'
          : '🕯️ Mantel candles blown out for quiet firelight',
      });
    } else if (envId === 'stockings') {
      this.roomState.stockingEnergy = 1.0;
      this.callbacks.onEnvInteract?.(envId, {
        message: '🧦 Jingle! Santa already peeked inside these stockings!',
      });
    } else if (envId === 'lamp') {
      this.roomState.lampOn = !this.roomState.lampOn;
      if (this.tableLampLight) this.tableLampLight.intensity = this.roomState.lampOn ? 11.5 : 0;
      if (this.tableLampShadeMat) this.tableLampShadeMat.emissiveIntensity = this.roomState.lampOn ? 0.92 : 0.04;
      this.callbacks.onEnvInteract?.(envId, {
        isOn: this.roomState.lampOn,
        message: this.roomState.lampOn ? '💡 Corner reading lamp switched ON' : '🌙 Reading lamp switched OFF',
      });
    } else if (envId === 'chandelier') {
      this.roomState.chandelierOn = !this.roomState.chandelierOn;
      if (this.chandelierLight) this.chandelierLight.intensity = this.roomState.chandelierOn ? 8.5 : 0;
      this.chandelierBulbMats.forEach((m) => {
        m.color.setRGB(
          this.roomState.chandelierOn ? 1.45 : 0.18,
          this.roomState.chandelierOn ? 1.08 : 0.15,
          this.roomState.chandelierOn ? 0.55 : 0.12
        );
      });
      this.callbacks.onEnvInteract?.(envId, {
        isOn: this.roomState.chandelierOn,
        message: this.roomState.chandelierOn ? '💡 Overhead chandelier switched ON' : '🌙 Overhead chandelier switched OFF',
      });
    } else if (envId === 'cookies') {
      this._spawnParticleBurst({
        origin: this.cookiesPos.clone(),
        count: 24,
        speedMin: 0.3,
        speedMax: 0.9,
        gravity: 2.2,
        drag: 0.95,
        size: 0.06,
        life: 0.9,
        palette: [new THREE.Color(0.85, 0.52, 0.24), new THREE.Color(0.95, 0.78, 0.48)],
        tex: this.softGlowTex,
      });
      this.callbacks.onEnvInteract?.(envId, {
        message: '🍪 Crunch! Don’t tell Santa you nibbled a gingerbread cookie!',
      });
    } else if (envId === 'cocoa') {
      this._spawnParticleBurst({
        origin: this.cocoaPos.clone(),
        count: 28,
        speedMin: 0.18,
        speedMax: 0.45,
        gravity: -0.45,
        drag: 0.97,
        size: 0.14,
        life: 1.8,
        palette: [new THREE.Color(0.95, 0.92, 0.88), new THREE.Color(1.0, 0.95, 0.85)],
        tex: this.snowGlowTex,
      });
      this.callbacks.onEnvInteract?.(envId, {
        message: '☕ Warm spiced hot cocoa with toasted marshmallows — cheers!',
      });
    } else if (envId === 'window') {
      this.roomState.blizzardBoost = 1.0;
      this.launchCelebrationSparkles();
      this.callbacks.onEnvInteract?.(envId, {
        message: '❄️ Winter snow flurry & midnight fireworks outside the cabin!',
      });
    } else if (envId === 'gifts') {
      this.roomState.giftBounce = 1.0;
      this.callbacks.onEnvInteract?.(envId, {
        message: '🎁 Unwrapping a surprise participant game...',
        openSurpriseGame: true,
      });
    }
  }

  _bindEvents() {
    const dom = this.renderer.domElement;

    this._onResize = () => {
      if (this.disposed) return;
      const w = Math.max(1, this.container.clientWidth || window.innerWidth);
      const h = Math.max(1, this.container.clientHeight || window.innerHeight);
      const pr = Math.min(window.devicePixelRatio || 1, this.isTouchDevice ? 1.2 : 1.35);

      this.isPortrait = w / h < 0.85;
      this.camera.fov = this.isPortrait ? 58 : 48;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setPixelRatio(pr);
      this.renderer.setSize(w, h);
      this.composer.setSize(w, h);
      this.bloomPass.setSize(Math.floor(w * 0.5), Math.floor(h * 0.5));

      if (this.fairyUniforms) this.fairyUniforms.uPixelRatio.value = pr;
      if (this.stardustUniforms) this.stardustUniforms.uPixelRatio.value = pr;
    };

    this._onPointerMove = (e) => {
      if (this.interactionBlocked || e.pointerType === 'touch') return;
      const rect = dom.getBoundingClientRect();
      this.pointerClient.x = e.clientX;
      this.pointerClient.y = e.clientY;
      this.pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      const now = performance.now();
      if (now - this.lastHoverRaycastMs > 32) {
        this.lastHoverRaycastMs = now;
        this._performHoverRaycast();
      }
    };

    this._onPointerDown = (e) => {
      if (this.interactionBlocked) return;
      this.isPointerDown = true;
      this.pointerDownPos.x = e.clientX;
      this.pointerDownPos.y = e.clientY;
    };

    this._onPointerUp = (e) => {
      if (!this.isPointerDown) return;
      this.isPointerDown = false;
      if (this.interactionBlocked) return;
      const dx = e.clientX - this.pointerDownPos.x;
      const dy = e.clientY - this.pointerDownPos.y;
      const tapSlop = e.pointerType === 'touch' ? 16 : 6;
      if (Math.hypot(dx, dy) > tapSlop) return;

      const rect = dom.getBoundingClientRect();
      this.pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      const hit = this._pickInteractive();

      if (hit?.type === 'ornament') {
        this.callbacks.onOrnamentClick?.(hit.index, hit.game);
      } else if (hit?.type === 'star') {
        this.callbacks.onStarClick?.();
      } else if (hit?.type === 'env') {
        this._handleEnvInteraction(hit.envId);
      }
    };

    this._onPointerLeave = () => {
      this.isPointerDown = false;
      this.pointerNDC.set(-10, -10);
      if (this.hoveredTarget) {
        this.hoveredTarget = null;
        this.hoverLightTargetIntensity = 0;
        this.callbacks.onHover?.(null);
      }
    };

    this._onKeyDown = (e) => {
      if (this.interactionBlocked) return;
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        this.keysPressed.add(e.code);
        if (this.activeCamTween) this._killCameraTween();
      }
    };

    this._onKeyUp = (e) => {
      this.keysPressed.delete(e.code);
    };

    window.addEventListener('resize', this._onResize);
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    dom.addEventListener('pointermove', this._onPointerMove);
    dom.addEventListener('pointerdown', this._onPointerDown);
    dom.addEventListener('pointerup', this._onPointerUp);
    dom.addEventListener('pointerleave', this._onPointerLeave);
  }

  _pickInteractive() {
    // Check ornaments & star first (highest priority), then interactive room objects!
    const primary = this.starHitMesh ? [...this.hitMeshes, this.starHitMesh] : this.hitMeshes;
    this.raycaster.setFromCamera(this.pointerNDC, this.camera);

    if (primary.length > 0) {
      const hits = this.raycaster.intersectObjects(primary, false);
      if (hits.length > 0) return hits[0].object.userData || null;
    }

    if (this.envHitMeshes.length > 0) {
      const envHits = this.raycaster.intersectObjects(this.envHitMeshes, false);
      if (envHits.length > 0) return envHits[0].object.userData || null;
    }
    return null;
  }

  _performHoverRaycast() {
    if (this.interactionBlocked) return;
    const hit = this._pickInteractive();
    const dom = this.renderer.domElement;

    if (!hit) {
      if (this.hoveredTarget) {
        this.hoveredTarget = null;
        this.hoverLightTargetIntensity = 0;
        dom.style.cursor = 'grab';
        this.callbacks.onHover?.(null);
      }
      return;
    }

    dom.style.cursor = 'pointer';

    if (hit.type === 'ornament') {
      const entry = this.ornamentEntries[hit.index];
      if (entry) {
        this.hoverLightTargetPos
          .copy(entry.worldCenter)
          .add(new THREE.Vector3(Math.sin(entry.radialAngle) * 0.42, 0.14, Math.cos(entry.radialAngle) * 0.42));
        this.hoverLightTargetIntensity = 8.5;
      }
      this.hoveredTarget = { type: 'ornament', index: hit.index, game: hit.game };
      this.callbacks.onHover?.({
        type: 'ornament',
        ornamentIndex: hit.index,
        game: hit.game,
        screen: { x: this.pointerClient.x, y: this.pointerClient.y },
      });
    } else if (hit.type === 'star') {
      this.hoverLightTargetPos.set(TREE_POS.x, STAR_Y + 0.15, TREE_POS.z + 0.55);
      this.hoverLightTargetIntensity = 11.0;
      this.hoveredTarget = { type: 'star' };
      this.callbacks.onHover?.({
        type: 'star',
        isStar: true,
        screen: { x: this.pointerClient.x, y: this.pointerClient.y },
      });
    } else if (hit.type === 'env') {
      this.hoverLightTargetIntensity = 0;
      this.hoveredTarget = { type: 'env', envId: hit.envId };
      this.callbacks.onHover?.({
        type: 'env',
        envId: hit.envId,
        title: hit.title,
        subtitle: hit.subtitle,
        hint: hit.hint,
        screen: { x: this.pointerClient.x, y: this.pointerClient.y },
      });
    }
  }

  // ============================================================================
  // RENDER LOOP
  // ============================================================================

  _animate() {
    if (this.disposed || this.paused) return;
    this.rafId = window.requestAnimationFrame(() => this._animate());

    const dt = Math.min(this.clock.getDelta(), 0.05);
    this.elapsed += dt;
    const t = this.elapsed;

    // 1. WASD / Arrow-Key Free Room Walking + OrbitControls inside cozy cabin bounds
    if (this.controls.enabled && !this.activeCamTween) {
      if (this.keysPressed.size > 0) {
        const moveSpeed = 3.8 * dt;
        const forward = new THREE.Vector3();
        this.camera.getWorldDirection(forward);
        forward.y = 0;
        if (forward.lengthSq() > 0.0001) forward.normalize();
        const right = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize();
        const delta = new THREE.Vector3();
        if (this.keysPressed.has('KeyW') || this.keysPressed.has('ArrowUp')) delta.add(forward);
        if (this.keysPressed.has('KeyS') || this.keysPressed.has('ArrowDown')) delta.sub(forward);
        if (this.keysPressed.has('KeyD') || this.keysPressed.has('ArrowRight')) delta.add(right);
        if (this.keysPressed.has('KeyA') || this.keysPressed.has('ArrowLeft')) delta.sub(right);
        if (delta.lengthSq() > 0) {
          delta.normalize().multiplyScalar(moveSpeed);
          this.camera.position.add(delta);
          this.controls.target.add(delta);
        }
      }

      this.controls.update();
      this.controls.target.x = THREE.MathUtils.clamp(this.controls.target.x, -5.0, 5.0);
      this.controls.target.y = THREE.MathUtils.clamp(this.controls.target.y, 0.85, 6.8);
      this.controls.target.z = THREE.MathUtils.clamp(this.controls.target.z, -4.8, 8.2);
      this.camera.position.x = THREE.MathUtils.clamp(this.camera.position.x, -5.9, 5.9);
      this.camera.position.y = THREE.MathUtils.clamp(this.camera.position.y, 0.9, 7.9);
      this.camera.position.z = THREE.MathUtils.clamp(this.camera.position.z, -5.0, 12.6);
    }

    // Decay interactive room object boosts smoothly
    this.roomState.fireBoost = Math.max(0, this.roomState.fireBoost - dt * 0.45);
    this.roomState.blizzardBoost = Math.max(0, this.roomState.blizzardBoost - dt * 0.25);
    this.roomState.stockingEnergy = Math.max(0, this.roomState.stockingEnergy - dt * 0.55);
    this.roomState.giftBounce = Math.max(0, this.roomState.giftBounce - dt * 1.4);

    // Interactive stockings playful swing
    if (this.roomState.stockingEnergy > 0.001) {
      for (const s of this.stockingGroups) {
        s.group.rotation.z = s.baseRot + Math.sin(t * 9.5 + s.phase) * 0.22 * this.roomState.stockingEnergy;
      }
    }
    // Interactive wrapped gifts playful bounce
    if (this.roomState.giftBounce > 0.001) {
      for (const g of this.giftGroups) {
        g.group.position.y = g.baseY + Math.abs(Math.sin(t * 14 + g.phase)) * 0.14 * this.roomState.giftBounce;
      }
    } else if (this.giftGroups.length) {
      for (const g of this.giftGroups) g.group.position.y = g.baseY;
    }

    // 2. Fireplace GLSL flames, organic shadow-casting flicker & rising embers
    for (let i = 0; i < this.flameUniforms.length; i++) {
      this.flameUniforms[i].uTime.value = t * (1 + this.roomState.fireBoost * 0.6);
    }

    if (this.fireplaceLight) {
      const flicker =
        Math.sin(t * 7.2) * 0.11 +
        Math.sin(t * 13.8 + 1.4) * 0.07 +
        Math.cos(t * 21.3 + 0.6) * 0.04;
      const fireMul = 1 + this.roomState.fireBoost * 0.65;
      this.fireplaceLight.intensity = 42 * fireMul * (1 + flicker);
      this.fireplaceLight.position.set(
        this.fireplaceBasePos.x + Math.sin(t * 9.4) * 0.05,
        this.fireplaceBasePos.y + Math.cos(t * 11.1) * 0.06,
        this.fireplaceBasePos.z + Math.sin(t * 7.7 + 1.2) * 0.05
      );
      if (this.fireplaceCoreLight) {
        this.fireplaceCoreLight.intensity = 18 * fireMul * (1 + flicker * 1.3);
      }
    }

    // Mantel candlestick subtle flame dance
    for (let i = 0; i < this.candleFlames.length; i++) {
      const cf = this.candleFlames[i];
      const s = 0.92 + 0.14 * Math.sin(t * 11.5 + cf.phase);
      cf.flame.scale.set(1, s, 1);
      cf.flame.rotation.z = Math.sin(t * 8.2 + cf.phase) * 0.09;
      cf.halo.material.opacity = 0.48 + 0.12 * Math.sin(t * 10.4 + cf.phase);
    }

    // Rising embers
    if (this.emberPoints && this.emberData) {
      const pos = this.emberPoints.geometry.attributes.position;
      for (let i = 0; i < this.emberData.length; i++) {
        const e = this.emberData[i];
        e.y += e.vy * dt;
        if (e.y > 2.05) {
          e.y = 0.42 + Math.random() * 0.18;
          e.x = (Math.random() - 0.5) * 0.92;
          e.z = (Math.random() - 0.5) * 0.36;
        }
        const swirlX = e.x + Math.sin(t * 3.1 + e.phase) * e.amp;
        const swirlZ = e.z + Math.cos(t * 2.6 + e.phase) * e.amp * 0.6;
        pos.setXYZ(i, swirlX, e.y, swirlZ);
      }
      pos.needsUpdate = true;
    }

    // 3. Exterior winter night sky & drifting snowflakes
    if (this.skyUniforms) {
      this.skyUniforms.uTime.value = t;
    }
    if (this.snowPoints && this.snowData) {
      const pos = this.snowPoints.geometry.attributes.position;
      const snowMul = 1 + this.roomState.blizzardBoost * 2.4;
      for (let i = 0; i < this.snowData.length; i++) {
        const f = this.snowData[i];
        f.y -= f.vy * snowMul * dt;
        f.x += (f.vx * snowMul + Math.sin(t * 0.9 + f.phase) * 0.14 * snowMul) * dt;
        if (f.y < 1.0) {
          f.y = 7.4;
          f.x = 3.95 + (Math.random() - 0.5) * 6.8;
        }
        pos.setXYZ(i, f.x, f.y, f.z);
      }
      pos.needsUpdate = true;
    }

    // 4. Fairy lights & Stardust Spiral + Rising Fireflies
    if (this.fairyUniforms) this.fairyUniforms.uTime.value = t;
    if (this.stardustUniforms) this.stardustUniforms.uTime.value = t;

    if (this.fireflyPoints && this.fireflyData && this.stardustCurve) {
      const pos = this.fireflyPoints.geometry.attributes.position;
      for (let i = 0; i < this.fireflyData.length; i++) {
        const ff = this.fireflyData[i];
        ff.u = (ff.u + ff.speed * dt) % 1.0;
        const pt = this.stardustCurve.getPointAt(ff.u);
        pos.setXYZ(
          i,
          pt.x + Math.sin(t * 2.1 + ff.phase) * ff.radialOff,
          pt.y + Math.cos(t * 1.7 + ff.phase) * 0.04,
          pt.z + Math.cos(t * 2.3 + ff.phase) * ff.radialOff
        );
      }
      pos.needsUpdate = true;
    }

    // 5. Ornaments gentle pendulum sway & tactile hover bloom
    for (let i = 0; i < this.ornamentEntries.length; i++) {
      const o = this.ornamentEntries[i];
      const isHovered = this.hoveredTarget?.type === 'ornament' && this.hoveredTarget.index === i;
      const targetEnergy = isHovered ? 1.0 : 0.0;
      o.hoverEnergy = THREE.MathUtils.lerp(o.hoverEnergy, targetEnergy, Math.min(1, dt * 8.5));

      const swayAmp = 0.038 + o.hoverEnergy * 0.05;
      o.pivotGroup.rotation.z = Math.sin(t * 1.45 + o.swayPhase) * swayAmp;
      o.pivotGroup.rotation.x = Math.cos(t * 1.12 + o.swayPhase * 1.3) * swayAmp * 0.65;

      const scale = 1.0 + o.hoverEnergy * 0.16;
      o.body.scale.setScalar(scale);
      o.body.rotation.y += dt * (0.28 + o.hoverEnergy * 1.4);

      const isPlayed = this.playedIds.has(o.game.id);
      const baseEmissive = isPlayed ? 0.24 : 0.08;
      o.glassMat.emissiveIntensity = baseEmissive + o.hoverEnergy * 0.36;
      o.glowSprite.scale.setScalar(0.46 + o.hoverEnergy * 0.24);
    }

    // Smooth dynamic hover spotlight glide
    if (this.hoverLight) {
      this.hoverLight.position.lerp(this.hoverLightTargetPos, Math.min(1, dt * 9));
      this.hoverLight.intensity = THREE.MathUtils.lerp(
        this.hoverLight.intensity,
        this.hoverLightTargetIntensity * 0.45,
        Math.min(1, dt * 8)
      );
    }

    // 6. Sculpted Big Star gentle celestial spin & crisp radiance (never blown out!)
    if (this.starOuterMesh && this.starInnerMesh) {
      const starHovered = this.hoveredTarget?.type === 'star';
      const spinSpeed = starHovered ? 0.85 : 0.28;
      this.starOuterMesh.rotation.y += dt * spinSpeed;
      this.starInnerMesh.rotation.y -= dt * spinSpeed * 1.35;

      const breath = 1.0 + Math.sin(t * 2.2) * 0.05 + (starHovered ? 0.12 : 0);
      this.starGroup.scale.setScalar(THREE.MathUtils.lerp(this.starGroup.scale.x, breath, Math.min(1, dt * 6)));
      if (this.starHaloSprite) {
        const hs = 1.22 + Math.sin(t * 2.4) * 0.08 + (starHovered ? 0.22 : 0);
        this.starHaloSprite.scale.set(hs, hs, 1);
      }
      if (this.starLight) {
        this.starLight.intensity = 4.5 + Math.sin(t * 2.2) * 0.8 + (starHovered ? 2.5 : 0);
      }
    }

    // 7. Update active celebration sparkles & outdoor winter fireworks
    for (let i = this.celebrationBursts.length - 1; i >= 0; i--) {
      const b = this.celebrationBursts[i];
      b.age += dt;
      if (b.age >= b.life) {
        this.scene.remove(b.points);
        b.geo.dispose();
        b.mat.dispose();
        this.celebrationBursts.splice(i, 1);
        continue;
      }

      const pos = b.geo.attributes.position;
      const damp = Math.pow(b.drag, dt * 60);
      for (let p = 0; p < b.velocities.length; p++) {
        const v = b.velocities[p];
        v.multiplyScalar(damp);
        v.y -= b.gravity * dt;
        pos.setXYZ(
          p,
          pos.getX(p) + v.x * dt,
          pos.getY(p) + v.y * dt,
          pos.getZ(p) + v.z * dt
        );
      }
      pos.needsUpdate = true;

      const remain = 1 - b.age / b.life;
      b.mat.opacity = Math.min(1, remain * 1.5);
    }

    // Render via film-grade EffectComposer
    this.composer.render();
  }

  /**
   * Clean WebGL, GSAP & DOM teardown for React 18 StrictMode safety
   */
  dispose() {
    this.disposed = true;
    if (this.rafId) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }

    this._killCameraTween();

    this.fireworkTimers.forEach((id) => window.clearTimeout(id));
    this.fireworkTimers = [];

    const dom = this.renderer?.domElement;
    window.removeEventListener('resize', this._onResize);
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    if (dom) {
      dom.removeEventListener('pointermove', this._onPointerMove);
      dom.removeEventListener('pointerdown', this._onPointerDown);
      dom.removeEventListener('pointerup', this._onPointerUp);
      dom.removeEventListener('pointerleave', this._onPointerLeave);
    }

    if (this.controls) {
      this.controls.removeEventListener('start', this._onControlsStart);
      this.controls.removeEventListener('end', this._onControlsEnd);
      this.controls.dispose();
    }

    this.celebrationBursts.forEach((b) => {
      this.scene.remove(b.points);
      b.geo.dispose();
      b.mat.dispose();
    });
    this.celebrationBursts = [];

    this.scene.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => {
          ['map', 'bumpMap', 'roughnessMap', 'normalMap', 'emissiveMap'].forEach((k) => {
            if (m[k] && typeof m[k].dispose === 'function') m[k].dispose();
          });
          m.dispose();
        });
      }
    });

    if (this.envRT) this.envRT.dispose();
    if (this.softGlowTex) this.softGlowTex.dispose();
    if (this.emberGlowTex) this.emberGlowTex.dispose();
    if (this.snowGlowTex) this.snowGlowTex.dispose();

    if (this.composer) this.composer.dispose();
    if (this.renderer) {
      this.renderer.dispose();
      if (dom && dom.parentNode) {
        dom.parentNode.removeChild(dom);
      }
    }
  }
}
