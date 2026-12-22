import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import GameAudio from './GameAudio.jsx';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';

const palette = ['#d7b889', '#c98e69', '#a8b8b2', '#d5c8a7', '#8faeb5', '#b6a0c6', '#c5a16b'];

function roundedIsland(width, depth, radius) {
  const shape = new THREE.Shape();
  shape.moveTo(-width / 2 + radius, -depth / 2);
  shape.lineTo(width / 2 - radius, -depth / 2);
  shape.quadraticCurveTo(width / 2, -depth / 2, width / 2, -depth / 2 + radius);
  shape.lineTo(width / 2, depth / 2 - radius);
  shape.quadraticCurveTo(width / 2, depth / 2, width / 2 - radius, depth / 2);
  shape.lineTo(-width / 2 + radius, depth / 2);
  shape.quadraticCurveTo(-width / 2, depth / 2, -width / 2, depth / 2 - radius);
  shape.lineTo(-width / 2, -depth / 2 + radius);
  shape.quadraticCurveTo(-width / 2, -depth / 2, -width / 2 + radius, -depth / 2);
  return shape;
}

function addFlatPlane(scene, width, depth, y, material) {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = y;
  mesh.receiveShadow = true;
  scene.add(mesh);
  return mesh;
}


function addLandmarkArchitecture(scene, specs, isNight = false) {
  const mats = {
    stone: new THREE.MeshStandardMaterial({color:'#d9c5a5',roughness:0.86}),
    trim: new THREE.MeshStandardMaterial({color:'#f0dfc2',roughness:0.72}),
    brick: new THREE.MeshStandardMaterial({color:'#b86e4e',roughness:0.9}),
    blue: new THREE.MeshStandardMaterial({color:'#315b91',roughness:0.5,metalness:0.12}),
    glass: new THREE.MeshStandardMaterial({color:'#75bac7',roughness:0.28,metalness:0.12}),
    dark: new THREE.MeshStandardMaterial({color:'#39434a',roughness:0.8}),
    gold: new THREE.MeshStandardMaterial({color:'#d7a63d',roughness:0.38,metalness:0.55}),
    green: new THREE.MeshStandardMaterial({color:'#477d49',roughness:1}),
    neon: new THREE.MeshStandardMaterial({color:'#a64cff',emissive:'#8b32ff',emissiveIntensity:isNight?3.4:0.12,roughness:0.25}),
    neonBlue: new THREE.MeshStandardMaterial({color:'#39d7ff',emissive:'#16a9ff',emissiveIntensity:isNight?3.1:0.08,roughness:0.24}),
    red: new THREE.MeshStandardMaterial({color:'#b94d48',roughness:0.75}),
    concrete: new THREE.MeshStandardMaterial({color:'#aaa99d',roughness:0.95})
  };
  mats.neon.name='mf-neon-purple';mats.neonBlue.name='mf-neon-blue';
  const add=(geo,mat,x,y,z,sx=1,sy=1,sz=1,ry=0)=>{
    const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.rotation.y=ry;m.castShadow=true;m.receiveShadow=true;scene.add(m);return m;
  };
  const box=(mat,x,y,z,sx,sy,sz,ry=0)=>add(new THREE.BoxGeometry(1,1,1),mat,x,y,z,sx,sy,sz,ry);
  const cylinder=(mat,x,y,z,rt,rb,h,segments=12)=>add(new THREE.CylinderGeometry(rt,rb,h,segments),mat,x,y,z);
  const sphere=(mat,x,y,z,r)=>add(new THREE.IcosahedronGeometry(r,1),mat,x,y,z,1,1.15,1);
  specs.forEach(({lot,width,depth,height,type,seed})=>{
    const x=lot.x,z=lot.z,base=0.82,front=z+depth/2;
    const w=width,d=depth,h=height;
    if(type==='club'||type==='casino'){
      const nightlifeColor=type==='club'?'#a64cff':'#39cfff';
      const nightlifeLight=new THREE.PointLight(nightlifeColor,0,26,2);
      nightlifeLight.name='mf-nightlife-point-light';nightlifeLight.userData.nightIntensity=type==='club'?18:15;
      nightlifeLight.position.set(x,base+h*0.68,front+1.2);scene.add(nightlifeLight);
      const entranceLight=new THREE.PointLight(type==='club'?'#9c62ff':'#318dff',0,14,2);
      entranceLight.name='mf-nightlife-entrance-light';entranceLight.userData.nightIntensity=10;
      entranceLight.position.set(x,base+1.8,front+2.2);scene.add(entranceLight);
    }
    if(type==='townhall'){
      // Detailed neoclassical Town Hall, modeled from the supplied multi-view reference.
      // Main sandstone body and raised plinth.
      box(mats.concrete,x,base+0.12,z,6.65,0.24,7.25);
      box(mats.stone,x,base+1.62,z-0.05,5.75,2.95,4.55);
      box(mats.trim,x,base+3.12,z-0.05,5.95,0.22,4.72);
      box(mats.trim,x,base+0.28,z+0.12,6.05,0.22,4.9);

      // Front and side sandstone pilasters.
      for(let side of [-1,1]){
        for(let j=0;j<3;j++){
          const px=x+side*2.58;
          const pz=z-1.42+j*1.35;
          box(mats.trim,px,base+1.7,pz,0.22,2.55,0.24);
          box(mats.stone,px,base+2.98,pz,0.34,0.13,0.34);
          box(mats.stone,px,base+0.42,pz,0.34,0.13,0.34);
        }
      }

      // Tall arched blue windows with sandstone surrounds, symmetrical on the facade.
      for(let side of [-1,1]){
        for(let j=0;j<2;j++){
          const wx=x+side*(1.15+j*0.92);
          const wz=z+2.245;
          box(mats.trim,wx,base+1.95,wz,0.64,1.42,0.12);
          box(mats.glass,wx,base+1.98,wz+0.075,0.43,1.16,0.045);
          box(mats.gold,wx,base+1.98,wz+0.11,0.045,1.17,0.035);
          box(mats.gold,wx,base+1.98,wz+0.12,0.43,0.045,0.035);
          box(mats.trim,wx,base+2.68,wz+0.08,0.7,0.12,0.12);
        }
      }
      // Central entrance and its framed glazed doors.
      box(mats.trim,x,base+1.38,z+2.34,1.38,2.08,0.18);
      box(mats.dark,x,base+1.36,z+2.455,0.92,1.72,0.07);
      box(mats.glass,x-0.22,base+1.38,z+2.50,0.36,1.52,0.035);
      box(mats.glass,x+0.22,base+1.38,z+2.50,0.36,1.52,0.035);
      cylinder(mats.gold,x,base+0.52,z+2.56,0.055,0.055,0.12,10);

      // Grand front staircase.
      for(let k=0;k<5;k++){
        box(mats.trim,x,base+0.12+k*0.16,z+2.82+k*0.22,3.55-k*0.18,0.16,0.48);
      }
      // Four classical columns supporting the portico.
      for(let i=-1.5;i<=1.5;i+=1){
        const cx=x+i*0.92;
        box(mats.trim,cx,base+1.63,z+2.05,0.22,2.55,0.22);
        cylinder(mats.trim,cx,base+1.68,z+2.05,0.16,0.16,2.35,16);
        cylinder(mats.trim,cx,base+0.49,z+2.05,0.24,0.24,0.2,16);
        box(mats.trim,cx,base+2.92,z+2.05,0.48,0.18,0.42);
        box(mats.gold,cx,base+2.80,z+2.05,0.28,0.055,0.3);
      }
      box(mats.trim,x,base+3.12,z+2.04,4.15,0.32,0.55);

      // Triangular pediment with inset face and gold justice scales.
      const pedShape=new THREE.Shape();
      pedShape.moveTo(-2.0,0);pedShape.lineTo(2.0,0);pedShape.lineTo(0,1.22);pedShape.closePath();
      const pedGeo=new THREE.ExtrudeGeometry(pedShape,{depth:0.16,bevelEnabled:false});
      add(pedGeo,mats.stone,x,base+3.28,z+2.22,1,1,1,0);
      box(mats.trim,x,base+3.31,z+2.41,3.55,0.10,0.06);
      // Scales emblem: upright, crossbar, chains and two pans.
      box(mats.gold,x,base+3.88,z+2.43,0.075,0.82,0.075);
      box(mats.gold,x,base+4.18,z+2.43,0.95,0.07,0.07);
      sphere(mats.gold,x,base+4.24,z+2.43,0.10);
      for(let side of [-1,1]){
        box(mats.gold,x+side*0.34,base+3.98,z+2.46,0.035,0.35,0.035);
        cylinder(mats.gold,x+side*0.34,base+3.80,z+2.48,0.23,0.23,0.045,16);
      }

      // Blue tiled hip roofs over both wings, with pale raised ridges.
      for(let side of [-1,1]){
        const roof=box(mats.blue,x+side*1.88,base+3.43,z-0.12,2.05,0.16,4.72,side*0.16);
        roof.rotation.z=side*0.16;
        box(mats.trim,x+side*1.88,base+3.60,z-0.12,2.12,0.10,0.12);
      }
      box(mats.blue,x,base+3.48,z-1.82,2.05,0.16,1.15);
      box(mats.trim,x,base+3.60,z-1.82,2.16,0.10,0.12);

      // Raised central drum and segmented blue half-dome with gold ribs.
      cylinder(mats.trim,x,base+4.08,z-0.28,1.28,1.28,0.92,32);
      cylinder(mats.gold,x,base+4.55,z-0.28,1.32,1.32,0.10,32);
      add(new THREE.SphereGeometry(1.22,32,20,0,Math.PI*2,0,Math.PI/2),mats.blue,x,base+4.60,z-0.28,1,1.18,1);
      const domeBase=base+4.60,domeR=1.22;
      for(let a=0;a<8;a++){
        const angle=a*Math.PI/4;
        const pts=[];
        for(let j=0;j<=16;j++){
          const phi=(j/16)*Math.PI/2;
          pts.push(new THREE.Vector3(
            x+domeR*Math.sin(phi)*Math.cos(angle),
            domeBase+domeR*1.18*Math.cos(phi),
            z-0.28+domeR*Math.sin(phi)*Math.sin(angle)
          ));
        }
        const curve=new THREE.CatmullRomCurve3(pts);
        add(new THREE.TubeGeometry(curve,24,0.025,6,false),mats.gold,0,0,0);
      }
      cylinder(mats.gold,x,base+5.88,z-0.28,0.055,0.055,0.34,10);
      sphere(mats.gold,x,base+6.08,z-0.28,0.10);
      // Small blue-and-gold justice flag above the dome.
      box(mats.gold,x,base+6.35,z-0.28,0.055,0.52,0.055);
      box(mats.blue,x+0.30,base+6.49,z-0.28,0.58,0.30,0.045);
      box(mats.gold,x+0.30,base+6.49,z-0.245,0.22,0.035,0.025);
    } else if(type==='factory'){
      // Brick industrial workshop with blue arched roof, striped loading bay, chimneys and pipework.
      box(mats.brick,x,base+h*0.48,z,w*1.02,h*0.9,d*0.98);
      box(mats.blue,x,base+h+0.12,z,w*1.12,0.42,d*1.05);
      for(let i=-1;i<=1;i++)cylinder(mats.red,x+i*1.25,base+h+1.35,z-d*0.2,0.32,0.38,2.2,12);
      for(let i=-1;i<=1;i++)box(mats.trim,x+i*1.25,base+h+1.35,z-d*0.2,0.66,0.18,0.7);
      box(mats.dark,x,base+1.25,front+0.06,w*0.43,2.25,0.16);
      box(mats.gold,x,base+2.5,front+0.15,w*0.48,0.22,0.2);
      for(let i=0;i<7;i++)box(i%2?mats.dark:mats.gold,x-w*0.22+i*w*0.073,base+2.5,front+0.27,0.11,0.2,0.08);
      cylinder(mats.concrete,x-w*0.35,base+1.4,front+0.45,0.28,0.32,2.8,10);
      box(mats.dark,x+w*0.36,base+1.0,front+0.4,0.9,0.8,0.6);
    } else if(type==='club'){
      // Curved glass nightlife frontage, magenta neon rings and entry canopy.
      cylinder(mats.dark,x,base+h*0.48,z,Math.min(w,d)*0.49,Math.min(w,d)*0.49,h*0.88,24);
      cylinder(mats.glass,x,base+h*0.5,z,Math.min(w,d)*0.46,Math.min(w,d)*0.46,h*0.72,24);
      cylinder(mats.neon,x,base+h*0.78,z,Math.min(w,d)*0.51,Math.min(w,d)*0.51,0.16,24);
      cylinder(mats.neon,x,base+0.8,z,Math.min(w,d)*0.51,Math.min(w,d)*0.51,0.12,24);
      box(mats.dark,x,base+h+0.35,z,w*0.72,0.55,d*0.55);
      box(mats.neon,x,base+h+0.72,front+0.15,w*0.66,0.16,0.18);
      box(mats.neonBlue,x,base+h+0.94,front+0.17,w*0.58,0.075,0.12);
      box(mats.gold,x,base+0.5,front+0.55,w*0.3,0.18,0.2);
    } else if(type==='casino'||type==='tower'){
      // Tall casino hotel with paired towers, gold crown bands and illuminated podium.
      const towerCount=type==='casino'?2:1;
      for(let t=0;t<towerCount;t++){
        const tx=x+(t-(towerCount-1)/2)*w*0.42;
        cylinder(mats.blue,tx,base+h*0.58,z,1.08,1.22,h*1.08,16);
        for(let band=0;band<5;band++)cylinder(mats.gold,tx,base+0.6+band*h*0.22,z,1.13,1.13,0.13,16);
        cylinder(mats.gold,tx,base+h+0.9,z,1.18,1.18,0.22,16);
        for(let a=0;a<8;a++){
          const ang=a*Math.PI/4;
          box(mats.glass,tx+Math.cos(ang)*1.02,base+h*0.55,z+Math.sin(ang)*1.02,0.18,h*0.62,0.12,ang);
        }
      }
      box(mats.dark,x,base+1.15,front+0.15,w*1.05,1.9,d*0.5);
      box(mats.gold,x,base+2.1,front+0.43,w*0.7,0.42,0.18);
      box(mats.neon,x,base+1.75,front+0.56,w*0.62,0.12,0.12);
      box(mats.neonBlue,x,base+2.0,front+0.58,w*0.7,0.075,0.12);
    } else if(type==='bank'){
      // Bank frontage with monumental columns, broad cornice and coin medallion.
      box(mats.stone,x,base+0.2,z,w*1.08,0.4,d*1.05);
      box(mats.gold,x,base+h*0.82,front+0.16,w*1.05,0.38,0.35);
      for(let i=-1;i<=1;i++)cylinder(mats.trim,x+i*w*0.28,base+h*0.38,front+0.32,0.2,0.24,h*0.65,12);
      cylinder(mats.gold,x,base+h*0.92,front+0.43,0.62,0.62,0.16,20);
      box(mats.gold,x,base+h*0.92,front+0.55,0.9,0.08,0.08);
    } else if(type==='hospital'){
      box(mats.trim,x,base+h+0.2,z,w*0.34,0.35,d*0.34);
      box(mats.red,x,base+h+0.45,z,0.18,0.75,0.18);
      box(mats.red,x,base+h+0.45,z,0.75,0.18,0.18);
      cylinder(mats.green,x,base+h+0.12,z,1.35,1.35,0.14,20);
      box(mats.trim,x,base+h+0.28,z,0.2,0.06,1.2);
    } else if(type==='shop'||type==='realtor'||type==='gunshop'||type==='taxi'){
      // Commercial storefront: deep glazing, sign fascia, striped awning and pavement planters.
      box(mats.glass,x,base+1.2,front+0.08,w*0.76,1.35,0.12);
      box(mats.gold,x,base+2.25,front+0.16,w*0.94,0.36,0.24);
      for(let a=0;a<6;a++)box(a%2?mats.red:mats.trim,x-w*0.44+a*w*0.176,base+1.95,front+0.38,w*0.15,0.22,0.48);
      for(let side of [-1,1]){
        box(mats.green,x+side*w*0.42,base+0.42,front+0.8,0.55,0.35,0.55);
        sphere(mats.green,x+side*w*0.42,base+0.85,front+0.8,0.42);
      }
    } else if(type==='police'){
      box(mats.blue,x,base+h+0.25,z,w*0.45,0.3,d*0.45);
      box(mats.gold,x,base+h+0.48,z,0.18,0.5,0.18);
    } else if(type==='home'||type==='largeHome'){
      // Distinct residential roof silhouette, terracotta tiled pitched roof and balcony accents.
      const roofW=w*1.1,roofD=d*1.08;
      const roof=add(new THREE.ConeGeometry(Math.max(roofW,roofD)*0.78,1.25,4),seed%3===0?mats.red:mats.brick,x,base+h+0.62,z,1,1,roofD/roofW,Math.PI/4);
      for(let side of [-1,1]){
        box(mats.trim,x+side*w*0.44,base+1.05,front+0.3,0.16,0.12,0.9);
      }
    }
  });
}

