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

export function createCityLights(scene) {
  const hemi = new THREE.HemisphereLight('#e5f1ee', '#455343', 2.1);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight('#fff0d4', 2.4);
  sun.position.set(-48, 85, 55);
  scene.add(sun);

  const fill = new THREE.DirectionalLight('#a9d2dc', 0.8);
  fill.position.set(55, 35, -45);
  scene.add(fill);

  return { hemi, sun, fill };
}

export function applyNightMode(scene, renderer, lights, oceanMaterial, enabled) {
  const { hemi, sun, fill } = lights;
  const sky = enabled ? '#101b31' : '#8eb6bd';

  scene.background.set(sky);
  scene.fog.color.set(sky);
  scene.fog.near = enabled ? 105 : 115;
  scene.fog.far = enabled ? 225 : 245;
  renderer.toneMappingExposure = enabled ? 0.92 : 1.05;

  hemi.color.set(enabled ? '#263957' : '#e5f1ee');
  hemi.groundColor.set(enabled ? '#101522' : '#455343');
  hemi.intensity = enabled ? 0.72 : 2.1;

  sun.color.set(enabled ? '#53698d' : '#fff0d4');
  sun.intensity = enabled ? 0.42 : 2.4;

  fill.color.set(enabled ? '#30466c' : '#a9d2dc');
  fill.intensity = enabled ? 0.24 : 0.8;

  oceanMaterial.color.set(enabled ? '#102b46' : '#397b8b');
  oceanMaterial.emissive.set(enabled ? '#071626' : '#000000');
  oceanMaterial.emissiveIntensity = enabled ? 0.32 : 0;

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
          material.color.set(enabled ? '#fff0bd' : '#e6d7ae');
          material.emissive.set(enabled ? '#ffd36a' : '#6d6249');
          material.emissiveIntensity = enabled ? 3.2 : 0.16;
          break;
        case 'mf-street-light-pool':
          material.opacity = enabled ? 0.28 : 0;
          break;
        case 'mf-apartment-windows':
          material.emissive.set(enabled ? '#ffbf58' : '#000000');
          material.emissiveIntensity = enabled ? 0.95 : 0;
          break;
        case 'mf-park-lamp':
          material.color.set(enabled ? '#fff0b0' : '#b0a77e');
          material.emissive.set(enabled ? '#ffd36a' : '#000000');
          material.emissiveIntensity = enabled ? 1.8 : 0;
          break;
        case 'mf-ship-windows':
          material.emissive.set(enabled ? '#6da4b8' : '#07131a');
          material.emissiveIntensity = enabled ? 0.65 : 0.04;
          break;
        case 'mf-ship-lamps':
          material.color.set(enabled ? '#fff0c1' : '#d7d2bd');
          material.emissive.set(enabled ? '#ffd477' : '#000000');
          material.emissiveIntensity = enabled ? 2.8 : 0;
          break;
        case 'mf-car-glass':
          material.emissiveIntensity = enabled ? 0.55 : 0.08;
          break;
        case 'mf-car-headlamp':
          material.color.set(enabled ? '#fff2bd' : '#fff0c4');
          material.opacity = enabled ? 1 : 0.12;
          break;
        case 'mf-car-paint':
          material.emissiveIntensity = enabled ? 1.05 : 0.12;
          break;
        case 'mf-neon-purple':
          material.emissiveIntensity = enabled ? 3.4 : 0.12;
          break;
        case 'mf-neon-blue':
          material.emissiveIntensity = enabled ? 3.1 : 0.08;
          break;
        case 'mf-ship-beacon-beam':
          material.opacity = enabled ? 0.34 : 0;
          break;
        default:
          break;
      }
    }
    if (object.isPointLight && object.userData.nightIntensity !== undefined) {
      object.intensity = enabled ? object.userData.nightIntensity : 0;
    }
    if (object.name === 'mf-ship-beacon-light') {
      object.intensity = enabled ? 8 : 0;
    }
  });
}
