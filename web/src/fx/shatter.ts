// The screen breaking in 3D: the picture of the screen is cut into thick glass pieces that catch
// the light, cracks for a moment, then falls away into the dark.
// three.js is heavy, so this file is only loaded when it is needed (see DeathMoment).
import {
  ACESFilmicToneMapping,
  AmbientLight,
  CanvasTexture,
  Color,
  DirectionalLight,
  ExtrudeGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Scene,
  Shape,
  SRGBColorSpace,
  Vector2,
  WebGLRenderer,
} from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { breakScreen, seeded } from "./shards";

// The moment of the hit, when the cracked pieces start to fall, and when it is all over (seconds).
export const HIT = 0.16;
const FALL = 1.2;
export const SHATTER_SECONDS = 2.5;

// The slowest average frame (ms) the rehearsal may take. Slower devices get the simple moment.
const SLOWEST_FRAME_MS = 30;

// Prepared once, early, so the moment of death does not stutter.
let renderer: WebGLRenderer | null = null;
let environment: ReturnType<PMREMGenerator["fromScene"]> | null = null;
let ready: boolean | null = null;

// Sets up the renderer, then plays the break once off screen: this compiles the shaders ahead of
// time and measures how fast this device draws it. Returns false if the device is too slow.
// Adding ?glass to the address skips the speed test, for checking the effect on a slow machine.
export function prepareShatter(): boolean {
  if (ready !== null) return ready;
  try {
    renderer = new WebGLRenderer({ antialias: true, alpha: false });
    renderer.outputColorSpace = SRGBColorSpace;
    renderer.toneMapping = ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    const pmrem = new PMREMGenerator(renderer);
    environment = pmrem.fromScene(new RoomEnvironment(), 0.04);
    pmrem.dispose();
    const forced = new URLSearchParams(window.location.search).has("glass");
    ready = forced || rehearse() <= SLOWEST_FRAME_MS;
  } catch {
    ready = false;
  }
  if (!ready) {
    renderer?.dispose();
    renderer = null;
  }
  return ready;
}

// Draws a few frames of a break into a blank picture and returns the average time of one frame.
function rehearse(): number {
  const blank = document.createElement("canvas");
  blank.width = 64;
  blank.height = 64;
  const scene = build(blank, 1);
  const gl = renderer!.getContext();
  const pixel = new Uint8Array(4);
  // The first frame compiles the shaders and is not counted.
  scene.render(HIT + 0.3);
  gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
  const frames = 4;
  const start = performance.now();
  for (let i = 0; i < frames; i++) {
    scene.render(HIT + 0.3 + i * 0.4);
    // Reading a pixel waits until the frame is really drawn.
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
  }
  const average = (performance.now() - start) / frames;
  scene.dispose();
  return average;
}

const ease = (t: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);

// Breaks the given picture of the screen. Returns the canvas to show and a way to stop.
export function shatter(
  picture: HTMLCanvasElement,
  seed: number,
): { canvas: HTMLCanvasElement; stop: () => void } | null {
  if (!prepareShatter() || !renderer) return null;
  const scene = build(picture, seed);
  let frame = 0;
  const start = performance.now();
  const loop = (now: number) => {
    const t = (now - start) / 1000;
    scene.render(t);
    if (t < SHATTER_SECONDS) frame = requestAnimationFrame(loop);
  };
  scene.render(0);
  frame = requestAnimationFrame(loop);

  const canvas = renderer.domElement;
  return {
    canvas,
    stop: () => {
      cancelAnimationFrame(frame);
      scene.dispose();
      canvas.remove();
    },
  };
}

function getRenderer(): WebGLRenderer {
  if (!renderer) throw new Error("The renderer is not ready.");
  return renderer;
}