function addInstancedCity(scene, isNight = false) {
  // Match the canonical Mafia Fathers city plan in App.jsx:
  // 6 x 6 blocks, 144 quarter-block plots, and the same street centerlines.
  // Source map coordinates are scaled into Three.js world units.
  const scale = 0.04;
  // Preserve the original city/map orientation; only the compass indicates the coast as north.
  const toWorld = (x, y) => ({
    x: (1350 - y) * scale,
    z: (x - 1300) * scale
  });
  // Exact 12 × 12 plot order transcribed from the supplied Nexora City reference.
  // Every 2 × 2 group is one block; town hall occupies the four central plots in block 3 / row 1.
  const columns = [[330,630],[662,962],[994,1294],[1326,1626],[1658,1958],[1990,2290]];
  const rows = [[350,740],[780,1170],[1210,1600],[1640,2030],[2070,2460],[2500,2890]];
  const plan = [["home","home","home","home","townhall","occupied","home","home","taxi","bank","club","casino"],["home","home","home","home","occupied","occupied","home","home","home","home","shop","park"],["shop","home","home","home","factory","factory","gunshop","park","home","home","hospital","home"],["home","park","club","home","home","casino","home","police","home","home","gunshop","shop"],["gunshop","home","home","home","shop","park","home","bank","casino","home","home","realtor"],["home","realtor","shop","home","home","taxi","home","police","home","shop","shop","home"],["bank","home","casino","home","home","shop","club","home","gunshop","home","park","home"],["home","home","home","home","home","home","home","home","home","home","home","home"],["home","home","home","home","home","home","home","home","home","home","home","home"],["home","home","home","home","home","home","home","home","home","home","home","home"],["home","home","home","home","home","home","home","home","home","home","home","home"],["home","home","home","home","home","home","home","home","home","home","home","home"]];
  const blockWidth = 300 * scale;
  const blockDepth = 390 * scale;
  const roadWidth = 32 * scale;
  const worldWidth = 1960 * scale + roadWidth * 5;
  const worldDepth = 2000 * scale + roadWidth * 5;
  const roadMaterial = new THREE.MeshStandardMaterial({ color: '#343a38', roughness: 0.96 });
  const addRoad = (x1,y1,x2,y2,width,material=roadMaterial,height=0.43,thickness=0.12) => {
    const a=toWorld(x1,y1), b=toWorld(x2,y2);
    const length=Math.hypot(b.x-a.x,b.z-a.z);
    const mesh=new THREE.Mesh(new THREE.BoxGeometry(width,thickness,length),material);
    mesh.position.set((a.x+b.x)/2,height,(a.z+b.z)/2);
    mesh.rotation.y=-Math.atan2(b.x-a.x,b.z-a.z);
    mesh.receiveShadow=true;
    streetLayer1.add(mesh);
    return mesh;
  };
  const sidewalkMaterial=new THREE.MeshStandardMaterial({color:'#b8b6a7',roughness:1});
  const lanePaint=new THREE.MeshStandardMaterial({color:'#e8d9a8',roughness:0.9});
  const curbMaterial=new THREE.MeshStandardMaterial({color:'#ded8c5',roughness:1});
  // Layer 1 is the original lower street assembly; it is retained only as a source for cloning.
  const streetLayer1 = new THREE.Group();
  streetLayer1.name = 'street-layer-1-source';
  // Full street treatment: raised sidewalks, curb edges, asphalt and dashed center lines.
  const horizontalRoads=[760,1190,1620,2035,2480];
  const verticalRoads=[646,978,1310,1642,1974];
  // Main streets stop at an inner perimeter boulevard instead of running into the sea.
  const roadEdgeX1=430,roadEdgeX2=2190,roadEdgeY1=500,roadEdgeY2=2700;
  const drawStreet=(x1,y1,x2,y2)=>{
    addRoad(x1,y1,x2,y2,roadWidth+0.42,sidewalkMaterial,0.78,0.16);
    addRoad(x1,y1,x2,y2,roadWidth,roadMaterial,0.91,0.18);
    const dx=x2-x1,dy=y2-y1,len=Math.hypot(dx,dy),nx=-dy/len*roadWidth*0.43,ny=dx/len*roadWidth*0.43;
    addRoad(x1+nx,y1+ny,x2+nx,y2+ny,0.045*scale/0.04,curbMaterial,0.99,0.045);
    addRoad(x1-nx,y1-ny,x2-nx,y2-ny,0.045*scale/0.04,curbMaterial,0.88,0.045);
    const steps=Math.max(1,Math.floor(len/150));
    for(let i=0;i<steps;i++){
      const t=i/steps, t2=Math.min(1,t+62/len);
      addRoad(x1+dx*t,y1+dy*t,x1+dx*t2,y1+dy*t2,0.055*scale/0.04,lanePaint,1.005,0.025);
    }
  };
  horizontalRoads.forEach(y=>drawStreet(roadEdgeX1,y,roadEdgeX2,y));
  verticalRoads.forEach(x=>drawStreet(x,roadEdgeY1,x,roadEdgeY2));
  // Continuous closed perimeter loop: every cross-street joins this boulevard.
  drawStreet(roadEdgeX1,roadEdgeY1,roadEdgeX2,roadEdgeY1);
  drawStreet(roadEdgeX2,roadEdgeY1,roadEdgeX2,roadEdgeY2);
  drawStreet(roadEdgeX2,roadEdgeY2,roadEdgeX1,roadEdgeY2);
  drawStreet(roadEdgeX1,roadEdgeY2,roadEdgeX1,roadEdgeY1);

  // Clone the complete road assembly into layer 2, discard layer 1, and lift
  // layer 2 above the island/plot surfaces so the asphalt is visibly seated on top.
  const streetLayer2 = streetLayer1.clone(true);
  streetLayer2.name = 'street-layer-2-visible';
  streetLayer2.position.y = 0;
  streetLayer1.clear();
  streetLayer1.removeFromParent();
  scene.add(streetLayer2);

  // Street lighting follows every main road and the complete perimeter boulevard.
  // Instanced geometry keeps the night scene efficient on mobile devices.
  const lampLocations=[];
  const addLampRun=(x1,y1,x2,y2)=>{
    const a=toWorld(x1,y1),b=toWorld(x2,y2);
    const dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz)||1;
    const nx=-dz/len,nz=dx/len;
    const steps=Math.max(2,Math.floor(len/10.5));
    for(let i=1;i<steps;i++){
      const t=i/steps;
      const centerX=a.x+dx*t,centerZ=a.z+dz*t;
      for(const side of [-1,1]) lampLocations.push({x:centerX+nx*side*1.12,z:centerZ+nz*side*1.12,angle:Math.atan2(-nx*side,nz*side)});
    }
  };
  horizontalRoads.forEach(y=>addLampRun(roadEdgeX1,y,roadEdgeX2,y));
  verticalRoads.forEach(x=>addLampRun(x,roadEdgeY1,x,roadEdgeY2));
  addLampRun(roadEdgeX1,roadEdgeY1,roadEdgeX2,roadEdgeY1);
  addLampRun(roadEdgeX2,roadEdgeY1,roadEdgeX2,roadEdgeY2);
  addLampRun(roadEdgeX2,roadEdgeY2,roadEdgeX1,roadEdgeY2);
  addLampRun(roadEdgeX1,roadEdgeY2,roadEdgeX1,roadEdgeY1);
  const lampPoleMaterial=new THREE.MeshStandardMaterial({color:'#66736f',roughness:0.72,metalness:0.35});
  const lampArmMaterial=new THREE.MeshStandardMaterial({color:'#89918a',roughness:0.65,metalness:0.38});
  const lampGlowMaterial=new THREE.MeshStandardMaterial({
    color:isNight?'#fff0bd':'#e6d7ae',
    emissive:isNight?'#ffd36a':'#6d6249',
    emissiveIntensity:isNight?3.2:0.16,
    roughness:0.28
  });
  lampGlowMaterial.name='mf-street-lamp';
  const lampPoleMesh=new THREE.InstancedMesh(new THREE.CylinderGeometry(0.055,0.09,3.8,7),lampPoleMaterial,lampLocations.length);
  const lampArmMesh=new THREE.InstancedMesh(new THREE.BoxGeometry(0.9,0.075,0.09),lampArmMaterial,lampLocations.length);
  const lampHeadMesh=new THREE.InstancedMesh(new THREE.BoxGeometry(0.62,0.16,0.38),lampGlowMaterial,lampLocations.length);
  const lampDummy=new THREE.Object3D();
  lampLocations.forEach((lamp,i)=>{
    lampDummy.position.set(lamp.x,2.82,lamp.z);lampDummy.rotation.set(0,0,0);lampDummy.scale.set(1,1,1);lampDummy.updateMatrix();lampPoleMesh.setMatrixAt(i,lampDummy.matrix);
    lampDummy.position.set(lamp.x,4.68,lamp.z);lampDummy.rotation.set(0,lamp.angle,0);lampDummy.scale.set(1,1,1);lampDummy.updateMatrix();lampArmMesh.setMatrixAt(i,lampDummy.matrix);
    lampDummy.position.set(lamp.x,4.61,lamp.z);lampDummy.rotation.set(0,lamp.angle,0);lampDummy.scale.set(1,1,1);lampDummy.updateMatrix();lampHeadMesh.setMatrixAt(i,lampDummy.matrix);
  });
  lampPoleMesh.instanceMatrix.needsUpdate=true;lampArmMesh.instanceMatrix.needsUpdate=true;lampHeadMesh.instanceMatrix.needsUpdate=true;
  const lampPoolMaterial=new THREE.MeshBasicMaterial({color:'#ffd98a',transparent:true,opacity:isNight?0.28:0,depthWrite:false,side:THREE.DoubleSide});
  lampPoolMaterial.name='mf-street-light-pool';
  const lampPoolMesh=new THREE.InstancedMesh(new THREE.CircleGeometry(1.35,16),lampPoolMaterial,lampLocations.length);
  lampLocations.forEach((lamp,i)=>{
    lampDummy.position.set(lamp.x,1.025,lamp.z);lampDummy.rotation.set(-Math.PI/2,0,0);lampDummy.scale.set(1,1,1);lampDummy.updateMatrix();lampPoolMesh.setMatrixAt(i,lampDummy.matrix);
  });
  lampPoolMesh.instanceMatrix.needsUpdate=true;
  scene.add(lampPoleMesh,lampArmMesh,lampHeadMesh,lampPoolMesh);

  const lotGeometry = new THREE.BoxGeometry(1,0.18,1);
  const lotMaterial = new THREE.MeshStandardMaterial({color:'#719064',roughness:1});
  const lots = new THREE.InstancedMesh(lotGeometry,lotMaterial,144);
  const dummy = new THREE.Object3D();
  const lotCenters=[];
  const structureTypes=[];
  let lotIndex=0;
  rows.forEach(([y1,y2],blockRow)=>columns.forEach(([x1,x2],blockCol)=>{
    for(let sector=0;sector<4;sector++){
      const col=sector%2, row=Math.floor(sector/2);
      const gridRow=blockRow*2+row, gridCol=blockCol*2+col;
      const x=x1+77+col*146;
      const y=y1+107+row*190;
      const type=plan[gridRow][gridCol];
      // The Town Hall is anchored to the original landscaped civic plaza,
      // not to its nominal quarter-block center.
      const center=type==='townhall'?toWorld(1144,545):toWorld(x,y);
      const isPark=type==='park'||type==='green';
      dummy.position.set(center.x,0.40,center.z);
      dummy.scale.set(blockWidth/2-0.45,1,blockDepth/2-0.45);
      dummy.updateMatrix();
      lots.setMatrixAt(lotIndex,dummy.matrix);
      lots.setColorAt(lotIndex,new THREE.Color(isPark?'#567f52':type==='empty'?'#657d5d':'#809b70'));
      lotCenters.push({x:center.x,z:center.z,isPark,index:lotIndex,type});
      structureTypes.push(type);
      lotIndex++;
    }
  }));
  // Keep six landmark-adjacent towers and reduce the citywide skyline share to one quarter.
  const townHallAnchor=toWorld(1144,545);
  const residentialLots=lotCenters.filter(lot=>lot.type==='home'||lot.type==='largeHome');
  const landmarkTowers=residentialLots
    .map(lot=>({...lot,distance:Math.hypot(lot.x-townHallAnchor.x,lot.z-townHallAnchor.z)}))
    .sort((a,b)=>a.distance-b.distance).slice(0,6);
  const stableRandom=lot=>{
    const value=Math.sin((lot.index+1)*127.1+311.7)*43758.5453123;
    return value-Math.floor(value);
  };
  const targetTowerCount=Math.max(landmarkTowers.length,Math.ceil(residentialLots.length*0.25));
  const selectedIds=new Set(landmarkTowers.map(lot=>lot.index));
  const randomCandidates=residentialLots
    .filter(lot=>!selectedIds.has(lot.index))
    .sort((a,b)=>stableRandom(a)-stableRandom(b));
  for(const lot of randomCandidates){
    if(selectedIds.size>=targetTowerCount)break;
    selectedIds.add(lot.index);
  }
  selectedIds.forEach(index=>{
    lotCenters[index].type='skylineHome';
    structureTypes[index]='skylineHome';
  });
  lots.instanceMatrix.needsUpdate=true;
  if(lots.instanceColor)lots.instanceColor.needsUpdate=true;
  // Plot pads intentionally stay out of the render: the island itself is one continuous grass surface.

  // Build actual landscaped 3D parks on every plot marked "park" in the canonical plan.
  const parkMaterials = {
    grass: new THREE.MeshStandardMaterial({color:'#4f8a4d',roughness:1}),
    path: new THREE.MeshStandardMaterial({color:'#d8cfb9',roughness:1}),
    hedge: new THREE.MeshStandardMaterial({color:'#2f6d3b',roughness:1}),
    trunk: new THREE.MeshStandardMaterial({color:'#76543a',roughness:1}),
    branch: new THREE.MeshStandardMaterial({color:'#60452f',roughness:1}),
    leaves: ['#285f35','#347641','#438b43','#5b9c4a','#79ad54'].map(color=>new THREE.MeshStandardMaterial({color,roughness:0.96})),
    flower: new THREE.MeshStandardMaterial({color:'#e6a5bd',roughness:0.8}),
    water: new THREE.MeshStandardMaterial({color:'#62b9cf',roughness:0.22,metalness:0.1})
  };
  // Layered deciduous tree: visible trunk, branching limbs and many irregular leaf clusters.
  // Shared geometries/materials keep the more natural canopy light enough for mobile.
  const treeTrunkGeo=new THREE.CylinderGeometry(0.075,0.14,1.35,7);
  const treeBranchGeo=new THREE.CylinderGeometry(0.025,0.065,1,6);
  const treeLeafGeo=new THREE.IcosahedronGeometry(0.34,1);
  const makeParkTree=(x,z,groundY,size=1,seed=0)=>{
    const tree=new THREE.Group();
    tree.position.set(x,groundY,z);
    tree.scale.setScalar(size);
    const trunk=new THREE.Mesh(treeTrunkGeo,parkMaterials.trunk);
    trunk.position.y=0.68;trunk.castShadow=true;tree.add(trunk);
    const branchEnds=[
      [-0.48,1.32,-0.12], [0.46,1.42,0.12], [-0.18,1.72,0.38],
      [0.24,1.82,-0.36], [0.02,2.02,0.08]
    ];
    branchEnds.forEach(([bx,by,bz])=>{
      const end=new THREE.Vector3(bx,by,bz),start=new THREE.Vector3(0,0.78,0);
      const dir=end.clone().sub(start),branch=new THREE.Mesh(treeBranchGeo,parkMaterials.branch);
      branch.position.copy(start).add(end).multiplyScalar(0.5);
      branch.scale.set(1,dir.length(),1);branch.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir.normalize());
      branch.castShadow=true;tree.add(branch);
    });
    const clusters=[
      [-0.48,1.30,-0.12,0.92], [0.45,1.40,0.10,0.96], [-0.20,1.66,0.38,0.88],
      [0.22,1.78,-0.35,0.92], [0.02,2.02,0.06,0.94], [-0.66,1.62,0.22,0.72],
      [0.66,1.72,-0.18,0.76], [-0.34,2.02,-0.32,0.70], [0.38,2.12,0.30,0.72],
      [-0.04,1.34,0.54,0.70], [0.05,1.55,-0.58,0.72], [-0.28,2.30,0.04,0.66],
      [0.30,2.34,-0.08,0.66], [-0.72,1.94,-0.18,0.62], [0.72,1.98,0.18,0.64]
    ];
    clusters.forEach(([cx,cy,cz,r],clusterIndex)=>{
      const leaf=new THREE.Mesh(treeLeafGeo,parkMaterials.leaves[(seed+clusterIndex)%parkMaterials.leaves.length]);
      leaf.position.set(cx,cy,cz);
      leaf.scale.set(r*(0.88+(clusterIndex%4)*0.045),r*0.88,r*(0.9+(clusterIndex%3)*0.05));
      leaf.rotation.set(cx*0.45,cz*0.4,cy*0.08);
      leaf.castShadow=true;leaf.receiveShadow=true;tree.add(leaf);
    });
    scene.add(tree);
    return tree;
  };
  lotCenters.filter(lot=>lot.isPark).forEach((lot,parkIndex)=>{
    const pw=blockDepth/2-0.8, pd=blockWidth/2-0.8, y=0.56;
    const garden=new THREE.Mesh(new THREE.BoxGeometry(pw,0.16,pd),parkMaterials.grass);
    garden.position.set(lot.x,y,lot.z);garden.receiveShadow=true;scene.add(garden);
    const walkX=new THREE.Mesh(new THREE.BoxGeometry(pw*0.82,0.055,0.62),parkMaterials.path);
    const walkZ=new THREE.Mesh(new THREE.BoxGeometry(0.62,0.06,pd*0.82),parkMaterials.path);
    walkX.position.set(lot.x,y+0.11,lot.z);walkZ.position.set(lot.x,y+0.12,lot.z);scene.add(walkX,walkZ);
    const fountain=new THREE.Mesh(new THREE.CylinderGeometry(0.58,0.68,0.18,18),parkMaterials.water);
    fountain.position.set(lot.x,y+0.25,lot.z);scene.add(fountain);
    [[-pw*.34,-pd*.30],[pw*.34,-pd*.30],[-pw*.34,pd*.30],[pw*.34,pd*.30]].forEach(([dx,dz],treeIndex)=>{
      makeParkTree(lot.x+dx,lot.z+dz,y+0.16,0.78+(treeIndex%2)*0.12,parkIndex*5+treeIndex);
    });
    for(let i=0;i<6;i++){
      const shrub=new THREE.Mesh(new THREE.IcosahedronGeometry(0.22,1),i%2?parkMaterials.hedge:parkMaterials.flower);
      shrub.position.set(lot.x-pw*.35+i*pw*.14,y+0.34,lot.z+pd*.40);
      shrub.scale.set(1,0.7,1);scene.add(shrub);
    }
  });

  // The canonical first-row, third-block civic plaza (App.jsx: cityBuildingPlan[0][2]).
  // City Hall sits at the exact block centre; the entire surrounding block remains public green space.
  const civicCenter=toWorld(1144,545);
  const civicPlaza=new THREE.Mesh(
    new THREE.BoxGeometry(390*scale,0.2,300*scale),
    new THREE.MeshStandardMaterial({color:'#527d4e',roughness:1})
  );
  civicPlaza.position.set(civicCenter.x,0.60,civicCenter.z);
  civicPlaza.receiveShadow=true;
  scene.add(civicPlaza);
  const civicPathMaterial=new THREE.MeshStandardMaterial({color:'#d9cfb4',roughness:1});
  const civicPathA=new THREE.Mesh(new THREE.BoxGeometry(390*scale*0.88,0.045,1.05),civicPathMaterial);
  civicPathA.position.set(civicCenter.x,0.84,civicCenter.z);
  const civicPathB=new THREE.Mesh(new THREE.BoxGeometry(1.05,0.045,300*scale*0.86),civicPathMaterial);
  civicPathB.position.set(civicCenter.x,0.85,civicCenter.z);
  scene.add(civicPathA,civicPathB);
  const civicFountain=new THREE.Mesh(
    new THREE.CylinderGeometry(1.05,1.2,0.24,20),
    new THREE.MeshStandardMaterial({color:'#76b9c5',roughness:0.25,metalness:0.12})
  );
  civicFountain.position.set(civicCenter.x,1.00,civicCenter.z);
  scene.add(civicFountain);
  const civicTreePositions=[
    [-5.8,-4.2],[-5.8,4.2],[5.8,-4.2],[5.8,4.2],
    [-5.8,0],[5.8,0],[0,-4.2],[0,4.2]
  ];
  civicTreePositions.forEach(([dx,dz],treeIndex)=>{
    makeParkTree(civicCenter.x+dx,civicCenter.z+dz,0.78,0.96+(treeIndex%3)*0.08,30+treeIndex);
  });
  const civicBenchMaterial=new THREE.MeshStandardMaterial({color:'#79543a',roughness:0.9});
  [[-4.1,-1.7],[4.1,1.7]].forEach(([dx,dz])=>{
    const bench=new THREE.Mesh(new THREE.BoxGeometry(1.15,0.13,0.34),civicBenchMaterial);
    bench.position.set(civicCenter.x+dx,1.02,civicCenter.z+dz);
    scene.add(bench);
  });

  const buildingGeometry=new THREE.BoxGeometry(1,1,1);
  const buildingMaterial=new THREE.MeshStandardMaterial({color:'#ffffff',roughness:0.84,metalness:0.02});
  const roofGeometry=new THREE.BoxGeometry(1,1,1);
  const roofMaterial=new THREE.MeshStandardMaterial({color:'#b66b4b',roughness:0.88});
  const buildingIndices=lotCenters.filter(lot=>!['park','green','empty','occupied'].includes(lot.type)).map(lot=>lot.index);
  const buildings=new THREE.InstancedMesh(buildingGeometry,buildingMaterial,buildingIndices.length);
  const roofs=new THREE.InstancedMesh(roofGeometry,roofMaterial,buildingIndices.length);
  const buildingColors=[];
  const buildingSpecs=[];
  const typeColors={home:'#c8c0aa',largeHome:'#b9b29f',skylineHome:'#789ba8',shop:'#b9a58a',police:'#8faeb5',hospital:'#d5c8a7',bank:'#c5a16b',townhall:'#d7c6a5',club:'#766b7d',casino:'#9b8b70',tower:'#8faeb5',gunshop:'#a8b8b2',court:'#b6b0a0',taxi:'#c6b36f',realtor:'#a9957e',factory:'#8c9995'};
  let buildingIndex=0;
  buildingIndices.forEach(lotId=>{
    const lot=lotCenters[lotId],seed=lotId*17+11;
    const width=lot.type==='townhall'?6.9:lot.type==='tower'?4.55:lot.type==='skylineHome'?5.15:lot.type==='largeHome'?4.65:4.05+(seed%3)*0.22;
    const depth=lot.type==='townhall'?7.6:lot.type==='tower'?4.55:lot.type==='skylineHome'?4.95:4.0+(seed%4)*0.2;
    const height=lot.type==='tower'?(seed%2?20:16):lot.type==='skylineHome'?14.8+(seed%4)*0.9:lot.type==='largeHome'?8.0+(seed%3)*0.65:lot.type==='home'?5.2+(seed%3)*0.55:lot.type==='townhall'?7.4:lot.type==='factory'?5.8:lot.type==='hospital'||lot.type==='police'||lot.type==='bank'?5.2:3.6+(seed%4)*0.58;
    const color=new THREE.Color(typeColors[lot.type]||palette[seed%palette.length]);
    buildingColors.push(color.clone());
    buildingSpecs.push({ lot, width, depth, height, type: lot.type, seed });
    const isResidential = lot.type==='home'||lot.type==='largeHome'||lot.type==='skylineHome';
    dummy.position.set(lot.x,0.72+height/2,lot.z);
    dummy.scale.set(isResidential?0:width,height,depth);
    dummy.rotation.set(0,(seed%4)*Math.PI/2,0);
    dummy.updateMatrix();
    buildings.setMatrixAt(buildingIndex,dummy.matrix);
    buildings.setColorAt(buildingIndex,color);
    dummy.position.set(lot.x,0.72+height+0.09,lot.z);
    dummy.scale.set(isResidential?0:width*1.08,0.18,depth*1.08);
    dummy.rotation.set(0,0,0);
    dummy.updateMatrix();
    roofs.setMatrixAt(buildingIndex,dummy.matrix);
    const residentialRoof=['#b85f43','#c77a4e','#9b6650','#d0a36f','#6f8278','#8e7770'];
    const civicRoof=['#8c7770','#a58b69','#6f8278','#b38b62'];
    const roofColor=(lot.type==='home'||lot.type==='largeHome'||lot.type==='skylineHome')
      ? residentialRoof[(seed+Math.floor(seed/7))%residentialRoof.length]
      : civicRoof[seed%civicRoof.length];
    roofs.setColorAt(buildingIndex,new THREE.Color(roofColor));
    buildingIndex++;
  });
  // Architectural detail pass: windows, doors, roof equipment and civic identity.
  // Every detail is instanced to keep the mobile WebGL draw-call count low.
  const windowMatrices=[];
  const windowColors=[];
  const windowFrameMatrices=[];
  const windowSillMatrices=[];
  const balconySlabMatrices=[];
  const residentialColumnMatrices=[];
  const entranceCanopyMatrices=[];
  const solarPanelMatrices=[];
  const entrancePlanterMatrices=[];
  const balconyRailMatrices=[];
  const balconyPostMatrices=[];
  const facadeBandMatrices=[];
  const roofGardenMatrices=[];
  const roofPergolaMatrices=[];
  const doorMatrices=[];
  const trimMatrices=[];
  const roofDetailMatrices=[];
  const signMatrices=[];
  const signColors=[];
  const detailDummy=new THREE.Object3D();
  const glassColors=['#9bcbd0','#6fa7b5','#d8c18d','#82b8bd'];
  buildingSpecs.forEach((spec,index)=>{
    const {lot,width,depth,height,type,seed}=spec;
    const base=0.72;
    const floors=type==='tower'?(seed%2?12:9):type==='skylineHome'?13+(seed%4):type==='casino'?5:type==='largeHome'?5+(seed%2):type==='home'?4+(seed%2):type==='realtor'?4:type==='hospital'||type==='police'||type==='bank'?3:type==='club'||type==='taxi'?3:type==='factory'?2:2;
    const rows=type==='skylineHome'?floors:Math.min(floors,7);
    const cols=(type==='tower'||type==='skylineHome')?3:2;
    const floorH=height/rows;
    const glass=new THREE.Color(glassColors[Math.abs(seed)%glassColors.length]);
    const residential=type==='home'||type==='largeHome'||type==='skylineHome';
    // Residential architecture: stepped floor plates, projecting balconies,
    // slim railings, facade bands and landscaped roof terraces.
    if(residential){
      const floorsForModel=rows;
      const balconyCount=(type==='largeHome'||type==='skylineHome')?2:1;
      for(let floor=1;floor<floorsForModel;floor++){
        const level=base+floor*floorH;
        detailDummy.position.set(lot.x,level,lot.z);
        detailDummy.scale.set(width*1.04,0.12,depth*1.04);
        detailDummy.updateMatrix();facadeBandMatrices.push(detailDummy.matrix.clone());
        for(let balcony=0;balcony<balconyCount;balcony++){
          const bx=lot.x+(balconyCount===1?0:(balcony===0?-width*0.24:width*0.24));
          const bw=balconyCount===1?width*0.54:width*0.42;
          const bz=lot.z+depth/2+0.38;
          detailDummy.position.set(bx,level-0.1,bz);
          detailDummy.scale.set(bw,0.14,0.82);
          detailDummy.updateMatrix();balconySlabMatrices.push(detailDummy.matrix.clone());
          detailDummy.position.set(bx,level+0.34,bz+0.36);
          detailDummy.scale.set(bw,0.075,0.075);
          detailDummy.updateMatrix();balconyRailMatrices.push(detailDummy.matrix.clone());
          for(const side of [-1,1]){
            detailDummy.position.set(bx+side*(bw/2-0.04),level+0.34,bz+0.04);
            detailDummy.scale.set(0.07,0.62,0.62);
            detailDummy.updateMatrix();balconyPostMatrices.push(detailDummy.matrix.clone());
          }
          for(let post=1;post<4;post++){
            detailDummy.position.set(bx-bw/2+bw*post/4,level+0.34,bz+0.36);
            detailDummy.scale.set(0.045,0.62,0.045);
            detailDummy.updateMatrix();balconyPostMatrices.push(detailDummy.matrix.clone());
          }
        }
      }
      // Reference-inspired residential detailing: articulated columns, recessed glazing,
      // full-width alternating balconies, entrance canopy, planters and solar roof panels.
      for(const side of [-1,1]){
        detailDummy.position.set(lot.x+side*(width*0.43),base+height*0.52,lot.z+depth/2+0.075);
        detailDummy.scale.set(0.16,height*0.94,0.18);
        detailDummy.updateMatrix();residentialColumnMatrices.push(detailDummy.matrix.clone());
      }
      detailDummy.position.set(lot.x,base+0.18,lot.z+depth/2+0.17);
      detailDummy.scale.set(width*0.72,0.16,0.52);
      detailDummy.updateMatrix();entranceCanopyMatrices.push(detailDummy.matrix.clone());
      for(const side of [-1,1]){
        detailDummy.position.set(lot.x+side*width*0.38,base+0.34,lot.z+depth/2+0.24);
        detailDummy.scale.set(0.62,0.46,0.42);
        detailDummy.updateMatrix();entrancePlanterMatrices.push(detailDummy.matrix.clone());
      }
      for(let panel=0;panel<2;panel++){
        detailDummy.position.set(lot.x+(panel?0.48:-0.48),base+height+0.28,lot.z-depth*0.24);
        detailDummy.scale.set(width*0.28,0.075,depth*0.34);
        detailDummy.rotation.set(-0.12,0,0);
        detailDummy.updateMatrix();solarPanelMatrices.push(detailDummy.matrix.clone());
      }
      // Green roof planters and a light pergola make each home silhouette distinct.
      for(let side=-1;side<=1;side+=2){
        detailDummy.position.set(lot.x+side*width*0.32,base+height+0.22,lot.z-depth*0.22);
        detailDummy.scale.set(0.48,0.38,0.72);
        detailDummy.updateMatrix();roofGardenMatrices.push(detailDummy.matrix.clone());
      }
      if(seed%2===0){
        for(let beam=0;beam<3;beam++){
          detailDummy.position.set(lot.x-width*0.28+beam*width*0.28,base+height+0.62,lot.z-depth*0.2);
          detailDummy.scale.set(0.09,0.08,depth*0.55);
          detailDummy.updateMatrix();roofPergolaMatrices.push(detailDummy.matrix.clone());
        }
      }
    }
    // Two visible facades, with a warm lit-window variation.
    for(let row=0;row<rows;row++){
      for(let col=0;col<cols;col++){
        const y=base+floorH*(row+0.52);
        const frontX=lot.x+(col-(cols-1)/2)*(width/(cols+0.55));
        const frontZ=lot.z+depth/2+0.012;
        detailDummy.position.set(frontX,y,frontZ);
        const windowHeight=Math.min(0.9,floorH*0.52);
        const windowWidth=(type==='tower'||type==='skylineHome')?0.68:0.64;
        detailDummy.scale.set(windowWidth,windowHeight,0.09);
        detailDummy.rotation.set(0,0,0);detailDummy.updateMatrix();
        windowMatrices.push(detailDummy.matrix.clone());
        windowColors.push(isNight?new THREE.Color('#fff0c2'):((seed+row+col)%6===0?new THREE.Color('#f5d58b'):glass));
        // Recessed-looking pale stone surround and a projecting sill add depth to each opening.
        detailDummy.position.set(frontX,y,frontZ-0.055);
        detailDummy.scale.set(windowWidth+0.18,windowHeight+0.16,0.07);
        detailDummy.updateMatrix();windowFrameMatrices.push(detailDummy.matrix.clone());
        detailDummy.position.set(frontX,y-windowHeight*0.58,frontZ+0.075);
        detailDummy.scale.set(windowWidth+0.24,0.09,0.22);
        detailDummy.updateMatrix();windowSillMatrices.push(detailDummy.matrix.clone());
        const sideX=lot.x+width/2+0.012;
        const sideZ=lot.z+(col-(cols-1)/2)*(depth/(cols+0.55));
        detailDummy.position.set(sideX,y,sideZ);
        detailDummy.scale.set(0.09,windowHeight,windowWidth);
        detailDummy.rotation.set(0,0,0);detailDummy.updateMatrix();
        windowMatrices.push(detailDummy.matrix.clone());
        windowColors.push(isNight?new THREE.Color('#fff0c2'):((seed+row+col+2)%7===0?new THREE.Color('#f5d58b'):glass));
        detailDummy.position.set(sideX-0.055,y,sideZ);
        detailDummy.scale.set(0.07,windowHeight+0.16,windowWidth+0.18);
        detailDummy.updateMatrix();windowFrameMatrices.push(detailDummy.matrix.clone());
        detailDummy.position.set(sideX+0.075,y-windowHeight*0.58,sideZ);
        detailDummy.scale.set(0.22,0.09,windowWidth+0.24);
        detailDummy.updateMatrix();windowSillMatrices.push(detailDummy.matrix.clone());
      }
    }
    // Ground-floor entrance and lintel.
    detailDummy.position.set(lot.x,base+Math.min(0.72,floorH*0.52),lot.z+depth/2+0.045);
    detailDummy.scale.set(0.78,Math.min(1.55,floorH*0.78),0.12);
    detailDummy.updateMatrix();doorMatrices.push(detailDummy.matrix.clone());
    detailDummy.position.set(lot.x,base+0.08,lot.z+depth/2+0.08);
    detailDummy.scale.set(width*0.82,0.18,0.22);
    detailDummy.updateMatrix();trimMatrices.push(detailDummy.matrix.clone());
    // Rooftop parapet/plant equipment gives each silhouette a finished top.
    if(type==='factory'){
      for(let n=0;n<2;n++){
        detailDummy.position.set(lot.x+(n?0.48:-0.48),base+height+0.42,lot.z-0.15);
        detailDummy.scale.set(0.48,1.25,0.48);detailDummy.updateMatrix();roofDetailMatrices.push(detailDummy.matrix.clone());
      }
    }else if(['tower','skylineHome','casino','club','bank','hospital','police','townhall'].includes(type)){
      detailDummy.position.set(lot.x,base+height+0.35,lot.z);
      detailDummy.scale.set(type==='tower'?0.9:0.72,0.9,type==='tower'?0.9:0.72);
      detailDummy.updateMatrix();roofDetailMatrices.push(detailDummy.matrix.clone());
    }
    if(['police','hospital','bank','townhall','casino','club','gunshop','factory'].includes(type)){
      detailDummy.position.set(lot.x,base+Math.min(1.7,height*0.35),lot.z+depth/2+0.095);
      detailDummy.scale.set(type==='hospital'?1.15:1.0,0.32,0.12);
      detailDummy.updateMatrix();signMatrices.push(detailDummy.matrix.clone());
      const signMap={police:'#3e77a4',hospital:'#d34d4d',bank:'#d7b14f',townhall:'#b68b51',casino:'#b84b87',club:'#76549a',gunshop:'#a84d42',factory:'#8c6b4c'};
      signColors.push(new THREE.Color(signMap[type]));
    }
  });
  const makeDetails=(geometry,material,matrices,colors)=>{
    if(!matrices.length)return null;
    const mesh=new THREE.InstancedMesh(geometry,material,matrices.length);
    matrices.forEach((matrix,i)=>{mesh.setMatrixAt(i,matrix);if(colors)mesh.setColorAt(i,colors[i]);});
    mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
    scene.add(mesh);return mesh;
  };
  const windowMaterial=new THREE.MeshStandardMaterial({color:'#ffffff',roughness:0.3,metalness:0.08,emissive:isNight?'#ffbf58':'#000000',emissiveIntensity:isNight?0.95:0});
  windowMaterial.name='mf-apartment-windows';
  makeDetails(new THREE.BoxGeometry(1,1,1),windowMaterial,windowMatrices,windowColors);
  makeDetails(new THREE.BoxGeometry(1,1,1),new THREE.MeshStandardMaterial({color:'#e4ddce',roughness:0.82}),windowFrameMatrices);
  makeDetails(new THREE.BoxGeometry(1,1,1),new THREE.MeshStandardMaterial({color:'#b8ad99',roughness:0.88}),windowSillMatrices);
  makeDetails(new THREE.BoxGeometry(1,1,1),new THREE.MeshStandardMaterial({color:'#d8d0c0',roughness:0.82}),facadeBandMatrices);
  makeDetails(new THREE.BoxGeometry(1,1,1),new THREE.MeshStandardMaterial({color:'#b8a58d',roughness:0.88}),balconySlabMatrices);
  makeDetails(new THREE.BoxGeometry(1,1,1),new THREE.MeshStandardMaterial({color:'#d7c6a9',roughness:0.82}),residentialColumnMatrices);
  makeDetails(new THREE.BoxGeometry(1,1,1),new THREE.MeshStandardMaterial({color:'#8c684b',roughness:0.78}),entranceCanopyMatrices);
  makeDetails(new THREE.BoxGeometry(1,1,1),new THREE.MeshStandardMaterial({color:'#557b4b',roughness:1}),entrancePlanterMatrices);
  makeDetails(new THREE.BoxGeometry(1,1,1),new THREE.MeshStandardMaterial({color:'#294b59',roughness:0.35,metalness:0.25}),solarPanelMatrices);
  makeDetails(new THREE.BoxGeometry(1,1,1),new THREE.MeshStandardMaterial({color:'#dce4df',roughness:0.36,metalness:0.18}),balconyRailMatrices);
  makeDetails(new THREE.BoxGeometry(1,1,1),new THREE.MeshStandardMaterial({color:'#dce4df',roughness:0.36,metalness:0.18}),balconyPostMatrices);
  makeDetails(new THREE.BoxGeometry(1,1,1),new THREE.MeshStandardMaterial({color:'#6e9860',roughness:1}),roofGardenMatrices);
  makeDetails(new THREE.BoxGeometry(1,1,1),new THREE.MeshStandardMaterial({color:'#9b7952',roughness:0.7}),roofPergolaMatrices);
  makeDetails(new THREE.BoxGeometry(1,1,1),new THREE.MeshStandardMaterial({color:'#594638',roughness:0.8}),doorMatrices);
  makeDetails(new THREE.BoxGeometry(1,1,1),new THREE.MeshStandardMaterial({color:'#d7c49b',roughness:0.8}),trimMatrices);
  makeDetails(new THREE.BoxGeometry(1,1,1),new THREE.MeshStandardMaterial({color:'#8a9890',roughness:0.75}),roofDetailMatrices);
  makeDetails(new THREE.BoxGeometry(1,1,1),new THREE.MeshStandardMaterial({color:'#ffffff',roughness:0.5,metalness:0.12}),signMatrices,signColors);

  buildings.instanceMatrix.needsUpdate=true;
  roofs.instanceMatrix.needsUpdate=true;
  if(buildings.instanceColor)buildings.instanceColor.needsUpdate=true;
  if(roofs.instanceColor)roofs.instanceColor.needsUpdate=true;
  buildings.userData.baseColors=buildingColors;
  scene.add(buildings,roofs);

  // Residential buildings use a single clean extruded architectural silhouette,
  // not stacked cubes: stepped upper floors, varied rooflines and recessed terraces.
  const residentialMeshes=[];
  // A varied, restrained real-city palette: limestone, ivory, sand, muted sage,
  // pale concrete and occasional dusty blue. Avoid repeating one salmon/pink tone.
  const residentialFacadePalette=['#d8d0bd','#c7c1b2','#b9b7a9','#d5c7aa','#b7c3b4','#aebdc0','#c9b9a1','#ded8ca','#a9b0aa','#c3b9a9','#b5c5c2','#cfc4b4'];

  buildingSpecs.forEach((spec,index)=>{
    const {lot,width,depth,height,type,seed}=spec;
    if(type!=='home'&&type!=='largeHome'&&type!=='skylineHome') return;
    const floors=type==='skylineHome'?10+(seed%6):type==='largeHome'?5+(seed%2):4+(seed%2);
    const floorH=height/floors;
    const profile=new THREE.Shape();
    const left=-width/2, right=width/2;
    const setback=width*(type==='skylineHome'?0.12:type==='largeHome'?0.105:0.075);
    const roofStyle=type==='skylineHome'?seed%5:seed%5;
    const roofLift=roofStyle===0?0.34:roofStyle===1?0.18:roofStyle===2?0.42:0.12;
    let points;
    if(type==='skylineHome'){
      const shoulder=height-floorH*(1.15+(seed%3)*0.18);
      const narrow=width*(0.24+(seed%3)*0.035);
      if(roofStyle===0) points=[[left,0],[right,0],[right,shoulder],[right-setback,shoulder],[right-setback,height-floorH*0.35],[left+setback,height-floorH*0.35],[left+setback,shoulder],[left,shoulder]];
      else if(roofStyle===1) points=[[left,0],[right,0],[right-setback*0.35,shoulder],[right-setback*1.5,height],[left+setback*1.5,height],[left+setback*0.35,shoulder]];
      else if(roofStyle===2) points=[[left,0],[right,0],[right,shoulder],[right-setback,shoulder],[right-setback,height-floorH*0.65],[narrow,height-floorH*0.65],[narrow,height+roofLift],[-narrow,height+roofLift],[-narrow,height-floorH*0.65],[left+setback,height-floorH*0.65],[left+setback,shoulder],[left,shoulder]];
      else if(roofStyle===3) points=[[left,0],[right,0],[right,shoulder],[right-setback*0.7,shoulder],[right-setback*0.7,height],[left+setback*1.7,height],[left+setback*1.7,height-floorH*0.45],[left,height-floorH*0.45]];
      else points=[[left,0],[right,0],[right,shoulder],[right-setback,shoulder],[right-setback,height],[left+setback*0.55,height],[left+setback*0.55,shoulder],[left,shoulder]];
    } else points=[
      [left,0],[right,0],[right,height-floorH*0.72],
      [right-setback,height-floorH*0.72],[right-setback,height-floorH*0.18],
      [right-setback*1.25,height-floorH*0.18],
      [right-setback*1.25,height]
    ];
    if(type==='skylineHome'){
      // Flat stepped crown; the upper setback forms a clean modern roof terrace.
    } else if(roofStyle===0){
      points.push([0,height+roofLift],[left+setback*1.25,height]);
    } else if(roofStyle===1){
      points.push([left+setback*1.25,height],[left+setback*1.25,height-floorH*0.18]);
    } else if(roofStyle===2){
      points.push([left+setback*1.25,height+roofLift],[left+setback*1.25,height]);
    } else if(roofStyle===3){
      points.push([left+setback*1.25,height],[left+setback*1.25,height-floorH*0.18]);
    } else {
      points.push([left+setback*1.25,height+0.22],[left+setback*0.45,height+0.22],[left+setback*0.45,height]);
    }
    points.forEach(([x,y],i)=>i===0?profile.moveTo(x,y):profile.lineTo(x,y));
    profile.closePath();
    const geometry=new THREE.ExtrudeGeometry(profile,{depth:depth,bevelEnabled:true,bevelSegments:1,steps:1,bevelSize:0.045,bevelThickness:0.045,curveSegments:2});
    const facadeColor=type==='skylineHome'?['#7f9eaa','#b7a58d','#879d91','#9cabb8','#c0b9ad','#718b9b','#b6a08b','#8b929b','#c4c0b5'][seed%9]:residentialFacadePalette[(seed*7+Math.floor(seed/5))%residentialFacadePalette.length];
    const material=new THREE.MeshStandardMaterial({color:facadeColor,roughness:0.9,metalness:0.005});
    const mesh=new THREE.Mesh(geometry,material);
    mesh.position.set(lot.x,0.72,lot.z-depth/2);
    mesh.rotation.y=(seed%4)*Math.PI/2;
    mesh.castShadow=true;mesh.receiveShadow=true;
    mesh.userData.buildingIndex=index;
    scene.add(mesh);residentialMeshes.push(mesh);
  });

  addLandmarkArchitecture(scene, buildingSpecs, isNight);

  // Permanent park footprints and civic green spaces from the source map.
  const fixedParkFootprints=[
    {x:2213,y:573,rx:130,ry:165},{x:1549,y:767,rx:130,ry:165},
    {x:553,y:1107,rx:130,ry:165},{x:1217,y:1787,rx:130,ry:165},
    {x:2213,y:2127,rx:130,ry:165},{x:1217,y:427,rx:130,ry:165},
    {x:1071,y:573,rx:130,ry:165},{x:1217,y:573,rx:130,ry:165}
  ];
  const parkLots=[
    ...lotCenters.filter(lot=>lot.isPark),
    ...fixedParkFootprints.map((park,index)=>({...toWorld(park.x,park.y),isPark:true,index:-1-index,type:'park',radius:park.rx*scale}))
  ];
  const parkPads=new THREE.InstancedMesh(
    new THREE.BoxGeometry(1,0.18,1),
    new THREE.MeshStandardMaterial({color:'#567f52',roughness:1}),
    fixedParkFootprints.length
  );
  fixedParkFootprints.forEach((park,index)=>{
    const p=toWorld(park.x,park.y);
    dummy.position.set(p.x,0.58,p.z);
    dummy.scale.set(park.rx*2*scale,1,park.ry*2*scale);
    dummy.updateMatrix();
    parkPads.setMatrixAt(index,dummy.matrix);
  });
  parkPads.instanceMatrix.needsUpdate=true;
  scene.add(parkPads);
  const treeTrunk=new THREE.InstancedMesh(new THREE.CylinderGeometry(0.12,0.18,0.9,6),new THREE.MeshStandardMaterial({color:'#76553a'}),Math.max(1,parkLots.length*2));
  const treeCanopy=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.72,1),new THREE.MeshStandardMaterial({color:'#477a4a',roughness:1}),Math.max(1,parkLots.length*2));
  let treeIndex=0;
  parkLots.forEach(lot=>{
    for(let i=0;i<2;i++){
      const x=lot.x+(i?1:-1),z=lot.z+(i?-0.8:0.8);
      dummy.position.set(x,1.1,z);dummy.scale.set(1,1,1);dummy.updateMatrix();treeTrunk.setMatrixAt(treeIndex,dummy.matrix);
      dummy.position.set(x,1.9,z);dummy.scale.set(1,1.15,1);dummy.updateMatrix();treeCanopy.setMatrixAt(treeIndex,dummy.matrix);
      treeCanopy.setColorAt(treeIndex,new THREE.Color(i?'#5d9650':'#3f7546'));
      treeIndex++;
    }
  });
  treeTrunk.count=treeIndex;treeCanopy.count=treeIndex;
  treeTrunk.instanceMatrix.needsUpdate=true;treeCanopy.instanceMatrix.needsUpdate=true;
  if(treeCanopy.instanceColor)treeCanopy.instanceColor.needsUpdate=true;
  scene.add(treeTrunk,treeCanopy);
  // Detailed park furniture and paths: cross paths, central fountain basins and benches.
  const parkPathMaterial=new THREE.MeshStandardMaterial({color:'#d8cfb5',roughness:1});
  const fountainMaterial=new THREE.MeshStandardMaterial({color:'#75b8c5',roughness:0.28,metalness:0.18});
  const benchMaterial=new THREE.MeshStandardMaterial({color:'#79543a',roughness:0.9});
  const shrubMaterial=new THREE.MeshStandardMaterial({color:'#2f6d3d',roughness:1});
  parkLots.forEach((park,index)=>{
    const r=park.radius||5.2;
    const pathA=new THREE.Mesh(new THREE.BoxGeometry(r*1.65,0.035,0.22),parkPathMaterial);
    pathA.position.set(park.x,0.7,park.z);scene.add(pathA);
    const pathB=new THREE.Mesh(new THREE.BoxGeometry(0.22,0.035,r*1.65),parkPathMaterial);
    pathB.position.set(park.x,0.705,park.z);scene.add(pathB);
    const basin=new THREE.Mesh(new THREE.CylinderGeometry(0.48,0.58,0.16,12),fountainMaterial);
    basin.position.set(park.x,0.82,park.z);scene.add(basin);
    const jet=new THREE.Mesh(new THREE.CylinderGeometry(0.07,0.11,0.62,8),fountainMaterial);
    jet.position.set(park.x,1.15,park.z);scene.add(jet);
    for(let side=0;side<4;side++){
      const angle=side*Math.PI/2+Math.PI/4;
      const sx=park.x+Math.cos(angle)*r*0.78, sz=park.z+Math.sin(angle)*r*0.78;
      const shrub=new THREE.Mesh(new THREE.IcosahedronGeometry(0.34,1),shrubMaterial);
      shrub.position.set(sx,0.9,sz);shrub.scale.set(1,0.7,1);scene.add(shrub);
    }
    for(let side=-1;side<=1;side+=2){
      const bench=new THREE.Mesh(new THREE.BoxGeometry(0.9,0.12,0.28),benchMaterial);
      bench.position.set(park.x+side*r*0.72,0.83,park.z-r*0.72);scene.add(bench);
      const seatLeg=new THREE.Mesh(new THREE.BoxGeometry(0.08,0.34,0.08),benchMaterial);
      seatLeg.position.set(park.x+side*r*0.72,0.63,park.z-r*0.72);scene.add(seatLeg);
    }
    // Reference-style public garden details: gazebo, flower beds, path lights and play area.
    if(index%3===0){
      const gazeboX=park.x-r*0.42,gazeboZ=park.z+r*0.34;
      const roofMat=new THREE.MeshStandardMaterial({color:'#9b6946',roughness:0.9});
      for(let post=0;post<4;post++){
        const px=gazeboX+(post%2?1:-1)*0.72,pz=gazeboZ+(post<2?1:-1)*0.72;
        const pillar=new THREE.Mesh(new THREE.BoxGeometry(0.12,1.35,0.12),curbMaterial);
        pillar.position.set(px,1.35,pz);scene.add(pillar);
      }
      const roof=new THREE.Mesh(new THREE.ConeGeometry(1.25,0.62,4),roofMat);
      roof.position.set(gazeboX,2.2,gazeboZ);roof.rotation.y=Math.PI/4;scene.add(roof);
    }
    for(let bed=0;bed<3;bed++){
      const flowerBed=new THREE.Mesh(new THREE.BoxGeometry(0.8,0.18,0.48),new THREE.MeshStandardMaterial({color:'#557b45',roughness:1}));
      flowerBed.position.set(park.x+(bed-1)*r*0.48,0.78,park.z+r*0.62);scene.add(flowerBed);
      for(let flower=0;flower<3;flower++){
        const bloom=new THREE.Mesh(new THREE.IcosahedronGeometry(0.13,0),new THREE.MeshStandardMaterial({color:['#e58b9b','#f0c45e','#d7a4d8'][flower]}));
        bloom.position.set(park.x+(bed-1)*r*0.48+(flower-1)*0.18,0.94,park.z+r*0.62);scene.add(bloom);
      }
    }
    for(let lamp=0;lamp<2;lamp++){
      const lx=park.x+(lamp?1:-1)*r*0.88,lz=park.z-r*0.2;
      const pole=new THREE.Mesh(new THREE.CylinderGeometry(0.045,0.07,1.55,7),roadMaterial);
      pole.position.set(lx,1.25,lz);scene.add(pole);
      const parkLampMaterial=new THREE.MeshStandardMaterial({color:isNight?'#fff0b0':'#b0a77e',emissive:isNight?'#ffd36a':'#000000',emissiveIntensity:isNight?1.8:0});
      parkLampMaterial.name='mf-park-lamp';
      const glow=new THREE.Mesh(new THREE.SphereGeometry(0.16,8,8),parkLampMaterial);
      glow.position.set(lx,2.08,lz);scene.add(glow);
    }
  });
  return {buildings,buildingColors,buildingSpecs,residentialMeshes,buildingCount:buildingIndices.length,toWorld};
}


