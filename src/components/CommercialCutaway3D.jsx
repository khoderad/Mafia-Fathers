import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { formatMoney } from '../services/playerData.js';
import { DECOR_ACCENT_PRESETS, DECOR_STYLE_PRESETS, getBusinessMeta, getUnitStatus } from '../services/commercialUnitsData.js';

function makeCanvasTexture(w, h, drawFn) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createSignTexture(text, subText, accentHex = '#f59e0b') {
  return makeCanvasTexture(256, 72, (ctx, w, h) => {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, w - 8, h - 8);
    ctx.fillStyle = '#fef3c7';
    ctx.font = 'bold 24px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, w / 2, subText ? h * 0.42 : h / 2);
    if (subText) {
      ctx.fillStyle = accentHex;
      ctx.font = '15px sans-serif';
      ctx.fillText(subText, w / 2, h * 0.72);
    }
  });
}

function createMapBoardTexture() {
  return makeCanvasTexture(256, 128, (ctx, w, h) => {
    ctx.fillStyle = '#08182a';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(56,189,248,0.28)';
    ctx.lineWidth = 2;
    for (let x = 16; x < w; x += 28) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
    }
    for (let y = 16; y < h; y += 24) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }
    // Glowing route lines
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(22, 98); ctx.lineTo(95, 62); ctx.lineTo(165, 76); ctx.lineTo(228, 30); ctx.stroke();
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(45, 24); ctx.lineTo(118, 48); ctx.lineTo(192, 98); ctx.stroke();
    // Taxi markers
    [[95, 62], [165, 76], [228, 30], [118, 48], [60, 80]].forEach(([x, y]) => {
      ctx.fillStyle = '#facc15';
      ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 1.5; ctx.stroke();
    });
    ctx.fillStyle = '#7dd3fc';
    ctx.font = 'bold 12px monospace';
    ctx.fillText('NEXORA TAXI DISPATCH', 14, 18);
  });
}

function createListingsBoardTexture() {
  return makeCanvasTexture(256, 128, (ctx, w, h) => {
    ctx.fillStyle = '#e2f1f8';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, w, 20);
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 11px sans-serif';
    ctx.fillText('REAL ESTATE LISTINGS', 14, 14);
    for (let r = 0; r < 2; r += 1) {
      for (let c = 0; c < 3; c += 1) {
        const px = 12 + c * 80;
        const py = 28 + r * 46;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(px, py, 70, 38);
        ctx.fillStyle = ['#0ea5e9', '#14b8a6', '#6366f1'][(r + c) % 3];
        ctx.fillRect(px + 4, py + 4, 62, 18);
        ctx.fillStyle = '#334155';
        ctx.fillRect(px + 4, py + 26, 40, 4);
        ctx.fillStyle = '#0284c7';
        ctx.fillRect(px + 4, py + 32, 26, 3);
      }
    }
  });
}

function createPhoneWallTexture(accent = '#38bdf8') {
  return makeCanvasTexture(256, 128, (ctx, w, h) => {
    ctx.fillStyle = '#0b192c';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, w - 8, h - 8);
    // Glowing tech display screen
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#0284c7');
    grad.addColorStop(1, '#22d3ee');
    ctx.fillStyle = grad;
    ctx.fillRect(16, 18, 96, 62);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(22, 24, 84, 50);
    ctx.fillStyle = '#67e8f9';
    ctx.font = 'bold 14px monospace';
    ctx.fillText('NX PRO', 36, 54);
    // Hanging phone accessories silhouettes
    for (let i = 0; i < 4; i += 1) {
      for (let j = 0; j < 2; j += 1) {
        const px = 128 + i * 28;
        const py = 20 + j * 42;
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(px, py, 20, 32);
        ctx.fillStyle = accent;
        ctx.fillRect(px + 3, py + 4, 14, 22);
      }
    }
  });
}

