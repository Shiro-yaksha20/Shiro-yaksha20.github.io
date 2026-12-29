// One WebGL renderer shared by every object. Each frame is copied into a plain
// canvas inside the page, so objects scroll with their text and never drift.
import * as THREE from "three";
import { builders, materials } from "./scenes.js";

const FOV = 26;

export function createStages(elements) {
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.VSMShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.setScissorTest(true);
  const pmrem = new THREE.PMREMGenerator(renderer);
  // What the objects reflect: a lavender room with one tall window and a lamp
  const room = new THREE.Scene();
  room.background = new THREE.Color("#b9a9d6");
  [["#ffffff", 7, [4, 9, 1], [-7, 3, 5]], ["#efe6ff", 3.5, [8, 3, 1], [2, 8, 3]], ["#8069ab", 1, [14, 1, 14], [0, -5, 0]]].forEach(([color, power, size, at]) => {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(...size), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power) }));
    panel.position.set(...at);
    panel.lookAt(0, 0, 0);
    room.add(panel);
  });
  const environment = pmrem.fromScene(room, 0.03).texture;
  const scheme = matchMedia("(prefers-color-scheme: dark)");
  let shared = materials(scheme.matches);
  const buffer = new THREE.Vector2();

  const stages = elements.map((el) => {
    const canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    const stage = { el, canvas, ctx: canvas.getContext("2d"), p: 0, tilt: 0, dirty: true, visible: false, ready: false };
    stage.camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 60);
    build(stage);
    return stage;
  });

  function build(stage) {
    const scene = new THREE.Scene();
    scene.environment = environment;
    scene.environmentIntensity = scheme.matches ? 0.55 : 0.8;
    stage.model = builders[stage.el.dataset.scene](shared, () => { stage.dirty = true; });
    const wall = new THREE.Mesh(
      new THREE.PlaneGeometry(40, 40),
      new THREE.ShadowMaterial({ color: scheme.matches ? "#08060d" : "#3f2d61", opacity: scheme.matches ? 0.55 : 0.3 }),
    );
    wall.position.z = stage.model.wall ?? -1.2;
    wall.receiveShadow = true;
    const key = new THREE.DirectionalLight("#ffffff", scheme.matches ? 2.2 : 2.6);
    key.position.set(-3.2, 4.6, 7);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.radius = 7;
    key.shadow.blurSamples = 14;
    key.shadow.bias = -0.0006;
    Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 18 });
    scene.add(wall, key, stage.model.object);
    stage.scene = scene;
    stage.dirty = true;
  }

  function resize(stage) {
    const { width, height } = stage.el.getBoundingClientRect();
    const dpr = Math.min(devicePixelRatio, 2);
    const w = Math.round(width * dpr);
    const h = Math.round(height * dpr);
    if (!w || !h || (stage.canvas.width === w && stage.canvas.height === h)) return;
    stage.canvas.width = w;
    stage.canvas.height = h;
    const { camera, model } = stage;
    camera.aspect = w / h;
    const tan = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    camera.position.z = Math.max(model.h / 2 / tan, model.w / 2 / tan / camera.aspect) + 0.6;
    camera.updateProjectionMatrix();
    stage.dirty = true;
  }

  function draw(stage) {
    resize(stage);
    const { canvas, ctx, model, scene, camera } = stage;
    if (!stage.dirty || !canvas.width) return;
    renderer.getSize(buffer);
    if (buffer.x < canvas.width || buffer.y < canvas.height) {
      renderer.setSize(Math.max(buffer.x, canvas.width), Math.max(buffer.y, canvas.height), false);
      renderer.getSize(buffer);
    }
    model.update(stage.p);
    model.object.rotation.y += stage.tilt;
    renderer.setViewport(0, buffer.y - canvas.height, canvas.width, canvas.height);
    renderer.setScissor(0, buffer.y - canvas.height, canvas.width, canvas.height);
    renderer.render(scene, camera);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(renderer.domElement, 0, 0, canvas.width, canvas.height, 0, 0, canvas.width, canvas.height);
    stage.dirty = false;
    if (!stage.ready) {
      stage.ready = true;
      stage.el.append(canvas);
      stage.el.classList.add("live");
    }
  }

  // One drawing per frame at most for objects not on screen yet
  const near = new IntersectionObserver((entries) => {
    for (const e of entries) stages.find((s) => s.el === e.target).visible = e.isIntersecting;
  }, { rootMargin: "30% 0px" });
  stages.forEach((s) => near.observe(s.el));

  scheme.addEventListener("change", () => {
    shared = materials(scheme.matches);
    stages.forEach(build);
  });

  return {
    stages,
    frame() { for (const s of stages) if (s.visible) draw(s); },
  };
}