function addOilTanker(scene, isNight = false) {
  // Procedural 3D oil tanker based on the three supplied reference angles.
  // Local +Z is the stern; the pointed bow faces -Z.
  const ship = new THREE.Group();
  ship.name = 'SPYROS-K-style-oil-tanker';
  const hullRed = new THREE.MeshStandardMaterial({color:'#762c2b',roughness:0.82,metalness:0.12});
  const hullBlack = new THREE.MeshStandardMaterial({color:'#101820',roughness:0.58,metalness:0.18});
  const deckMat = new THREE.MeshStandardMaterial({color:'#7d8587',roughness:0.88,metalness:0.12});
  const deckLight = new THREE.MeshStandardMaterial({color:'#aab0ad',roughness:0.8,metalness:0.08});
  const white = new THREE.MeshStandardMaterial({color:'#e8e8df',roughness:0.78});
  const whiteShade = new THREE.MeshStandardMaterial({color:'#c9d0ce',roughness:0.82});
  const windowMat = new THREE.MeshStandardMaterial({color:'#233d4a',roughness:0.28,metalness:0.12,emissive:isNight?'#6da4b8':'#07131a',emissiveIntensity:isNight?0.65:0.04});
  windowMat.name='mf-ship-windows';
  const yellow = new THREE.MeshStandardMaterial({color:'#e5b72d',roughness:0.48,metalness:0.24});
  const blue = new THREE.MeshStandardMaterial({color:'#214d79',roughness:0.52,metalness:0.2});
  const red = new THREE.MeshStandardMaterial({color:'#bd392f',roughness:0.62});
  const dark = new THREE.MeshStandardMaterial({color:'#333b3d',roughness:0.86,metalness:0.25});
  const gold = new THREE.MeshStandardMaterial({color:'#b8a05b',roughness:0.45,metalness:0.58});
  const lampMat = new THREE.MeshStandardMaterial({color:isNight?'#fff0c1':'#d7d2bd',emissive:isNight?'#ffd477':'#000000',emissiveIntensity:isNight?2.8:0});
  lampMat.name='mf-ship-lamps';
  const box=(mat,x,y,z,sx,sy,sz,ry=0)=>{
    const m=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),mat);
    m.position.set(x,y,z);m.rotation.y=ry;m.castShadow=true;m.receiveShadow=true;ship.add(m);return m;
  };
  const cylinder=(mat,x,y,z,rTop,rBottom,height,segments=12,rotationX=0)=>{
    const m=new THREE.Mesh(new THREE.CylinderGeometry(rTop,rBottom,height,segments),mat);
    m.position.set(x,y,z);m.rotation.x=rotationX;m.castShadow=true;ship.add(m);return m;
  };
  const sphere=(mat,x,y,z,r)=>{
    const m=new THREE.Mesh(new THREE.SphereGeometry(r,10,8),mat);
    m.position.set(x,y,z);ship.add(m);return m;
  };

  const length=36, halfLength=length/2;
  const stations=[
    [-1.00,0.10],[-0.94,0.36],[-0.82,0.62],[-0.62,0.82],
    [-0.35,0.94],[0.00,1.00],[0.36,1.00],[0.66,0.96],[0.86,0.88],[1.00,0.76]
  ];
  const makeHullBand=(lowerY,lowerWidth,upperY,upperWidth,material)=>{
    const vertices=[],indices=[];
    for(const side of [-1,1]){
      const offset=vertices.length/3;
      stations.forEach(([t,w])=>{
        const z=t*halfLength,baseW=3.35*w;
        vertices.push(side*baseW*lowerWidth,lowerY,z);
        vertices.push(side*baseW*upperWidth,upperY,z);
      });
      for(let i=0;i<stations.length-1;i++){
        const a=offset+i*2,b=a+2;
        if(side===1)indices.push(a,b,a+1,b,b+1,a+1);
        else indices.push(a,a+1,b,b,a+1,b+1);
      }
    }
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
    geo.setIndex(indices);geo.computeVertexNormals();
    const mesh=new THREE.Mesh(geo,material);mesh.material.side=THREE.DoubleSide;
    mesh.castShadow=true;mesh.receiveShadow=true;ship.add(mesh);
  };
  makeHullBand(-1.48,0.24,-0.10,0.91,hullRed);
  makeHullBand(-0.10,0.91,0.92,1.00,hullBlack);

  // Tapered bottom and the long, flat working deck.
  const keel=new THREE.Mesh(new THREE.BoxGeometry(1.75,0.22,29.8),hullRed);
  keel.position.set(0,-1.43,0.35);ship.add(keel);
  box(deckMat,0,0.91,0,6.45,0.18,34.4);
  box(hullBlack,0,0.99,0,6.65,0.16,34.7);
  box(deckMat,0,1.085,0,6.25,0.08,33.9);

  // Black gunwale and pale safety rails along both sides.
  for(const side of [-1,1]){
    box(hullBlack,side*3.13,1.10,0,0.16,0.36,32.9);
    for(let i=0;i<=26;i++){
      const z=-15.8+i*1.22;
      cylinder(whiteShade,side*3.02,1.37,z,0.025,0.025,0.55,6);
    }
    cylinder(whiteShade,side*3.02,1.64,0,0.025,0.025,32,6,Math.PI/2);
  }

  // Cargo pipelines and repeated loading manifolds across the open tanker deck.
  for(const side of [-1,1]){
    cylinder(deckLight,side*1.28,1.28,0.2,0.075,0.075,25.8,10,Math.PI/2);
    cylinder(deckLight,side*1.75,1.22,-0.5,0.055,0.055,24.5,10,Math.PI/2);
    for(let i=0;i<9;i++){
      const z=-12.3+i*3.05;
      box(dark,side*1.48,1.20,z,0.82,0.12,0.48);
      cylinder(deckLight,side*1.48,1.48,z,0.09,0.09,0.52,10);
    }
  }
  for(let i=0;i<7;i++){
    const z=-10.8+i*3.45;
    box(deckLight,0,1.17,z,2.1,0.11,0.34);
    for(const side of [-1,1]){
      box(dark,side*0.72,1.34,z,0.12,0.32,0.12);
    }
  }

  // Loading cranes and hose gantries, deliberately small relative to the ship.
  for(const z of [-8.7,-1.0,6.8]){
    for(const side of [-1,1]){
      const x=side*2.15;
      cylinder(whiteShade,x,1.65,z,0.13,0.16,1.05,10);
      box(whiteShade,x+side*0.30,2.13,z,0.72,0.13,0.15,side*0.22);
      cylinder(whiteShade,x+side*0.56,1.85,z,0.035,0.035,0.62,8);
      cylinder(yellow,x+side*0.56,1.52,z,0.09,0.09,0.10,10);
    }
  }

  // Bow deck equipment, anchor fittings and forward mast.
  box(whiteShade,0,1.18,-16.0,2.6,0.18,2.2);
  for(const side of [-1,1]){
    cylinder(dark,side*1.48,1.30,-15.1,0.23,0.23,0.82,12,Math.PI/2);
    box(dark,side*1.48,1.53,-15.1,0.65,0.12,0.16);
  }
  cylinder(white,0,2.65,-15.1,0.075,0.10,3.0,9);
  box(white,0,3.95,-15.1,0.65,0.10,0.10);
  box(red,0.36,3.80,-15.1,0.58,0.32,0.035);
  sphere(yellow,0,4.22,-15.1,0.10);

  // Stern accommodation block and bridge, stacked in stepped white decks.
  box(white,0,2.05,13.15,4.75,2.05,6.2);
  box(whiteShade,0,3.20,13.15,4.95,0.22,6.38);
  box(white,0,3.95,14.15,4.25,1.42,4.05);
  box(whiteShade,0,4.72,14.15,4.48,0.18,4.25);
  box(white,0,5.25,13.65,3.75,0.95,3.15);
  box(whiteShade,0,5.78,13.65,4.05,0.15,3.35);
  box(white,0,6.18,13.65,2.95,0.68,2.15);
  // Bridge glazing on forward and side faces.
  box(windowMat,0,6.22,12.54,2.45,0.32,0.045);
  for(const side of [-1,1]){
    box(windowMat,side*1.89,5.28,13.72,0.045,0.48,2.75);
    box(windowMat,side*2.14,3.98,13.55,0.045,0.58,4.25);
    for(let row=0;row<3;row++){
      for(let col=0;col<3;col++){
        box(windowMat,side*2.405,2.15+row*0.48,11.15+col*1.65,0.035,0.19,0.55);
      }
    }
  }
  for(let row=0;row<2;row++){
    for(let col=0;col<4;col++){
      box(windowMat,-1.45+col*0.96,4.02+row*0.44,12.09,0.34,0.19,0.035);
    }
  }
  // Funnel with the reference's navy/yellow bands and red T insignia.
  cylinder(white,0,7.15,15.10,0.82,0.98,2.05,12);
  cylinder(blue,0,7.55,15.10,0.91,0.91,0.30,12);
  cylinder(yellow,0,7.80,15.10,0.92,0.92,0.12,12);
  cylinder(blue,0,8.00,15.10,0.84,0.84,0.20,12);
  cylinder(dark,0,8.28,15.10,0.60,0.72,0.38,10);
  box(red,0.48,7.05,14.61,0.13,0.75,0.07);
  box(red,0.67,7.34,14.61,0.52,0.13,0.07);
  // Radar mast, antennae and bridge roof aerials.
  cylinder(white,0,7.35,12.65,0.07,0.09,2.3,8);
  box(white,0,8.15,12.65,1.25,0.10,0.10);
  cylinder(white,0,8.55,12.65,0.035,0.035,0.95,8);
  box(white,0,8.98,12.65,0.8,0.06,0.06);
  for(const side of [-1,1]){
    cylinder(white,side*1.25,6.78,12.45,0.035,0.035,1.2,7);
    sphere(lampMat,side*1.25,7.42,12.45,0.11);
  }

  // Lifeboats, davits and stern mooring drums.
  for(const side of [-1,1]){
    const boat=new THREE.Mesh(new THREE.CapsuleGeometry(0.42,1.12,3,8),red);
    boat.rotation.z=Math.PI/2;boat.position.set(side*2.75,2.55,9.3);ship.add(boat);
    cylinder(whiteShade,side*2.62,2.95,9.3,0.045,0.045,1.35,8);
    cylinder(dark,side*1.45,1.43,16.0,0.24,0.24,0.95,12,Math.PI/2);
    cylinder(deckLight,side*1.45,1.68,16.0,0.10,0.10,0.95,10,Math.PI/2);
  }

  // Stern rudder, propeller shaft and four-blade bronze propeller.
  box(hullRed,0,-0.35,18.05,0.35,1.9,0.45);
  cylinder(gold,0,-1.15,18.35,0.12,0.12,1.4,10,Math.PI/2);
  const propeller=new THREE.Group();
  propeller.position.set(0,-1.22,18.95);
  for(let i=0;i<4;i++){
    const blade=new THREE.Mesh(new THREE.BoxGeometry(0.28,1.02,0.10),gold);
    blade.rotation.z=i*Math.PI/2+0.35;blade.position.y=0.52;propeller.add(blade);
  }
  sphere(gold,0,-1.22,18.95,0.24);ship.add(propeller);

  // Navigation lights and subtle deck lamps, visible in the night scene.
  for(const side of [-1,1]){
    sphere(side===1?red:lampMat,side*2.95,1.42,-14.5,0.13);
    for(const z of [-11,-4,3,10]){
      cylinder(whiteShade,side*2.62,1.48,z,0.025,0.025,0.72,6);
      sphere(lampMat,side*2.62,1.88,z,0.09);
    }
  }
  const beaconPivot=new THREE.Group();
  beaconPivot.name='mf-ship-rotating-beacon';
  beaconPivot.position.set(0,8.72,13.65);
  const beaconBase=new THREE.Mesh(new THREE.CylinderGeometry(0.20,0.24,0.16,12),whiteShade);beaconBase.position.y=0.12;beaconPivot.add(beaconBase);
  const beaconLens=new THREE.Mesh(new THREE.SphereGeometry(0.16,12,8),new THREE.MeshBasicMaterial({color:'#fff2bd'}));beaconLens.position.y=0.32;beaconPivot.add(beaconLens);
  const beaconBeamMaterial=new THREE.MeshBasicMaterial({color:'#dff5ff',transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide});beaconBeamMaterial.name='mf-ship-beacon-beam';
  const beaconBeam=new THREE.Mesh(new THREE.ConeGeometry(0.52,4.2,12,1,true),beaconBeamMaterial);beaconBeam.rotation.z=-Math.PI/2;beaconBeam.position.set(2.05,0.30,0);beaconPivot.add(beaconBeam);ship.add(beaconPivot);
  const beaconLight=new THREE.PointLight('#dff5ff',0,22,2);beaconLight.name='mf-ship-beacon-light';beaconLight.userData.nightIntensity=8;beaconLight.position.set(0,9.05,13.65);ship.add(beaconLight);
  ship.userData.beaconPivot=beaconPivot;
  // Five narrow, gently wavering foam trails fan out behind the stern,
  // matching the separated curved wake lines in the supplied screenshot.
  const wakeBands=[];
  [
    {start:-0.22,end:-5.2,width:0.105,phase:0.25,length:15.5},
    {start:-0.12,end:-3.1,width:0.115,phase:1.55,length:14.2},
    {start:0.00,end:0.0,width:0.095,phase:2.7,length:12.8},
    {start:0.12,end:3.1,width:0.115,phase:3.8,length:14.2},
    {start:0.22,end:5.2,width:0.105,phase:5.1,length:15.5}
  ].forEach(spec=>{
    const segments=48,positions=new Float32Array((segments+1)*2*3),indices=[];
    for(let i=0;i<segments;i++){
      const a=i*2;indices.push(a,a+1,a+2,a+1,a+3,a+2);
    }
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));
    geometry.setIndex(indices);
    const material=new THREE.MeshBasicMaterial({
      color:'#dff5fb',transparent:true,opacity:0.9,
      side:THREE.DoubleSide,depthWrite:false
    });
    const ribbon=new THREE.Mesh(geometry,material);
    ribbon.frustumCulled=false;
    ship.add(ribbon);
    wakeBands.push({ribbon,positions,segments,...spec});
  });
  ship.userData.wakeBands=wakeBands;
  ship.position.set(25,-2.35,-70);
  ship.rotation.y=Math.PI/2;
  ship.userData.isFloatingTanker=true;
  scene.add(ship);
  return ship;
}

