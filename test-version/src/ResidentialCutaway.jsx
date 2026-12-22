import { useEffect, useRef } from 'react';
import * as THREE from 'three';

export default function ResidentialCutaway({ floors = 5, units = [], isNight = false }) {
  const hostRef = useRef(null);
  const dataRef = useRef({ floors, units, isNight });
  dataRef.current = { floors, units, isNight };

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#071b2b');
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
    camera.position.set(10, 8.5, 15);
    camera.lookAt(0, 3.8, 0);
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    host.appendChild(renderer.domElement);
    const ambient = new THREE.HemisphereLight('#d8efff', '#243447', 2.0);
    scene.add(ambient);
    const key = new THREE.DirectionalLight('#fff0d6', 3.2);
    key.position.set(7, 12, 9); scene.add(key);
    const fill = new THREE.DirectionalLight('#4bcfff', 1.4);
    fill.position.set(-8, 5, -4); scene.add(fill);

    const mat = (color, roughness = .78, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
    const concrete = mat('#8798a5'), slab = mat('#aebac0'), wall = mat('#d7d4ca'), dark = mat('#243644');
    const glass = new THREE.MeshStandardMaterial({ color:'#8bcddd', roughness:.2, metalness:.15, transparent:true, opacity:.48 });
    const wood = mat('#8b6042'), sofa = mat('#557b89'), bed = mat('#d8dce2'), green = mat('#477b56');
    const root = new THREE.Group(); scene.add(root);
    const box = (parent, material, x,y,z,sx,sy,sz) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz), material);
      mesh.position.set(x,y,z); mesh.castShadow = true; mesh.receiveShadow = true; parent.add(mesh); return mesh;
    };
    const sphere = (parent, material, x,y,z,r) => {
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(r,12,10), material);
      mesh.position.set(x,y,z); parent.add(mesh); return mesh;
    };
    const current = dataRef.current;
    const count = Math.max(3, Math.min(16, Number(current.floors) || 5));
    const floorH = 1.45, width = 5.2, depth = 3.7;
    box(root, concrete, 0, .1, 0, width + .5, .2, depth + .5);
    for (let f=1; f<=count; f++) {
      const y = .2 + (f-1)*floorH;
      box(root, slab, 0, y, 0, width, .16, depth);
      box(root, wall, 0, y+floorH*.48, -depth/2+.08, width, floorH*.94, .16);
      box(root, concrete, -width/2+.08, y+floorH*.48, 0, .16, floorH*.94, depth);
      box(root, concrete, width/2-.08, y+floorH*.48, 0, .16, floorH*.94, depth);
      box(root, dark, 0, y+floorH-.06, 0, width, .12, depth);
      const unit = current.units.find(item => Number(item.floor_number) === f);
      const owned = Boolean(unit?.owner_id);
      const roomMat = f%2 ? sofa : bed;
      if (f%2) {
        box(root, sofa, -.75, y+.42, .65, 1.7, .55, .72);
        box(root, sofa, -.75, y+.77, .30, 1.7, .22, .18);
        box(root, wood, 1.25, y+.24, .45, .8, .12, .55);
        box(root, mat('#d7c6a6'), 1.25, y+.48, .55, .42, .38, .08);
      } else {
        box(root, wood, -.7, y+.25, .55, 1.9, .18, 1.25);
        box(root, bed, -.7, y+.4, .55, 1.7, .16, 1.1);
        box(root, mat('#f4f4ef'), -.7, y+.52, .9, .65, .12, .35);
        box(root, wood, 1.35, y+.48, .45, .55, .85, .55);
      }
      box(root, green, 1.85, y+.28, -1.05, .28, .5, .28);
      if (owned) {
        const skin=mat('#d6a17d'), clothes=mat('#315c91'), hair=mat('#25252b');
        sphere(root, skin, -.75, y+.95, .25, .19);
        sphere(root, hair, -.75, y+1.08, .18, .19);
        box(root, clothes, -.75, y+.62, .25, .38, .48, .28);
        box(root, clothes, -.96, y+.42, .3, .12, .36, .12);
        box(root, clothes, -.54, y+.42, .3, .12, .36, .12);
      } else {
        box(root, mat('#b48a5a'), 1.95, y+.25, .7, .42, .45, .38);
      }
      // A cyan front-edge marker keeps the floor-to-unit correspondence legible.
      box(root, mat(owned ? '#38d6b0' : '#2bc9ef', .35, .2), width/2+.05, y+.12, .65, .12, .16, .55);
    }
    const totalH = .2 + count*floorH;
    box(root, concrete, 0, totalH+.12, 0, width+.18, .24, depth+.18);
    // Keep the front fully open, like an architectural dollhouse cutaway.
    const outline = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(width+.3,totalH,depth+.3)), new THREE.LineBasicMaterial({color:'#3bdcff',transparent:true,opacity:.8}));
    outline.position.y=totalH/2; root.add(outline);
    const resize = () => {
      const w=Math.max(1,host.clientWidth),h=Math.max(1,host.clientHeight);
      renderer.setSize(w,h,false); camera.aspect=w/h; camera.position.set(10, Math.max(7,totalH*.48), 15); camera.lookAt(0,totalH*.47,0); camera.updateProjectionMatrix();
    };
    const observer = new ResizeObserver(resize); observer.observe(host); resize();
    let frame=0, raf=0;
    const animate=()=>{raf=requestAnimationFrame(animate);root.rotation.y=Math.sin(frame++*.002)*.025;renderer.render(scene,camera);};
    animate();
    return ()=>{cancelAnimationFrame(raf);observer.disconnect();renderer.dispose();host.removeChild(renderer.domElement);scene.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material.dispose();}});};
  }, [floors, units, isNight]);
  return <div ref={hostRef} className="mf-residential-cutaway-canvas" aria-label="3D apartment building cutaway" />;
}
