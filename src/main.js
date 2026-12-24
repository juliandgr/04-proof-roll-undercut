import { initLiveInsightCard } from './insightCard.js';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import './style.css';

import { buildProofRollDiorama } from './sceneBuilder.js';
import { computeProofRollMetrics } from './subgradeMath.js';
import { formatInches, formatWeight } from './units.js';
import { ShowcaseRecorder } from './recorder.js';

const isCoarsePointer = window.matchMedia('(pointer: coarse)').matches;
const isMobileViewport = () => window.innerWidth <= 780;

// =========================================================================
// 1. STATE & PRESETS
// =========================================================================
const PRESETS = {
  pump:   { moisturePct: 26, undercutIn: 0,  gabcIn: 0,  truckTons: 30, geotextile: false },
  patch:  { moisturePct: 20, undercutIn: 6,  gabcIn: 6,  truckTons: 26, geotextile: false },
  stable: { moisturePct: 14, undercutIn: 18, gabcIn: 12, truckTons: 26, geotextile: true  },
};

const state = {
  ...PRESETS.stable,
  autoRoll: true,
  showPuddles: true,
  showGauge: true,
  unitSystem: 'us',
};

// =========================================================================
// 2. RENDERER, SCENE & ORTHOGRAPHIC ISOMETRIC CAMERA
// =========================================================================
const container = document.getElementById('canvas-container');
const scene = new THREE.Scene();

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  powerPreference: 'high-performance',
  preserveDrawingBuffer: false,
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false;
renderer.shadowMap.needsUpdate = true;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.04;
renderer.outputColorSpace = THREE.SRGBColorSpace;
container.appendChild(renderer.domElement);

const BASE_FRUSTUM = 42;
function getEffectiveFrustum(aspect) {
  return aspect < 1 ? BASE_FRUSTUM / Math.max(0.6, aspect) : BASE_FRUSTUM;
}

const initAspect = window.innerWidth / window.innerHeight;
const initFrustum = getEffectiveFrustum(initAspect);
const camera = new THREE.OrthographicCamera(
  (-initFrustum * initAspect) / 2,
  (initFrustum * initAspect) / 2,
  initFrustum / 2,
  -initFrustum / 2,
  0.1,
  240
);
camera.position.set(28, 26, 38);

function updateFrustum(aspect) {
  const f = getEffectiveFrustum(aspect);
  camera.left = (-f * aspect) / 2;
  camera.right = (f * aspect) / 2;
  camera.top = f / 2;
  camera.bottom = -f / 2;
  camera.updateProjectionMatrix();
}

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.065;
controls.maxPolarAngle = Math.PI / 2.1;
controls.minPolarAngle = 0.22;
controls.minZoom = 0.65;
controls.maxZoom = 2.6;
controls.target.set(3.0, 0.2, 0.0);
controls.update();

const elLoadingScreen = document.getElementById('loading-screen');
const elLoadingSub = document.getElementById('loading-sub');
if (elLoadingSub) elLoadingSub.textContent = 'Building spring-thaw corridor…';

const diorama = buildProofRollDiorama(scene, { isMobile: isCoarsePointer });

if (elLoadingSub) elLoadingSub.textContent = 'Compiling shaders…';
renderer.compile(scene, camera);

// =========================================================================
// 3. DOM BINDINGS
// =========================================================================
const elStatusPill = document.getElementById('status-pill');
const elStatusText = document.getElementById('status-text');
const elMetricDef = document.getElementById('metric-def');
const elMetricRut = document.getElementById('metric-rut');
const elMetricMc = document.getElementById('metric-mc');
const elMetricLift = document.getElementById('metric-lift');
const elMetricGeo = document.getElementById('metric-geo');
const elAdvisory = document.getElementById('panel-advisory');

const ctrlMoisture = document.getElementById('ctrl-moisture');
const ctrlUndercut = document.getElementById('ctrl-undercut');
const ctrlGabc = document.getElementById('ctrl-gabc');
const ctrlLoad = document.getElementById('ctrl-load');

const valMoisture = document.getElementById('val-moisture');
const valUndercut = document.getElementById('val-undercut');
const valGabc = document.getElementById('val-gabc');
const valLoad = document.getElementById('val-load');

