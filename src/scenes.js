// The 3D objects. Each one hangs in front of the page, which acts as the wall
// behind it and catches its shadow. An object gets `update(p)`, p from 0 to 1.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";
import { SVGLoader } from "three/addons/loaders/SVGLoader.js";
import kanji from "./kanji.json";

const { lerp, clamp } = THREE.MathUtils;
const smooth = (p, a, b) => THREE.MathUtils.smoothstep(p, a, b);
const loader = new THREE.TextureLoader();

const texture = (file, onLoad) => {
  const t = loader.load(`images/${file}`, onLoad);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};

const box = (w, h, d, material, r = 0.03) => {
  const mesh = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 4, Math.min(r, d / 2.01)), material);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
};

const plane = (w, h, map) =>
  new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, toneMapped: false }));

// A sheet of paper: printed front that takes shadows, plain back
const paper = (w, h, map, m) => {
  const g = new THREE.Group();
  const front = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: "#ffffff", emissiveIntensity: 0.62, color: "#a8a8a8", roughness: 1, envMapIntensity: 0.5 }),
  );
  front.receiveShadow = true;
  front.position.z = 0.014;
  g.add(box(w, h, 0.02, m.paper, 0.006), front);
  return g;
};

// Text drawn once onto a texture, so it turns with the object it is on
const lettering = (w, h, draw) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};

const FONT = '"Zen Kaku Gothic New", sans-serif';

export const materials = (dark) => ({
  lacquer: new THREE.MeshPhysicalMaterial({ color: dark ? "#b5a6d3" : "#7a6a9c", roughness: 0.5, clearcoat: 0.7, clearcoatRoughness: 0.22 }),
  body: new THREE.MeshPhysicalMaterial({ color: dark ? "#5b5070" : "#3d354e", roughness: 0.5, clearcoat: 0.4, clearcoatRoughness: 0.4 }),
  pale: new THREE.MeshStandardMaterial({ color: dark ? "#d3cbe0" : "#dad3e6", roughness: 0.55 }),
  mid: new THREE.MeshStandardMaterial({ color: dark ? "#8b7da6" : "#9688b0", roughness: 0.5 }),
  metal: new THREE.MeshStandardMaterial({ color: "#d8d2e4", roughness: 0.28, metalness: 0.9 }),
  paper: new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.9 }),
  hole: new THREE.MeshStandardMaterial({ color: "#1b1724", roughness: 0.9 }),
});

// The name: 夜叉, cut from lacquered wood
function name(m) {
  const g = new THREE.Group();
  [["夜", 0.98], ["叉", -0.98]].forEach(([char, y]) => {
    const { paths } = new SVGLoader().parse(`<svg><path d="${kanji[char]}"/></svg>`);
    const shapes = paths.flatMap((p) => p.toShapes(true));
    let geo = new THREE.ExtrudeGeometry(shapes, { depth: 105, bevelEnabled: true, bevelThickness: 8, bevelSize: 5, bevelSegments: 4, curveSegments: 24 });
    geo.scale(0.002, -0.002, 0.002);
    // Flipping y turns the faces inside out, so flip their winding back
    const p = geo.attributes.position.array;
    for (let i = 0; i < p.length; i += 9) for (let k = 0; k < 3; k++) [p[i + k], p[i + 6 + k]] = [p[i + 6 + k], p[i + k]];
    geo = toCreasedNormals(geo, 0.7);
    geo.center();
    const mesh = new THREE.Mesh(geo, m.lacquer);
    mesh.position.y = y;
    mesh.castShadow = mesh.receiveShadow = true;
    g.add(mesh);
  });
  return {
    object: g, w: 2.7, h: 4.5, wall: -0.75,
    update(p) {
      g.rotation.y = lerp(-0.62, 0.75, p);
      g.rotation.x = lerp(0.06, -0.1, p);
      g.children[0].position.x = lerp(0, 0.12, p);
      g.children[1].position.x = lerp(0, -0.12, p);
    },
  };
}