function buildInteriorDecor(group, type, roomW, roomH, roomD, accentHex, disposables) {
  const track = (obj) => {
    if (obj.geometry) disposables.geos.push(obj.geometry);
    if (obj.material) {
      if (Array.isArray(obj.material)) obj.material.forEach((m) => disposables.mats.push(m));
      else disposables.mats.push(obj.material);
    }
    return obj;
  };
  const box = (w, h, d, color, x, y, z, opts = {}) => {
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      new THREE.MeshStandardMaterial({
        color,
        roughness: opts.roughness ?? 0.55,
        metalness: opts.metalness ?? 0.15,
        emissive: opts.emissive ? new THREE.Color(opts.emissive) : new THREE.Color('#000000'),
        emissiveIntensity: opts.emissiveIntensity ?? 0,
        map: opts.map || null,
      })
    );
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    group.add(track(m));
    return m;
  };

  // Top neon accent strip along back ceiling edge
  box(roomW - 0.5, 0.08, 0.12, accentHex, 0, roomH - 0.25, -roomD / 2 + 0.16, {
    emissive: accentHex, emissiveIntensity: 1.1,
  });

  const floorY = 0.14;
  const backZ = -roomD / 2 + 0.55;

  if (type === 'fashion') {
    // Hanging clothing racks on back-left & right walls
    const palette = ['#e2e8f0', '#38bdf8', '#f59e0b', '#fb7185', '#a78bfa', '#34d399', '#cbd5e1'];
    [-1.4, 0.2].forEach((rx) => {
      box(1.15, 0.05, 0.05, '#94a3b8', rx, floorY + 1.05, backZ, { metalness: 0.7 });
      box(0.05, 1.05, 0.05, '#64748b', rx - 0.52, floorY + 0.52, backZ, { metalness: 0.7 });
      box(0.05, 1.05, 0.05, '#64748b', rx + 0.52, floorY + 0.52, backZ, { metalness: 0.7 });
      for (let i = 0; i < 6; i += 1) {
        box(0.11, 0.58 + (i % 2) * 0.1, 0.24, palette[(i + Math.round(rx * 2) + 7) % palette.length], rx - 0.42 + i * 0.17, floorY + 0.68, backZ);
      }
    });
    // Central folded apparel display table
    box(1.25, 0.42, 0.65, '#f1f5f9', -0.2, floorY + 0.21, 0.35, { roughness: 0.35 });
    box(0.32, 0.16, 0.3, '#38bdf8', -0.5, floorY + 0.5, 0.35);
    box(0.32, 0.14, 0.3, '#fde68a', -0.1, floorY + 0.49, 0.35);
    box(0.28, 0.18, 0.28, '#f472b6', 0.28, floorY + 0.51, 0.35);
    // Two stylized mannequins on plinths
    [[-1.65, 0.85], [0.85, 0.92]].forEach(([mx, mz]) => {
      box(0.45, 0.12, 0.45, '#e2e8f0', mx, floorY + 0.06, mz);
      const torso = new THREE.Mesh(
        new THREE.CylinderGeometry(0.1, 0.14, 0.68, 10),
        new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.45 })
      );
      torso.position.set(mx, floorY + 0.72, mz);
      group.add(track(torso));
      const head = new THREE.Mesh(
        new THREE.SphereGeometry(0.1, 10, 10),
        new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.4 })
      );
      head.position.set(mx, floorY + 1.18, mz);
      group.add(track(head));
    });
    // Checkout counter + register
    box(1.05, 0.68, 0.48, '#d6b98c', 1.42, floorY + 0.34, -0.35);
    box(0.26, 0.22, 0.06, '#0f172a', 1.42, floorY + 0.82, -0.35, { emissive: '#38bdf8', emissiveIntensity: 0.5 });
  } else if (type === 'mobile') {
    const tex = createPhoneWallTexture(accentHex);
    disposables.texs.push(tex);
    // Glowing backlit phone display wall
    box(2.9, 1.35, 0.08, '#ffffff', -0.4, floorY + 0.92, -roomD / 2 + 0.18, {
      map: tex, emissive: '#38bdf8', emissiveIntensity: 0.22,
    });
    // Two minimalist white demo tables with angled smartphones
    [-0.95, 0.35].forEach((tx) => {
      box(0.95, 0.54, 0.55, '#f8fafc', tx, floorY + 0.27, 0.52, { roughness: 0.28 });
      box(0.88, 0.04, 0.48, accentHex, tx, floorY + 0.55, 0.52, { emissive: accentHex, emissiveIntensity: 0.35 });
      [-0.26, 0, 0.26].forEach((px) => {
        box(0.12, 0.04, 0.2, '#0ea5e9', tx + px, floorY + 0.59, 0.52, { emissive: '#38bdf8', emissiveIntensity: 0.45 });
      });
    });
    // Sales desk on right
    box(0.9, 0.68, 0.5, '#1e293b', 1.45, floorY + 0.34, 0.15);
    box(0.26, 0.18, 0.05, '#38bdf8', 1.45, floorY + 0.8, 0.15, { emissive: '#38bdf8', emissiveIntensity: 0.6 });
  } else if (type === 'taxi') {
    const mapTex = createMapBoardTexture();
    disposables.texs.push(mapTex);
    // Huge fleet dispatch map monitor
    box(2.35, 1.12, 0.08, '#ffffff', 0.45, floorY + 1.02, -roomD / 2 + 0.18, {
      map: mapTex, emissive: '#38bdf8', emissiveIntensity: 0.25,
    });
    // Curved/wide reception desk on left
    box(1.35, 0.68, 0.55, '#e2e8f0', -1.25, floorY + 0.34, 0.12);
    box(1.37, 0.07, 0.57, '#facc15', -1.25, floorY + 0.69, 0.12, { emissive: '#eab308', emissiveIntensity: 0.25 });
    // Manager desk + monitor + chair
    box(1.2, 0.56, 0.62, '#785a3d', 0.72, floorY + 0.28, 0.45);
    box(0.32, 0.22, 0.05, '#0f172a', 0.72, floorY + 0.68, 0.36, { emissive: '#38bdf8', emissiveIntensity: 0.5 });
    box(0.36, 0.44, 0.36, '#1e293b', 0.72, floorY + 0.22, -0.1);
    // Waiting chairs
    [-1.4, -0.95].forEach((cx) => {
      box(0.34, 0.34, 0.32, '#334155', cx, floorY + 0.17, 1.08);
    });
  } else if (type === 'realtor') {
    const boardTex = createListingsBoardTexture();
    disposables.texs.push(boardTex);
    // Illuminated property listings board
    box(2.45, 1.08, 0.08, '#ffffff', -0.45, floorY + 1.04, -roomD / 2 + 0.18, {
      map: boardTex, emissive: '#e0f2fe', emissiveIntensity: 0.16,
    });
    // Two consultant desks
    [-0.95, 0.65].forEach((dx) => {
      box(1.05, 0.55, 0.58, '#d4c3a3', dx, floorY + 0.275, 0.35);
      box(0.28, 0.18, 0.04, '#0f172a', dx, floorY + 0.66, 0.28, { emissive: '#38bdf8', emissiveIntensity: 0.4 });
      box(0.34, 0.42, 0.34, '#334155', dx, floorY + 0.21, -0.18);
    });
    // Potted plant
    box(0.28, 0.32, 0.28, '#cbd5e1', 1.55, floorY + 0.16, 0.85);
    const leaf = new THREE.Mesh(
      new THREE.ConeGeometry(0.24, 0.62, 7),
      new THREE.MeshStandardMaterial({ color: '#10b981', roughness: 0.7 })
    );
    leaf.position.set(1.55, floorY + 0.62, 0.85);
    group.add(track(leaf));
  } else if (type === 'jewelry') {
    // Velvet vitrine pedestals with glowing gems
    [-1.15, 0, 1.15].forEach((vx, idx) => {
      box(0.55, 0.64, 0.55, '#1e293b', vx, floorY + 0.32, 0.28);
      box(0.58, 0.06, 0.58, '#f59e0b', vx, floorY + 0.65, 0.28, { metalness: 0.75, roughness: 0.25 });
      const gem = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.14),
        new THREE.MeshStandardMaterial({
          color: ['#7dd3fc', '#34d399', '#fde047'][idx],
          emissive: ['#38bdf8', '#10b981', '#facc15'][idx],
          emissiveIntensity: 0.7,
          roughness: 0.1,
          metalness: 0.8,
        })
      );
      gem.position.set(vx, floorY + 0.86, 0.28);
      group.add(track(gem));
    });
    box(2.4, 0.9, 0.2, '#0f172a', 0, floorY + 0.9, backZ - 0.15, { emissive: '#fbbf24', emissiveIntensity: 0.14 });
  } else if (type === 'car_dealer') {
    // Showroom round turntable + sleek stylized car sculpture
    const pad = new THREE.Mesh(
      new THREE.CylinderGeometry(1.15, 1.22, 0.14, 24),
      new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.5, roughness: 0.3, emissive: accentHex, emissiveIntensity: 0.18 })
    );
    pad.position.set(-0.35, floorY + 0.07, 0.28);
    group.add(track(pad));
    box(1.55, 0.34, 0.74, accentHex, -0.35, floorY + 0.32, 0.28, { metalness: 0.65, roughness: 0.25 });
    box(0.86, 0.26, 0.62, '#0f172a', -0.45, floorY + 0.58, 0.28, { metalness: 0.85, roughness: 0.12 });
    // Sales desk
    box(0.78, 0.58, 0.45, '#e2e8f0', 1.45, floorY + 0.29, -0.25);
  } else if (type === 'auto_parts') {
    // Heavy-duty metal shelves with tire stacks
    [-1.2, 0.4].forEach((sx) => {
      box(1.25, 1.35, 0.42, '#334155', sx, floorY + 0.68, backZ, { metalness: 0.55 });
      for (let t = 0; t < 3; t += 1) {
        const tire = new THREE.Mesh(
          new THREE.TorusGeometry(0.18, 0.07, 8, 16),
          new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.9 })
        );
        tire.position.set(sx - 0.38 + t * 0.38, floorY + 0.42, backZ + 0.28);
        group.add(track(tire));
      }
    });
    box(1.1, 0.62, 0.48, '#fb923c', 1.32, floorY + 0.31, 0.45);
  } else if (type === 'gun_shop') {
    // Reinforced back pegboard & glass counter
    box(2.8, 1.25, 0.1, '#1f2937', -0.2, floorY + 0.92, -roomD / 2 + 0.18);
    [-0.9, -0.25, 0.4].forEach((gx) => {
      box(0.55, 0.1, 0.08, '#94a3b8', gx, floorY + 1.05, -roomD / 2 + 0.28, { metalness: 0.8 });
      box(0.45, 0.08, 0.08, '#94a3b8', gx, floorY + 0.72, -roomD / 2 + 0.28, { metalness: 0.8 });
    });
    box(1.85, 0.68, 0.52, '#334155', 0.1, floorY + 0.34, 0.48, { metalness: 0.4 });
    box(1.85, 0.06, 0.52, '#f87171', 0.1, floorY + 0.69, 0.48, { emissive: '#ef4444', emissiveIntensity: 0.45 });
  } else {
    // Grocery / general: stocked gondolas & checkout counter
    [-1.1, 0.05].forEach((ax) => {
      box(0.88, 1.05, 0.38, '#e2e8f0', ax, floorY + 0.52, backZ);
      box(0.76, 0.18, 0.4, '#34d399', ax, floorY + 0.85, backZ);
      box(0.76, 0.18, 0.4, '#fbbf24', ax, floorY + 0.55, backZ);
    });
    box(1.05, 0.64, 0.48, '#38bdf8', 1.25, floorY + 0.32, 0.45);
  }
}

