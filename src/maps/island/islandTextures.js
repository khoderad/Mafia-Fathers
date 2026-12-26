import * as THREE from 'three';
import { hash2 } from '../../world/materials.js';

function makeCanvas(w, h = w) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return { canvas, ctx: canvas.getContext('2d') };
}

function makeTex(canvas, { repeatX = 1, repeatY = 1, isSRGB = true, wrap = THREE.RepeatWrapping, anisotropy = 4 } = {}) {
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

function createSkyscraperTextures(style, size, aniso, track) {
  const col = makeCanvas(size);
  const em = makeCanvas(size);
  const rough = makeCanvas(size);
  const bump = makeCanvas(size);
  const { ctx } = col;
  const ectx = em.ctx;
  const rctx = rough.ctx;
  const bctx = bump.ctx;

  const bg = ctx.createLinearGradient(0, 0, 0, size);
  if (style === 'burj') {
    bg.addColorStop(0, '#c8ecfa');
    bg.addColorStop(0.5, '#6eb0cf');
    bg.addColorStop(1, '#315773');
  } else if (style === 'azure') {
    bg.addColorStop(0, '#afe5f9');
    bg.addColorStop(0.5, '#4aa2c6');
    bg.addColorStop(1, '#235675');
  } else if (style === 'emerald') {
    bg.addColorStop(0, '#a6eee4');
    bg.addColorStop(0.55, '#3b9598');
    bg.addColorStop(1, '#1e4b52');
  } else {
    bg.addColorStop(0, '#dce8f3');
    bg.addColorStop(0.5, '#6b8fae');
    bg.addColorStop(1, '#2f4359');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  ectx.fillStyle = '#03060c';
  ectx.fillRect(0, 0, size, size);

  rctx.fillStyle = '#202020';
  rctx.fillRect(0, 0, size, size);

  bctx.fillStyle = '#909090';
  bctx.fillRect(0, 0, size, size);

  const cols = style === 'burj' ? 10 : 8;
  const rows = style === 'burj' ? 18 : 14;
  const cw = size / cols;
  const rh = size / rows;

  for (let r = 0; r < rows; r += 1) {
    const isMechanical = r === Math.floor(rows * 0.45) || r === rows - 1;
    for (let c = 0; c < cols; c += 1) {
      const px = c * cw;
      const py = r * rh;
      const rnd = hash2(c + style.length * 7, r, 13.7);
      const interiorShade = isMechanical ? 0.35 : 0.65 + rnd * 0.35;

      ctx.fillStyle = isMechanical
        ? 'rgba(26, 40, 54, 0.78)'
        : style === 'champagne'
          ? `rgba(${Math.round(145 * interiorShade)}, ${Math.round(182 * interiorShade)}, ${Math.round(205 * interiorShade)}, 0.42)`
          : `rgba(${Math.round(95 * interiorShade)}, ${Math.round(168 * interiorShade)}, ${Math.round(212 * interiorShade)}, 0.38)`;
      ctx.fillRect(px + 2, py + 2.5, cw - 4, rh - 4.5);

      if (!isMechanical && rnd > 0.38) {
        ctx.fillStyle = 'rgba(240, 252, 255, 0.24)';
        ctx.beginPath();
        ctx.moveTo(px + 3, py + 3);
        ctx.lineTo(px + cw * 0.72, py + 3);
        ctx.lineTo(px + 3, py + rh * 0.75);
        ctx.closePath();
        ctx.fill();
      }

      if (!isMechanical && rnd > 0.44) {
        const warm = rnd > 0.66;
        const glowAlpha = style === 'burj' ? 0.42 + rnd * 0.36 : 0.55 + rnd * 0.42;
        ectx.fillStyle = warm
          ? `rgba(255, 218, 146, ${glowAlpha.toFixed(2)})`
          : `rgba(148, 232, 255, ${(glowAlpha * 0.88).toFixed(2)})`;
        ectx.fillRect(px + 3, py + 3, cw - 6, rh - 6);
      }

      ctx.fillStyle = style === 'burj' ? '#e3edf4' : '#cedae4';
      ctx.fillRect(px, py, cw, style === 'burj' ? 2 : 2.5);
      ctx.fillRect(px, py, 2, rh);

      rctx.fillStyle = '#999999';
      rctx.fillRect(px, py, cw, 2.5);
      rctx.fillRect(px, py, 2, rh);

      bctx.fillStyle = '#dadada';
      bctx.fillRect(px, py, cw, 2.5);
      bctx.fillRect(px, py, 2, rh);
    }
  }

  return {
    map: track(makeTex(col.canvas, { repeatX: 1, repeatY: 1, anisotropy: aniso })),
    emissiveMap: track(makeTex(em.canvas, { repeatX: 1, repeatY: 1, anisotropy: aniso })),
    roughnessMap: track(makeTex(rough.canvas, { repeatX: 1, repeatY: 1, isSRGB: false, anisotropy: aniso })),
    bumpMap: track(makeTex(bump.canvas, { repeatX: 1, repeatY: 1, isSRGB: false, anisotropy: aniso })),
  };
}

/**
 * Reference #593 Mid-Rise Courtyard Apartment Facade:
 * Warm cream plaster + natural cedar wood vertical bay + recessed framed windows
 */
function createApartmentFacadeTextures(paletteIndex, size, aniso, track) {
  const palettes = [
    { wall: '#f2ece0', wood: '#b87642', trim: '#f8f5ee', dark: '#374857' },
    { wall: '#e8ded0', wood: '#9e6238', trim: '#f5efe4', dark: '#32404d' },
    { wall: '#e1e8ed', wood: '#b07b4a', trim: '#f4f7f9', dark: '#344757' },
  ];
  const pal = palettes[paletteIndex % palettes.length];

  const col = makeCanvas(size);
  const em = makeCanvas(size);
  const bump = makeCanvas(size);
  const { ctx } = col;
  const ectx = em.ctx;
  const bctx = bump.ctx;

  ctx.fillStyle = pal.wall;
  ctx.fillRect(0, 0, size, size);
  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#b4b4b4';
  bctx.fillRect(0, 0, size, size);

  const cols = 6;
  const rows = 6;
  const cw = size / cols;
  const rh = size / rows;

  // Cedar wood vertical architectural bay on columns 4 & 5 matching reference #593
  for (let c = 4; c < cols; c += 1) {
    ctx.fillStyle = pal.wood;
    ctx.fillRect(c * cw, 0, cw, size);
    // Horizontal plank subtle lines
    ctx.fillStyle = 'rgba(60, 28, 10, 0.16)';
    for (let y = 0; y < size; y += 8) {
      ctx.fillRect(c * cw, y, cw, 1.5);
    }
  }

  for (let r = 0; r < rows; r += 1) {
    const py = r * rh;
    // Slab floor band
    ctx.fillStyle = pal.trim;
    ctx.fillRect(0, py, size, 4);
    bctx.fillStyle = '#ededed';
    bctx.fillRect(0, py, size, 4);

    // Darker stone plinth ground floor band
    if (r === rows - 1) {
      ctx.fillStyle = '#6c685f';
      ctx.fillRect(0, py + 4, size, rh - 4);
    }

    for (let c = 0; c < cols; c += 1) {
      const px = c * cw;
      const rnd = hash2(c + paletteIndex * 11, r, 47.2);

      // Window outer frame
      ctx.fillStyle = pal.dark;
      ctx.fillRect(px + 7, py + 8, cw - 14, rh - 14);

      const wg = ctx.createLinearGradient(px, py + 8, px, py + rh - 6);
      wg.addColorStop(0, '#9bd6ec');
      wg.addColorStop(0.55, '#477694');
      wg.addColorStop(1, '#263d50');
      ctx.fillStyle = wg;
      ctx.fillRect(px + 9, py + 10, cw - 18, rh - 18);

      // Mullion divider
      ctx.fillStyle = pal.dark;
      ctx.fillRect(px + cw * 0.5 - 1, py + 10, 2, rh - 18);

      // Window sill highlight
      ctx.fillStyle = pal.trim;
      ctx.fillRect(px + 6, py + rh - 6, cw - 12, 3);

      bctx.fillStyle = '#404040';
      bctx.fillRect(px + 7, py + 8, cw - 14, rh - 14);

      if (rnd > 0.34) {
        ectx.fillStyle = rnd > 0.72 ? '#ffe2a2' : '#ffbd66';
        ectx.fillRect(px + 9, py + 10, cw - 18, rh - 18);
      }
    }
  }

  return {
    map: track(makeTex(col.canvas, { repeatX: 2, repeatY: 1, anisotropy: aniso })),
    emissiveMap: track(makeTex(em.canvas, { repeatX: 2, repeatY: 1, anisotropy: aniso })),
    bumpMap: track(makeTex(bump.canvas, { repeatX: 2, repeatY: 1, isSRGB: false, anisotropy: aniso })),
  };
}

function createSignTexture(text, bgColor, textColor, borderColor = null, w = 256, h = 96) {
  const { canvas, ctx } = makeCanvas(w, h);
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, w, h);
  if (borderColor) {
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, w - 8, h - 8);
  }
  ctx.fillStyle = textColor;
  ctx.font = `900 ${Math.round(h * 0.56)}px system-ui, -apple-system, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, w / 2, h / 2 + 2);
  return makeTex(canvas, { wrap: THREE.ClampToEdgeWrapping, anisotropy: 4 });
}

function createHelipadTexture() {
  const { canvas, ctx } = makeCanvas(256, 256);
  ctx.fillStyle = '#454c54';
  ctx.fillRect(0, 0, 256, 256);
  // Subtle concrete noise
  for (let i = 0; i < 1800; i += 1) {
    const x = hash2(i, 1, 13) * 256;
    const y = hash2(i, 2, 17) * 256;
    const v = 58 + Math.round(hash2(i, 3, 29) * 24);
    ctx.fillStyle = `rgb(${v},${v + 4},${v + 8})`;
    ctx.fillRect(x, y, 2, 2);
  }
  // Yellow octagonal/circular ring
  ctx.strokeStyle = '#f2c144';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(128, 128, 96, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(128, 128, 76, 0, Math.PI * 2);
  ctx.stroke();

  // Crisp White H
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(88, 74, 20, 108);
  ctx.fillRect(148, 74, 20, 108);
  ctx.fillRect(108, 118, 40, 20);
  return makeTex(canvas, { wrap: THREE.ClampToEdgeWrapping, anisotropy: 4 });
}

function createSolarTexture() {
  const { canvas, ctx } = makeCanvas(256, 256);
  ctx.fillStyle = '#182b47';
  ctx.fillRect(0, 0, 256, 256);
  const cols = 4;
  const rows = 8;
  const cw = 256 / cols;
  const rh = 256 / rows;
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const grad = ctx.createLinearGradient(c * cw, r * rh, (c + 1) * cw, (r + 1) * rh);
      grad.addColorStop(0, '#1f4478');
      grad.addColorStop(0.5, '#2b61a6');
      grad.addColorStop(1, '#19355e');
      ctx.fillStyle = grad;
      ctx.fillRect(c * cw + 3, r * rh + 2, cw - 6, rh - 4);
    }
  }
  ctx.strokeStyle = '#cfd8e3';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 252, 252);
  return makeTex(canvas, { repeatX: 1, repeatY: 1, anisotropy: 4 });
}

function createMedicalCrossTexture() {
  const { canvas, ctx } = makeCanvas(128, 128);
  ctx.fillStyle = '#f5f8fa';
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = '#d93232';
  ctx.beginPath();
  ctx.arc(64, 64, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(52, 30, 24, 68);
  ctx.fillRect(30, 52, 68, 24);
  return makeTex(canvas, { wrap: THREE.ClampToEdgeWrapping, anisotropy: 2 });
}

function createWaterfallTexture() {
  const { canvas, ctx } = makeCanvas(128, 256);
  const g = ctx.createLinearGradient(0, 0, 128, 0);
  g.addColorStop(0, 'rgba(205, 244, 255, 0.2)');
  g.addColorStop(0.25, 'rgba(230, 250, 255, 0.85)');
  g.addColorStop(0.5, 'rgba(255, 255, 255, 0.94)');
  g.addColorStop(0.75, 'rgba(220, 248, 255, 0.82)');
  g.addColorStop(1, 'rgba(205, 244, 255, 0.2)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 256);
  for (let i = 0; i < 65; i += 1) {
    const x = 14 + hash2(i, 1, 91) * 100;
    const y = hash2(i, 2, 97) * 256;
    const len = 18 + hash2(i, 3, 101) * 44;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.52)';
    ctx.fillRect(x, y, 3, len);
  }
  return makeTex(canvas, { repeatX: 1, repeatY: 2, anisotropy: 2 });
}

export function createIslandTexturePack(isMobile = false) {
  const aniso = isMobile ? 2 : 4;
  const size = isMobile ? 256 : 512;
  const owned = [];
  const track = (t) => {
    owned.push(t);
    return t;
  };

  // Multi-lane curved highway asphalt with realistic aggregate grain & crisp markings
  const hwy = makeCanvas(256);
  hwy.ctx.fillStyle = '#2f363d';
  hwy.ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 5500; i += 1) {
    const x = hash2(i, 1, 7) * 256;
    const y = hash2(i, 2, 11) * 256;
    const tone = 38 + Math.round(hash2(i, 3, 19) * 26);
    hwy.ctx.fillStyle = `rgb(${tone},${tone + 2},${tone + 5})`;
    hwy.ctx.fillRect(x, y, 2, 2);
  }
  hwy.ctx.fillStyle = '#d4d5ce';
  hwy.ctx.fillRect(0, 0, 12, 256);
  hwy.ctx.fillRect(244, 0, 12, 256);
  hwy.ctx.fillStyle = '#f2efe6';
  hwy.ctx.fillRect(16, 0, 4, 256);
  hwy.ctx.fillRect(236, 0, 4, 256);
  hwy.ctx.fillStyle = '#eab64d';
  hwy.ctx.fillRect(123, 0, 3, 256);
  hwy.ctx.fillRect(130, 0, 3, 256);
  hwy.ctx.fillStyle = '#e8eaec';
  for (let y = 0; y < 256; y += 32) {
    hwy.ctx.fillRect(69, y, 3, 18);
    hwy.ctx.fillRect(187, y, 3, 18);
  }
  const highwayMap = track(makeTex(hwy.canvas, { repeatX: 1, repeatY: 24, anisotropy: aniso }));

  const blvd = makeCanvas(256);
  blvd.ctx.fillStyle = '#363f47';
  blvd.ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 3800; i += 1) {
    const x = hash2(i, 5, 17) * 256;
    const y = hash2(i, 7, 23) * 256;
    const tone = 44 + Math.round(hash2(i, 9, 29) * 22);
    blvd.ctx.fillStyle = `rgb(${tone},${tone + 2},${tone + 5})`;
    blvd.ctx.fillRect(x, y, 2, 2);
  }
  blvd.ctx.fillStyle = '#cfcbc0';
  blvd.ctx.fillRect(0, 0, 14, 256);
  blvd.ctx.fillRect(242, 0, 14, 256);
  blvd.ctx.fillStyle = '#f2e0be';
  blvd.ctx.fillRect(18, 0, 3, 256);
  blvd.ctx.fillRect(235, 0, 3, 256);
  blvd.ctx.fillStyle = '#f6ecd2';
  for (let y = 0; y < 256; y += 36) {
    blvd.ctx.fillRect(126, y, 4, 20);
  }
  const boulevardMap = track(makeTex(blvd.canvas, { repeatX: 1, repeatY: 12, anisotropy: aniso }));

  const pl = makeCanvas(256);
  pl.ctx.fillStyle = '#d9d3c3';
  pl.ctx.fillRect(0, 0, 256, 256);
  const step = 32;
  for (let y = 0; y < 256; y += step) {
    for (let x = 0; x < 256; x += step) {
      const shade = 206 + Math.round((hash2(x, y, 33) - 0.5) * 24);
      pl.ctx.fillStyle = `rgb(${shade},${shade - 5},${shade - 14})`;
      pl.ctx.fillRect(x + 2, y + 2, step - 4, step - 4);
    }
  }
  const plazaMap = track(makeTex(pl.canvas, { repeatX: 7, repeatY: 7, anisotropy: aniso }));

  const bw = makeCanvas(256);
  for (let y = 0; y < 256; y += 16) {
    const shade = 136 + Math.round((hash2(y, 1, 9) - 0.5) * 26);
    bw.ctx.fillStyle = `rgb(${shade + 28},${shade + 4},${shade - 26})`;
    bw.ctx.fillRect(0, y, 256, 14);
    bw.ctx.fillStyle = 'rgba(42,26,12,0.35)';
    bw.ctx.fillRect(0, y + 14, 256, 2);
  }
  const boardwalkMap = track(makeTex(bw.canvas, { repeatX: 3, repeatY: 5, anisotropy: aniso }));

  const awn = makeCanvas(256);
  for (let i = 0; i < 8; i += 1) {
    awn.ctx.fillStyle = i % 2 === 0 ? '#ef476f' : '#fdf6ec';
    awn.ctx.fillRect((i * 256) / 8, 0, 32, 256);
  }
  const carnivalStripesMap = track(makeTex(awn.canvas, { repeatX: 2, repeatY: 1, anisotropy: aniso }));

  // Natural wood grain pergola/cedar siding texture
  const cedar = makeCanvas(128);
  cedar.ctx.fillStyle = '#b47441';
  cedar.ctx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 8) {
    const s = 155 + Math.round((hash2(y, 3, 29) - 0.5) * 26);
    cedar.ctx.fillStyle = `rgb(${s},${Math.round(s * 0.63)},${Math.round(s * 0.35)})`;
    cedar.ctx.fillRect(0, y, 128, 7);
    cedar.ctx.fillStyle = 'rgba(55,25,10,0.28)';
    cedar.ctx.fillRect(0, y + 7, 128, 1);
  }
  const cedarMap = track(makeTex(cedar.canvas, { repeatX: 2, repeatY: 2, anisotropy: aniso }));

  // Stacked stone masonry texture for Villa perimeter garden walls & accent piers
  const stoneW = makeCanvas(128);
  stoneW.ctx.fillStyle = '#9c8f79';
  stoneW.ctx.fillRect(0, 0, 128, 128);
  for (let r = 0; r < 8; r += 1) {
    const py = r * 16;
    const off = (r % 2) * 16;
    for (let c = -1; c < 5; c += 1) {
      const shade = 148 + Math.round((hash2(c, r, 41) - 0.5) * 34);
      stoneW.ctx.fillStyle = `rgb(${shade + 14},${shade + 4},${shade - 10})`;
      stoneW.ctx.fillRect(c * 32 + off + 1, py + 1, 30, 14);
    }
  }
  const stoneWallMap = track(makeTex(stoneW.canvas, { repeatX: 3, repeatY: 1, anisotropy: aniso }));

  const pool = makeCanvas(128);
  pool.ctx.fillStyle = '#33d8ec';
  pool.ctx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 16) {
    for (let x = 0; x < 128; x += 16) {
      pool.ctx.strokeStyle = 'rgba(255,255,255,0.26)';
      pool.ctx.strokeRect(x, y, 16, 16);
    }
  }
  const poolMap = track(makeTex(pool.canvas, { repeatX: 2, repeatY: 2, anisotropy: 2 }));

  const bankSignMap = track(createSignTexture('BANK', '#1d324c', '#f4c752', '#e0b044'));
  const policeSignMap = track(createSignTexture('POLICE', '#162c49', '#ffffff', '#3ea6ff'));
  const emergencySignMap = track(createSignTexture('EMERGENCY', '#c92a2a', '#ffffff', '#ffffff', 256, 64));
  const tickerSignMap = track(createSignTexture('▲ +2.4%  NXC  $1,450  ●', '#0b1815', '#34f58c', '#184032', 512, 64));
  const helipadMap = track(createHelipadTexture());
  const solarMap = track(createSolarTexture());
  const medicalCrossMap = track(createMedicalCrossTexture());
  const waterfallMap = track(createWaterfallTexture());

  const skyBurj = createSkyscraperTextures('burj', size, aniso, track);
  const skyAzure = createSkyscraperTextures('azure', size, aniso, track);
  const skyEmerald = createSkyscraperTextures('emerald', size, aniso, track);
  const skyChampagne = createSkyscraperTextures('champagne', size, aniso, track);
  const aptPalettes = [0, 1, 2].map((i) => createApartmentFacadeTextures(i, size, aniso, track));

  return {
    highwayMap,
    boulevardMap,
    plazaMap,
    boardwalkMap,
    carnivalStripesMap,
    cedarMap,
    stoneWallMap,
    poolMap,
    bankSignMap,
    policeSignMap,
    emergencySignMap,
    tickerSignMap,
    helipadMap,
    solarMap,
    medicalCrossMap,
    waterfallMap,
    skyBurj,
    skyscrapers: [skyAzure, skyEmerald, skyChampagne],
    apartments: aptPalettes,
    dispose() {
      owned.forEach((t) => t.dispose());
    },
  };
}