// The server: machine, base system, containers, and the three services on top
function server(m) {
  const g = new THREE.Group();
  const label = (text, w, h, size, color) => {
    const f = plane(w, h, lettering(1024, Math.round((1024 * h) / w), (c, W, H) => {
      c.fillStyle = color;
      c.font = `500 ${size}px ${FONT}`;
      c.textBaseline = "middle";
      c.fillText(text, 0, H / 2);
    }));
    f.material.transparent = true;
    return f;
  };
  const D = 1.7;
  const machine = new THREE.Group();
  machine.add(box(3, 0.78, D, m.body, 0.05));
  for (let i = 0; i < 4; i++) {
    const bay = box(0.44, 0.5, 0.05, m.hole, 0.02);
    bay.position.set(-1.14 + i * 0.5, 0, D / 2);
    const handle = box(0.05, 0.36, 0.05, m.metal, 0.02);
    handle.position.set(-0.98 + i * 0.5, 0, D / 2 + 0.035);
    machine.add(bay, handle);
  }
  for (let i = 0; i < 9; i++) {
    const vent = box(0.028, 0.46, 0.03, m.hole, 0.01);
    vent.position.set(0.86 + i * 0.065, 0, D / 2);
    machine.add(vent);
  }
  const system = new THREE.Group();
  const systemText = label("Ubuntu Server, LVM", 1.7, 0.2, 100, "#2b2438");
  systemText.position.set(-0.5, 0, D / 2 + 0.004);
  system.add(box(3, 0.24, D, m.pale, 0.03), systemText);
  const docker = new THREE.Group();
  const dockerText = label("Docker, Coolify", 1.7, 0.2, 100, "#ffffff");
  dockerText.position.set(-0.5, 0, D / 2 + 0.004);
  docker.add(box(3, 0.24, D, m.lacquer, 0.03), dockerText);
  const services = ["HR", "Assets", "Team chat"].map((text, i) => {
    const s = new THREE.Group();
    const t = label(text, 0.8, 0.26, 200, "#2b2438");
    t.position.set(0.02, 0, D / 2 + 0.004);
    s.add(box(0.94, 0.7, D, m.pale, 0.05), t);
    s.position.x = (i - 1) * 1.03;
    return s;
  });
  g.add(machine, system, docker, ...services);
  const y = [-0.62, -0.1, 0.15, 0.63];
  return {
    object: g, w: 4.7, h: 4.3,
    // p runs over five steps: whole, apart, HR out, assets out, whole again
    update(p) {
      const s = p * 4;
      const open = smooth(s, 0.1, 1) - smooth(s, 3.2, 3.95);
      machine.position.y = y[0] - open * 0.62;
      system.position.y = y[1] - open * 0.36;
      docker.position.y = y[2] - open * 0.02;
      services.forEach((o, i) => {
        const out = [smooth(s, 1.3, 2) - smooth(s, 2.2, 2.8), smooth(s, 2.3, 3) - smooth(s, 3.2, 3.8), 0][i];
        o.position.y = y[3] + open * 0.36;
        o.position.z = out * 0.85;
      });
      g.rotation.y = lerp(-0.62, 0.5, p);
      g.rotation.x = 0.3;
    },
  };
}

// The billing app on a screen, with the receipt it prints
function billing(m, redraw) {
  const g = new THREE.Group();
  const screen = new THREE.Group();
  const face = plane(3.5, 2.275, texture("billing-new.webp", redraw));
  face.position.z = 0.066;
  screen.add(box(3.66, 2.435, 0.12, m.body, 0.055), face);
  const receipt = paper(1.12, 1.45, texture("billing-receipt.webp", redraw), m);
  g.add(screen, receipt);
  return {
    object: g, w: 5.3, h: 3.4,
    update(p) {
      const q = smooth(p, 0.1, 0.55);
      screen.rotation.set(lerp(0.2, 0.02, q), lerp(-0.95, -0.12, q), 0);
      screen.position.set(-0.25, 0.12, 0);
      const r = smooth(p, 0.3, 0.62);
      receipt.position.set(lerp(1.1, 1.62, r), lerp(-0.1, -0.55, r), lerp(-0.35, 0.75, r));
      receipt.rotation.set(0, lerp(-0.9, -0.3, r), lerp(0, -0.05, r));
    },
  };
}

// A printed sheet, with labels coming off it
function labels(m, redraw) {
  const g = new THREE.Group();
  const sheet = paper(2.1, 2.97, texture("label-sheet.webp", redraw), m);
  const stickers = [1, 2, 3, 4].map((n) => paper(1.5, 0.75, texture(`label-${n}.webp`, redraw), m));
  g.add(sheet, ...stickers);
  const to = [[0.62, 1.02, 1.05], [0.95, 0.12, 0.8], [0.5, -0.76, 1.15], [-0.75, -1.05, 0.7]];
  return {
    object: g, w: 4.4, h: 3.9,
    update(p) {
      sheet.position.set(-0.45, 0, -0.1);
      sheet.rotation.set(0.05, lerp(0.75, 0.22, smooth(p, 0.1, 0.6)), 0.03);
      stickers.forEach((s, i) => {
        const q = smooth(p, 0.12 + i * 0.07, 0.42 + i * 0.07);
        const [x, y, z] = to[i];
        s.position.set(lerp(-0.85 + (i % 3) * 0.55, x, q), lerp(1.1 - (i > 2 ? 0.28 : 0), y, q), lerp(0.06, z, q));
        s.scale.setScalar(lerp(0.3, 1, q));
        s.rotation.set(lerp(0.05, 0.1, q), lerp(0.7, -0.28 + i * 0.05, q), lerp(0.03, [-0.06, 0.04, -0.03, 0.05][i], q));
        s.visible = q > 0.001;
      });
    },
  };
}

