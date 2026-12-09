import * as THREE from 'three';
const [cx,cy,cz,tx,ty,tz,fov] = JSON.parse(process.argv[2]);
const pts = JSON.parse(process.argv[3]);
const c = new THREE.PerspectiveCamera(fov, 9/16, .1, 500); c.position.set(cx,cy,cz); c.lookAt(tx,ty,tz); c.updateMatrixWorld(); c.updateProjectionMatrix();
for (const [n,x,y,z] of pts) { const p = new THREE.Vector3(x,y,z).project(c); console.log(n.padEnd(10), p.x.toFixed(2), p.y.toFixed(2)); }