export default function CommercialCutaway3D({
  floors = 4,
  units = [],
  selectedUnitId = null,
  selectedFloor = null,
  fa = true,
  onSelectUnit,
}) {
  const hostRef = useRef(null);
  const labelRefs = useRef(new Map());
  const onSelectRef = useRef(onSelectUnit);
  onSelectRef.current = onSelectUnit;

  // Build stable unit key so 3D scene rebuilds whenever ownership, status, type, decor, or selection changes
  const sceneKey = JSON.stringify({
    floors,
    selectedUnitId,
    selectedFloor,
    units: units.map((u) => [
      u.id, u.floor_number, u.unit_number, u.owner_id,
      getUnitStatus(u), u.business_type, u.business_name,
      u.decor_config?.accent, u.decor_config?.style,
    ]),
  });

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;

    const width = Math.max(320, host.clientWidth || 640);
    const height = Math.max(260, host.clientHeight || 480);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    host.innerHTML = '';
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    const totalFloors = Math.max(1, Math.min(8, Number(floors) || 4));
    const roomW = 4.4;
    const roomD = 3.2;
    const roomH = 2.15;
    const gapX = 0.24;
    const totalW = roomW * 2 + gapX;
    const totalH = totalFloors * roomH;

    // Perspective narrow-FOV isometric-style camera matching the reference image (with generous side margin for pins!)
    const camera = new THREE.PerspectiveCamera(34, width / height, 0.5, 160);
    const targetY = totalH * 0.47;
    const baseDist = Math.max(22.5, totalH * 1.95 + 10.8);
    let yaw = 0.34;
    let pitch = 0.19;
    const updateCamera = () => {
      camera.position.set(
        Math.sin(yaw) * Math.cos(pitch) * baseDist,
        targetY + Math.sin(pitch) * baseDist,
        Math.cos(yaw) * Math.cos(pitch) * baseDist
      );
      camera.lookAt(0, targetY, 0);
    };
    updateCamera();

    // Rich studio/night architectural lighting
    scene.add(new THREE.HemisphereLight('#cfe8ff', '#334155', 1.35));
    const keyLight = new THREE.DirectionalLight('#ffffff', 1.65);
    keyLight.position.set(12, totalH + 12, 18);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 60;
    const sc = Math.max(12, totalH + 2);
    keyLight.shadow.camera.left = -sc; keyLight.shadow.camera.right = sc;
    keyLight.shadow.camera.top = sc; keyLight.shadow.camera.bottom = -sc;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#38bdf8', 0.95);
    rimLight.position.set(-14, totalH * 0.7, -8);
    scene.add(rimLight);

    const frontFill = new THREE.DirectionalLight('#cbd5e1', 0.75);
    frontFill.position.set(0, totalH * 0.5, 22);
    scene.add(frontFill);

    const disposables = { geos: [], mats: [], texs: [] };
    const track = (obj) => {
      if (obj.geometry) disposables.geos.push(obj.geometry);
      if (obj.material) {
        if (Array.isArray(obj.material)) obj.material.forEach((m) => disposables.mats.push(m));
        else disposables.mats.push(obj.material);
      }
      return obj;
    };

    const buildingGroup = new THREE.Group();
    scene.add(buildingGroup);

    // Subtle dark plaza base slab
    const plaza = new THREE.Mesh(
      new THREE.BoxGeometry(totalW + 2.4, 0.36, roomD + 2.4),
      new THREE.MeshStandardMaterial({ color: '#0f1b2b', roughness: 0.75, metalness: 0.15 })
    );
    plaza.position.set(0, -0.18, 0);
    plaza.receiveShadow = true;
    buildingGroup.add(track(plaza));

    // Rooftop cap + mechanical penthouse block (matches reference image)
    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(totalW + 0.42, 0.32, roomD + 0.42),
      new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.65, metalness: 0.25 })
    );
    roof.position.set(0, totalH + 0.16, 0);
    roof.castShadow = true;
    roof.receiveShadow = true;
    buildingGroup.add(track(roof));

    const penthouse = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 0.9, 1.85),
      new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.62, metalness: 0.22 })
    );
    penthouse.position.set(1.6, totalH + 0.76, -0.25);
    penthouse.castShadow = true;
    buildingGroup.add(track(penthouse));

    const clickableMeshes = [];
    const anchorEntries = [];

    // Group units by floor number
    const unitsByFloor = new Map();
    units.forEach((u) => {
      const f = Number(u.floor_number || 1);
      if (!unitsByFloor.has(f)) unitsByFloor.set(f, []);
      unitsByFloor.get(f).push(u);
    });

    for (let f = 1; f <= totalFloors; f += 1) {
      const floorUnits = (unitsByFloor.get(f) || []).sort((a, b) => String(a.unit_number).localeCompare(String(b.unit_number)));
      const yBase = (f - 1) * roomH;

      // Render left (slot 0) and right (slot 1) commercial bays on every floor
      const bays = [0, 1];
      bays.forEach((bayIdx) => {
        const unit = floorUnits[bayIdx] || null;
        const xCenter = bayIdx === 0 ? -(roomW / 2 + gapX / 2) : (roomW / 2 + gapX / 2);
        const status = unit ? getUnitStatus(unit) : 'for_sale';
        const isSelected = Boolean(unit && unit.id === selectedUnitId);
        const isFloorFocused = selectedFloor != null && Number(selectedFloor) === f;
        const decorCfg = unit?.decor_config || {};
        const stylePreset = DECOR_STYLE_PRESETS.find((s) => s.key === decorCfg.style) || DECOR_STYLE_PRESETS[0];
        const accentPreset = DECOR_ACCENT_PRESETS.find((a) => a.key === decorCfg.accent);
        const bMeta = getBusinessMeta(unit?.business_type);
        const accentHex = accentPreset?.hex || bMeta.accent || '#38bdf8';

        const bayGroup = new THREE.Group();
        bayGroup.position.set(xCenter, yBase, 0);
        buildingGroup.add(bayGroup);

        // Floor slab (empty units = clean light architectural concrete)
        const floorColor = status === 'active' ? stylePreset.floorHex : status === 'owned_inactive' ? '#adb5bf' : '#cbd5e1';
        const floorMesh = new THREE.Mesh(
          new THREE.BoxGeometry(roomW, 0.14, roomD),
          new THREE.MeshStandardMaterial({ color: floorColor, roughness: 0.72, metalness: 0.06 })
        );
        floorMesh.position.set(0, 0.07, 0);
        floorMesh.receiveShadow = true;
        if (unit) {
          floorMesh.userData = { unitId: unit.id };
          clickableMeshes.push(floorMesh);
        }
        bayGroup.add(track(floorMesh));

        // Back cutaway interior wall
        const backColor = status === 'active' ? stylePreset.wallHex : status === 'owned_inactive' ? '#8c8376' : '#7a8797';
        const backWall = new THREE.Mesh(
          new THREE.BoxGeometry(roomW, roomH, 0.16),
          new THREE.MeshStandardMaterial({ color: backColor, roughness: 0.78 })
        );
        backWall.position.set(0, roomH / 2, -roomD / 2 + 0.08);
        backWall.receiveShadow = true;
        if (unit) {
          backWall.userData = { unitId: unit.id };
          clickableMeshes.push(backWall);
        }
        bayGroup.add(track(backWall));

        // Interior door on back wall (present in every commercial shell)
        const doorMesh = new THREE.Mesh(
          new THREE.BoxGeometry(0.66, 1.32, 0.06),
          new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.55, metalness: 0.25 })
        );
        doorMesh.position.set(bayIdx === 0 ? 1.35 : -1.35, 0.78, -roomD / 2 + 0.18);
        bayGroup.add(track(doorMesh));

        // Side wall (outer left for bay 0, outer right for bay 1) with glass mullions
        const sideX = bayIdx === 0 ? -roomW / 2 + 0.08 : roomW / 2 - 0.08;
        const outerWall = new THREE.Mesh(
          new THREE.BoxGeometry(0.14, roomH, roomD),
          new THREE.MeshPhysicalMaterial({
            color: '#bae6fd',
            transparent: true,
            opacity: status === 'active' ? 0.12 : 0.18,
            roughness: 0.15,
            metalness: 0.2,
          })
        );
        outerWall.position.set(sideX, roomH / 2, 0);
        bayGroup.add(track(outerWall));

        // Center divider wall
        const divX = bayIdx === 0 ? roomW / 2 + gapX / 2 : -(roomW / 2 + gapX / 2);
        if (bayIdx === 0) {
          const divider = new THREE.Mesh(
            new THREE.BoxGeometry(gapX, roomH, roomD),
            new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.75 })
          );
          divider.position.set(divX, roomH / 2, 0);
          bayGroup.add(track(divider));
        }

        // Ceiling slab strip
        const ceilMesh = new THREE.Mesh(
          new THREE.BoxGeometry(roomW, 0.1, roomD),
          new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.75 })
        );
        ceilMesh.position.set(0, roomH - 0.05, 0);
        bayGroup.add(track(ceilMesh));

        // Invisible click hitbox covering the room interior
        if (unit) {
          const hitBox = new THREE.Mesh(
            new THREE.BoxGeometry(roomW - 0.2, roomH - 0.2, roomD - 0.2),
            new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
          );
          hitBox.position.set(0, roomH / 2, 0);
          hitBox.userData = { unitId: unit.id };
          clickableMeshes.push(hitBox);
          bayGroup.add(track(hitBox));
        }

        // THREE REAL 3D VISUAL STATES:
        if (status === 'for_sale') {
          // Completely EMPTY commercial concrete shell! Soft neutral ceiling light only.
          const lamp = new THREE.Mesh(
            new THREE.BoxGeometry(1.6, 0.05, 0.22),
            new THREE.MeshStandardMaterial({ color: '#f8fafc', emissive: '#cbd5e1', emissiveIntensity: 0.75 })
          );
          lamp.position.set(0, roomH - 0.14, 0);
          bayGroup.add(track(lamp));
          const emptyFill = new THREE.PointLight('#e2e8f0', 1.1, 5.5, 1.8);
          emptyFill.position.set(0, roomH - 0.4, 0.4);
          bayGroup.add(emptyFill);
        } else if (status === 'owned_inactive') {
          // Still EMPTY shell (no furniture/racks/equipment), warm amber wall sign showing ready state
          const signTex = createSignTexture(
            fa ? 'آماده راه‌اندازی' : 'READY',
            unit?.business_type ? bMeta.shortFa : (fa ? 'غیرفعال' : 'INACTIVE'),
            '#f59e0b'
          );
          disposables.texs.push(signTex);
          const sign = new THREE.Mesh(
            new THREE.BoxGeometry(1.75, 0.48, 0.05),
            new THREE.MeshStandardMaterial({ map: signTex, emissive: '#f59e0b', emissiveIntensity: 0.28 })
          );
          sign.position.set(0, 1.15, -roomD / 2 + 0.22);
          bayGroup.add(track(sign));
          const amberStrip = new THREE.Mesh(
            new THREE.BoxGeometry(roomW - 0.4, 0.06, 0.09),
            new THREE.MeshStandardMaterial({ color: '#f59e0b', emissive: '#f59e0b', emissiveIntensity: 0.9 })
          );
          amberStrip.position.set(0, roomH - 0.15, -roomD / 2 + 0.22);
          bayGroup.add(track(amberStrip));
          const warmFill = new THREE.PointLight('#fcd34d', 1.15, 5.5, 1.8);
          warmFill.position.set(0, roomH - 0.4, 0.4);
          bayGroup.add(warmFill);
        } else if (status === 'active') {
          // DYNAMIC 3D BUSINESS INTERIOR!
          const roomPoint = new THREE.PointLight(accentHex, 2.35, 6.4, 1.5);
          roomPoint.position.set(0, roomH - 0.35, 0.35);
          bayGroup.add(roomPoint);
          buildInteriorDecor(bayGroup, unit?.business_type || 'general', roomW, roomH, roomD, accentHex, disposables);
        }

        // Glowing NEON CYAN selection frame wrapping the active selected unit (matches Unit 101 in Ref!)
        if (isSelected || (isFloorFocused && !selectedUnitId)) {
          const fw = roomW + 0.08;
          const fh = roomH + 0.06;
          const fd = roomD + 0.08;
          const edges = new THREE.EdgesGeometry(new THREE.BoxGeometry(fw, fh, fd));
          const line = new THREE.LineSegments(
            edges,
            new THREE.LineBasicMaterial({ color: isSelected ? '#67e8f9' : '#38bdf8', transparent: true, opacity: isSelected ? 1 : 0.65 })
          );
          line.position.set(0, roomH / 2, 0);
          disposables.geos.push(edges);
          disposables.mats.push(line.material);
          bayGroup.add(line);

          if (isSelected) {
            const barMat = new THREE.MeshBasicMaterial({ color: '#7ee8ff' });
            disposables.mats.push(barMat);
            const t = 0.075;
            [
              [fw, t, t, 0, fh, fd / 2],
              [fw, t, t, 0, 0, fd / 2],
              [t, fh, t, -fw / 2, fh / 2, fd / 2],
              [t, fh, t, fw / 2, fh / 2, fd / 2],
            ].forEach(([bw, bh, bd, bx, by, bz]) => {
              const bar = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), barMat);
              bar.position.set(bx, by, bz);
              disposables.geos.push(bar.geometry);
              bayGroup.add(bar);
            });
          }
        }

        // Record outer 3D anchor for projected HTML callout pin
        if (unit) {
          const anchor = new THREE.Vector3(
            xCenter + (bayIdx === 0 ? -roomW / 2 - 0.12 : roomW / 2 + 0.12),
            yBase + roomH * 0.5,
            roomD * 0.14
          );
          anchorEntries.push({ unitId: unit.id, side: bayIdx === 0 ? 'left' : 'right', anchor });
        }
      });
    }

    // Gentle drag-orbit + raycast click selection
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let dragging = false;
    let moved = false;
    let downX = 0;
    let downY = 0;

    const onDown = (e) => {
      dragging = true;
      moved = false;
      downX = e.clientX;
      downY = e.clientY;
    };
    const onMove = (e) => {
      if (!dragging) return;
      const dx = e.clientX - downX;
      const dy = e.clientY - downY;
      if (Math.hypot(dx, dy) > 4) moved = true;
      yaw = Math.max(-0.62, Math.min(0.68, yaw - dx * 0.0045));
      pitch = Math.max(0.12, Math.min(0.5, pitch + dy * 0.0035));
      downX = e.clientX;
      downY = e.clientY;
      updateCamera();
    };
    const onUp = (e) => {
      if (!dragging) return;
      dragging = false;
      if (moved) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickableMeshes, false);
      const hitUnitId = hits.find((h) => h.object.userData?.unitId)?.object.userData.unitId;
      if (hitUnitId && onSelectRef.current) onSelectRef.current(hitUnitId);
    };

    renderer.domElement.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);

    const onResize = () => {
      if (!host) return;
      const w = Math.max(320, host.clientWidth || 640);
      const h = Math.max(260, host.clientHeight || 480);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(host);

    let rafId = 0;
    const proj = new THREE.Vector3();
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      renderer.render(scene, camera);

      const cw = host.clientWidth || width;
      const ch = host.clientHeight || height;
      anchorEntries.forEach(({ unitId, side, anchor }) => {
        const el = labelRefs.current.get(unitId);
        if (!el) return;
        proj.copy(anchor).project(camera);
        const sx = (proj.x * 0.5 + 0.5) * cw;
        const sy = (-proj.y * 0.5 + 0.5) * ch;
        const elW = el.offsetWidth || 124;
        const clampedY = Math.max(24, Math.min(ch - 26, sy));
        const leftPx = side === 'left'
          ? Math.max(6, Math.min(cw * 0.42 - elW, sx - elW - 10))
          : Math.min(cw - elW - 6, Math.max(cw * 0.56, sx + 10));
        el.style.transform = `translate(${leftPx}px, ${clampedY}px) translateY(-50%)`;
        el.style.opacity = '1';
      });
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      disposables.geos.forEach((g) => g.dispose());
      disposables.mats.forEach((m) => m.dispose());
      disposables.texs.forEach((t) => t.dispose());
      renderer.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sceneKey]);

  return (
    <div className="nx-com3d-stage">
      <div ref={hostRef} className="nx-com3d-canvas-host" />
      <div className="nx-com3d-labels" aria-label={fa ? 'برچسب واحدهای تجاری' : 'Commercial unit pins'}>
        {units.map((u) => {
          const status = getUnitStatus(u);
          const bMeta = getBusinessMeta(u.business_type);
          const isSelected = u.id === selectedUnitId;
          const statusLabel = status === 'active'
            ? (fa ? 'فعال' : 'Active')
            : status === 'owned_inactive'
              ? (fa ? 'غیرفعال' : 'Inactive')
              : (fa ? 'آزاد و فروشی' : 'For Sale');
          return (
            <button
              key={u.id}
              ref={(el) => {
                if (el) labelRefs.current.set(u.id, el);
                else labelRefs.current.delete(u.id);
              }}
              type="button"
              className={`nx-com3d-pin is-${status}${isSelected ? ' is-selected' : ''}`}
              onClick={() => onSelectUnit && onSelectUnit(u.id)}
              style={{ opacity: 0 }}
            >
              <span className="nx-com3d-pin-title">
                {fa ? `واحد ${u.unit_number} - ${statusLabel}` : `U${u.unit_number} - ${statusLabel}`}
              </span>
              <span className="nx-com3d-pin-sub">
                {status === 'active'
                  ? (u.business_name || bMeta.shortFa)
                  : status === 'for_sale'
                    ? <bdi dir="ltr">${formatMoney(u.price || 0, false)}</bdi>
                    : (u.for_sale_price
                      ? <bdi dir="ltr">${formatMoney(u.for_sale_price, false)}</bdi>
                      : (fa ? 'آماده راه‌اندازی' : 'Ready'))}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