// Seven forms that settle onto one sheet
function forms(m) {
  const g = new THREE.Group();
  const names = ["Register", "Update", "Repair", "Move", "Monthly check", "Employee exit", "Hardware specs"];
  const cards = names.map((text) => paper(1.15, 1.5, lettering(460, 600, (c, W, H) => {
    c.fillStyle = "#fff";
    c.fillRect(0, 0, W, H);
    c.fillStyle = "#6b5594";
    c.fillRect(0, 0, W, 26);
    c.fillStyle = "#2b2438";
    c.font = `700 54px ${FONT}`;
    c.fillText(text, 36, 110);
    for (let i = 0; i < 4; i++) {
      c.strokeStyle = "#a598bd";
      c.lineWidth = 3;
      c.strokeRect(36, 160 + i * 100, W - 72, 62);
    }
  }), m));
  const sheet = paper(3, 1.9, lettering(1200, 760, (c, W, H) => {
    c.fillStyle = "#fff";
    c.fillRect(0, 0, W, H);
    c.fillStyle = "#e4ddf0";
    c.fillRect(0, 0, W, 84);
    c.fillStyle = "#2b2438";
    const cols = [30, 250, 520, 790, 1000];
    const rows = [
      ["Asset ID", "Type", "Assigned to", "Status", "Seen"],
      ["LT001", "Laptop", "Asha", "Active", "Dec"],
      ["LT002", "Laptop", "Ravi", "Active", "Dec"],
      ["DT001", "Desktop", "Meena", "In repair", "Nov"],
      ["PR001", "Printer", "Office", "Active", "Dec"],
      ["LT003", "Laptop", "", "Spare", "Dec"],
      ["DT002", "Desktop", "Kiran", "Active", "Dec"],
    ];
    rows.forEach((row, r) => {
      c.font = `${r ? 400 : 700} 38px ${FONT}`;
      row.forEach((v, i) => c.fillText(v, cols[i], 56 + r * 108));
      c.fillStyle = r ? "#d6cce4" : "#6b5594";
      c.fillRect(0, 84 + r * 108, W, 3);
      c.fillStyle = "#2b2438";
    });
  }), m);
  g.add(sheet, ...cards);
  return {
    object: g, w: 4.9, h: 3.7,
    update(p) {
      sheet.position.set(0, -0.45, lerp(-0.5, 0.35, smooth(p, 0.35, 0.65)));
      sheet.rotation.set(-0.12, 0.2, 0);
      cards.forEach((card, i) => {
        const q = smooth(p, 0.12 + i * 0.045, 0.36 + i * 0.045);
        const a = (i - 3) / 3;
        card.position.set(lerp(a * 1.55, 0.05 * a, q), lerp(0.5 - a * a * 0.35, -0.4, q), lerp(0.5 + i * 0.09, -0.3 - i * 0.02, q));
        card.rotation.set(-0.1, lerp(-0.35, 0.2, q), lerp(-a * 0.3, 0, q));
      });
    },
  };
}

// A disk, with the junk lifting off it
function disk(m) {
  const g = new THREE.Group();
  const platter = new THREE.Mesh(new THREE.CylinderGeometry(1.62, 1.62, 0.09, 96), m.body);
  platter.rotation.x = Math.PI / 2;
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.26, 64), m.metal);
  hub.rotation.x = Math.PI / 2;
  [platter, hub].forEach((o) => { o.castShadow = o.receiveShadow = true; g.add(o); });
  const junk = [];
  const rings = [[0.5, 0.8, 16], [0.86, 1.16, 24], [1.22, 1.52, 32]];
  let seed = 7;
  const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (const [r0, r1, n] of rings) {
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * Math.PI * 2 + 0.018 / r0;
      const a1 = ((i + 1) / n) * Math.PI * 2 - 0.018 / r0;
      const shape = new THREE.Shape();
      shape.absarc(0, 0, r1, a0, a1, false);
      shape.absarc(0, 0, r0, a1, a0, true);
      const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.1, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 2, curveSegments: 5 });
      const isJunk = random() < 0.34;
      const mesh = new THREE.Mesh(geo, isJunk ? m.pale : m.mid);
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.position.z = 0.05;
      g.add(mesh);
      if (isJunk) junk.push({ mesh, a: (a0 + a1) / 2, delay: random() * 0.28, tilt: random() - 0.5 });
    }
  }
  return {
    object: g, w: 4.4, h: 4.2,
    update(p) {
      g.rotation.set(-0.5, lerp(0.5, -0.35, p), p * 1.2);
      for (const { mesh, a, delay, tilt } of junk) {
        const q = clamp((p - 0.2 - delay) / 0.3, 0, 1);
        const e = q * q * (3 - 2 * q);
        mesh.position.set(Math.cos(a) * e * 0.5, Math.sin(a) * e * 0.5, 0.05 + e * 1.5);
        mesh.rotation.set(tilt * e, tilt * e, 0);
        mesh.scale.setScalar(1 - smooth(q, 0.55, 1));
        mesh.visible = q < 1;
      }
    },
  };
}

export const builders = { name, server, billing, labels, forms, disk };
