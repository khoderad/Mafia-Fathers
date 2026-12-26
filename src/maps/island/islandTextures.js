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

  // Base curtain wall backdrop
  const bg = ctx.createLinearGradient(0, 0, 0, size);
  if (style === 'azure') {
    bg.addColorStop(0, '#a8e3f7');
    bg.addColorStop(0.5, '#4da3c7');
    bg.addColorStop(1, '#265b78');
  } else if (style === 'emerald') {
    bg.addColorStop(0, '#a6eee4');
    bg.addColorStop(0.55, '#3b9598');
    bg.addColorStop(1, '#1e4b52');
  } else {
    bg.addColorStop(0, '#d8e7f4');
    bg.addColorStop(0.5, '#6d91b0');
    bg.addColorStop(1, '#31445c');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  ectx.fillStyle = '#03060c';
  ectx.fillRect(0, 0, size, size);

  rctx.fillStyle = '#222222'; // Low roughness (shiny reflective glass)
  rctx.fillRect(0, 0, size, size);

  bctx.fillStyle = '#909090';
  bctx.fillRect(0, 0, size, size);

  const cols = 8;
  const rows = 14;
  const cw = size / cols;
  const rh = size / rows;

  for (let r = 0; r < rows; r += 1) {
    const isMechanical = r === 6 || r === rows - 1;
    for (let c = 0; c < cols; c += 1) {
      const px = c * cw;
      const py = r * rh;
      const rnd = hash2(c + style.length * 7, r, 13.7);
      const interiorShade = isMechanical ? 0.35 : 0.65 + rnd * 0.35;

      // Glass tint variation per bay (makes skyscrapers look populated and multi-layered)
      ctx.fillStyle = isMechanical
        ? 'rgba(28, 44, 58, 0.72)'
        : style === 'champagne'
          ? `rgba(${Math.round(145 * interiorShade)}, ${Math.round(182 * interiorShade)}, ${Math.round(205 * interiorShade)}, 0.42)`
          : `rgba(${Math.round(95 * interiorShade)}, ${Math.round(168 * interiorShade)}, ${Math.round(210 * interiorShade)}, 0.38)`;
      ctx.fillRect(px + 2, py + 3, cw - 4, rh - 5);

      // Subtle diagonal sky reflection highlight
      if (!isMechanical && rnd > 0.38) {
        ctx.fillStyle = 'rgba(235, 250, 255, 0.2)';
        ctx.beginPath();
        ctx.moveTo(px + 3, py + 3);
        ctx.lineTo(px + cw * 0.72, py + 3);
        ctx.lineTo(px + 3, py + rh * 0.75);
        ctx.closePath();
        ctx.fill();
      }

      // Emissive office bays at night (warm gold & cool cyan mix)
      if (!isMechanical && rnd > 0.42) {
        const warm = rnd > 0.66;
        const glowAlpha = 0.55 + rnd * 0.42;
        ectx.fillStyle = warm
          ? `rgba(255, 214, 138, ${glowAlpha.toFixed(2)})`
          : `rgba(130, 224, 255, ${(glowAlpha * 0.88).toFixed(2)})`;
        ectx.fillRect(px + 3, py + 3, cw - 6, rh - 6);
      }

      // Spandrel floor beams & vertical mullions (matte aluminum)
      ctx.fillStyle = style === 'champagne' ? '#dce3ea' : '#c9d7e2';
      ctx.fillRect(px, py, cw, 2.5);
      ctx.fillRect(px, py, 2, rh);

      rctx.fillStyle = '#999999';
      rctx.fillRect(px, py, cw, 3);
      rctx.fillRect(px, py, 2.5, rh);

      bctx.fillStyle = '#d4d4d4';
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

function createApartmentFacadeTextures(paletteIndex, size, aniso, track) {
  const palettes = [
    { wall: '#e4dfd3', trim: '#f5f1e6', dark: '#54626f' },
    { wall: '#d9c5ae', trim: '#f2e8da', dark: '#4f575f' },
    { wall: '#cfd9df', trim: '#eef3f7', dark: '#3e4e5c' },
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
  const rows = 8;
  const cw = size / cols;
  const rh = size / rows;

  for (let r = 0; r < rows; r += 1) {
    const py = r * rh;
    // Floor cornice ledge
    ctx.fillStyle = pal.trim;
    ctx.fillRect(0, py, size, 3);
    bctx.fillStyle = '#ebebeb';
    bctx.fillRect(0, py, size, 3);

    for (let c = 0; c < cols; c += 1) {
      const px = c * cw;
      const rnd = hash2(c + paletteIndex * 11, r, 47.2);

      // Recessed window bay with balcony rail
      ctx.fillStyle = pal.dark;
      ctx.fillRect(px + 6, py + 6, cw - 12, rh - 10);

      // Glass fill with sky gradient
      const wg = ctx.createLinearGradient(px, py + 6, px, py + rh - 4);
      wg.addColorStop(0, '#9bd4ea');
      wg.addColorStop(1, '#314f66');
      ctx.fillStyle = wg;
      ctx.fillRect(px + 8, py + 8, cw - 16, rh - 15);

      // Balcony concrete sill & railing
      ctx.fillStyle = pal.trim;
      ctx.fillRect(px + 4, py + rh - 6, cw - 8, 4);

      bctx.fillStyle = '#404040';
      bctx.fillRect(px + 6, py + 6, cw - 12, rh - 10);
      bctx.fillStyle = '#efefef';
      bctx.fillRect(px + 4, py + rh - 6, cw - 8, 4);

      if (rnd > 0.36) {
        ectx.fillStyle = rnd > 0.72 ? '#ffe09c' : '#ffbf64';
        ectx.fillRect(px + 8, py + 8, cw - 16, rh - 15);
      }
    }
  }

  return {
    map: track(makeTex(col.canvas, { repeatX: 2, repeatY: 1, anisotropy: aniso })),
    emissiveMap: track(makeTex(em.canvas, { repeatX: 2, repeatY: 1, anisotropy: aniso })),
    bumpMap: track(makeTex(bump.canvas, { repeatX: 2, repeatY: 1, isSRGB: false, anisotropy: aniso })),
  };
}

export function createIslandTexturePack(isMobile = false) {
  const aniso = isMobile ? 2 : 4;
  const size = 256;
  const owned = [];
  const track = (t) => {
    owned.push(t);
    return t;
  };

  // Multi-lane curved highway asphalt with yellow double-line & dashed lane markings
  const hwy = makeCanvas(size);
  hwy.ctx.fillStyle = '#2d343b';
  hwy.ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 4200; i += 1) {
    const x = hash2(i, 1, 7) * size;
    const y = hash2(i, 2, 11) * size;
    const tone = 38 + Math.round(hash2(i, 3, 19) * 24);
    hwy.ctx.fillStyle = `rgb(${tone},${tone + 2},${tone + 5})`;
    hwy.ctx.fillRect(x, y, 2, 2);
  }
  // Outer stone curb shoulders + lane borders
  hwy.ctx.fillStyle = '#cfd2cd';
  hwy.ctx.fillRect(0, 0, 12, size);
  hwy.ctx.fillRect(size - 12, 0, 12, size);
  hwy.ctx.fillStyle = '#f2efe6';
  hwy.ctx.fillRect(16, 0, 4, size);
  hwy.ctx.fillRect(size - 20, 0, 4, size);
  // Center double gold highway divider
  hwy.ctx.fillStyle = '#eab64d';
  hwy.ctx.fillRect(size / 2 - 5, 0, 3, size);
  hwy.ctx.fillRect(size / 2 + 2, 0, 3, size);
  // Dashed lane lines on left & right carriageways
  hwy.ctx.fillStyle = '#e8eaec';
  for (let y = 0; y < size; y += 32) {
    hwy.ctx.fillRect(size * 0.27, y, 3, 18);
    hwy.ctx.fillRect(size * 0.73, y, 3, 18);
  }
  const highwayMap = track(makeTex(hwy.canvas, { repeatX: 1, repeatY: 22, anisotropy: aniso }));

  // Two-lane city boulevard texture
  const blvd = makeCanvas(size);
  blvd.ctx.fillStyle = '#333b42';
  blvd.ctx.fillRect(0, 0, size, size);
  blvd.ctx.fillStyle = '#c8c4b6';
  blvd.ctx.fillRect(0, 0, 14, size);
  blvd.ctx.fillRect(size - 14, 0, 14, size);
  blvd.ctx.fillStyle = '#f0dec0';
  blvd.ctx.fillRect(18, 0, 3, size);
  blvd.ctx.fillRect(size - 21, 0, 3, size);
  blvd.ctx.fillStyle = '#f6ecd2';
  for (let y = 0; y < size; y += 36) {
    blvd.ctx.fillRect(size / 2 - 2, y, 4, 20);
  }
  const boulevardMap = track(makeTex(blvd.canvas, { repeatX: 1, repeatY: 10, anisotropy: aniso }));

  // Radial plaza cobblestone/paver texture
  const pl = makeCanvas(size);
  pl.ctx.fillStyle = '#d7d1c1';
  pl.ctx.fillRect(0, 0, size, size);
  const step = 32;
  for (let y = 0; y < size; y += step) {
    for (let x = 0; x < size; x += step) {
      const shade = 205 + Math.round((hash2(x, y, 33) - 0.5) * 26);
      pl.ctx.fillStyle = `rgb(${shade},${shade - 5},${shade - 15})`;
      pl.ctx.fillRect(x + 2, y + 2, step - 4, step - 4);
    }
  }
  const plazaMap = track(makeTex(pl.canvas, { repeatX: 6, repeatY: 6, anisotropy: aniso }));

  // Boardwalk striped wood deck + carnival awning
  const bw = makeCanvas(size);
  for (let y = 0; y < size; y += 16) {
    const shade = 135 + Math.round((hash2(y, 1, 9) - 0.5) * 28);
    bw.ctx.fillStyle = `rgb(${shade + 28},${shade + 4},${shade - 26})`;
    bw.ctx.fillRect(0, y, size, 14);
    bw.ctx.fillStyle = 'rgba(42,26,12,0.35)';
    bw.ctx.fillRect(0, y + 14, size, 2);
  }
  const boardwalkMap = track(makeTex(bw.canvas, { repeatX: 3, repeatY: 5, anisotropy: aniso }));

  const awn = makeCanvas(size);
  for (let i = 0; i < 8; i += 1) {
    awn.ctx.fillStyle = i % 2 === 0 ? '#ef476f' : '#fdf6ec';
    awn.ctx.fillRect((i * size) / 8, 0, size / 8, size);
  }
  const carnivalStripesMap = track(makeTex(awn.canvas, { repeatX: 2, repeatY: 1, anisotropy: aniso }));

  // Shimmering turquoise pool tiles
  const pool = makeCanvas(128);
  pool.ctx.fillStyle = '#36d6e6';
  pool.ctx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 16) {
    for (let x = 0; x < 128; x += 16) {
      pool.ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      pool.ctx.strokeRect(x, y, 16, 16);
    }
  }
  const poolMap = track(makeTex(pool.canvas, { repeatX: 2, repeatY: 2, anisotropy: 2 }));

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
    poolMap,
    skyscrapers: [skyAzure, skyEmerald, skyChampagne],
    apartments: aptPalettes,
    dispose() {
      owned.forEach((t) => t.dispose());
    },
  };
}