export default function ThreeCityPreview({ onSelect, themeMode = 'auto', silent = false, showCompass = true }) {
  const hostRef = useRef(null);
  const compassNeedleRef = useRef(null);
  const [selected, setSelected] = useState(null);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;
  const [isNight,setIsNight] = useState(false);
  const nightRef = useRef(false);
  useEffect(() => {
    const updateTheme = () => {
      if (themeMode === 'night') setIsNight(true);
      else if (themeMode === 'day') setIsNight(false);
      else {
        const hour = Number(new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Tehran',hour:'2-digit',hourCycle:'h23'}).format(new Date()));
        setIsNight(hour >= 19 || hour < 6);
      }
    };
    updateTheme();
    if (themeMode !== 'auto') return undefined;
    const timer = window.setInterval(updateTheme, 60000);
    return () => window.clearInterval(timer);
  }, [themeMode]);
  useEffect(() => { nightRef.current = isNight; }, [isNight]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#8eb6bd');
    scene.fog = new THREE.Fog('#8eb6bd', 115, 245);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance'
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.setSize(host.clientWidth || 800, host.clientHeight || 600);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'none';
    host.appendChild(renderer.domElement);

    const camera = new THREE.OrthographicCamera(-55, 55, 55, -55, 0.1, 500);
    camera.position.set(72, 88, 92);
    camera.lookAt(0, 0, 0);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0, 0);
    controls.enableDamping = true;
    controls.dampingFactor = 0.075;
    controls.enableRotate = true;
    controls.enablePan = true;
    controls.enableZoom = true;
    // Touch: one finger pans the map; two fingers pinch-zoom and twist to rotate.
    // Desktop: left-drag pans, right-drag rotates, wheel zooms.
    controls.touches.ONE = THREE.TOUCH.PAN;
    controls.touches.TWO = THREE.TOUCH.DOLLY_ROTATE;
    controls.mouseButtons.LEFT = THREE.MOUSE.PAN;
    controls.mouseButtons.RIGHT = THREE.MOUSE.ROTATE;
    controls.minPolarAngle = Math.PI / 5.2;
    controls.maxPolarAngle = Math.PI / 2.15;
    controls.minZoom = 0.62;
    controls.maxZoom = 2.3;
    controls.zoomSpeed = 0.8;
    controls.rotateSpeed = 0.55;
    controls.panSpeed = 0.7;
    controls.screenSpacePanning = true;
    controls.update();

    const hemi = new THREE.HemisphereLight('#e5f1ee','#455343',2.1);scene.add(hemi);
    const sun = new THREE.DirectionalLight('#fff0d4',2.4);
    sun.position.set(-48,85,55);scene.add(sun);
    const fill = new THREE.DirectionalLight('#a9d2dc',0.8);
    fill.position.set(55,35,-45);scene.add(fill);

    const oceanMaterial = new THREE.MeshStandardMaterial({ color:'#397b8b', roughness:0.78, metalness:0.08, emissive:'#000000', emissiveIntensity:0 });
    const ocean = new THREE.Mesh(new THREE.PlaneGeometry(360,360),oceanMaterial);
    ocean.rotation.x = -Math.PI / 2;
    ocean.position.y = -2.35;
    scene.add(ocean);

    const islandScale = 0.04;
    const islandPath = [
      [470,105],[650,55,820,105],[1010,50,1190,95],[1380,45,1570,100],
      [1770,55,1940,120],[2290,170,2440,470],[2500,650,2450,850],
      [2510,1040,2455,1240],[2510,1450,2450,1660],[2500,1880,2440,2070],
      [2500,2320,2350,2580],[2240,2800,1980,2920],[1780,3020,1570,2990],
      [1350,3080,1160,3015],[950,3090,770,3015],[500,3060,290,2860],
      [95,2670,145,2420],[80,2200,140,1990],[80,1780,140,1570],
      [75,1360,135,1150],[70,920,150,710],[120,420,300,230],[380,145,470,105]
    ];
    const islandPoints = [];
    // Keep the original shoreline and city geometry in its established position.
    const mapPoint = (x,y) => new THREE.Vector2((1350-y)*islandScale,(x-1300)*islandScale);
    islandPoints.push(mapPoint(470,105));
    let current=[470,105];
    for(let i=1;i<islandPath.length;i++){
      const seg=islandPath[i], control=[seg[0],seg[1]], end=[seg[2],seg[3]];
      for(let step=1;step<=12;step++){
        const t=step/12,mt=1-t;
        islandPoints.push(mapPoint(mt*mt*current[0]+2*mt*t*control[0]+t*t*end[0],mt*mt*current[1]+2*mt*t*control[1]+t*t*end[1]));
      }
      current=end;
    }
    // Give the shoreline a subtle, natural irregularity instead of a uniform rounded bevel.
    const islandCenter = islandPoints.reduce((sum,p)=>sum.add(p),new THREE.Vector2()).multiplyScalar(1/islandPoints.length);
    const organicShorePoints = islandPoints.map(point=>{
      const dx=point.x-islandCenter.x,dz=point.y-islandCenter.y;
      const angle=Math.atan2(dz,dx),radius=Math.hypot(dx,dz);
      const ripple=0.34*Math.sin(angle*7+0.6)+0.20*Math.sin(angle*13-1.1)+0.10*Math.sin(angle*21+0.4);
      return new THREE.Vector2(islandCenter.x+Math.cos(angle)*(radius+ripple),islandCenter.y+Math.sin(angle)*(radius+ripple));
    });
    // Smooth the island perimeter with a closed Catmull-Rom contour before extrusion.
    const shorelineCurve = new THREE.CatmullRomCurve3(
      organicShorePoints.map(p=>new THREE.Vector3(p.x,0,p.y)), true, 'catmullrom', 0.18
    );
    const smoothShore = shorelineCurve.getPoints(Math.max(240,organicShorePoints.length*3)).map(p=>new THREE.Vector2(p.x,p.z));
    const islandShape = new THREE.Shape(smoothShore);
    // Flat-sided extrusion avoids the chunky, scalloped cream-colored bevel.
    const beachGeometry = new THREE.ExtrudeGeometry(islandShape, {
      depth: 1.55, bevelEnabled: false, curveSegments: 12
    });
    beachGeometry.rotateX(-Math.PI / 2);
    const beach = new THREE.Mesh(beachGeometry, new THREE.MeshStandardMaterial({ color: '#cbb58a', roughness: 1 }));
    beach.position.y = -1.7;
    beach.receiveShadow = true;
    scene.add(beach);

    // A narrow, slightly uneven sandy shoreline: land follows the same organic contour.
    const innerIslandPoints = smoothShore.map(point=>{
      const dx=point.x-islandCenter.x,dz=point.y-islandCenter.y;
      const radius=Math.hypot(dx,dz),angle=Math.atan2(dz,dx);
      const inset=1.35+0.22*Math.sin(angle*9+0.8)+0.12*Math.sin(angle*17);
      return new THREE.Vector2(islandCenter.x+Math.cos(angle)*(radius-inset),islandCenter.y+Math.sin(angle)*(radius-inset));
    });
    const landGeometry = new THREE.ExtrudeGeometry(new THREE.Shape(innerIslandPoints), {
      depth: 1.2, bevelEnabled: false, curveSegments: 12
    });
    landGeometry.rotateX(-Math.PI / 2);
    // Procedural grass skin: a repeating, subtle turf texture instead of a flat green fill.
    const grassSize = 128;
    const grassPixels = new Uint8Array(grassSize * grassSize * 4);
    for (let gy = 0; gy < grassSize; gy++) {
      for (let gx = 0; gx < grassSize; gx++) {
        const i = (gy * grassSize + gx) * 4;
        const noise = Math.sin(gx * 1.71 + gy * 0.83) * 5 +
          Math.sin(gx * 0.37 - gy * 1.19) * 4 +
          Math.sin((gx + gy) * 2.43) * 3;
        const blade = ((gx * 13 + gy * 7) % 17 < 3) ? 7 : 0;
        grassPixels[i] = Math.max(0, Math.min(255, 104 + noise + blade));
        grassPixels[i + 1] = Math.max(0, Math.min(255, 137 + noise * 1.25 + blade));
        grassPixels[i + 2] = Math.max(0, Math.min(255, 77 + noise * 0.7));
        grassPixels[i + 3] = 255;
      }
    }
    const grassTexture = new THREE.DataTexture(grassPixels, grassSize, grassSize, THREE.RGBAFormat);
    grassTexture.wrapS = THREE.RepeatWrapping;
    grassTexture.wrapT = THREE.RepeatWrapping;
    grassTexture.repeat.set(0.24, 0.24);
    grassTexture.colorSpace = THREE.SRGBColorSpace;
    grassTexture.magFilter = THREE.LinearFilter;
    grassTexture.minFilter = THREE.LinearMipmapLinearFilter;
    grassTexture.generateMipmaps = true;
    grassTexture.needsUpdate = true;
    const landMaterial = new THREE.MeshStandardMaterial({
      map: grassTexture, color: '#ffffff', roughness: 1
    });
    const land = new THREE.Mesh(landGeometry, landMaterial);
    land.position.y = -1.15;
    land.receiveShadow = true;
    scene.add(land);

    // Dedicated connected mining peninsula: extends from the island's open north-east edge,
    // keeping the entire mountain footprint clear of residential lots.
    const mountainPeninsulaShape = new THREE.Shape();
    mountainPeninsulaShape.moveTo(42,38);
    mountainPeninsulaShape.bezierCurveTo(49,48,57,65,73,78);
    mountainPeninsulaShape.bezierCurveTo(91,91,113,83,119,63);
    mountainPeninsulaShape.bezierCurveTo(125,43,114,19,96,10);
    mountainPeninsulaShape.bezierCurveTo(78,2,57,12,47,25);
    mountainPeninsulaShape.quadraticCurveTo(41,31,42,38);
    const mountainPeninsulaGeometry = new THREE.ExtrudeGeometry(mountainPeninsulaShape,{
      depth:0.42,bevelEnabled:false,curveSegments:20
    });
    mountainPeninsulaGeometry.rotateX(-Math.PI/2);
    const mountainPeninsula = new THREE.Mesh(mountainPeninsulaGeometry,landMaterial);
    mountainPeninsula.position.y=-1.17;
    mountainPeninsula.receiveShadow=true;
    scene.add(mountainPeninsula);

    // Three distinct limestone peaks form one continuous ridge on the dedicated peninsula.
    // The range is moved clear of the homes and the base follows a rounded, non-rectangular footprint.
    const mountainCenter = new THREE.Vector2(77,-55);
    const mountainAxis = new THREE.Vector2(1,0);
    const mountainSide = new THREE.Vector2(0,1);
    const mountainPeaks = [
      {x:-18,z:1.2,height:34,width:8.2,depth:12.5},
      {x:0,z:-1.0,height:43,width:8.8,depth:13.5},
      {x:18,z:1.8,height:36,width:8.0,depth:12.0}
    ];
    // Three smaller foothill ridges create a broad, supported descent for the ore railway.
    const oreFoothills = [
      {x:-8,z:24,height:8.5,width:8,depth:8},
      {x:0,z:32,height:6.0,width:9,depth:9},
      {x:8,z:41,height:3.8,width:9,depth:9}
    ];
    const smoothMountain = (a,b,v) => {
      const t=THREE.MathUtils.clamp((v-a)/(b-a),0,1);
      return t*t*(3-2*t);
    };
    const mountainPoint = (x,z) => new THREE.Vector2(
      mountainCenter.x + mountainAxis.x*x + mountainSide.x*z,
      mountainCenter.y + mountainAxis.y*x + mountainSide.y*z
    );
    const mountainHeightAt = (x,z) => {
      const radial=Math.sqrt((x/31)**2+(z/60)**2);
      const footprint=1-smoothMountain(0.82,1.08,radial);
      const shore=smoothMountain(-27,-9,z);
      const baseY=-2.52+shore*2.62;
      const backbone=4.2*Math.exp(-Math.pow((z-1)/13,2))*Math.exp(-Math.pow(x/29,8));
      let peaks=0;
      mountainPeaks.forEach((p,index)=>{
        const dx=(x-p.x)/p.width;
        const dz=(z-p.z)/p.depth;
        const sharpPeak=Math.exp(-Math.pow(Math.abs(dx),1.65)-Math.pow(Math.abs(dz),1.7));
        const subsidiaryRidge=0.16*Math.exp(-Math.pow((x-p.x- (index-1)*3.2)/4.2,2)-Math.pow((z-p.z+7)/8,2));
        peaks+=p.height*(sharpPeak+subsidiaryRidge);
      });
      let oreRidges=0;
      oreFoothills.forEach(hill=>{
        const dx=(x-hill.x)/hill.width;
        const dz=(z-hill.z)/hill.depth;
        oreRidges+=hill.height*Math.exp(-Math.pow(Math.abs(dx),1.65)-Math.pow(Math.abs(dz),1.7));
      });
      const foothill=2.8*Math.exp(-Math.pow((z-2)/20,2))*Math.exp(-Math.pow(x/33,6));
      const rockRidges=1.0*Math.sin(x*1.16+z*0.52)+0.62*Math.sin(x*2.05-z*1.13)+0.34*Math.cos(z*1.82+x*0.31);
      const relief=backbone+foothill+peaks+oreRidges+rockRidges*(0.35+Math.min(1,(backbone+peaks+oreRidges)/22)*1.5);
      return baseY+Math.max(0,relief)*footprint;
    };

    const mountainColumns=128;
    const mountainRows=184;
    const mountainPositions=[];
    const mountainColors=[];
    const mountainIndices=[];
    const grassColor=new THREE.Color('#607d4f');
    const mossColor=new THREE.Color('#7f9859');
    const limestoneColor=new THREE.Color('#c3b79a');
    const shadowRockColor=new THREE.Color('#626c68');
    const shallowWaterColor=new THREE.Color('#73aeb0');
    const deepWaterColor=new THREE.Color('#397b8b');
    const sandColor=new THREE.Color('#c0b38c');
    const vertexHeight=[];
    for(let row=0;row<mountainRows;row++){
      const z=-30+(row/(mountainRows-1))*92;
      for(let col=0;col<mountainColumns;col++){
        const x=-34+(col/(mountainColumns-1))*68;
        const world=mountainPoint(x,z);
        const radial=Math.sqrt((x/31)**2+(z/60)**2);
        const rawY=mountainHeightAt(x,z);
        const edgeFade=1-smoothMountain(0.88,1.12,radial);
        const y=THREE.MathUtils.lerp(-2.39,rawY,edgeFade);
        mountainPositions.push(world.x,y,world.y);
        vertexHeight.push({x,z,y,world,radial});
      }
    }
    for(let row=0;row<mountainRows-1;row++){
      for(let col=0;col<mountainColumns-1;col++){
        const a=row*mountainColumns+col,b=a+1,c=a+mountainColumns,d=c+1;
        mountainIndices.push(a,c,b,b,c,d);
      }
    }
    vertexHeight.forEach(v=>{
      const dx=(mountainHeightAt(v.x+0.3,v.z)-mountainHeightAt(v.x-0.3,v.z))/0.6;
      const dz=(mountainHeightAt(v.x,v.z+0.3)-mountainHeightAt(v.x,v.z-0.3))/0.6;
      const slope=Math.hypot(dx,dz);
      const localRelief=Math.max(0,v.y-(-2.52+smoothMountain(-27,-9,v.z)*2.62));
      const rockMix=THREE.MathUtils.clamp(Math.max(
        smoothMountain(4,13,localRelief)*0.96,
        smoothMountain(0.48,1.25,slope)*0.82
      ),0,0.98);
      const detail=(Math.sin(v.x*2.2+v.z*0.9)+Math.cos(v.x*0.84-v.z*2.4))*0.5;
      const rock=limestoneColor.clone().lerp(shadowRockColor,0.28+0.17*detail);
      const color=grassColor.clone().lerp(rock,rockMix);
      const mossPatch=Math.sin(v.x*0.46+Math.sin(v.z*0.31)*2.1)*Math.cos(v.z*0.57-v.x*0.17);
      if(localRelief>3 && localRelief<25 && mossPatch>0.12){
        color.lerp(mossColor,0.2+0.2*mossPatch);
      }
      // Smoothly dissolve the rounded seaward toe into sand, shallows and open water.
      const seaMix=smoothMountain(0.82,1.12,v.radial);
      const shoreColor=v.z < -21
        ? deepWaterColor.clone().lerp(shallowWaterColor,smoothMountain(-30,-20,v.z))
        : shallowWaterColor.clone().lerp(sandColor,smoothMountain(-21,-10,v.z));
      color.lerp(shoreColor,seaMix);
      mountainColors.push(color.r,color.g,color.b);
    });
    const mountainGeometry=new THREE.BufferGeometry();
    mountainGeometry.setAttribute('position',new THREE.Float32BufferAttribute(mountainPositions,3));
    mountainGeometry.setAttribute('color',new THREE.Float32BufferAttribute(mountainColors,3));
    mountainGeometry.setIndex(mountainIndices);
    mountainGeometry.computeVertexNormals();
    const mountainMaterial=new THREE.MeshStandardMaterial({
      vertexColors:true,roughness:0.96,metalness:0.01,side:THREE.DoubleSide
    });
    const mountainRange=new THREE.Mesh(mountainGeometry,mountainMaterial);
    mountainRange.name='three-connected-limestone-peaks-with-three-ore-foothills';
    mountainRange.castShadow=true;
    mountainRange.receiveShadow=true;
    scene.add(mountainRange);

    // Three cave-like mine adits with visible ore wagons moving through the mountain.
    const mineStone=new THREE.MeshStandardMaterial({color:'#827d70',roughness:1});
    const mineStoneLight=new THREE.MeshStandardMaterial({color:'#aaa18c',roughness:1});
    const mineStoneShadow=new THREE.MeshStandardMaterial({color:'#514f48',roughness:1});
    const mineDark=new THREE.MeshStandardMaterial({color:'#090f12',roughness:1,side:THREE.DoubleSide});
    const mineRail=new THREE.MeshStandardMaterial({color:'#343b3a',metalness:0.48,roughness:0.72});
    const mineSleeper=new THREE.MeshStandardMaterial({color:'#554735',roughness:1});
    const mineCartMetal=new THREE.MeshStandardMaterial({color:'#493d31',metalness:0.32,roughness:0.82});
    const mineOreMaterial=new THREE.MeshStandardMaterial({color:'#77766d',roughness:1});
    const mineLampMaterial=new THREE.MeshStandardMaterial({color:'#ffd27a',emissive:'#ff9d32',emissiveIntensity:0.85});
    const mineRailZ=17;
    const minePortals=[];
    const mineOreCarts=[];
    mountainPeaks.forEach((peak,index)=>{
      const localX=peak.x;
      const localZ=peak.z+10.8;
      const point=mountainPoint(localX,localZ);
      const portalBase=mountainHeightAt(localX,localZ)-2.65;
      minePortals.push({x:localX,z:localZ,y:portalBase});

      // A deep, dark tunnel throat behind a naturally irregular cave mouth.
      const caveShape=new THREE.Shape();
      caveShape.moveTo(-1.72,0);
      caveShape.lineTo(-1.78,1.05);
      caveShape.quadraticCurveTo(-1.92,1.88,-1.15,2.52);
      caveShape.quadraticCurveTo(-0.45,3.05,0.22,2.91);
      caveShape.quadraticCurveTo(1.15,2.88,1.67,2.18);
      caveShape.quadraticCurveTo(1.94,1.58,1.78,0);
      caveShape.closePath();
      const caveVolume=new THREE.Mesh(
        new THREE.ExtrudeGeometry(caveShape,{depth:5.8,bevelEnabled:false,curveSegments:18}),
        mineDark
      );
      caveVolume.position.set(point.x,portalBase,point.y-5.7);
      caveVolume.castShadow=true;
      scene.add(caveVolume);

      // Jagged boulders form a thick stone rim instead of a clean man-made arch.
      const rimRocks=[
        [-1.9,0.42,0.62],[-1.88,1.35,0.52],[-1.45,2.34,0.58],
        [-0.62,2.88,0.52],[0.42,2.94,0.58],[1.35,2.48,0.62],
        [1.92,1.48,0.54],[1.88,0.42,0.6]
      ];
      rimRocks.forEach(([rx,ry,scale],rockIndex)=>{
        const rock=new THREE.Mesh(
          new THREE.DodecahedronGeometry(scale,1),
          rockIndex%3===0?mineStoneLight:mineStone
        );
        rock.position.set(point.x+rx,portalBase+ry,point.y+0.05+((rockIndex%2)*0.12));
        rock.scale.set(1.08,1.22,0.72);
        rock.rotation.set(0.12*rockIndex,0.31*rockIndex,0.18*(rockIndex%3));
        rock.castShadow=true;
        rock.receiveShadow=true;
        scene.add(rock);
      });
      const caveLintel=new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.78,1),mineStoneShadow
      );
      caveLintel.position.set(point.x,portalBase+2.83,point.y-0.04);
      caveLintel.scale.set(2.15,0.58,0.85);
      caveLintel.castShadow=true;
      scene.add(caveLintel);

      // Warm industrial lamps make the entrance readable against the dark cave interior.
      for(const side of [-1,1]){
        const lamp=new THREE.Mesh(new THREE.SphereGeometry(0.13,10,8),mineLampMaterial);
        lamp.position.set(point.x+side*1.52,portalBase+1.75,point.y+0.42);
        scene.add(lamp);
        const bracket=new THREE.Mesh(new THREE.BoxGeometry(0.12,0.38,0.12),mineRail);
        bracket.position.set(point.x+side*1.52,portalBase+1.48,point.y+0.42);
        scene.add(bracket);
      }

      // Twin rails run from deep inside the cave out to the shared mine railway.
      // Sloped twin-rail branch from this cave down to the shared collector line.
      const branchPoints=[];
      for(let step=0;step<=20;step++){
        const t=step/20;
        const z=localZ+(mineRailZ-localZ)*t;
        const blend=t*t*(3-2*t);
        const railY=THREE.MathUtils.lerp(portalBase+0.12,mountainHeightAt(localX,z)+0.28,blend);
        const p=mountainPoint(localX,z);
        branchPoints.push(new THREE.Vector3(p.x,railY,p.y));
      }
      for(const side of [-1,1]){
        const railPoints=branchPoints.map(p=>new THREE.Vector3(p.x+side*0.62,p.y,p.z));
        const railCurve=new THREE.CatmullRomCurve3(railPoints,false,'centripetal',0.08);
        scene.add(new THREE.Mesh(new THREE.TubeGeometry(railCurve,48,0.105,8,false),mineRail));
      }
      for(let i=1;i<branchPoints.length-1;i+=2){
        const p=branchPoints[i];
        const tie=new THREE.Mesh(new THREE.BoxGeometry(1.72,0.12,0.24),mineSleeper);
        tie.position.set(p.x,p.y-0.13,p.z);
        tie.castShadow=true;
        scene.add(tie);
      }

      // Open-top ore wagon: visible container, four steel wheels and a load of raw rock.
      const cartZ=point.y+1.85;
      const cartT=THREE.MathUtils.clamp((cartZ-localZ)/(mineRailZ-localZ),0,1);
      const cartBlend=cartT*cartT*(3-2*cartT);
      const cartRailY=THREE.MathUtils.lerp(portalBase+0.12,mountainHeightAt(localX,cartZ)+0.28,cartBlend);
      const cartY=cartRailY+0.42;
      const oreCartGroup=new THREE.Group();
      const oreLumps=[];
      const chassis=new THREE.Mesh(new THREE.BoxGeometry(1.82,0.2,2.1),mineCartMetal);
      chassis.position.set(point.x,cartY,cartZ);
      chassis.castShadow=true;
      oreCartGroup.add(chassis);
      const cartFloor=new THREE.Mesh(new THREE.BoxGeometry(1.68,0.12,1.92),mineStoneShadow);
      cartFloor.position.set(point.x,cartY+0.17,cartZ);
      oreCartGroup.add(cartFloor);
      for(const side of [-1,1]){
        const wall=new THREE.Mesh(new THREE.BoxGeometry(0.14,0.82,2.05),mineCartMetal);
        wall.position.set(point.x+side*0.82,cartY+0.52,cartZ);
        wall.castShadow=true;
        oreCartGroup.add(wall);
        const axle=new THREE.Mesh(new THREE.CylinderGeometry(0.11,0.11,1.95,10),mineRail);
        axle.rotation.z=Math.PI/2;
        axle.position.set(point.x,cartY-0.04,cartZ+side*0.66);
        oreCartGroup.add(axle);
      }
      for(const end of [-1,1]){
        const wall=new THREE.Mesh(new THREE.BoxGeometry(1.72,0.82,0.14),mineCartMetal);
        wall.position.set(point.x,cartY+0.52,cartZ+end*0.96);
        wall.castShadow=true;
        oreCartGroup.add(wall);
      }
      for(const wheelX of [-0.68,0.68]){
        for(const wheelZ of [-0.67,0.67]){
          const wheel=new THREE.Mesh(new THREE.CylinderGeometry(0.28,0.28,0.18,12),mineRail);
          wheel.rotation.z=Math.PI/2;
          wheel.position.set(point.x+wheelX,cartY-0.14,cartZ+wheelZ);
          wheel.castShadow=true;
          oreCartGroup.add(wheel);
        }
      }
      for(let ore=0;ore<8;ore++){
        const lump=new THREE.Mesh(new THREE.DodecahedronGeometry(0.28+(ore%3)*0.07,1),mineOreMaterial);
        lump.position.set(
          point.x+((ore%3)-1)*0.42,
          cartY+0.72+(ore%2)*0.13,
          cartZ+(Math.floor(ore/3)-1)*0.48
        );
        lump.scale.set(1.1,0.8,0.95);
        lump.rotation.set(0.2*ore,0.43*ore,0.17*ore);
        lump.castShadow=true;
        oreCartGroup.add(lump);
        oreLumps.push(lump);
      }

      const cartOrigin=new THREE.Vector3(point.x,cartY,cartZ);
      oreCartGroup.children.forEach(child=>child.position.sub(cartOrigin));
      oreCartGroup.position.copy(cartOrigin);
      scene.add(oreCartGroup);
      mineOreCarts.push({group:oreCartGroup,phase:index*2.1,index,start:cartOrigin.clone(),oreLumps});
      
      // Small spoil piles beside the cave mouth.
      for(const side of [-1,1]){
        const heap=new THREE.Mesh(
          new THREE.DodecahedronGeometry(0.72+index*0.06,1),
          new THREE.MeshStandardMaterial({color:side<0?'#77766b':'#9a907a',roughness:1})
        );
        const heapX=localX+side*2.35,heapZ=localZ+2.6;
        const heapPoint=mountainPoint(heapX,heapZ);
        heap.position.set(heapPoint.x,mountainHeightAt(heapX,heapZ)+0.25,heapPoint.y);
        heap.scale.set(1.35,0.72,1.05);
        heap.castShadow=true;
        scene.add(heap);
      }
    });

        // A continuous narrow-gauge ore railway links all three mines along the mountain face.
    const railCurvePoints=[];
    for(let x=-19.5;x<=19.6;x+=1.2){
      const z=mineRailZ+0.12*Math.sin(x*0.12);
      const p=mountainPoint(x,z);
      railCurvePoints.push(new THREE.Vector3(p.x,mountainHeightAt(x,z)+0.28,p.y));
    }
    const railCurve=new THREE.CatmullRomCurve3(railCurvePoints,false,'centripetal',0.15);
    const railLeft=railCurvePoints.map((p,i)=>{
      const before=railCurvePoints[Math.max(0,i-1)],after=railCurvePoints[Math.min(railCurvePoints.length-1,i+1)];
      const tangent=new THREE.Vector2(after.x-before.x,after.z-before.z).normalize();
      return new THREE.Vector3(p.x-tangent.y*0.62,p.y+0.08,p.z+tangent.x*0.62);
    });
    const railRight=railCurvePoints.map((p,i)=>{
      const before=railCurvePoints[Math.max(0,i-1)],after=railCurvePoints[Math.min(railCurvePoints.length-1,i+1)];
      const tangent=new THREE.Vector2(after.x-before.x,after.z-before.z).normalize();
      return new THREE.Vector3(p.x+tangent.y*0.62,p.y+0.08,p.z-tangent.x*0.62);
    });
    scene.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(railLeft),96,0.105,8,false),mineRail));
    scene.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(railRight),96,0.105,8,false),mineRail));
    for(let x=-19.5;x<=19.6;x+=1.8){
      const z=mineRailZ+0.12*Math.sin(x*0.12),p=mountainPoint(x,z);
      const tie=new THREE.Mesh(new THREE.BoxGeometry(1.75,0.12,0.24),mineSleeper);
      tie.position.set(p.x,mountainHeightAt(x,z)+0.12,p.y);
      tie.rotation.y=0;
      tie.castShadow=true;
      scene.add(tie);
    }

    
    // One descending ore line leaves the shared three-mine collector and reaches the loading yard.
    // A long, gently descending switchback runs over three lower foothills.
    // The resulting grade stays comfortably below the requested 150-degree obtuse reference.
    const mineExitLocalPoints=[
      [0,mineRailZ],[-8,24],[0,32],[8,41],[0,50]
    ];
    const mineExitCurve=new THREE.CatmullRomCurve3(
      mineExitLocalPoints.map(([x,z])=>{
        const p=mountainPoint(x,z);
        return new THREE.Vector3(p.x,mountainHeightAt(x,z)+0.42,p.y);
      }),false,'centripetal',0.12
    );
    const exitSamples=mineExitCurve.getPoints(90);
    const exitLeft=[],exitRight=[];
    exitSamples.forEach((p,i)=>{
      const before=exitSamples[Math.max(0,i-1)],after=exitSamples[Math.min(exitSamples.length-1,i+1)];
      const tangent=new THREE.Vector2(after.x-before.x,after.z-before.z).normalize();
      exitLeft.push(new THREE.Vector3(p.x-tangent.y*0.62,p.y,p.z+tangent.x*0.62));
      exitRight.push(new THREE.Vector3(p.x+tangent.y*0.62,p.y,p.z-tangent.x*0.62));
    });
    scene.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(exitLeft),100,0.11,8,false),mineRail));
    scene.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(exitRight),100,0.11,8,false),mineRail));
    for(let i=3;i<exitSamples.length-2;i+=5){
      const p=exitSamples[i],before=exitSamples[i-1],after=exitSamples[i+1];
      const angle=Math.atan2(after.x-before.x,after.z-before.z);
      const sleeper=new THREE.Mesh(new THREE.BoxGeometry(1.85,0.13,0.25),mineSleeper);
      sleeper.position.set(p.x,p.y-0.13,p.z);
      sleeper.rotation.y=angle;
      sleeper.castShadow=true;
      scene.add(sleeper);
    }

    // Ore unloading platform at the foot of the descending line.
    const depotLocal=mountainPoint(0,52.2);
    const depotY=mountainHeightAt(0,52.2);
    const depotPlatform=new THREE.Mesh(
      new THREE.BoxGeometry(13,0.55,9),
      new THREE.MeshStandardMaterial({color:'#77796f',roughness:0.94})
    );
    depotPlatform.position.set(depotLocal.x,depotY-0.38,depotLocal.y+2.2);
    depotPlatform.receiveShadow=true;
    depotPlatform.castShadow=true;
    scene.add(depotPlatform);
    const hopperMaterial=new THREE.MeshStandardMaterial({color:'#555d5d',metalness:0.35,roughness:0.78});
    const hopper=new THREE.Mesh(new THREE.BoxGeometry(4.4,1.8,3.8),hopperMaterial);
    hopper.position.set(depotLocal.x+3.6,depotY+0.75,depotLocal.y+2.2);
    hopper.castShadow=true;
    scene.add(hopper);
    const hopperMouth=new THREE.Mesh(
      new THREE.BoxGeometry(3.1,0.12,2.7),
      new THREE.MeshStandardMaterial({color:'#171d1d',roughness:1})
    );
    hopperMouth.position.set(depotLocal.x+3.6,depotY+1.68,depotLocal.y+2.2);
    scene.add(hopperMouth);
    const unloadingOre=[];
    for(let i=0;i<12;i++){
      const rock=new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.34+(i%3)*0.08,1),
        mineOreMaterial
      );
      const angle=i*2.399;
      const radius=0.45+0.34*Math.sqrt(i);
      rock.position.set(
        depotLocal.x+3.6+Math.cos(angle)*radius,
        depotY+0.7+(i%4)*0.17,
        depotLocal.y+2.2+Math.sin(angle)*radius
      );
      rock.scale.setScalar(0.001);
      rock.castShadow=true;
      scene.add(rock);
      unloadingOre.push(rock);
    }

    // Each mine has its own branch; all three branches merge on the collector,
    // then share the single downhill line to the unloading platform.
    const mineHaulRoutes=mineOreCarts.map(cart=>{
      const peak=mountainPeaks[cart.index];
      const entranceZ=peak.z+10.8+1.85;
      const localRoute=[
        [peak.x,entranceZ],
        [peak.x,mineRailZ],
        [peak.x*0.72,mineRailZ],
        [peak.x*0.35,mineRailZ],
        [0,mineRailZ],
        [-8,24],[0,32],[8,41],[0,50]
      ];
      const points=localRoute.map(([x,z])=>{
        const p=mountainPoint(x,z);
        return new THREE.Vector3(p.x,mountainHeightAt(x,z)+0.42,p.y);
      });
      // Keep the first point exactly at the wagon's current home position.
      points[0].copy(cart.start);
      return new THREE.CatmullRomCurve3(points,false,'centripetal',0.08);
    });
    const mineDispatch={active:0,progress:0,mode:'outbound',unload:0,wait:0};

    // Long Town Hall beach: cover one quarter of the island perimeter, centered on the civic waterfront.
    const townHallWorld = {x:(1350-545)*0.04,z:(1144-1300)*0.04};
    let coveIndex=0, coveDistance=Infinity;
    smoothShore.forEach((point,index)=>{
      const d=point.distanceTo(new THREE.Vector2(townHallWorld.x,townHallWorld.z));
      if(d<coveDistance){coveDistance=d;coveIndex=index;}
    });
    const coveHalfSamples=Math.floor(smoothShore.length/8);
    const coveBoundary=[];
    const covePositions=[];
    const coveIndices=[];
    const crossShoreRows=6;
    const beachReach=13.8;
    const beachY=[-0.025,-0.035,-0.12,-0.42,-1.25,-2.62];
    for(let i=0;i<=coveHalfSamples*2;i++){
      const offset=i-coveHalfSamples;
      const p=smoothShore[(coveIndex+offset+smoothShore.length)%smoothShore.length];
      const dx=p.x-islandCenter.x,dz=p.y-islandCenter.y,len=Math.hypot(dx,dz)||1;
      const nx=dx/len,nz=dz/len;
      const along=i/(coveHalfSamples*2);
      const endFade=THREE.MathUtils.smoothstep(Math.min(along,1-along),0,0.14);
      coveBoundary.push(new THREE.Vector2(p.x,p.y));
      const irregular=0.48*Math.sin(offset*0.17)+0.24*Math.sin(offset*0.39);
      for(let row=0;row<crossShoreRows;row++){
        const t=row/(crossShoreRows-1);
        const naturalWidth=(beachReach+irregular)*endFade;
        const distance=naturalWidth*t;
        // The beach gently sinks below the ocean surface at both ends and along its outer edge.
        const endSink=(1-endFade)*2.58;
        const y=beachY[row]-endSink;
        covePositions.push(p.x+nx*distance,y,p.y+nz*distance);
      }
    }
    for(let i=0;i<coveHalfSamples*2;i++){
      for(let row=0;row<crossShoreRows-1;row++){
        const a=i*crossShoreRows+row,b=a+crossShoreRows;
        coveIndices.push(a,b,a+1,b,b+1,a+1);
      }
    }
    const coveSandGeometry=new THREE.BufferGeometry();
    coveSandGeometry.setAttribute('position',new THREE.Float32BufferAttribute(covePositions,3));
    coveSandGeometry.setIndex(coveIndices);
    coveSandGeometry.computeVertexNormals();
    const coveSand=new THREE.Mesh(coveSandGeometry,new THREE.MeshStandardMaterial({
      color:'#e4c995',roughness:1,side:THREE.DoubleSide
    }));
    coveSand.receiveShadow=true;scene.add(coveSand);

    // Soft, broken foam bands roll slowly from open water toward the sand.
    // Their vertices are updated every frame; no rigid, static geometric stripes.
    const waveBands=[
      {start:10.8,width:0.72,speed:0.34,phase:0.0,opacity:0.44,color:'#d9efdf'},
      {start:8.2,width:0.52,speed:0.29,phase:1.9,opacity:0.58,color:'#eaf4e8'},
      {start:5.7,width:0.34,speed:0.24,phase:3.7,opacity:0.68,color:'#f5f2df'}
    ].map(band=>{
      const positions=new Float32Array(coveBoundary.length*2*3);
      const indices=[];
      for(let i=0;i<coveBoundary.length-1;i++){
        const a=i*2;indices.push(a,a+1,a+2,a+1,a+3,a+2);
      }
      const geometry=new THREE.BufferGeometry();
      geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));
      geometry.setIndex(indices);
      const material=new THREE.MeshStandardMaterial({color:band.color,roughness:0.9,transparent:true,opacity:band.opacity,side:THREE.DoubleSide,depthWrite:false});
      const mesh=new THREE.Mesh(geometry,material);
      mesh.position.y=0.025;scene.add(mesh);
      return {...band,mesh,positions};
    });
    const updateShoreWaves=time=>{
      waveBands.forEach((band,bandIndex)=>{
        const travel=(time*band.speed+band.phase)%(7.2);
        const centerOffset=11.2-travel;
        for(let i=0;i<coveBoundary.length;i++){
          const p=coveBoundary[i];
          const dx=p.x-islandCenter.x,dz=p.y-islandCenter.y,len=Math.hypot(dx,dz)||1;
          const nx=dx/len,nz=dz/len;
          const along=i/(coveBoundary.length-1);
          const broken=(Math.sin(along*19+time*0.48+band.phase)*0.22+
                        Math.sin(along*37-time*0.31+band.phase)*0.10);
          const drift=0.18*Math.sin(along*10+time*0.22+bandIndex);
          const center=centerOffset+broken+drift;
          const half=band.width*(0.68+0.32*Math.sin(along*23+time*0.35+band.phase));
          const left=(i*2)*3,right=(i*2+1)*3;
          band.positions[left]=p.x+nx*(center-half);
          band.positions[left+1]=0;
          band.positions[left+2]=p.y+nz*(center-half);
          band.positions[right]=p.x+nx*(center+half);
          band.positions[right+1]=0;
          band.positions[right+2]=p.y+nz*(center+half);
        }
        band.mesh.geometry.attributes.position.needsUpdate=true;
        band.mesh.geometry.computeVertexNormals();
      });
    };

    const tanker = addOilTanker(scene,false);

    const city = addInstancedCity(scene,false);

    // Randomized, animated street traffic. Vehicles follow real street axes
    // and wrap around their route so the city never looks like a static grid.
    const trafficVehicles = [];
    let randomSeed = 20261215;
    const random = () => {
      randomSeed = (randomSeed * 1664525 + 1013904223) >>> 0;
      return randomSeed / 4294967296;
    };
    const horizontalRoads=[760,1190,1620,2035,2480];
    const verticalRoads=[646,978,1310,1642,1974];
    const routeDefinitions = [];
    // Hard traffic boundary: cars may only occupy the actual island land polygon.
    const isInsideIsland=(x,z)=>{
      let inside=false;
      for(let i=0,j=innerIslandPoints.length-1;i<innerIslandPoints.length;j=i++){
        const a=innerIslandPoints[i],b=innerIslandPoints[j];
        const crosses=((a.y>z)!==(b.y>z))&&(x<(b.x-a.x)*(z-a.y)/(b.y-a.y+1e-9)+a.x);
        if(crosses)inside=!inside;
      }
      return inside;
    };
    horizontalRoads.forEach((y,row)=>{
      routeDefinitions.push({x1:520,y1:y,x2:2100,y2:y,laneSide:1,axis:'mainA',row});
      routeDefinitions.push({x1:2100,y1:y,x2:520,y2:y,laneSide:1,axis:'mainA',row});
    });
    verticalRoads.forEach((x,col)=>{
      routeDefinitions.push({x1:x,y1:620,x2:x,y2:2580,laneSide:1,axis:'mainB',col});
      routeDefinitions.push({x1:x,y1:2580,x2:x,y2:620,laneSide:1,axis:'mainB',col});
    });
    for(let i=routeDefinitions.length-1;i>0;i--){
      const j=Math.floor(random()*(i+1));
      [routeDefinitions[i],routeDefinitions[j]]=[routeDefinitions[j],routeDefinitions[i]];
    }

    // A signalized junction at every crossing of the 5 x 5 street grid.
    // Main-A and Main-B receive alternating green phases; yellow is an all-stop
    // clearance interval so cross traffic never enters a junction together.
    const signalGroup = new THREE.Group();
    signalGroup.name = '25-signalized-intersections';
    const trafficSignals = [];
    const signalHousingMat = new THREE.MeshStandardMaterial({color:'#20252a',roughness:0.72,metalness:0.18});
    const signalPoleMat = new THREE.MeshStandardMaterial({color:'#4d5558',roughness:0.7,metalness:0.35});
    const signalBulbMats = {
      red: new THREE.MeshStandardMaterial({color:'#4b1717',emissive:'#ff1c12',emissiveIntensity:0.08}),
      yellow: new THREE.MeshStandardMaterial({color:'#594516',emissive:'#ffc21a',emissiveIntensity:0.08}),
      green: new THREE.MeshStandardMaterial({color:'#164b2c',emissive:'#25f078',emissiveIntensity:0.08})
    };
    const buildSignalHead=(x,z,rotation=0)=>{
      const post=new THREE.Mesh(new THREE.CylinderGeometry(0.055,0.07,2.45,7),signalPoleMat);
      post.position.set(x,1.65,z);signalGroup.add(post);
      const housing=new THREE.Mesh(new THREE.BoxGeometry(0.42,1.05,0.34),signalHousingMat);
      housing.position.set(x,2.95,z);housing.rotation.y=rotation;signalGroup.add(housing);
      const bulbs={};
      [['red',3.27],['yellow',2.96],['green',2.65]].forEach(([name,y])=>{
        const bulb=new THREE.Mesh(new THREE.SphereGeometry(0.115,10,8),signalBulbMats[name].clone());
        bulb.position.set(x,y,z+0.19);signalGroup.add(bulb);bulbs[name]=bulb;
      });
      return bulbs;
    };
    for(let row=0;row<horizontalRoads.length;row++){
      for(let col=0;col<verticalRoads.length;col++){
        const point=city.toWorld(verticalRoads[col],horizontalRoads[row]);
        const mainABulbs=buildSignalHead(point.x+0.78,point.z+0.78,0);
        const mainBBulbs=buildSignalHead(point.x-0.78,point.z-0.78,Math.PI/2);
        trafficSignals.push({row,col,index:row*verticalRoads.length+col,mainABulbs,mainBBulbs});
      }
    }
    scene.add(signalGroup);
    renderer.domElement.dataset.trafficSignals=String(trafficSignals.length);

    const fallbackTraffic = new THREE.Group();
    fallbackTraffic.name = 'animated-visible-traffic';
    const carPalette = [
      {color:'#f0c94b',emissive:'#6b4a12'},
      {color:'#2678c9',emissive:'#123d69'},
      {color:'#e84b3c',emissive:'#641c16'},
      {color:'#e7e0d1',emissive:'#625b4b'},
      {color:'#3c9b68',emissive:'#174a2d'},
      {color:'#d27b38',emissive:'#623412'},
      {color:'#a9b5c2',emissive:'#46505c'}
    ];
    const glassMaterial = new THREE.MeshStandardMaterial({color:'#526b78',emissive:'#203746',emissiveIntensity:0.08,roughness:0.22,metalness:0.12});
    glassMaterial.name='mf-car-glass';
    const tireMaterial = new THREE.MeshStandardMaterial({color:'#25282b',roughness:0.95});
    const headlampMaterial = new THREE.MeshBasicMaterial({color:'#fff0c4',transparent:true,opacity:0.12});
    headlampMaterial.name='mf-car-headlamp';
    const taillampMaterial = new THREE.MeshBasicMaterial({color:'#ff3028'});

    for (const [routeIndex,definition] of routeDefinitions.entries()) {
      const {x1,y1,x2,y2,laneSide}=definition;
      const a=city.toWorld(x1,y1), b=city.toWorld(x2,y2);
      const dx=b.x-a.x,dz=b.z-a.z;
      const length=Math.hypot(dx,dz)||1;
      const nx=-dz/length,nz=dx/length;
      const laneOffset=laneSide*0.22;
      const route={
        startX:a.x+nx*laneOffset,startZ:a.z+nz*laneOffset,
        endX:b.x+nx*laneOffset,endZ:b.z+nz*laneOffset,
        length,angle:Math.atan2(-dz,dx),axis:definition.axis,
        crossings:[],safeStart:0,safeEnd:1
      };
      // Sample the entire street segment against the island shoreline. Trim
      // any part that reaches water; vehicles are never allowed beyond land.
      const safeSamples=[];
      for(let sample=0;sample<=200;sample++){
        const t=sample/200;
        const px=route.startX+(route.endX-route.startX)*t;
        const pz=route.startZ+(route.endZ-route.startZ)*t;
        if(isInsideIsland(px,pz))safeSamples.push(t);
      }
      if(safeSamples.length<20)continue;
      route.safeStart=Math.max(0,safeSamples[0]+0.006);
      route.safeEnd=Math.min(1,safeSamples[safeSamples.length-1]-0.006);
      if(route.safeEnd-route.safeStart<0.2)continue;
      if(definition.axis==='mainA'){
        verticalRoads.forEach((crossX,col)=>{
          const t=(crossX-definition.x1)/(definition.x2-definition.x1);
          if(t>0.025&&t<0.975)route.crossings.push({t,signalIndex:definition.row*verticalRoads.length+col});
        });
      }else{
        horizontalRoads.forEach((crossY,row)=>{
          const t=(crossY-definition.y1)/(definition.y2-definition.y1);
          if(t>0.025&&t<0.975)route.crossings.push({t,signalIndex:row*verticalRoads.length+definition.col});
        });
      }
      route.crossings.sort((a,b)=>a.t-b.t);
      const count=routeIndex<10?5:4;
      for(let i=0;i<count;i++){
        const car=new THREE.Group();
        const paint=carPalette[Math.floor(random()*carPalette.length)];
        const bodyMaterial=new THREE.MeshStandardMaterial({
          color:paint.color,emissive:paint.emissive,
          emissiveIntensity:0.12,
          roughness:0.52,metalness:0.08
        });
        bodyMaterial.name='mf-car-paint';
        const body=new THREE.Mesh(new THREE.BoxGeometry(2.55,0.68,1.22),bodyMaterial);
        body.position.y=0.62;body.castShadow=true;body.receiveShadow=true;car.add(body);
        const cabin=new THREE.Mesh(new THREE.BoxGeometry(1.34,0.58,1.02),glassMaterial);
        cabin.position.set(-0.08,1.19,0);cabin.castShadow=true;car.add(cabin);
        const wheels=[];
        [-0.78,0.78].forEach(x=>[-0.55,0.55].forEach(z=>{
          const wheel=new THREE.Mesh(new THREE.CylinderGeometry(0.25,0.25,0.18,10),tireMaterial);
          wheel.rotation.x=Math.PI/2;wheel.position.set(x,0.32,z);car.add(wheel);wheels.push(wheel);
        }));
        [-0.43,0.43].forEach(z=>{
          const frontLamp=new THREE.Mesh(new THREE.BoxGeometry(0.12,0.13,0.16),headlampMaterial);
          frontLamp.position.set(1.29,0.66,z);car.add(frontLamp);
          const rearLamp=new THREE.Mesh(new THREE.BoxGeometry(0.12,0.13,0.16),taillampMaterial);
          rearLamp.position.set(-1.29,0.66,z);car.add(rearLamp);
        });
        car.scale.set(0.78,0.9,0.72);
        const progress=route.safeStart+random()*(route.safeEnd-route.safeStart);
        const lateralJitter=(random()-0.5)*0.08;
        car.position.set(
          route.startX+(route.endX-route.startX)*progress+nx*lateralJitter,
          0.94,
          route.startZ+(route.endZ-route.startZ)*progress+nz*lateralJitter
        );
        car.rotation.y=route.angle;
        car.userData.isTrafficVehicle=true;
        car.userData.trafficIndex=trafficVehicles.length;
        car.traverse(part=>{part.renderOrder=10;});
        fallbackTraffic.add(car);
        trafficVehicles.push({car,route,progress,speed:2.4+random()*1.8,wheels,direction:1,routeIndex,stopped:false});
      }
    }
    scene.add(fallbackTraffic);
    renderer.domElement.dataset.trafficVehicles = String(trafficVehicles.length);
    renderer.domElement.setAttribute('data-traffic-moving','pending');

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerStart = null;
    let selectedIndex = null;
    let selectedResidential = null;
    const selectionGlow = new THREE.Group();
    const selectionRing = new THREE.Mesh(
      new THREE.TorusGeometry(1, 0.075, 8, 48),
      new THREE.MeshBasicMaterial({ color: '#38e8f4', transparent: true, opacity: 0.95 })
    );
    selectionRing.rotation.x = -Math.PI / 2;
    selectionGlow.add(selectionRing);
    const selectionCore = new THREE.Mesh(
      new THREE.CircleGeometry(1, 40),
      new THREE.MeshBasicMaterial({ color: '#26dbe9', transparent: true, opacity: 0.13, depthWrite: false })
    );
    selectionCore.rotation.x = -Math.PI / 2;
    selectionCore.position.y = 0.015;
    selectionGlow.add(selectionCore);
    selectionGlow.visible = false;
    scene.add(selectionGlow);

    const clearSelection = () => {
      if (selectedIndex !== null && selectedIndex >= 0 && selectedIndex < city.buildingColors.length) {
        city.buildings.setColorAt(selectedIndex, city.buildingColors[selectedIndex]);
        city.buildings.instanceColor.needsUpdate = true;
      }
      if (selectedResidential) {
        selectedResidential.material.emissive?.set('#000000');
        selectedResidential.material.emissiveIntensity = 0;
      }
      const hadSelection = selectedIndex !== null;
      selectedIndex = null;
      selectedResidential = null;
      selectionGlow.visible = false;
      setSelected(null);
      onSelectRef.current?.(null);
      if (hadSelection) window.dispatchEvent(new CustomEvent('mf-building-deselect'));
    };
    const handleExternalClear = () => clearSelection();
    window.addEventListener('mf-building-clear', handleExternalClear);
    const handlePointerDown = event => {
      pointerStart = {
        x: event.clientX,
        y: event.clientY,
        cameraPosition: camera.position.clone(),
        controlsTarget: controls.target.clone()
      };
    };
    const handlePointerUp = event => {
      if (!pointerStart || Math.hypot(event.clientX - pointerStart.x, event.clientY - pointerStart.y) > 5) {
        pointerStart = null;
        return;
      }
      // A tap is a selection, not a pan. Restore the exact view from pointer-down
      // so OrbitControls damping cannot nudge the camera after a building click.
      camera.position.copy(pointerStart.cameraPosition);
      controls.target.copy(pointerStart.controlsTarget);
      controls.update();
      pointerStart = null;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const buildingHit = raycaster.intersectObject(city.buildings, false)[0];
      const residentialHit = raycaster.intersectObjects(city.residentialMeshes, false)[0];
      const hit = residentialHit && (!buildingHit || residentialHit.distance < buildingHit.distance) ? residentialHit : buildingHit;
      if (!hit) { clearSelection(); return; }
      clearSelection();
      selectedIndex = hit.object.userData.buildingIndex ?? hit.instanceId;
      if (selectedIndex === undefined || selectedIndex === null) { clearSelection(); return; }
      const spec = city.buildingSpecs[selectedIndex];
      const lot = spec?.lot;
      if (hit.object === city.buildings) {
        city.buildings.setColorAt(hit.instanceId, new THREE.Color('#63eaf2'));
        city.buildings.instanceColor.needsUpdate = true;
      } else {
        selectedResidential = hit.object;
        if (hit.object.material.emissive) {
          hit.object.material.emissive.set('#167f91');
          hit.object.material.emissiveIntensity = 0.28;
        }
      }
      const width = spec?.width ?? 5;
      const depth = spec?.depth ?? 5;
      selectionGlow.position.set(lot?.x ?? hit.point.x, 0.82, lot?.z ?? hit.point.z);
      selectionRing.scale.set(Math.max(width, depth) * 0.72, Math.max(width, depth) * 0.72, 1);
      selectionCore.scale.set(Math.max(width, depth) * 0.65, Math.max(width, depth) * 0.65, 1);
      selectionGlow.visible = true;
      const detail = { index: selectedIndex + 1, lotIndex: lot?.index ?? null, type: spec?.type ?? 'building', x: lot?.x ?? hit.point.x, z: lot?.z ?? hit.point.z };
      setSelected(detail.index);
      onSelectRef.current?.(detail);
      window.dispatchEvent(new CustomEvent('mf-building-select', { detail: { ...detail, isNight: nightRef.current } }));
    };
    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointerup', handlePointerUp);

    const resize = () => {
      const width = Math.max(1, host.clientWidth);
      const height = Math.max(1, host.clientHeight);
      const aspect = width / height;
      const frustumHeight = 100;
      camera.left = -frustumHeight * aspect / 2;
      camera.right = frustumHeight * aspect / 2;
      camera.top = frustumHeight / 2;
      camera.bottom = -frustumHeight / 2;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
    };
    resize();
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    observer?.observe(host);
    window.addEventListener('resize', resize);

    const applyNightMode = enabled => {
      const sky=enabled?'#101b31':'#8eb6bd';scene.background.set(sky);scene.fog.color.set(sky);
      scene.fog.near=enabled?105:115;scene.fog.far=enabled?225:245;renderer.toneMappingExposure=enabled?0.92:1.05;
      hemi.color.set(enabled?'#263957':'#e5f1ee');hemi.groundColor.set(enabled?'#101522':'#455343');hemi.intensity=enabled?0.72:2.1;
      sun.color.set(enabled?'#53698d':'#fff0d4');sun.intensity=enabled?0.42:2.4;
      fill.color.set(enabled?'#30466c':'#a9d2dc');fill.intensity=enabled?0.24:0.8;
      oceanMaterial.color.set(enabled?'#102b46':'#397b8b');oceanMaterial.emissive.set(enabled?'#071626':'#000000');oceanMaterial.emissiveIntensity=enabled?0.32:0;
      scene.traverse(object=>{
        const materials=object.material?(Array.isArray(object.material)?object.material:[object.material]):[];
        materials.forEach(material=>{switch(material.name){
          case 'mf-street-lamp':material.color.set(enabled?'#fff0bd':'#e6d7ae');material.emissive.set(enabled?'#ffd36a':'#6d6249');material.emissiveIntensity=enabled?3.2:0.16;break;
          case 'mf-street-light-pool':material.opacity=enabled?0.28:0;break;
          case 'mf-apartment-windows':material.emissive.set(enabled?'#ffbf58':'#000000');material.emissiveIntensity=enabled?0.95:0;break;
          case 'mf-park-lamp':material.color.set(enabled?'#fff0b0':'#b0a77e');material.emissive.set(enabled?'#ffd36a':'#000000');material.emissiveIntensity=enabled?1.8:0;break;
          case 'mf-ship-windows':material.emissive.set(enabled?'#6da4b8':'#07131a');material.emissiveIntensity=enabled?0.65:0.04;break;
          case 'mf-ship-lamps':material.color.set(enabled?'#fff0c1':'#d7d2bd');material.emissive.set(enabled?'#ffd477':'#000000');material.emissiveIntensity=enabled?2.8:0;break;
          case 'mf-car-glass':material.emissiveIntensity=enabled?0.55:0.08;break;
          case 'mf-car-headlamp':material.color.set(enabled?'#fff2bd':'#fff0c4');material.opacity=enabled?1:0.12;break;
          case 'mf-car-paint':material.emissiveIntensity=enabled?1.05:0.12;break;
          case 'mf-neon-purple':material.emissiveIntensity=enabled?3.4:0.12;break;
          case 'mf-neon-blue':material.emissiveIntensity=enabled?3.1:0.08;break;
          case 'mf-ship-beacon-beam':material.opacity=enabled?0.34:0;break;
        }});
        if(object.isPointLight&&object.userData.nightIntensity!==undefined)object.intensity=enabled?object.userData.nightIntensity:0;
        if(object.name==='mf-ship-beacon-light')object.intensity=enabled?8:0;
      });
    };
    applyNightMode(nightRef.current);
    let lastNightApplied=nightRef.current;

    let frame = 0;
    const trafficClock = new THREE.Clock();
    const animate = () => {
      frame = window.requestAnimationFrame(animate);
      const delta=Math.min(trafficClock.getDelta(),0.05);
      if(trafficVehicles.length>0 && trafficClock.getElapsedTime()>0.05) renderer.domElement.setAttribute('data-traffic-moving','true');
      const elapsed=trafficClock.getElapsedTime();
      if(lastNightApplied!==nightRef.current){applyNightMode(nightRef.current);lastNightApplied=nightRef.current;}
      if(tanker.userData.beaconPivot)tanker.userData.beaconPivot.rotation.y=elapsed*1.35;
      // A continuous offshore racetrack: depart beside the mountain range,
      // travel to the far open sea, make a broad moving U-turn, then return.
      // The route stays clear of the island, beach and mountain footprint.
      if(!tanker.userData.voyageRoute){
        tanker.userData.voyageRoute=new THREE.CatmullRomCurve3([
          new THREE.Vector3(25,-2.35,-70),
          new THREE.Vector3(0,-2.35,-70),
          new THREE.Vector3(-42,-2.35,-70),
          new THREE.Vector3(-76,-2.35,-70),
          new THREE.Vector3(-87,-2.35,-76),
          new THREE.Vector3(-87,-2.35,-84),
          new THREE.Vector3(-76,-2.35,-90),
          new THREE.Vector3(-42,-2.35,-90),
          new THREE.Vector3(0,-2.35,-90),
          new THREE.Vector3(25,-2.35,-90),
          new THREE.Vector3(36,-2.35,-84),
          new THREE.Vector3(36,-2.35,-76)
        ],true,'centripetal',0.35);
        tanker.userData.voyageLength=tanker.userData.voyageRoute.getLength();
      }
      const voyage=tanker.userData.voyageRoute;
      const voyageProgress=(elapsed*1.55/tanker.userData.voyageLength)%1;
      const voyagePoint=voyage.getPointAt(voyageProgress);
      const voyageTangent=voyage.getTangentAt(voyageProgress);
      tanker.position.copy(voyagePoint);
      // Keep the bow aligned with the actual travel direction; it turns only
      // while following the wide U-shaped bends, never spins in place.
      tanker.rotation.y=Math.atan2(-voyageTangent.x,-voyageTangent.z);
      tanker.position.y+=Math.sin(elapsed*0.72)*0.035;
      tanker.rotation.z=Math.sin(elapsed*0.53)*0.0012;
      tanker.rotation.x=Math.sin(elapsed*0.61+0.8)*0.001;
      tanker.userData.wakeBands?.forEach(band=>{
        const {positions,segments,start,end,width,phase,length}=band;
        for(let i=0;i<=segments;i++){
          const t=i/segments;
          const z=18.75+t*length;
          const fan=start+(end-start)*t;
          const ripple=Math.sin(t*17-elapsed*1.15+phase)*0.22+
                       Math.sin(t*29+elapsed*0.82+phase)*0.085;
          const center=fan+ripple*Math.sin(Math.PI*(0.12+t*0.88));
          const half=width*(0.82+0.18*Math.sin(t*13-elapsed*1.3+phase)**2);
          const y=1.13+0.018*Math.sin(t*19-elapsed*1.25+phase);
          const left=i*6,right=left+3;
          positions[left]=center-half;positions[left+1]=y;positions[left+2]=z;
          positions[right]=center+half;positions[right+1]=y;positions[right+2]=z;
        }
        band.ribbon.geometry.attributes.position.needsUpdate=true;
        band.ribbon.geometry.computeVertexNormals();
      });
      // Dispatch one ore wagon at a time so the shared junction and downhill line never collide.
      const dispatch=mineDispatch;
      const activeCart=mineOreCarts[dispatch.active];
      const activeRoute=mineHaulRoutes[dispatch.active];
      if(activeCart && activeRoute){
        const haulSpeed=0.075;
        if(dispatch.mode==='outbound'){
          dispatch.progress=Math.min(1,dispatch.progress+delta*haulSpeed);
          const point=activeRoute.getPointAt(dispatch.progress);
          const tangent=activeRoute.getTangentAt(Math.min(0.999,dispatch.progress));
          activeCart.group.position.copy(point);
          activeCart.group.rotation.y=Math.atan2(tangent.x,tangent.z);
          if(dispatch.progress>=1){dispatch.mode='unloading';dispatch.unload=0;}
        }else if(dispatch.mode==='unloading'){
          dispatch.unload=Math.min(1,dispatch.unload+delta*0.42);
          activeCart.group.rotation.z=-0.48*dispatch.unload;
          activeCart.oreLumps.forEach((rock,i)=>{
            const fade=Math.max(0,1-dispatch.unload*1.35);
            rock.scale.setScalar((0.8+(i%3)*0.12)*fade);
          });
          unloadingOre.forEach((rock,i)=>{
            const reveal=Math.min(1,Math.max(0,(dispatch.unload-(i/12)*0.55)*2.2));
            const scale=0.72+((i%3)*0.12);
            rock.scale.set(scale*reveal,scale*reveal,scale*reveal);
          });
          if(dispatch.unload>=1){dispatch.mode='returning';dispatch.progress=1;activeCart.group.rotation.z=0;}
        }else if(dispatch.mode==='returning'){
          dispatch.progress=Math.max(0,dispatch.progress-delta*haulSpeed);
          const point=activeRoute.getPointAt(dispatch.progress);
          const tangent=activeRoute.getTangentAt(Math.max(0.001,dispatch.progress));
          activeCart.group.position.copy(point);
          activeCart.group.rotation.y=Math.atan2(-tangent.x,-tangent.z);
          if(dispatch.progress<=0){
            activeCart.group.position.copy(activeCart.start);
            activeCart.group.rotation.set(0,0,0);
            activeCart.oreLumps.forEach((rock,i)=>rock.scale.setScalar(0.8+(i%3)*0.12));
            dispatch.active=(dispatch.active+1)%mineOreCarts.length;
            dispatch.progress=0;
            dispatch.mode='outbound';
          }
        }
      }
      const cycleLength=24;
      const signalState=(axis,index)=>{
        const phase=(elapsed+(index%5)*1.35+Math.floor(index/5)*0.85)%cycleLength;
        if(axis==='mainA') return phase<9?'green':phase<11?'yellow':'red';
        return phase>=13&&phase<22?'green':phase>=22?'yellow':'red';
      };
      trafficSignals.forEach(signal=>{
        const aState=signalState('mainA',signal.index);
        const bState=signalState('mainB',signal.index);
        const paintBulbs=(bulbs,state)=>{
          Object.entries(bulbs).forEach(([name,bulb])=>{
            const active=name===state;
            bulb.material.emissiveIntensity=active?(nightRef.current?3.4:2.1):0.06;
            bulb.material.color.set(active?(name==='red'?'#ff3328':name==='yellow'?'#ffd33d':'#39f58a'):'#292d30');
          });
        };
        paintBulbs(signal.mainABulbs,aState);
        paintBulbs(signal.mainBBulbs,bState);
      });

      // Advance vehicles toward their next junction. Red and yellow mean stop
      // before the stop line; green releases the lead car and its queued followers.
      trafficVehicles.forEach(vehicle=>{
        const {car,route,wheels}=vehicle;
        let nextProgress=vehicle.progress+(vehicle.speed*delta/route.length);
        if(nextProgress>route.safeEnd)nextProgress=route.safeStart;
        let stopAt=null;
        for(const crossing of route.crossings){
          if(crossing.t>=vehicle.progress-0.002){
            const state=signalState(route.axis,crossing.signalIndex);
            if(state!=='green'){
              stopAt=crossing.t-1.35/route.length;
              break;
            }
            // A green light allows this vehicle to pass this junction.
            if(crossing.t>vehicle.progress+0.015) break;
          }
        }
        if(stopAt!==null && nextProgress>stopAt){
          nextProgress=Math.max(vehicle.progress,stopAt);
          vehicle.stopped=true;
        }else vehicle.stopped=false;
        vehicle.nextProgress=nextProgress;
      });

      // Maintain a safe following distance. Cars on the same lane queue in
      // order behind the lead vehicle instead of overlapping at a red signal.
      const byRoute=new Map();
      trafficVehicles.forEach(vehicle=>{
        if(!byRoute.has(vehicle.route))byRoute.set(vehicle.route,[]);
        byRoute.get(vehicle.route).push(vehicle);
      });
      byRoute.forEach(group=>{
        group.forEach(vehicle=>{vehicle.progress=vehicle.nextProgress;});
        group.sort((a,b)=>a.progress-b.progress);
        const gap=2.35/group[0].route.length;
        for(let pass=0;pass<2;pass++){
          for(let i=group.length-1;i>0;i--){
            const front=group[i],behind=group[i-1];
            if(front.progress-behind.progress<gap) behind.progress=Math.max(group[0].route.safeStart,front.progress-gap);
          }
        }
        // Do not let the leading car wrap into a car that is still near route start.
        const first=group[0],last=group[group.length-1];
        if(first.progress+1-last.progress<gap) last.progress=Math.max(first.progress,last.progress-gap);
      });
      trafficVehicles.forEach(vehicle=>{
        if(vehicle.progress<vehicle.nextProgress-0.00001)vehicle.stopped=true;
      });
      let stoppedCount=0;
      trafficVehicles.forEach(vehicle=>{
        const {car,route,wheels}=vehicle;
        const t=vehicle.progress;
        car.position.x=route.startX+(route.endX-route.startX)*t;
        car.position.y=0.94;
        car.position.z=route.startZ+(route.endZ-route.startZ)*t;
        if(vehicle.stopped)stoppedCount++;
        wheels.forEach(wheel=>{wheel.rotation.z-=vehicle.stopped?0:vehicle.speed*delta*1.7;});
      });
      renderer.domElement.setAttribute('data-traffic-stopped',String(stoppedCount));
      renderer.domElement.setAttribute('data-traffic-progress',trafficVehicles.reduce((total,vehicle)=>total+vehicle.progress,0).toFixed(5));
      renderer.domElement.setAttribute('data-signal-phase',signalState('mainA',0));
      controls.update();
      if(compassNeedleRef.current){
        const heading=-controls.getAzimuthalAngle()*180/Math.PI;
        compassNeedleRef.current.style.transform=`rotate(${heading}deg)`;
      }
      if (selectionGlow.visible) selectionRing.material.opacity = 0.78 + Math.sin(performance.now() * 0.004) * 0.17;
      updateShoreWaves(performance.now() * 0.001);
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      window.cancelAnimationFrame(frame);
      observer?.disconnect();
      window.removeEventListener('resize', resize);
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('mf-building-clear', handleExternalClear);
      controls.dispose();
      scene.traverse(object => {
        if (object.geometry) object.geometry.dispose();
        if (object.material) {
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          materials.forEach(material => material.dispose());
        }
      });
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return (
    <section style={{ position: 'absolute', inset: 0, overflow: 'hidden', background: isNight?'#101b31':'#8eb6bd' }}>
      <div ref={hostRef} aria-label="Interactive Three.js isometric city map" style={{ position: 'absolute', inset: 0 }} />
      {showCompass && (
      <div aria-label="قطب‌نما" title="جهت شمال؛ ساحل در سمت شمال نقشه است" style={{position:'absolute',top:14,right:14,zIndex:9,width:46,height:50,borderRadius:0,border:'none',background:'transparent',backdropFilter:'none',WebkitBackdropFilter:'none',boxShadow:'none',display:'flex',alignItems:'center',justifyContent:'center',pointerEvents:'none',color:'#fff4d6',fontFamily:'inherit'}}>
        <div style={{width:50,height:46,display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',gap:1,transform:'rotate(90deg)',transformOrigin:'center'}}>

        <span style={{fontSize:7,fontWeight:900,letterSpacing:1.1,lineHeight:1,textShadow:'0 1px 3px #0008'}}>N</span>
        <div style={{width:24,height:24,borderRadius:'50%',border:'1px solid rgba(255,255,255,0.45)',background:'rgba(8,20,32,0.32)',display:'flex',alignItems:'center',justifyContent:'center',position:'relative',boxShadow:'inset 0 1px 4px #0005'}}>
          <div ref={compassNeedleRef} style={{position:'absolute',inset:0,display:'flex',alignItems:'center',justifyContent:'center',transition:'transform 90ms linear'}}>
            <div style={{position:'absolute',top:2,width:0,height:0,borderLeft:'4px solid transparent',borderRight:'4px solid transparent',borderBottom:'9px solid #ff665f',filter:'drop-shadow(0 1px 2px #0008)'}} />
            <div style={{position:'absolute',bottom:2,width:0,height:0,borderLeft:'4px solid transparent',borderRight:'4px solid transparent',borderTop:'9px solid #f4e8c9',filter:'drop-shadow(0 1px 2px #0008)'}} />
            <div style={{width:4,height:4,borderRadius:'50%',background:'#fff5dc',border:'1px solid #253548',zIndex:1}} />
          </div>
        </div>
        <span style={{fontSize:6,fontWeight:800,letterSpacing:0.9,lineHeight:1,opacity:0.88}}>S</span>
        </div>
      </div>
      )}
      {!silent && <GameAudio isNight={isNight} />}
    </section>
  );
}
