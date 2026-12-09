import * as THREE from 'three';
const [cx,cy,cz,tx,ty,tz,fov] = JSON.parse(process.argv[2]);
const pts = JSON.parse(process.argv[3]);
const c = new THREE.PerspectiveCamera(fov, 9/16, .1, 500); c.position.set(cx,cy,cz); c.lookAt(tx,ty,tz); c.updateMatrixWorld(); c.updateProjectionMatrix();
for (const [n,x,y,gy] of pts) { const p = new THREE.Vector3(x,y,.5).unproject(c); const d = p.sub(c.position).normalize(); const s = (gy - cy)/d.y; const w = c.position.clone().add(d.multiplyScalar(s)); console.log(n.padEnd(10), w.x.toFixed(2), w.z.toFixed(2), 'dist', s.toFixed(2)); }
