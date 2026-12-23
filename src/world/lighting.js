import * as THREE from 'three';

export function isTehranNight(themeMode = 'auto') {
  if (themeMode === 'night') return true;
  if (themeMode === 'day') return false;
  const hour = Number(
    new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Tehran',
      hour: '2-digit',
      hourCycle: 'h23',
    }).format(new Date())
  );
  return hour >= 19 || hour < 6;
}

export function createCityLights(scene, isMobile = false) {
  // Hemisphere GI approximation: bright coastal sky above, warm ground bounce below.
  const hemi = new THREE.HemisphereLight('#d9f0fb', '#4e6246', 1.25);
  scene.add(hemi);

  // Key sunlight / moonlight with crisp soft shadows covering island, harbor, and mountain.
  const sun = new THREE.DirectionalLight('#fff2d6', 2.85);
  sun.position.set(-58, 92, 62);
  sun.castShadow = true;
  const shadowSize = isMobile ? 1024 : 2048;
  sun.shadow.mapSize.set(shadowSize, shadowSize);
  sun.shadow.camera.near = 10;
  sun.shadow.camera.far = 280;
  sun.shadow.camera.left = -98;
  sun.shadow.camera.right = 112;
  sun.shadow.camera.top = 98;
  sun.shadow.camera.bottom = -98;
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.04;
  sun.shadow.radius = isMobile ? 1.8 : 2.6;
  scene.add(sun);

  // Cool atmospheric fill light from opposite side for depth separation.
  const fill = new THREE.DirectionalLight('#9ad1ea', 0.92);
  fill.position.set(66, 42, -52);
  scene.add(fill);

  // Subtle rim light to trace building cornices, mountain ridges, and ship superstructure.
  const rim = new THREE.DirectionalLight('#ffdcb0', 0.42);
  rim.position.set(18, 28, 95);
  scene.add(rim);

  return { hemi, sun, fill, rim };
}

