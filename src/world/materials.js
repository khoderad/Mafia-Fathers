import * as THREE from 'three';

// Deterministic hash & fractal Brownian motion noise for procedural PBR textures & terrain.
export function hash2(x, y, seed = 0) {
  const s = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
  return s - Math.floor(s);
}

export function smoothNoise2(x, y, seed = 0) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy, seed);
  const b = hash2(ix + 1, iy, seed);
  const c = hash2(ix, iy + 1, seed);
  const d = hash2(ix + 1, iy + 1, seed);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

export function fbm2(x, y, octaves = 4, seed = 0) {
  let value = 0;
  let amp = 0.5;
  let freq = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i += 1) {
    value += amp * smoothNoise2(x * freq, y * freq, seed + i * 19.3);
    norm += amp;
    freq *= 2.02;
    amp *= 0.5;
  }
  return value / norm;
}

export function ridgedFbm2(x, y, octaves = 4, seed = 0) {
  let value = 0;
  let amp = 0.55;
  let freq = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i += 1) {
    const n = smoothNoise2(x * freq, y * freq, seed + i * 31.7);
    const r = 1 - Math.abs(n * 2 - 1);
    value += amp * r * r;
    norm += amp;
    freq *= 2.08;
    amp *= 0.48;
  }
  return value / norm;
}

function makeCanvas(size = 256) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  return { canvas, ctx: canvas.getContext('2d') };
}

