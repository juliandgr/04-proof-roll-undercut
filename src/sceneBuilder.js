import * as THREE from 'three';

function matteMat(color, roughness = 0.9, metalness = 0.04, extra = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    flatShading: true,
    roughness,
    metalness,
    ...extra,
  });
}

/**
 * Builds an upgraded, high-detail Spring Thaw / Overcast Damp Corridor diorama:
 * - High-density 64x24 vertex-colored deformable test strip (dark wet ruts + pale heaved ridges)
 * - Independent 3-axle rolling-wave physics (steer + tandem rear drive axles) with clay bow-wave
 * - Mud/water pumping squeeze droplets under wet soft spots
 * - Deflecting shoulder telltale stakes showing wave motion visibly
 * - Detailed tandem-axle dump truck (headlights, grille, mirrors, exhaust, strobe, ribbed bed, 2-tone rims)
 * - Detailed MUTCD-style traffic drums (octagonal rubber base, white reflective bands, amber flashers)
 */
export function buildProofRollDiorama(scene, options = {}) {
  const isMobile = Boolean(options.isMobile);

  scene.background = new THREE.Color('#B4C2CB');
  scene.fog = new THREE.Fog('#BCCAD2', 76, 175);

  const hemiLight = new THREE.HemisphereLight('#E3ECF1', '#54483D', 1.02);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight('#F2F6F8', 1.72);
  sunLight.position.set(22, 42, 26);
  sunLight.castShadow = true;
  const shadowSize = isMobile ? 1024 : 2048;
  sunLight.shadow.mapSize.set(shadowSize, shadowSize);
  sunLight.shadow.camera.near = 6;
  sunLight.shadow.camera.far = 110;
  const sd = 28;
  sunLight.shadow.camera.left = -sd;
  sunLight.shadow.camera.right = sd;
  sunLight.shadow.camera.top = sd;
  sunLight.shadow.camera.bottom = -sd;
  sunLight.shadow.bias = -0.0005;
  sunLight.shadow.normalBias = 0.04;
  scene.add(sunLight);

  const rimLight = new THREE.DirectionalLight('#97B0C4', 0.48);
  rimLight.position.set(-28, 18, -22);
  scene.add(rimLight);

  // =========================================================================
  // 1. CORRIDOR GEOTECHNICAL SLAB & DYNAMIC CUTAWAY LAYERS
  // =========================================================================
  const SLAB_W = 44;
  const SLAB_D = 26;

  // Deep firm subsoil
  const baseBlock = new THREE.Mesh(
    new THREE.BoxGeometry(SLAB_W, 4.4, SLAB_D),
    matteMat('#46494D', 0.96, 0.03)
  );
  baseBlock.position.set(0, -5.6, 0);
  baseBlock.receiveShadow = true;
  scene.add(baseBlock);

  // Native clay subgrade (recessed cleanly below y = -1.25 so deepest ruts NEVER clip!)
  const clayBlock = new THREE.Mesh(
    new THREE.BoxGeometry(SLAB_W, 2.2, SLAB_D),
    matteMat('#6E5542', 0.89, 0.03)
  );
  clayBlock.position.set(0, -2.35, 0);
  clayBlock.receiveShadow = true;
  scene.add(clayBlock);

  // Saturated soft clay pocket highlighted on the front cross-section
  const softPocket = new THREE.Mesh(
    new THREE.BoxGeometry(17.5, 2.18, SLAB_D + 0.04),
    matteMat('#4E392B', 0.72, 0.08)
  );
  softPocket.position.set(0, -2.35, 0);
  scene.add(softPocket);

  // Thin crisp cutaway elevation lines along front edge
  const edgeLineMat = new THREE.LineBasicMaterial({ color: '#D3DFE4', transparent: true, opacity: 0.35 });
  const frontOutline = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(SLAB_W, 7.8, SLAB_D)),
    edgeLineMat
  );
  frontOutline.position.set(0, -3.9, 0);
  scene.add(frontOutline);

  // Undercut compacted stone layer (resizes vertically beneath the deformable strip!)
  const undercutLayer = new THREE.Mesh(
    new THREE.BoxGeometry(20.0, 1.0, SLAB_D * 0.56),
    matteMat('#8C8B84', 0.92, 0.04)
  );
  undercutLayer.position.set(0, -1.7, 0);
  undercutLayer.receiveShadow = true;
  scene.add(undercutLayer);

  // Woven geotextile separation fabric ribbon (sits cleanly beneath the deepest rut trough)
  const geoSheet = new THREE.Mesh(
    new THREE.BoxGeometry(21.0, 0.09, 14.5),
    matteMat('#2A769C', 0.75, 0.08)
  );
  geoSheet.position.set(0, -1.22, 0);
  scene.add(geoSheet);

  // Side walls framing the recessed subgrade trough (north & south embankments)
  const grassMat = matteMat('#76805B', 0.93, 0.02);
  const northBank = new THREE.Mesh(new THREE.BoxGeometry(SLAB_W, 1.62, 6.7), grassMat);
  northBank.position.set(0, -0.5, -9.65);
  northBank.receiveShadow = true;
  scene.add(northBank);

  const southBank = new THREE.Mesh(new THREE.BoxGeometry(SLAB_W, 1.62, 6.7), grassMat);
  southBank.position.set(0, -0.5, 9.65);
  southBank.receiveShadow = true;
  scene.add(southBank);

  // High-resolution deformable test strip with LIVE VERTEX COLORS!
  // Positioned above the recessed trough (y >= -1.2) so ruts NEVER clip into solid clay underneath!
  const SEGS_X = isMobile ? 44 : 64;
  const SEGS_Z = isMobile ? 16 : 24;
  const STRIP_W = 42.0;
  const STRIP_D = 12.6;
  const stripGeo = new THREE.PlaneGeometry(STRIP_W, STRIP_D, SEGS_X, SEGS_Z);
  stripGeo.rotateX(-Math.PI / 2);
  const stripPos = stripGeo.attributes.position;
  const colorArr = new Float32Array(stripPos.count * 3);
  stripGeo.setAttribute('color', new THREE.BufferAttribute(colorArr, 3));
  const rutMemory = new Float32Array(stripPos.count);

  const stripMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    flatShading: true,
    roughness: 0.84,
    metalness: 0.05,
    side: THREE.DoubleSide,
  });
  const stripMesh = new THREE.Mesh(stripGeo, stripMat);
  stripMesh.position.set(0, 0.16, 0);
  stripMesh.receiveShadow = true;
  scene.add(stripMesh);

  // Dynamic GABC front cutaway edge slab pushed cleanly to the outer face
  const gabcSide = new THREE.Mesh(
    new THREE.BoxGeometry(STRIP_W, 1.0, 0.25),
    matteMat('#A5AAA3', 0.9, 0.04)
  );
  gabcSide.position.set(0, -0.5, SLAB_D / 2 - 0.14);
  gabcSide.visible = false;
  scene.add(gabcSide);

  // Subtle laser straightedge + live deformed cross-section profile gauge behind rear tires
  const GAUGE_SAMPLES = 25;
  const gaugeGroup = new THREE.Group();
  const refPts = [
    new THREE.Vector3(0, 0.02, -5.8),
    new THREE.Vector3(0, 0.02, 5.8),
  ];
  const refLine = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(refPts),
    new THREE.LineBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.72 })
  );
  gaugeGroup.add(refLine);

  const profGeo = new THREE.BufferGeometry().setFromPoints(
    Array.from({ length: GAUGE_SAMPLES }, (_, i) => new THREE.Vector3(0, 0.04, -5.8 + (i / (GAUGE_SAMPLES - 1)) * 11.6))
  );
  const profMat = new THREE.LineBasicMaterial({ color: '#3FE0D0' });
  const profLine = new THREE.Line(profGeo, profMat);
  gaugeGroup.add(profLine);

  // Bold vertical gauge bar poles on both shoulders
  [-5.8, 5.8].forEach((pz) => {
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.06, 1.4, 6),
      new THREE.MeshBasicMaterial({ color: '#F5B83D' })
    );
    pole.position.set(0, 0.7, pz);
    gaugeGroup.add(pole);
  });
  scene.add(gaugeGroup);

  // Melting spring thaw puddles sitting inside ruts (recessed cleanly at rut trough height!)
  const puddleMat = new THREE.MeshStandardMaterial({
    color: '#466778',
    roughness: 0.14,
    metalness: 0.32,
    transparent: true,
    opacity: 0.68,
    depthWrite: false,
  });
  const puddleGroup = new THREE.Group();
  [
    [-4.8, -1.72, 2.9, 0.85],
    [1.6, -1.72, 3.8, 0.92],
    [-1.6, 1.72, 3.4, 0.88],
    [4.8, 1.72, 2.5, 0.8],
  ].forEach(([px, pz, sx, sz]) => {
    const p = new THREE.Mesh(new THREE.CircleGeometry(1, 16).rotateX(-Math.PI / 2), puddleMat);
    p.position.set(px, 0.02, pz);
    p.scale.set(sx, 1, sz);
    puddleGroup.add(p);
  });
  scene.add(puddleGroup);

  // Layered damp GABC aggregate stockpiles with cobbles around base
  const pileMatA = matteMat('#9A9F9B', 0.95, 0.03);
  const pileMatB = matteMat('#888E8B', 0.96, 0.03);
  [
    [-14.5, -9.6, 3.9, 2.55, pileMatA],
    [-8.8, -9.7, 3.1, 1.95, pileMatB],
  ].forEach(([px, pz, r, h, mat]) => {
    const pile = new THREE.Mesh(new THREE.ConeGeometry(r, h, 9), mat);
    pile.position.set(px, 0.3 + h / 2, pz);
    pile.castShadow = true;
    pile.receiveShadow = true;
    scene.add(pile);
  });
  const cobbleGeo = new THREE.DodecahedronGeometry(0.28, 0);
  for (let i = 0; i < 16; i++) {
    const ang = (i / 16) * Math.PI * 2;
    const cob = new THREE.Mesh(cobbleGeo, pileMatB);
    cob.position.set(-14.5 + Math.cos(ang) * (3.7 + (i % 3) * 0.25), 0.38, -9.6 + Math.sin(ang) * 2.1);
    cob.scale.set(1.2, 0.7, 1);
    scene.add(cob);
  }

  // Detailed MUTCD-style traffic drums (octagonal weighted base + tapered body + 2 white reflective bands + end flasher!)
  const rubberBaseMat = matteMat('#25282C', 0.92, 0.06);
  const drumOrangeMat = matteMat('#E06B22', 0.72, 0.08);
  const refWhiteMat = new THREE.MeshBasicMaterial({ color: '#F0F4F7' });
  const flasherMats = [];

  function buildTrafficDrum(x, z, hasFlasher) {
    const g = new THREE.Group();
    g.position.set(x, 0.3, z);

    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.62, 0.16, 8), rubberBaseMat);
    base.position.y = 0.08;
    base.castShadow = true;
    g.add(base);

    const lowerBody = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.44, 0.62, 10), drumOrangeMat);
    lowerBody.position.y = 0.47;
    lowerBody.castShadow = true;
    g.add(lowerBody);

    const upperBody = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.37, 0.56, 10), drumOrangeMat);
    upperBody.position.y = 1.04;
    upperBody.castShadow = true;
    g.add(upperBody);

    // Two crisp white reflective collar stripes
    const s1 = new THREE.Mesh(new THREE.CylinderGeometry(0.398, 0.415, 0.16, 10), refWhiteMat);
    s1.position.y = 0.58;
    g.add(s1);
    const s2 = new THREE.Mesh(new THREE.CylinderGeometry(0.328, 0.345, 0.15, 10), refWhiteMat);
    s2.position.y = 1.06;
    g.add(s2);

    // Carrying handle arch
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.12, 0.1), drumOrangeMat);
    handle.position.y = 1.38;
    g.add(handle);

    if (hasFlasher) {
      const fMat = new THREE.MeshBasicMaterial({ color: '#FFC23B' });
      const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.14, 8), fMat);
      lens.position.y = 1.5;
      g.add(lens);
      flasherMats.push(fMat);
    }
    scene.add(g);
  }

  const drumXs = [-16, -8, 0, 8, 16];
  drumXs.forEach((bx, idx) => {
    buildTrafficDrum(bx, -6.75, idx === 0 || idx === drumXs.length - 1);
    buildTrafficDrum(bx, 6.75, idx === 0 || idx === drumXs.length - 1);
  });

  // Survey grade stakes with bright pink/orange ribbon flags + dynamic telltale stakes!
  const stakeWoodMat = matteMat('#B89A72', 0.92, 0.02);
  const ribbonMat = new THREE.MeshBasicMaterial({ color: '#F04E88', side: THREE.DoubleSide });
  const telltales = [];
  for (let x = -12; x <= 12; x += 4) {
    const sg = new THREE.Group();
    sg.position.set(x, 0.25, 4.95);
    const wood = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.35, 0.12), stakeWoodMat);
    wood.position.y = 0.67;
    sg.add(wood);
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 0.18), ribbonMat);
    flag.position.set(0.24, 1.18, 0);
    sg.add(flag);
    scene.add(sg);
    telltales.push({ group: sg, x });
  }

  // Mini wooden A-frame barricade at west entry
  const barGroup = new THREE.Group();
  barGroup.position.set(-19.5, 0.3, -4.8);
  const legMat = matteMat('#807366', 0.9, 0.04);
  [-0.9, 0.9].forEach((ox) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.6, 0.14), legMat);
    leg.position.set(0, 0.8, ox);
    leg.castShadow = true;
    barGroup.add(leg);
  });
  const board1 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.28, 2.2), drumOrangeMat);
  board1.position.set(0, 1.32, 0);
  barGroup.add(board1);
  const board2 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.28, 2.2), refWhiteMat);
  board2.position.set(0, 0.88, 0);
  barGroup.add(board2);
  scene.add(barGroup);

  // Early-spring dormant/olive trees along back perimeter
  const trunkMat = matteMat('#4F443A', 0.95, 0.02);
  const budMatA = matteMat('#6E7A56', 0.92, 0.02);
  const budMatB = matteMat('#5F6C49', 0.92, 0.02);
  [
    [-19.5, -10.5, 1.05], [4.5, -10.8, 0.92], [11.2, -10.2, 1.15], [18.5, -10.6, 0.96],
  ].forEach(([tx, tz, s], idx) => {
    const g = new THREE.Group();
    g.position.set(tx, 0.25, tz);
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.16 * s, 0.26 * s, 2.4 * s, 6), trunkMat);
    tr.position.y = 1.2 * s;
    tr.castShadow = true;
    g.add(tr);
    const c = new THREE.Mesh(new THREE.IcosahedronGeometry(1.4 * s, 0), idx % 2 === 0 ? budMatA : budMatB);
    c.position.y = 3.0 * s;
    c.scale.set(1, 0.92, 1);
    c.castShadow = true;
    g.add(c);
    scene.add(g);
  });

  // =========================================================================
  // 2. HIGH-DETAIL LOADED TANDEM-AXLE DUMP TRUCK (HEADLIGHTS, STROBE, RIMS!)
  // =========================================================================
  const truckGroup = new THREE.Group();
  const yellowMat = matteMat('#E0A629', 0.68, 0.18);
  const darkMat = matteMat('#2C3137', 0.84, 0.24);
  const bedSteelMat = matteMat('#4A5159', 0.78, 0.26);
  const chromeMat = matteMat('#BFC7CE', 0.35, 0.65);
  const glassMat = matteMat('#6E93AC', 0.28, 0.25);
  const tireMat = matteMat('#1F2327', 0.92, 0.05);
  const rimMat = matteMat('#9FA8B0', 0.45, 0.45);
  const headlightMat = new THREE.MeshBasicMaterial({ color: '#FFF5CC' });
  const tailLightMat = new THREE.MeshBasicMaterial({ color: '#E83D32' });
  const strobeMat = new THREE.MeshBasicMaterial({ color: '#FFC238' });

  // Attached ground contact shadow (glides smoothly without re-rendering cached shadow map)
  const truckShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(11.4, 4.7).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: '#181B1F', transparent: true, opacity: 0.38, depthWrite: false })
  );
  truckShadow.position.set(0.2, 0.04, 0.2);
  truckGroup.add(truckShadow);

  // Chassis frame rail
  const frame = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.42, 2.15), darkMat);
  frame.position.set(0.25, 0.98, 0);
  truckGroup.add(frame);

  // Side fuel tanks
  [-1.32, 1.32].forEach((oz) => {
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 1.45, 10).rotateZ(Math.PI / 2), chromeMat);
    tank.position.set(2.35, 0.88, oz);
    truckGroup.add(tank);
  });

  // Cab & hood (facing +X)
  const cab = new THREE.Mesh(new THREE.BoxGeometry(2.45, 2.38, 2.96), yellowMat);
  cab.position.set(2.85, 2.12, 0);
  truckGroup.add(cab);

  const cabVisor = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 3.0), darkMat);
  cabVisor.position.set(4.15, 3.16, 0);
  truckGroup.add(cabVisor);

  // Roof flashing amber beacon lightbar
  const beaconBar = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.24, 1.35), strobeMat);
  beaconBar.position.set(2.85, 3.42, 0);
  truckGroup.add(beaconBar);

  // Sloped hood + chrome grille + steel front bumper
  const hood = new THREE.Mesh(new THREE.BoxGeometry(1.65, 1.32, 2.45), yellowMat);
  hood.position.set(4.7, 1.56, 0);
  truckGroup.add(hood);

  const grille = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.96, 1.55), chromeMat);
  grille.position.set(5.54, 1.54, 0);
  truckGroup.add(grille);

  const bumper = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.42, 3.22), chromeMat);
  bumper.position.set(5.52, 0.88, 0);
  truckGroup.add(bumper);

  // Two glowing headlights + soft headlight cones on ground
  [-1.08, 1.08].forEach((oz) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.24, 0.4), headlightMat);
    hl.position.set(5.55, 1.36, oz);
    truckGroup.add(hl);
    const beam = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 0.95).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: '#FFF0BA', transparent: true, opacity: 0.14, depthWrite: false })
    );
    beam.position.set(7.15, 0.08, oz);
    truckGroup.add(beam);
  });

  // Windshield + side windows + wing mirrors
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.98, 2.42), glassMat);
  windshield.position.set(4.08, 2.58, 0);
  truckGroup.add(windshield);
  [-1.5, 1.5].forEach((oz) => {
    const sideWin = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.88, 0.08), glassMat);
    sideWin.position.set(3.1, 2.58, oz);
    truckGroup.add(sideWin);
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.56, 0.22), darkMat);
    mirror.position.set(3.85, 2.42, oz * 1.15);
    truckGroup.add(mirror);
  });

  // Chrome vertical exhaust stack behind cab
  const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 2.65, 8), chromeMat);
  exhaust.position.set(1.52, 2.45, -1.42);
  truckGroup.add(exhaust);

  // Ribbed steel dump bed + cab protector visor + tailgate + mudflaps + tail lights
  const bed = new THREE.Mesh(new THREE.BoxGeometry(6.25, 2.05, 3.25), bedSteelMat);
  bed.position.set(-1.68, 2.16, 0);
  truckGroup.add(bed);

  [-3.8, -2.4, -1.0, 0.4].forEach((rx) => {
    [-1.65, 1.65].forEach((rz) => {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.98, 0.1), darkMat);
      rib.position.set(rx, 2.16, rz);
      truckGroup.add(rib);
    });
  });

  const shield = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.18, 3.26), bedSteelMat);
  shield.position.set(1.72, 3.22, 0);
  truckGroup.add(shield);

  [-1.2, 1.2].forEach((oz) => {
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.28, 0.42), tailLightMat);
    tl.position.set(-4.82, 1.38, oz);
    truckGroup.add(tl);
    const flap = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.68, 0.68), rubberBaseMat);
    flap.position.set(-4.45, 0.62, oz * 1.3);
    truckGroup.add(flap);
  });

  // Heaped multi-faceted aggregate load in dump bed
  const loadMat = matteMat('#6E7376', 0.96, 0.03);
  const loadBase = new THREE.Mesh(new THREE.BoxGeometry(5.85, 0.48, 2.9), loadMat);
  loadBase.position.set(-1.68, 3.25, 0);
  truckGroup.add(loadBase);
  const loadHeap = new THREE.Mesh(new THREE.ConeGeometry(2.15, 0.95, 7), loadMat);
  loadHeap.scale.set(1.35, 1.0, 0.68);
  loadHeap.position.set(-1.65, 3.85, 0);
  truckGroup.add(loadHeap);

  // Detailed 2-tone wheels (steer axle + tandem rear axles)
  const wheelGeo = new THREE.CylinderGeometry(0.76, 0.76, 0.62, 14).rotateX(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(0.38, 0.38, 0.65, 10).rotateX(Math.PI / 2);
  const axleOffsets = [4.25, -0.75, -2.55];
  const wheels = [];
  axleOffsets.forEach((wx) => {
    [-1.68, 1.68].forEach((wz) => {
      const wg = new THREE.Group();
      wg.position.set(wx, 0.76, wz);
      wg.add(new THREE.Mesh(wheelGeo, tireMat));
      wg.add(new THREE.Mesh(rimGeo, rimMat));
      truckGroup.add(wg);
      wheels.push(wg);
    });
  });

  truckGroup.position.set(-11.5, 0.12, 0);
  scene.add(truckGroup);

  // Reusable mud/water pumping splash droplets (zero GC!)
  const SPLASH_COUNT = 20;
  const splashMat = new THREE.MeshBasicMaterial({ color: '#4A3A2C', transparent: true, opacity: 0.78 });
  const splashInst = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.14, 0), splashMat, SPLASH_COUNT);
  splashInst.visible = false;
  scene.add(splashInst);
  const splashSeeds = Array.from({ length: SPLASH_COUNT }, (_, i) => ({
    phase: i / SPLASH_COUNT,
    side: i % 2 === 0 ? 1 : -1,
    spread: 0.4 + ((i * 19) % 10) * 0.08,
    spd: 1.5 + (i % 4) * 0.35,
  }));

  // =========================================================================
  // 3. STATE & PHYSICS LOOP (3-AXLE BOW WAVE + VERTEX COLOR RUTTING)
  // =========================================================================
  let truckX = -11.5;
  let truckDir = 1;
  let _lastTime = 0;
  let _deformAccum = 0;
  let maxRutIn = 0;
  const dummy = new THREE.Object3D();

  function updateVertexAppearance(i, rutVal, heaveVal, dampFactor, gabcMix) {
    let r = THREE.MathUtils.lerp(0.45 - dampFactor * 0.1, 0.65 - dampFactor * 0.08, gabcMix);
    let g = THREE.MathUtils.lerp(0.35 - dampFactor * 0.08, 0.67 - dampFactor * 0.08, gabcMix);
    let b = THREE.MathUtils.lerp(0.28 - dampFactor * 0.07, 0.63 - dampFactor * 0.07, gabcMix);

    const rutDark = Math.min(1, rutVal * 2.1);
    r = THREE.MathUtils.lerp(r, 0.21, rutDark * 0.85);
    g = THREE.MathUtils.lerp(g, 0.17, rutDark * 0.85);
    b = THREE.MathUtils.lerp(b, 0.13, rutDark * 0.85);

    const heaveTint = Math.min(1, Math.max(0, heaveVal) * 2.2);
    r = THREE.MathUtils.lerp(r, 0.56, heaveTint * 0.45);
    g = THREE.MathUtils.lerp(g, 0.46, heaveTint * 0.45);
    b = THREE.MathUtils.lerp(b, 0.36, heaveTint * 0.45);

    const idx = i * 3;
    colorArr[idx] = r;
    colorArr[idx + 1] = g;
    colorArr[idx + 2] = b;
  }

  function resetRuts() {
    rutMemory.fill(0);
    maxRutIn = 0;
    for (let i = 0; i < stripPos.count; i++) {
      stripPos.setY(i, 0);
      updateVertexAppearance(i, 0, 0, 0.2, 0.8);
    }
    stripPos.needsUpdate = true;
    stripGeo.attributes.color.needsUpdate = true;
    stripGeo.computeVertexNormals();
  }

  resetRuts();

  return {
    resetRuts,
    getMaxRutIn: () => maxRutIn,
    getTruckPosition: () => truckGroup.position,
    update(state, metrics, timeSec) {
      const dt = Math.min(0.05, Math.max(0, timeSec - _lastTime));
      _lastTime = timeSec;

      const strobeOn = Math.sin(timeSec * 9.5) > 0.1;
      strobeMat.color.set(strobeOn ? '#FFD866' : '#7D5818');
      const drumOn = Math.sin(timeSec * 4.0) > 0;
      for (let i = 0; i < flasherMats.length; i++) {
        flasherMats[i].color.set(drumOn ? '#FFD252' : '#7A4F10');
      }

      const undercutH = Math.max(0.05, (state.undercutIn / 24.0) * 1.1);
      undercutLayer.visible = state.undercutIn > 0;
      undercutLayer.scale.y = undercutH;
      undercutLayer.position.y = -1.25 - undercutH * 0.5;

      geoSheet.visible = state.geotextile;
      geoSheet.position.y = -1.22;
      const liftTopOffset = (state.gabcIn / 18.0) * 0.65;
      stripMesh.position.y = 0.16 + liftTopOffset;
      gabcSide.visible = state.gabcIn > 0;
      gabcSide.scale.y = Math.max(0.08, liftTopOffset);
      gabcSide.position.y = stripMesh.position.y - liftTopOffset * 0.5;

      const gabcMix = Math.min(1, state.gabcIn / 10.0);
      const dampFactor = Math.min(1, (state.moisturePct - 10) / 18.0);

      // Puddles pool ONLY deep down inside the rut troughs (never float across undamaged ground)
      puddleGroup.visible = state.showPuddles && (maxRutIn > 0.35 || (state.moisturePct >= 22 && metrics.isFailing));
      puddleGroup.position.y = stripMesh.position.y - Math.min(0.68, Math.max(0.18, maxRutIn * 0.11));
      puddleMat.opacity = Math.min(0.76, 0.28 + dampFactor * 0.45);

      if (state.autoRoll) {
        const speed = metrics.isFailing ? 4.4 : 5.6;
        truckX += truckDir * speed * dt;
        if (truckX > 12.6) {
          truckX = 12.6;
          truckDir = -1;
        } else if (truckX < -12.6) {
          truckX = -12.6;
          truckDir = 1;
        }
        wheels.forEach((w) => {
          w.rotation.z -= (truckDir * speed * dt) / 0.76;
        });
      }

      const rearPocket = Math.max(0, 1.0 - Math.abs(truckX - 1.65) / 10.5);
      const frontPocket = Math.max(0, 1.0 - Math.abs(truckX + 4.25) / 10.5);
      const rearDip = rearPocket * metrics.peakDeflectionIn * 0.24;
      const frontDip = frontPocket * metrics.peakDeflectionIn * 0.14;
      const avgDip = (rearDip + frontDip) * 0.55;
      const bounce = metrics.softFactor * Math.sin(timeSec * 8.5) * 0.14 * rearPocket;

      truckGroup.position.set(truckX, stripMesh.position.y - avgDip + bounce, 0);
      truckGroup.rotation.z = (frontDip - rearDip) * 0.045 + Math.sin(timeSec * 5.2) * metrics.softFactor * 0.025 * rearPocket;
      truckGroup.rotation.x = Math.cos(timeSec * 4.3) * metrics.softFactor * 0.032 * rearPocket;

      for (let i = 0; i < telltales.length; i++) {
        const tt = telltales[i];
        const dx = tt.x - (truckX - 1.65);
        const wave = Math.exp(-(dx * dx) / 12.0) * metrics.softFactor;
        tt.group.rotation.x = -wave * 0.22;
        tt.group.position.y = 0.25 - wave * 0.18;
      }

      const doSplash = state.autoRoll && metrics.isFailing && state.moisturePct >= 19 && rearPocket > 0.2;
      splashInst.visible = doSplash;
      if (doSplash) {
        for (let i = 0; i < SPLASH_COUNT; i++) {
          const sp = splashSeeds[i];
          const life = (timeSec * sp.spd + sp.phase) % 1.0;
          const ox = truckX - 1.65 + (Math.sin(i * 4.3) * 1.1);
          const oz = sp.side * (1.72 + life * sp.spread * 1.3);
          const oy = stripMesh.position.y + 0.15 + Math.sin(life * Math.PI) * 0.95;
          dummy.position.set(ox, oy, oz);
          const sc = 0.5 + (1 - life) * 0.85;
          dummy.scale.set(sc, sc, sc);
          dummy.updateMatrix();
          splashInst.setMatrixAt(i, dummy.matrix);
        }
        splashInst.instanceMatrix.needsUpdate = true;
      }

      _deformAccum += dt;
      if (_deformAccum >= 0.033) {
        _deformAccum = 0;
        const trackZ = 1.68;
        let currentMax = 0;

        for (let i = 0; i < stripPos.count; i++) {
          const vx = stripPos.getX(i);
          const vz = stripPos.getZ(i);
          const pocket = Math.exp(-(vx * vx) / 70.0);

          const dSteer = vx - (truckX + 4.25);
          const dRear1 = vx - (truckX - 0.75);
          const dRear2 = vx - (truckX - 2.55);
          const wheelLon =
            0.48 * Math.exp(-(dSteer * dSteer) / 2.2) +
            0.88 * Math.exp(-(dRear1 * dRear1) / 2.8) +
            0.88 * Math.exp(-(dRear2 * dRear2) / 2.8);

          const bowAhead = Math.exp(-Math.pow(dRear1 - 2.1 * truckDir, 2) / 3.4) * 0.42;

          const dzTrack = Math.min(Math.abs(vz + trackZ), Math.abs(vz - trackZ));
          const underTire = Math.exp(-(dzTrack * dzTrack) / 0.52);
          const heaveShoulder = Math.exp(-Math.pow(dzTrack - 1.25, 2) / 0.42) * 0.62;

          if (state.autoRoll && metrics.peakDeflectionIn > 0.3 && wheelLon > 0.14) {
            const addedRut = pocket * wheelLon * underTire * metrics.peakDeflectionIn * 0.032;
            rutMemory[i] = Math.min(1.05, rutMemory[i] + addedRut);
          }

          // Pronounced, unmistakable rutting trough + pumped clay heave shoulders!
          const elasticDip = pocket * wheelLon * (underTire - heaveShoulder * 0.9) * metrics.peakDeflectionIn * 0.34;
          const elasticBow = pocket * bowAhead * underTire * metrics.peakDeflectionIn * 0.18;
          const permanentRut = -rutMemory[i] * (underTire > 0.1 ? 1.0 : 0);
          const permanentHeave = rutMemory[i] * heaveShoulder * 0.65;

          const finalY = Math.max(-1.12, permanentRut + permanentHeave - elasticDip + elasticBow);
          stripPos.setY(i, finalY);

          updateVertexAppearance(i, rutMemory[i] + Math.max(0, elasticDip), permanentHeave + elasticBow, dampFactor, gabcMix);

          const rutIn = rutMemory[i] * 4.6;
          if (rutIn > currentMax) currentMax = rutIn;
        }

        // Update live straightedge cross-section profile gauge at center of the soft pocket (x = 0)
        gaugeGroup.visible = state.showGauge;
        if (state.showGauge) {
          gaugeGroup.position.set(0, stripMesh.position.y, 0);
          const pArr = profGeo.attributes.position.array;
          profMat.color.set(metrics.isFailing ? '#F25A4B' : metrics.isMarginal ? '#F5B83D' : '#3FE0D0');
          const midCol = Math.floor(SEGS_X / 2);
          for (let j = 0; j < GAUGE_SAMPLES; j++) {
            const t = j / (GAUGE_SAMPLES - 1);
            const row = Math.round(t * SEGS_Z);
            const vIdx = row * (SEGS_X + 1) + midCol;
            const zWorld = -5.8 + t * 11.6;
            const ySurf = stripPos.getY(vIdx);
            pArr[j * 3] = 0;
            pArr[j * 3 + 1] = ySurf + 0.09;
            pArr[j * 3 + 2] = zWorld;
          }
          profGeo.attributes.position.needsUpdate = true;
        }

        maxRutIn = currentMax;
        stripPos.needsUpdate = true;
        stripGeo.attributes.color.needsUpdate = true;
        stripGeo.computeVertexNormals();
      }
    },
  };
}