const chkGeo = document.getElementById('chk-geo');
const chkRoll = document.getElementById('chk-roll');
const chkPuddles = document.getElementById('chk-puddles');
const chkGauge = document.getElementById('chk-gauge');
const btnClearRuts = document.getElementById('btn-clear-ruts');
const camBtns = Array.from(document.querySelectorAll('.cam-btn'));

const presetBtns = Array.from(document.querySelectorAll('.preset-btn'));
const unitBtns = Array.from(document.querySelectorAll('.unit-toggle button'));
const controlPanel = document.getElementById('control-panel');
const btnPanelToggle = document.getElementById('btn-panel-toggle');

if (isMobileViewport()) {
  controlPanel.classList.add('is-collapsed');
  btnPanelToggle.setAttribute('aria-expanded', 'false');
}
btnPanelToggle.addEventListener('click', () => {
  const collapsed = controlPanel.classList.toggle('is-collapsed');
  btnPanelToggle.setAttribute('aria-expanded', String(!collapsed));
});

function syncReadouts() {
  valMoisture.textContent = `${state.moisturePct}%`;
  valUndercut.textContent = formatInches(state.undercutIn, state.unitSystem, 0);
  valGabc.textContent = formatInches(state.gabcIn, state.unitSystem, 0);
  valLoad.textContent = formatWeight(state.truckTons, state.unitSystem);
  elMetricMc.textContent = `${state.moisturePct}%`;
  elMetricLift.textContent = formatInches(state.undercutIn + state.gabcIn, state.unitSystem, 0);
  elMetricGeo.textContent = state.geotextile ? 'ON' : 'OFF';
}

function clearPresets() {
  presetBtns.forEach((b) => b.classList.remove('is-active'));
}

function applyPreset(name) {
  const p = PRESETS[name];
  if (!p) return;
  Object.assign(state, p);
  ctrlMoisture.value = String(state.moisturePct);
  ctrlUndercut.value = String(state.undercutIn);
  ctrlGabc.value = String(state.gabcIn);
  ctrlLoad.value = String(state.truckTons);
  chkGeo.checked = state.geotextile;
  if (name === 'stable') diorama.resetRuts();
  presetBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.preset === name));
  syncReadouts();
}

presetBtns.forEach((b) => b.addEventListener('click', () => applyPreset(b.dataset.preset)));
ctrlMoisture.addEventListener('input', () => { state.moisturePct = Number(ctrlMoisture.value); clearPresets(); syncReadouts(); });
ctrlUndercut.addEventListener('input', () => { state.undercutIn = Number(ctrlUndercut.value); clearPresets(); syncReadouts(); });
ctrlGabc.addEventListener('input', () => { state.gabcIn = Number(ctrlGabc.value); clearPresets(); syncReadouts(); });
ctrlLoad.addEventListener('input', () => { state.truckTons = Number(ctrlLoad.value); clearPresets(); syncReadouts(); });

// Smooth one-shot camera view presets (NEVER locks OrbitControls when user drags!)
const CAM_VIEWS = {
  overview: { pos: new THREE.Vector3(28, 26, 38), target: new THREE.Vector3(3.0, 0.2, 0.0), zoom: 1.0 },
  rear:     { pos: new THREE.Vector3(-24, 5.2, 0.6), target: new THREE.Vector3(0.5, 0.0, 0.0), zoom: 1.75 },
  side:     { pos: new THREE.Vector3(2.0, 4.6, 34), target: new THREE.Vector3(0.0, 0.2, 0.0), zoom: 1.65 },
};
let camTransition = null;

controls.addEventListener('start', () => {
  // User grabbed the camera — cancel any automatic transition immediately
  camTransition = null;
});

camBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    const view = CAM_VIEWS[btn.dataset.cam];
    if (!view) return;
    camBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
    camTransition = {
      pos: view.pos,
      target: view.target,
      zoom: view.zoom,
      alpha: 0,
    };
  });
});

chkGeo.addEventListener('change', () => { state.geotextile = chkGeo.checked; syncReadouts(); });
chkRoll.addEventListener('change', () => (state.autoRoll = chkRoll.checked));
chkPuddles.addEventListener('change', () => (state.showPuddles = chkPuddles.checked));
chkGauge?.addEventListener('change', () => (state.showGauge = chkGauge.checked));
btnClearRuts?.addEventListener('click', () => diorama.resetRuts());

unitBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    state.unitSystem = btn.dataset.unit;
    unitBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
    syncReadouts();
  });
});

syncReadouts();

// =========================================================================
// 4. FPS PILL & DISCREET VIDEO RECORDER
// =========================================================================
const fpsPill = document.getElementById('fps-pill');
const fpsDot = document.getElementById('fps-dot');
const fpsText = document.getElementById('fps-text');
fpsPill.addEventListener('click', () => fpsPill.classList.toggle('is-minimized'));

const recordModal = document.getElementById('record-modal');
const recordBanner = document.getElementById('record-banner');
const recordStatusText = document.getElementById('record-status-text');
const mobileRecHint = document.getElementById('mobile-rec-hint');
const btnFooterRec = document.getElementById('btn-footer-rec');
const btnRecordClose = document.getElementById('btn-record-close');
const btnRecordCancel = document.getElementById('btn-record-cancel');
const btnRecordStart = document.getElementById('btn-record-start');
const btnRecordStop = document.getElementById('btn-record-stop');
const aspectBtns = Array.from(document.querySelectorAll('.aspect-btn'));
const resBtns = Array.from(document.querySelectorAll('.res-btn'));
const lblAspect1x1 = document.getElementById('lbl-aspect-1x1');
const lblAspect16x9 = document.getElementById('lbl-aspect-16x9');

let selectedAspect = '1:1';
let selectedRes = '1080p';
if (isCoarsePointer) mobileRecHint.hidden = false;

const recorder = new ShowcaseRecorder({
  renderer,
  onProgress(p) {
    recordStatusText.textContent = `Recording ${selectedAspect} ${selectedRes.toUpperCase()} orbit… ${Math.round(p * 100)}%`;
  },
  onComplete() { recordBanner.hidden = true; },
  onError(msg) { recordBanner.hidden = true; elAdvisory.textContent = msg; },
});

function syncAspectLabels() {
  const c1 = recorder.getPresetConfig('1:1', selectedRes);
  const c16 = recorder.getPresetConfig('16:9', selectedRes);
  lblAspect1x1.textContent = `${c1.w} × ${c1.h}`;
  lblAspect16x9.textContent = `${c16.w} × ${c16.h}`;
}
syncAspectLabels();

function openRecordModal() {
  if (recorder.recording) {
    recorder.stop({ camera, controls, updateFrustum });
    recordBanner.hidden = true;
    return;
  }
  recordModal.hidden = false;
}
function closeRecordModal() { recordModal.hidden = true; }

aspectBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    selectedAspect = btn.dataset.aspect;
    aspectBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
  });
});
resBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    selectedRes = btn.dataset.res;
    resBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
    syncAspectLabels();
  });
});

btnFooterRec?.addEventListener('click', openRecordModal);
btnRecordClose.addEventListener('click', closeRecordModal);
btnRecordCancel.addEventListener('click', closeRecordModal);
recordModal.addEventListener('click', (ev) => { if (ev.target === recordModal) closeRecordModal(); });
btnRecordStart.addEventListener('click', () => {
  closeRecordModal();
  recordBanner.hidden = false;
  recordStatusText.textContent = `Recording ${selectedAspect} ${selectedRes.toUpperCase()} orbit… 0%`;
  recorder.start({ aspectMode: selectedAspect, resMode: selectedRes, camera, controls, updateFrustum });
});
btnRecordStop.addEventListener('click', () => {
  recorder.stop({ camera, controls, updateFrustum });
  recordBanner.hidden = true;
});