export function applyNightMode(scene, renderer, lights, oceanMaterial, enabled, skyMaterial = null, environments = null) {
  const { hemi, sun, fill, rim } = lights;
  const fogColor = enabled ? '#0f1d36' : '#a9d0dc';

  if (scene.background?.set) scene.background.set(fogColor);
  if (scene.fog) {
    scene.fog.color.set(fogColor);
    scene.fog.near = enabled ? 130 : 148;
    scene.fog.far = enabled ? 290 : 320;
  }
  renderer.toneMappingExposure = enabled ? 0.98 : 1.06;

  if (environments) {
    scene.environment = enabled ? environments.night.texture : environments.day.texture;
    if ('environmentIntensity' in scene) {
      scene.environmentIntensity = enabled ? 0.65 : 0.72;
    }
  }

  if (skyMaterial?.uniforms) {
    skyMaterial.uniforms.uTopColor.value.set(enabled ? '#061024' : '#4384b8');
    skyMaterial.uniforms.uHorizonColor.value.set(enabled ? '#152b4f' : '#b7dae3');
    skyMaterial.uniforms.uBottomColor.value.set(enabled ? '#071428' : '#2c687c');
    skyMaterial.uniforms.uSunColor.value.set(enabled ? '#c8dcff' : '#fff3cf');
    skyMaterial.uniforms.uNight.value = enabled ? 1 : 0;
  }

  hemi.color.set(enabled ? '#2d4870' : '#d9f0fb');
  hemi.groundColor.set(enabled ? '#0d1424' : '#4e6246');
  hemi.intensity = enabled ? 0.68 : 1.25;

  sun.color.set(enabled ? '#8eb4e8' : '#fff2d6');
  sun.intensity = enabled ? 0.68 : 2.85;
  sun.position.set(enabled ? -42 : -58, enabled ? 80 : 92, enabled ? 50 : 62);

  fill.color.set(enabled ? '#2f4e7c' : '#9ad1ea');
  fill.intensity = enabled ? 0.34 : 0.92;

  if (rim) {
    rim.color.set(enabled ? '#3e73a8' : '#ffdcb0');
    rim.intensity = enabled ? 0.25 : 0.42;
  }

  // Update ocean material (supports both custom GLSL ShaderMaterial and MeshStandardMaterial fallback).
  if (oceanMaterial?.uniforms?.uNight) {
    oceanMaterial.uniforms.uNight.value = enabled ? 1.0 : 0.0;
    oceanMaterial.uniforms.uDeepColor.value.set(enabled ? '#091f38' : '#14779c');
    oceanMaterial.uniforms.uShallowColor.value.set(enabled ? '#164d73' : '#35cbd1');
    oceanMaterial.uniforms.uSkyColor.value.set(enabled ? '#173054' : '#c6eaf5');
    oceanMaterial.uniforms.uSunColor.value.set(enabled ? '#9bc2f0' : '#fff5d8');
    oceanMaterial.uniforms.uFogColor.value.set(fogColor);
    if (scene.fog) {
      oceanMaterial.uniforms.uFogNear.value = scene.fog.near;
      oceanMaterial.uniforms.uFogFar.value = scene.fog.far;
    }
    oceanMaterial.uniforms.uSunDir.value.copy(sun.position).normalize();
  } else if (oceanMaterial?.color) {
    oceanMaterial.color.set(enabled ? '#102b46' : '#2b7d94');
    oceanMaterial.emissive?.set(enabled ? '#071626' : '#000000');
    if (oceanMaterial.emissive) oceanMaterial.emissiveIntensity = enabled ? 0.32 : 0;
  }

  const visited = new Set();
  scene.traverse((object) => {
    const materials = object.material
      ? Array.isArray(object.material)
        ? object.material
        : [object.material]
      : [];
    for (const material of materials) {
      if (!material?.name || visited.has(material)) continue;
      visited.add(material);
      switch (material.name) {
        case 'mf-street-lamp':
          material.color.set(enabled ? '#fff3c4' : '#e6d7ae');
          material.emissive.set(enabled ? '#ffd36a' : '#6d6249');
          material.emissiveIntensity = enabled ? 3.4 : 0.16;
          break;
        case 'mf-street-light-pool':
          material.opacity = enabled ? 0.42 : 0;
          break;
        case 'mf-apartment-windows':
          material.emissive.set(enabled ? '#ffbf58' : '#000000');
          material.emissiveIntensity = enabled ? 1.25 : 0;
          break;
        case 'mf-park-lamp':
          material.color.set(enabled ? '#fff0b0' : '#b0a77e');
          material.emissive.set(enabled ? '#ffd36a' : '#000000');
          material.emissiveIntensity = enabled ? 2.4 : 0;
          break;
        case 'mf-ship-windows':
          material.emissive.set(enabled ? '#8cd8f5' : '#07131a');
          material.emissiveIntensity = enabled ? 1.1 : 0.06;
          break;
        case 'mf-ship-lamps':
          material.color.set(enabled ? '#fff0c1' : '#d7d2bd');
          material.emissive.set(enabled ? '#ffd477' : '#000000');
          material.emissiveIntensity = enabled ? 3.2 : 0;
          break;
        case 'mf-car-glass':
          material.emissiveIntensity = enabled ? 0.65 : 0.1;
          break;
        case 'mf-car-headlamp':
          material.color.set(enabled ? '#fff6cc' : '#fff0c4');
          material.opacity = enabled ? 1 : 0.18;
          break;
        case 'mf-car-headlight-cone':
          material.opacity = enabled ? 0.28 : 0;
          break;
        case 'mf-car-paint':
          material.emissiveIntensity = enabled ? 0.65 : 0.08;
          break;
        case 'mf-neon-purple':
          material.emissiveIntensity = enabled ? 3.8 : 0.18;
          break;
        case 'mf-neon-blue':
          material.emissiveIntensity = enabled ? 3.6 : 0.16;
          break;
        case 'mf-ship-beacon-beam':
          material.opacity = enabled ? 0.42 : 0;
          break;
        case 'mf-cloud-puff':
          material.opacity = enabled ? 0.04 : 0.09;
          break;
        case 'mf-mine-lamp':
          material.emissiveIntensity = enabled ? 2.8 : 0.9;
          break;
        case 'mf-shore-foam':
          material.opacity = enabled ? 0.2 : 0.42;
          break;
        default:
          break;
      }
    }
    if (object.isPointLight && object.userData.nightIntensity !== undefined) {
      object.intensity = enabled ? object.userData.nightIntensity : 0;
    }
    if (object.name === 'mf-ship-beacon-light') {
      object.intensity = enabled ? 12 : 0;
    }
  });
}