// Builds the scene of a picture cut into glass. render(t) draws it t seconds after the start.
function build(picture: HTMLCanvasElement, seed: number) {
  const renderer = getRenderer();
  const width = window.innerWidth;
  const height = window.innerHeight;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height);

  // One unit is the width of the screen.
  const W = 1;
  const H = height / width;
  const scene = new Scene();
  scene.background = new Color(0x050202);
  scene.environment = environment!.texture;
  const fov = 30;
  const camera = new PerspectiveCamera(fov, width / height, 0.01, 50);
  camera.position.set(0, 0, H / 2 / Math.tan(((fov / 2) * Math.PI) / 180));
  const light = new DirectionalLight(0xffffff, 2.2);
  light.position.set(-0.6, 1.2, 1.4);
  scene.add(light, new AmbientLight(0xffffff, 0.35));
  const glow = new Mesh(new PlaneGeometry(6, 8), new MeshBasicMaterial({ color: 0x050101 }));
  glow.position.z = -1.2;
  scene.add(glow);

  const texture = new CanvasTexture(picture);
  texture.colorSpace = SRGBColorSpace;
  const intact = new Mesh(new PlaneGeometry(W, H), new MeshBasicMaterial({ map: texture }));
  scene.add(intact);
  const face = new MeshPhysicalMaterial({
    map: texture,
    roughness: 0.12,
    metalness: 0,
    clearcoat: 1,
    clearcoatRoughness: 0.03,
    envMapIntensity: 0.55,
  });
  const edge = new MeshPhysicalMaterial({
    color: 0xd6efe8,
    roughness: 0.04,
    metalness: 0,
    envMapIntensity: 2.2,
    emissive: 0x1d2a27,
  });

  const random = seeded(seed);
  const impact: [number, number] = [(random() - 0.5) * 0.4 * W, (random() * 0.5 - 0.05) * H * 0.5];
  const depth = 0.006;
  const pieces = breakScreen(W, H, impact, seed).map((cell) => {
    const cx = cell.reduce((sum, p) => sum + p[0], 0) / cell.length;
    const cy = cell.reduce((sum, p) => sum + p[1], 0) / cell.length;
    // A hair of space between the pieces, so the cracks catch the light.
    const shape = new Shape(
      cell.map(([x, y]) => {
        const dx = x - cx;
        const dy = y - cy;
        const length = Math.hypot(dx, dy) || 1;
        return new Vector2(x - cx - (dx / length) * 0.0018, y - cy - (dy / length) * 0.0018);
      }),
    );
    const geometry = new ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: true,
      bevelThickness: 0.0015,
      bevelSize: 0.0012,
      bevelSegments: 2,
    });
    geometry.translate(0, 0, -depth);
    // The screen is painted on each piece where it was.
    const position = geometry.attributes.position;
    const uv = geometry.attributes.uv;
    for (let i = 0; i < position.count; i++) {
      uv.setXY(i, (position.getX(i) + cx + W / 2) / W, (position.getY(i) + cy + H / 2) / H);
    }
    const mesh = new Mesh(geometry, [face, edge]);
    mesh.position.set(cx, cy, 0);
    mesh.visible = false;
    scene.add(mesh);
    const distance = Math.min(
      1,
      Math.hypot(cx - impact[0], cy - impact[1]) / (0.9 * Math.max(W, H)),
    );
    const direction = Math.atan2(cy - impact[1], cx - impact[0]);
    const near = 1.2 - distance;
    return {
      mesh,
      cx,
      cy,
      direction,
      // Cracked: pushed in near the hit, every piece tilted a little differently.
      tilt: [
        (random() - 0.5) * 0.09 * near,
        (random() - 0.5) * 0.09 * near,
        (random() - 0.5) * 0.02,
      ],
      push: -0.012 * Math.pow(1 - distance, 2),
      // Falling: out from the hit, towards you, then down, spinning.
      delay: FALL + distance * 0.45 + random() * 0.12,
      velocity: [
        Math.cos(direction) * (0.15 + random() * 0.25),
        Math.sin(direction) * 0.1 + 0.1 + random() * 0.2,
        0.35 + random() * 0.5,
      ],
      spin: [(random() - 0.5) * 9, (random() - 0.5) * 9, (random() - 0.5) * 4],
    };
  });

  const render = (t: number) => {
    const crack = ease((t - HIT) / 0.06);
    intact.visible = t < HIT;
    for (const piece of pieces) {
      piece.mesh.visible = t >= HIT;
      let x = piece.cx + Math.cos(piece.direction) * 0.0015 * crack;
      let y = piece.cy + Math.sin(piece.direction) * 0.0015 * crack;
      let z = piece.push * crack;
      let [rx, ry, rz] = piece.tilt.map((value) => value * crack);
      const falling = t - piece.delay;
      if (falling > 0) {
        x += piece.velocity[0] * falling;
        y += piece.velocity[1] * falling - 2.6 * falling * falling;
        z += piece.velocity[2] * falling;
        rx += piece.spin[0] * falling;
        ry += piece.spin[1] * falling;
        rz += piece.spin[2] * falling;
      }
      piece.mesh.position.set(x, y, z);
      piece.mesh.rotation.set(rx, ry, rz);
    }
    // The phone jolts at the hit.
    const shake = t > HIT ? Math.exp(-(t - HIT) * 14) * 0.012 : 0;
    camera.position.x = Math.sin(t * 90) * shake;
    camera.position.y = Math.cos(t * 77) * shake;
    (glow.material as MeshBasicMaterial).color.setRGB(
      0.012 + 0.03 * ease((t - 1.3) / 0.9),
      0.002,
      0.001,
    );
    renderer.render(scene, camera);
  };

  return {
    render,
    dispose: () => {
      scene.traverse((object) => {
        if (object instanceof Mesh) object.geometry.dispose();
      });
      [face, edge].forEach((material) => material.dispose());
      texture.dispose();
    },
  };
}
