import { useEffect, useRef } from 'react';
import * as THREE from 'three';

export default function ResidentialCutaway({ floors = 5, units = [] }) {
  const hostRef = useRef(null);
  const dataRef = useRef({ floors, units });
  dataRef.current = { floors, units };

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#071b2b');
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    host.appendChild(renderer.domElement);

    const handleContextLost = (e) => e.preventDefault();
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost, false);

    scene.add(new THREE.HemisphereLight('#d8efff', '#243447', 2.0));
    const key = new THREE.DirectionalLight('#fff0d6', 3.2);
    key.position.set(7, 12, 9);
    scene.add(key);
    const fill = new THREE.DirectionalLight('#4bcfff', 1.4);
    fill.position.set(-8, 5, -4);
    scene.add(fill);

    const unitBox = new THREE.BoxGeometry(1, 1, 1);
    const unitSphere = new THREE.SphereGeometry(1, 12, 10);

    const mat = (color, roughness = 0.78, metalness = 0) =>
      new THREE.MeshStandardMaterial({ color, roughness, metalness });
    const concrete = mat('#8798a5');
    const slab = mat('#aebac0');
    const wall = mat('#d7d4ca');
    const dark = mat('#243644');
    const wood = mat('#8b6042');
    const sofa = mat('#557b89');
    const bed = mat('#d8dce2');
    const green = mat('#477b56');
    const pillow = mat('#f4f4ef');
    const frameMat = mat('#d7c6a6');
    const skin = mat('#d6a17d');
    const clothes = mat('#315c91');
    const hair = mat('#25252b');
    const crateMat = mat('#b48a5a');
    const ownedMarker = mat('#38d6b0', 0.35, 0.2);
    const vacantMarker = mat('#2bc9ef', 0.35, 0.2);

    const root = new THREE.Group();
    scene.add(root);

    const box = (material, x, y, z, sx, sy, sz) => {
      const mesh = new THREE.Mesh(unitBox, material);
      mesh.position.set(x, y, z);
      mesh.scale.set(sx, sy, sz);
      root.add(mesh);
      return mesh;
    };
    const sphere = (material, x, y, z, r) => {
      const mesh = new THREE.Mesh(unitSphere, material);
      mesh.position.set(x, y, z);
      mesh.scale.setScalar(r);
      root.add(mesh);
      return mesh;
    };

    const current = dataRef.current;
    const count = Math.max(3, Math.min(16, Number(current.floors) || 5));
    const floorH = 1.45;
    const width = 5.2;
    const depth = 3.7;
    box(concrete, 0, 0.1, 0, width + 0.5, 0.2, depth + 0.5);

    for (let f = 1; f <= count; f += 1) {
      const y = 0.2 + (f - 1) * floorH;
      box(slab, 0, y, 0, width, 0.16, depth);
      box(wall, 0, y + floorH * 0.48, -depth / 2 + 0.08, width, floorH * 0.94, 0.16);
      box(concrete, -width / 2 + 0.08, y + floorH * 0.48, 0, 0.16, floorH * 0.94, depth);
      box(concrete, width / 2 - 0.08, y + floorH * 0.48, 0, 0.16, floorH * 0.94, depth);
      box(dark, 0, y + floorH - 0.06, 0, width, 0.12, depth);

      const unit = current.units.find((item) => Number(item.floor_number) === f);
      const owned = Boolean(unit?.owner_id);

      if (f % 2) {
        box(sofa, -0.75, y + 0.42, 0.65, 1.7, 0.55, 0.72);
        box(sofa, -0.75, y + 0.77, 0.3, 1.7, 0.22, 0.18);
        box(wood, 1.25, y + 0.24, 0.45, 0.8, 0.12, 0.55);
        box(frameMat, 1.25, y + 0.48, 0.55, 0.42, 0.38, 0.08);
      } else {
        box(wood, -0.7, y + 0.25, 0.55, 1.9, 0.18, 1.25);
        box(bed, -0.7, y + 0.4, 0.55, 1.7, 0.16, 1.1);
        box(pillow, -0.7, y + 0.52, 0.9, 0.65, 0.12, 0.35);
        box(wood, 1.35, y + 0.48, 0.45, 0.55, 0.85, 0.55);
      }
      box(green, 1.85, y + 0.28, -1.05, 0.28, 0.5, 0.28);

      if (owned) {
        sphere(skin, -0.75, y + 0.95, 0.25, 0.19);
        sphere(hair, -0.75, y + 1.08, 0.18, 0.19);
        box(clothes, -0.75, y + 0.62, 0.25, 0.38, 0.48, 0.28);
        box(clothes, -0.96, y + 0.42, 0.3, 0.12, 0.36, 0.12);
        box(clothes, -0.54, y + 0.42, 0.3, 0.12, 0.36, 0.12);
      } else {
        box(crateMat, 1.95, y + 0.25, 0.7, 0.42, 0.45, 0.38);
      }
      box(owned ? ownedMarker : vacantMarker, width / 2 + 0.05, y + 0.12, 0.65, 0.12, 0.16, 0.55);
    }

    const totalH = 0.2 + count * floorH;
    box(concrete, 0, totalH + 0.12, 0, width + 0.18, 0.24, depth + 0.18);
    const outline = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(width + 0.3, totalH, depth + 0.3)),
      new THREE.LineBasicMaterial({ color: '#3bdcff', transparent: true, opacity: 0.8 })
    );
    outline.position.y = totalH / 2;
    root.add(outline);

    const resize = () => {
      const w = Math.max(1, host.clientWidth);
      const h = Math.max(1, host.clientHeight);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.position.set(10, Math.max(7, totalH * 0.48), 15);
      camera.lookAt(0, totalH * 0.47, 0);
      camera.updateProjectionMatrix();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(host);
    resize();

    let frame = 0;
    let raf = 0;
    const animate = () => {
      raf = requestAnimationFrame(animate);
      if (document.hidden) return;
      root.rotation.y = Math.sin(frame++ * 0.002) * 0.025;
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      const geometries = new Set();
      const materials = new Set();
      scene.traverse((o) => {
        if (o.geometry) geometries.add(o.geometry);
        if (o.material) {
          const list = Array.isArray(o.material) ? o.material : [o.material];
          list.forEach((m) => materials.add(m));
        }
      });
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [floors, units]);

  return (
    <div
      ref={hostRef}
      className="mf-residential-cutaway-canvas"
      aria-label="3D apartment building cutaway"
    />
  );
}