function configureTexture(canvas, { repeatX = 1, repeatY = 1, isSRGB = true, wrap = THREE.RepeatWrapping, anisotropy = 4 } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = wrap;
  tex.wrapT = wrap;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = isSRGB ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = anisotropy;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

// Tileable noise helper via periodic trig blend.
function tileNoise(u, v, freq, seed) {
  const a = u * Math.PI * 2;
  const b = v * Math.PI * 2;
  const n1 = Math.sin(a * freq + seed * 1.7) * Math.cos(b * freq - seed * 0.9);
  const n2 = Math.sin(a * freq * 2 - b * freq + seed * 3.1) * 0.5;
  const n3 = Math.cos(b * freq * 3 + a * freq * 2 + seed * 2.3) * 0.25;
  return (n1 + n2 + n3) / 1.75;
}

export function createCityTextureLibrary(isMobile = false) {
  const maxAniso = isMobile ? 2 : 8;
  // Keep mobile texture memory bounded while giving desktop terrain finer surface detail.
  const size = isMobile ? 256 : 512;
  const owned = [];
  const track = (tex) => {
    owned.push(tex);
    return tex;
  };

  // 1. Lush organic grass (map + bump)
  const grassC = makeCanvas(size);
  const grassB = makeCanvas(size);
  const gImg = grassC.ctx.createImageData(size, size);
  const gbImg = grassB.ctx.createImageData(size, size);
  for (let y = 0; y < size; y += 1) {
    const v = y / size;
    for (let x = 0; x < size; x += 1) {
      const u = x / size;
      const i = (y * size + x) * 4;
      const macro = tileNoise(u, v, 2, 1.2) * 0.5 + 0.5;
      const med = tileNoise(u, v, 6, 4.7) * 0.5 + 0.5;
      const blade = hash2(x, y, 7.1);
      const tuft = Math.sin(x * 0.72 + y * 0.31) * 0.5 + 0.5;
      const micro = hash2(x * 1.7, y * 1.9, 17.3);
      const mix = macro * 0.36 + med * 0.28 + blade * 0.16 + tuft * 0.08 + micro * 0.12;
      const bladeHighlight = blade > 0.9 ? 9 + micro * 7 : 0;
      const soilShade = micro < 0.16 ? -5 : 0;
      gImg.data[i] = Math.round(72 + mix * 49 + bladeHighlight + soilShade);
      gImg.data[i + 1] = Math.round(108 + mix * 62 + bladeHighlight + soilShade);
      gImg.data[i + 2] = Math.round(49 + mix * 32 + soilShade * 0.45);
      gImg.data[i + 3] = 255;

      const bump = Math.round(90 + blade * 105 + med * 55);
      gbImg.data[i] = gbImg.data[i + 1] = gbImg.data[i + 2] = bump;
      gbImg.data[i + 3] = 255;
    }
  }
  grassC.ctx.putImageData(gImg, 0, 0);
  grassB.ctx.putImageData(gbImg, 0, 0);
  const grassMap = track(configureTexture(grassC.canvas, { repeatX: 0.3, repeatY: 0.3, anisotropy: maxAniso }));
  const grassBump = track(configureTexture(grassB.canvas, { repeatX: 0.16, repeatY: 0.16, isSRGB: false, anisotropy: maxAniso }));
  const parkGrassMap = track(configureTexture(grassC.canvas, { repeatX: 2.2, repeatY: 2.2, anisotropy: maxAniso }));

  // 2. Rippled coastal sand (map + bump)
  const sandC = makeCanvas(size);
  const sandB = makeCanvas(size);
  const sImg = sandC.ctx.createImageData(size, size);
  const sbImg = sandB.ctx.createImageData(size, size);
  for (let y = 0; y < size; y += 1) {
    const v = y / size;
    for (let x = 0; x < size; x += 1) {
      const u = x / size;
      const i = (y * size + x) * 4;
      const ripple = Math.sin((v * 18 + tileNoise(u, v, 2, 2.2) * 0.6) * Math.PI * 2) * 0.5 + 0.5;
      const speck = hash2(x, y, 13.4);
      const tone = ripple * 0.35 + speck * 0.35 + (tileNoise(u, v, 4, 8.1) * 0.5 + 0.5) * 0.3;
      sImg.data[i] = Math.round(198 + tone * 38);
      sImg.data[i + 1] = Math.round(176 + tone * 34);
      sImg.data[i + 2] = Math.round(132 + tone * 26);
      sImg.data[i + 3] = 255;
      const b = Math.round(80 + ripple * 110 + speck * 60);
      sbImg.data[i] = sbImg.data[i + 1] = sbImg.data[i + 2] = b;
      sbImg.data[i + 3] = 255;
    }
  }
  sandC.ctx.putImageData(sImg, 0, 0);
  sandB.ctx.putImageData(sbImg, 0, 0);
  const sandMap = track(configureTexture(sandC.canvas, { repeatX: 0.32, repeatY: 0.32, anisotropy: maxAniso }));
  const sandBump = track(configureTexture(sandB.canvas, { repeatX: 0.32, repeatY: 0.32, isSRGB: false, anisotropy: maxAniso }));

  // 3. Asphalt road grain (map + bump)
  const aspC = makeCanvas(size);
  const aspB = makeCanvas(size);
  const aImg = aspC.ctx.createImageData(size, size);
  const abImg = aspB.ctx.createImageData(size, size);
  for (let y = 0; y < size; y += 1) {
    const v = y / size;
    for (let x = 0; x < size; x += 1) {
      const u = x / size;
      const i = (y * size + x) * 4;
      const grain = hash2(x, y, 22.9);
      const wear = Math.sin(u * Math.PI * 4) * 0.5 + 0.5;
      const patch = tileNoise(u, v, 3, 5.4) * 0.5 + 0.5;
      const val = 38 + grain * 24 + patch * 12 + (wear > 0.72 ? 5 : 0);
      aImg.data[i] = Math.round(val);
      aImg.data[i + 1] = Math.round(val + 3);
      aImg.data[i + 2] = Math.round(val + 6);
      aImg.data[i + 3] = 255;
      const b = Math.round(60 + grain * 165);
      abImg.data[i] = abImg.data[i + 1] = abImg.data[i + 2] = b;
      abImg.data[i + 3] = 255;
    }
  }
  aspC.ctx.putImageData(aImg, 0, 0);
  aspB.ctx.putImageData(abImg, 0, 0);
  const asphaltMap = track(configureTexture(aspC.canvas, { repeatX: 1, repeatY: 10, anisotropy: maxAniso }));
  const asphaltBump = track(configureTexture(aspB.canvas, { repeatX: 1, repeatY: 10, isSRGB: false, anisotropy: maxAniso }));

  // 4. Sidewalk & plaza stone pavers
  const swC = makeCanvas(size);
  const swB = makeCanvas(size);
  swC.ctx.fillStyle = '#c4c0b2';
  swC.ctx.fillRect(0, 0, size, size);
  swB.ctx.fillStyle = '#e0e0e0';
  swB.ctx.fillRect(0, 0, size, size);
  const tile = size / 8;
  for (let r = 0; r < 8; r += 1) {
    for (let c = 0; c < 8; c += 1) {
      const shade = 180 + Math.round((hash2(c, r, 41) - 0.5) * 28);
      swC.ctx.fillStyle = `rgb(${shade},${shade - 3},${shade - 12})`;
      swC.ctx.fillRect(c * tile + 2, r * tile + 2, tile - 4, tile - 4);
      const bs = 185 + Math.round((hash2(c, r, 42) - 0.5) * 40);
      swB.ctx.fillStyle = `rgb(${bs},${bs},${bs})`;
      swB.ctx.fillRect(c * tile + 2, r * tile + 2, tile - 4, tile - 4);
    }
  }
  swC.ctx.strokeStyle = '#928e80';
  swC.ctx.lineWidth = 2;
  swB.ctx.strokeStyle = '#383838';
  swB.ctx.lineWidth = 2;
  for (let k = 0; k <= 8; k += 1) {
    const p = k * tile;
    swC.ctx.beginPath(); swC.ctx.moveTo(p, 0); swC.ctx.lineTo(p, size); swC.ctx.stroke();
    swC.ctx.beginPath(); swC.ctx.moveTo(0, p); swC.ctx.lineTo(size, p); swC.ctx.stroke();
    swB.ctx.beginPath(); swB.ctx.moveTo(p, 0); swB.ctx.lineTo(p, size); swB.ctx.stroke();
    swB.ctx.beginPath(); swB.ctx.moveTo(0, p); swB.ctx.lineTo(size, p); swB.ctx.stroke();
  }
  const sidewalkMap = track(configureTexture(swC.canvas, { repeatX: 2, repeatY: 2, anisotropy: maxAniso }));
  const sidewalkBump = track(configureTexture(swB.canvas, { repeatX: 2, repeatY: 2, isSRGB: false, anisotropy: maxAniso }));

  // 5. Geological rock strata bump + subtle grain detail map (multiplied with vertexColors)
  const rockC = makeCanvas(size);
  const rockB = makeCanvas(size);
  const rImg = rockC.ctx.createImageData(size, size);
  const rbImg = rockB.ctx.createImageData(size, size);
  for (let y = 0; y < size; y += 1) {
    const v = y / size;
    for (let x = 0; x < size; x += 1) {
      const u = x / size;
      const i = (y * size + x) * 4;
      const strata = Math.sin((v * 14 + tileNoise(u, v, 3, 6.2) * 0.55) * Math.PI * 2) * 0.5 + 0.5;
      const crack = Math.abs(tileNoise(u, v, 7, 15.1));
      const grit = hash2(x, y, 52.3);
      const val = Math.round(168 + strata * 44 - (crack < 0.08 ? 48 : 0) + (grit - 0.5) * 32);
      const c = Math.max(85, Math.min(255, val));
      rImg.data[i] = rImg.data[i + 1] = rImg.data[i + 2] = c;
      rImg.data[i + 3] = 255;

      const b = Math.max(0, Math.min(255, Math.round(strata * 120 + grit * 90 - (crack < 0.1 ? 65 : 0) + 25)));
      rbImg.data[i] = rbImg.data[i + 1] = rbImg.data[i + 2] = b;
      rbImg.data[i + 3] = 255;
    }
  }
  rockC.ctx.putImageData(rImg, 0, 0);
  rockB.ctx.putImageData(rbImg, 0, 0);
  const rockDetailMap = track(configureTexture(rockC.canvas, { repeatX: 7, repeatY: 7, anisotropy: maxAniso }));
  const rockBump = track(configureTexture(rockB.canvas, { repeatX: 7, repeatY: 7, isSRGB: false, anisotropy: maxAniso }));

  // 6. Architectural stucco / concrete facade texture (for extruded buildings)
  const facC = makeCanvas(size);
  const facB = makeCanvas(size);
  const fImg = facC.ctx.createImageData(size, size);
  const fbImg = facB.ctx.createImageData(size, size);
  for (let y = 0; y < size; y += 1) {
    const band = (y % 32) < 2;
    const fineBand = (y % 16) === 0;
    for (let x = 0; x < size; x += 1) {
      const i = (y * size + x) * 4;
      const seam = (x % 32) === 0;
      const grit = hash2(x, y, 71.2);
      const base = 216 + (grit - 0.5) * 20 - (band ? 22 : 0) - (fineBand ? 10 : 0) - (seam ? 12 : 0);
      const c = Math.max(120, Math.min(255, Math.round(base)));
      fImg.data[i] = fImg.data[i + 1] = fImg.data[i + 2] = c;
      fImg.data[i + 3] = 255;
      const b = Math.max(0, Math.min(255, Math.round(145 + (grit - 0.5) * 65 - (band ? 70 : 0) - (seam ? 40 : 0))));
      fbImg.data[i] = fbImg.data[i + 1] = fbImg.data[i + 2] = b;
      fbImg.data[i + 3] = 255;
    }
  }
  facC.ctx.putImageData(fImg, 0, 0);
  facB.ctx.putImageData(fbImg, 0, 0);
  const facadeMap = track(configureTexture(facC.canvas, { repeatX: 0.25, repeatY: 0.25, anisotropy: maxAniso }));
  const facadeBump = track(configureTexture(facB.canvas, { repeatX: 0.25, repeatY: 0.25, isSRGB: false, anisotropy: maxAniso }));

  // 7. Terracotta / roof shingle bump + map
  const roofC = makeCanvas(size);
  const roofB = makeCanvas(size);
  roofC.ctx.fillStyle = '#cfcfcf';
  roofC.ctx.fillRect(0, 0, size, size);
  roofB.ctx.fillStyle = '#808080';
  roofB.ctx.fillRect(0, 0, size, size);
  for (let y = 0; y < size; y += 16) {
    for (let x = 0; x < size; x += 24) {
      const off = ((y / 16) % 2) * 12;
      const shade = 200 + Math.round((hash2(x, y, 81) - 0.5) * 36);
      roofC.ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
      roofC.ctx.fillRect((x + off) % size, y, 22, 14);
      roofC.ctx.strokeStyle = 'rgba(0,0,0,0.22)';
      roofC.ctx.strokeRect((x + off) % size, y, 22, 14);
      roofB.ctx.fillStyle = `rgb(${155 + (y % 32)},${155 + (y % 32)},${155 + (y % 32)})`;
      roofB.ctx.fillRect((x + off) % size, y, 22, 12);
    }
  }
  const roofMap = track(configureTexture(roofC.canvas, { repeatX: 2, repeatY: 2, anisotropy: maxAniso }));
  const roofBump = track(configureTexture(roofB.canvas, { repeatX: 2, repeatY: 2, isSRGB: false, anisotropy: maxAniso }));

  // 8. Window mullion & interior gradient texture (day + night glow map!)
  const winC = makeCanvas(128);
  const winE = makeCanvas(128);
  const wg = winC.ctx.createLinearGradient(0, 0, 0, 128);
  wg.addColorStop(0, '#c8efff');
  wg.addColorStop(0.45, '#7ab0c8');
  wg.addColorStop(1, '#324e63');
  winC.ctx.fillStyle = wg;
  winC.ctx.fillRect(0, 0, 128, 128);
  // Subtle Venetian blind / diagonal specular sheen
  winC.ctx.fillStyle = 'rgba(255,255,255,0.22)';
  winC.ctx.beginPath();
  winC.ctx.moveTo(0, 26); winC.ctx.lineTo(54, 0); winC.ctx.lineTo(86, 0); winC.ctx.lineTo(0, 52); winC.ctx.closePath(); winC.ctx.fill();
  winC.ctx.strokeStyle = 'rgba(25,42,54,0.65)';
  winC.ctx.lineWidth = 6;
  winC.ctx.strokeRect(3, 3, 122, 122);
  winC.ctx.lineWidth = 4;
  winC.ctx.beginPath(); winC.ctx.moveTo(64, 0); winC.ctx.lineTo(64, 128); winC.ctx.stroke();
  winC.ctx.beginPath(); winC.ctx.moveTo(0, 64); winC.ctx.lineTo(128, 64); winC.ctx.stroke();

  const weg = winE.ctx.createLinearGradient(0, 0, 0, 128);
  weg.addColorStop(0, '#ffe8b0');
  weg.addColorStop(0.7, '#ffbd59');
  weg.addColorStop(1, '#8c5a26');
  winE.ctx.fillStyle = weg;
  winE.ctx.fillRect(0, 0, 128, 128);
  winE.ctx.strokeStyle = '#18130d';
  winE.ctx.lineWidth = 7;
  winE.ctx.strokeRect(3, 3, 122, 122);
  winE.ctx.beginPath(); winE.ctx.moveTo(64, 0); winE.ctx.lineTo(64, 128); winE.ctx.stroke();
  winE.ctx.beginPath(); winE.ctx.moveTo(0, 64); winE.ctx.lineTo(128, 64); winE.ctx.stroke();
  const windowMap = track(configureTexture(winC.canvas, { repeatX: 1, repeatY: 1, anisotropy: maxAniso }));
  const windowEmissiveMap = track(configureTexture(winE.canvas, { repeatX: 1, repeatY: 1, anisotropy: maxAniso }));

  // 9. Wood dock planking texture
  const woodC = makeCanvas(size);
  const woodB = makeCanvas(size);
  woodC.ctx.fillStyle = '#8b6a48';
  woodC.ctx.fillRect(0, 0, size, size);
  for (let p = 0; p < 8; p += 1) {
    const py = p * (size / 8);
    const tone = 115 + Math.round((hash2(p, 3, 91) - 0.5) * 32);
    woodC.ctx.fillStyle = `rgb(${tone + 26},${tone},${tone - 28})`;
    woodC.ctx.fillRect(0, py + 1, size, size / 8 - 2);
    woodC.ctx.fillStyle = 'rgba(40,26,14,0.45)';
    woodC.ctx.fillRect(0, py, size, 2);
    woodB.ctx.fillStyle = `rgb(${160 + (p % 3) * 18},${160 + (p % 3) * 18},${160 + (p % 3) * 18})`;
    woodB.ctx.fillRect(0, py + 2, size, size / 8 - 4);
    woodB.ctx.fillStyle = '#222';
    woodB.ctx.fillRect(0, py, size, 2);
  }
  const woodMap = track(configureTexture(woodC.canvas, { repeatX: 3, repeatY: 1, anisotropy: maxAniso }));
  const woodBump = track(configureTexture(woodB.canvas, { repeatX: 3, repeatY: 1, isSRGB: false, anisotropy: maxAniso }));

  // 10. Corrugated shipping container bump map
  const contB = makeCanvas(128);
  for (let x = 0; x < 128; x += 1) {
    const rib = Math.round(128 + Math.sin((x / 128) * Math.PI * 2 * 16) * 95);
    contB.ctx.fillStyle = `rgb(${rib},${rib},${rib})`;
    contB.ctx.fillRect(x, 0, 1, 128);
  }
  const containerBump = track(configureTexture(contB.canvas, { repeatX: 1, repeatY: 1, isSRGB: false, anisotropy: maxAniso }));

  // 11. Ship hull riveted steel bump map
  const hullB = makeCanvas(128);
  hullB.ctx.fillStyle = '#909090';
  hullB.ctx.fillRect(0, 0, 128, 128);
  hullB.ctx.strokeStyle = '#404040';
  hullB.ctx.lineWidth = 2;
  for (let y = 0; y < 128; y += 32) {
    hullB.ctx.beginPath(); hullB.ctx.moveTo(0, y); hullB.ctx.lineTo(128, y); hullB.ctx.stroke();
  }
  for (let x = 0; x < 128; x += 32) {
    hullB.ctx.beginPath(); hullB.ctx.moveTo(x, 0); hullB.ctx.lineTo(x, 128); hullB.ctx.stroke();
  }
  const hullBump = track(configureTexture(hullB.canvas, { repeatX: 4, repeatY: 2, isSRGB: false, anisotropy: maxAniso }));

  // 12. Soft radial contact-shadow / lamp halo texture
  const shC = makeCanvas(128);
  const sg = shC.ctx.createRadialGradient(64, 64, 6, 64, 64, 62);
  sg.addColorStop(0, 'rgba(0,0,0,0.42)');
  sg.addColorStop(0.55, 'rgba(0,0,0,0.18)');
  sg.addColorStop(1, 'rgba(0,0,0,0)');
  shC.ctx.fillStyle = sg;
  shC.ctx.fillRect(0, 0, 128, 128);
  const softShadowMap = track(configureTexture(shC.canvas, { wrap: THREE.ClampToEdgeWrapping, anisotropy: 1 }));

  const glowC = makeCanvas(128);
  const glg = glowC.ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  glg.addColorStop(0, 'rgba(255,232,168,0.85)');
  glg.addColorStop(0.45, 'rgba(255,202,102,0.32)');
  glg.addColorStop(1, 'rgba(255,190,80,0)');
  glowC.ctx.fillStyle = glg;
  glowC.ctx.fillRect(0, 0, 128, 128);
  const lampGlowMap = track(configureTexture(glowC.canvas, { wrap: THREE.ClampToEdgeWrapping, anisotropy: 1 }));

  // 13. Organic sea foam wake texture
  const foamC = makeCanvas(128);
  const fmg = foamC.ctx.createLinearGradient(0, 0, 0, 128);
  fmg.addColorStop(0, 'rgba(255,255,255,0)');
  fmg.addColorStop(0.18, 'rgba(240,252,255,0.85)');
  fmg.addColorStop(0.55, 'rgba(220,248,255,0.55)');
  fmg.addColorStop(1, 'rgba(220,248,255,0)');
  foamC.ctx.fillStyle = fmg;
  foamC.ctx.fillRect(0, 0, 128, 128);
  for (let k = 0; k < 220; k += 1) {
    const px = hash2(k, 1, 101) * 128;
    const py = hash2(k, 2, 103) * 128;
    const r = 1.5 + hash2(k, 3, 107) * 5;
    foamC.ctx.fillStyle = 'rgba(255,255,255,0.22)';
    foamC.ctx.beginPath();
    foamC.ctx.arc(px, py, r, 0, Math.PI * 2);
    foamC.ctx.fill();
  }
  const foamMap = track(configureTexture(foamC.canvas, { wrap: THREE.ClampToEdgeWrapping, anisotropy: 2 }));

  // 14. Soft fluffy cloud puff texture
  const cloudC = makeCanvas(128);
  const cg = cloudC.ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
  cg.addColorStop(0, 'rgba(255,255,255,0.68)');
  cg.addColorStop(0.45, 'rgba(245,250,255,0.34)');
  cg.addColorStop(1, 'rgba(240,248,255,0)');
  cloudC.ctx.fillStyle = cg;
  cloudC.ctx.fillRect(0, 0, 128, 128);
  const cloudMap = track(configureTexture(cloudC.canvas, { wrap: THREE.ClampToEdgeWrapping, anisotropy: 1 }));

  return {
    grassMap,
    grassBump,
    parkGrassMap,
    sandMap,
    sandBump,
    asphaltMap,
    asphaltBump,
    sidewalkMap,
    sidewalkBump,
    rockDetailMap,
    rockBump,
    facadeMap,
    facadeBump,
    roofMap,
    roofBump,
    windowMap,
    windowEmissiveMap,
    woodMap,
    woodBump,
    containerBump,
    hullBump,
    softShadowMap,
    lampGlowMap,
    foamMap,
    cloudMap,
    dispose() {
      owned.forEach((t) => t.dispose());
    },
  };
}

// Procedural PMREM environment map for crisp PBR reflections on glass, metal, vehicles, and ship hull.
export function createCityEnvironment(renderer, isNight = false) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  const topColor = isNight ? '#0a162c' : '#4a8ec2';
  const midColor = isNight ? '#1c3258' : '#b7dced';
  const groundColor = isNight ? '#08101c' : '#4e634c';
  const skyGeo = new THREE.SphereGeometry(20, 24, 16);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: {
      uTop: { value: new THREE.Color(topColor) },
      uMid: { value: new THREE.Color(midColor) },
      uBottom: { value: new THREE.Color(groundColor) },
      uSunDir: { value: new THREE.Vector3(-0.48, 0.72, 0.5).normalize() },
      uSunColor: { value: new THREE.Color(isNight ? '#8fb2e6' : '#fff2d0') },
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uTop;
      uniform vec3 uMid;
      uniform vec3 uBottom;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      varying vec3 vDir;
      void main() {
        float h = vDir.y;
        vec3 col = h >= 0.0
          ? mix(uMid, uTop, pow(h, 0.6))
          : mix(uMid, uBottom, clamp(-h * 2.2, 0.0, 1.0));
        float sun = pow(max(dot(normalize(vDir), uSunDir), 0.0), 28.0);
        col += uSunColor * sun * 1.4;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  envScene.add(new THREE.Mesh(skyGeo, skyMat));

  const envRT = pmrem.fromScene(envScene, 0.04);
  skyGeo.dispose();
  skyMat.dispose();
  pmrem.dispose();
  return envRT;
}

// Gradient sky dome with horizon haze + subtle twinkling night stars.
export function createSkyDome(isNight = false) {
  const skyGeo = new THREE.SphereGeometry(280, 32, 20);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uTopColor: { value: new THREE.Color(isNight ? '#061024' : '#4384b8') },
      uHorizonColor: { value: new THREE.Color(isNight ? '#152b4f' : '#b7dae3') },
      uBottomColor: { value: new THREE.Color(isNight ? '#071428' : '#2c687c') },
      uSunDir: { value: new THREE.Vector3(-0.48, 0.65, 0.52).normalize() },
      uSunColor: { value: new THREE.Color(isNight ? '#c8dcff' : '#fff3cf') },
      uNight: { value: isNight ? 1 : 0 },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uTopColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uBottomColor;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform float uNight;
      varying vec3 vWorldPos;
      void main() {
        vec3 dir = normalize(vWorldPos);
        float h = clamp(dir.y, -1.0, 1.0);
        vec3 col = h >= 0.0
          ? mix(uHorizonColor, uTopColor, pow(h, 0.55))
          : mix(uHorizonColor, uBottomColor, clamp(-h * 3.0, 0.0, 1.0));
        float sunAmt = max(dot(dir, uSunDir), 0.0);
        col += uSunColor * pow(sunAmt, 16.0) * mix(0.28, 0.16, uNight);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const mesh = new THREE.Mesh(skyGeo, skyMat);
  mesh.name = 'nexora-sky-dome';
  return { mesh, material: skyMat };
}