window.addEventListener('keydown', (ev) => {
  if (ev.key === 'r' || ev.key === 'R') {
    if (['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement?.tagName)) return;
    openRecordModal();
  } else if (ev.key === 'Escape' && !recordModal.hidden) {
    closeRecordModal();
  }
});

window.addEventListener('resize', () => {
  if (recorder.recording) return;
  const w = window.innerWidth;
  const h = window.innerHeight;
  renderer.setSize(w, h);
  updateFrustum(w / h);
  if (!isMobileViewport() && controlPanel.classList.contains('is-collapsed')) {
    controlPanel.classList.remove('is-collapsed');
    btnPanelToggle.setAttribute('aria-expanded', 'true');
  }
});

// =========================================================================
// 5. MAIN LOOP
// =========================================================================
let lastHudTick = 0;
let fpsFrames = 0;
let fpsSampleStart = performance.now();
let warmupFrames = 0;
let latestTelemetry = {
  peakDeflectionIn: 0.3,
  rutIn: 0,
  totalLiftIn: 30,
  isFailing: false,
  isMarginal: false,
};

const _zoomTarget = new THREE.Vector3();
const _zoomPos = new THREE.Vector3();
function animate(nowMs) {
  requestAnimationFrame(animate);
  const timeSec = nowMs * 0.001;

  fpsFrames++;
  const fpsElapsed = nowMs - fpsSampleStart;
  if (fpsElapsed >= 500) {
    const fps = Math.round((fpsFrames * 1000) / fpsElapsed);
    fpsFrames = 0;
    fpsSampleStart = nowMs;
    fpsText.textContent = `${fps} FPS`;
    fpsDot.classList.toggle('is-warn', fps >= 30 && fps < 50);
    fpsDot.classList.toggle('is-low', fps < 30);
  }

  const metrics = computeProofRollMetrics(state);
  diorama.update(state, metrics, timeSec);
  const rutIn = diorama.getMaxRutIn();

  latestTelemetry.peakDeflectionIn = metrics.peakDeflectionIn;
  latestTelemetry.rutIn = rutIn;
  latestTelemetry.totalLiftIn = metrics.totalLiftIn;
  latestTelemetry.isFailing = metrics.isFailing;
  latestTelemetry.isMarginal = metrics.isMarginal;

  if (nowMs - lastHudTick > 90) {
    lastHudTick = nowMs;
    elMetricDef.textContent = formatInches(metrics.peakDeflectionIn, state.unitSystem, 2);
    elMetricRut.textContent = formatInches(rutIn, state.unitSystem, 2);

    elStatusPill.classList.remove('is-clear', 'is-caution', 'is-danger');
    if (metrics.isFailing) {
      elStatusPill.classList.add('is-danger');
      elStatusText.textContent = 'Pumping / Excess Rut';
      elAdvisory.textContent = `Peak deflection (${formatInches(metrics.peakDeflectionIn, state.unitSystem, 2)}) shows soft wet clay pumping under tandem tires. Review undercut, fabric, and GABC lift with engineer.`;
    } else if (metrics.isMarginal) {
      elStatusPill.classList.add('is-caution');
      elStatusText.textContent = 'Marginal Deflection';
      elAdvisory.textContent = `Noticeable deflection (${formatInches(metrics.peakDeflectionIn, state.unitSystem, 2)}) under ${formatWeight(state.truckTons, state.unitSystem)}. Adding geotextile or thicker GABC helps spread axle load.`;
    } else {
      elStatusPill.classList.add('is-clear');
      elStatusText.textContent = 'Stable Subgrade';
      elAdvisory.textContent = `Low conceptual deflection (${formatInches(metrics.peakDeflectionIn, state.unitSystem, 2)}). Switch to "Soft Spot" to watch wet clay pumping and rut buildup live.`;
    }
  }

  if (recorder.recording) {
    recorder.tick({ camera, controls, scene, state, telemetry: latestTelemetry, updateFrustum });
  } else {
    if (camTransition) {
      camera.position.lerp(camTransition.pos, 0.12);
      controls.target.lerp(camTransition.target, 0.12);
      camera.zoom = THREE.MathUtils.lerp(camera.zoom, camTransition.zoom, 0.12);
      camera.updateProjectionMatrix();
      if (camera.position.distanceTo(camTransition.pos) < 0.12 && Math.abs(camera.zoom - camTransition.zoom) < 0.02) {
        camTransition = null;
      }
    }
    controls.update();
    renderer.render(scene, camera);
  }

  if (warmupFrames < 3) {
    warmupFrames++;
    if (warmupFrames === 2 && elLoadingScreen) elLoadingScreen.classList.add('is-hidden');
  }
}

requestAnimationFrame(animate);

initLiveInsightCard();
