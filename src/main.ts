import * as THREE from 'three';
import './style.css'

const app = document.querySelector<HTMLDivElement>('#app');
if (!app) {
    throw new Error('#app element not found');
}

const scene = new THREE.Scene
scene.background = new THREE.Color('#0e1018')

const camera = new THREE.PerspectiveCamera(
    45,
    window.innerWidth / window.innerHeight,
    0.1,
    100
);
camera.position.z = 5;

const renderer = new THREE.WebGLRenderer({ antialias: true});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
app.appendChild(renderer.domElement);

const textCanvas = document.createElement('canvas');
textCanvas.width = 512;
textCanvas.height = 256;

const ctx = textCanvas.getContext('2d');
if (ctx) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 96px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('test', textCanvas.width / 2, textCanvas.height / 2);
}

const texture = new THREE.CanvasTexture(textCanvas);
const geometry = new THREE.PlaneGeometry(3, 1.5)
const material = new THREE.MeshBasicMaterial({
    map: texture,
    transparent: true,
});
const labelMesh = new THREE.Mesh(geometry, material);
scene.add(labelMesh);

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight)
});

function animate() {
    requestAnimationFrame(animate);
    renderer.render(scene, camera);

}

animate();