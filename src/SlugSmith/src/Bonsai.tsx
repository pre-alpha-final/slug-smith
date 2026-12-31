import { useEffect, useRef, useState } from "react";
import * as T from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { Shuffle, RotateCcw } from "lucide-react";
import { type Props, type Bonsai } from "./model";
import { Color, Slider } from "./ui";
const seasons = ["Spring", "Summer", "Autumn", "Winter"];
const palettes = [
  ["#ab5064", "#e98692", "#ffb8bc", "#fff2dd"],
  ["#193e35", "#286044", "#518548", "#9dbd56"],
  ["#9b3324", "#db4923", "#ff7928", "#ffc34b"],
  ["#a8b7c5", "#f7fcff", "#e1eef7", "#ffffff"],
];
const V = T.Vector3;
type Batch = (
  p: T.Vector3,
  w: number,
  h: number,
  l: number,
  c: string,
  q?: T.Quaternion,
) => void;
function tree(d: Bonsai) {
  let seed = d.seed;
  const rand = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const between = (a: number, b: number) => a + (b - a) * rand();
  const root = new T.Group(),
    foliage = new T.Group();
  root.add(foliage);
  const builders: (() => void)[] = [];
  function batch(geom: T.BufferGeometry, group = root): Batch {
    const matrices: T.Matrix4[] = [],
      colors: T.Color[] = [];
    builders.push(() => {
      const mesh = new T.InstancedMesh(
        geom,
        new T.MeshStandardMaterial({ roughness: 0.89, flatShading: true }),
        matrices.length,
      );
      matrices.forEach((m, i) => {
        mesh.setMatrixAt(i, m);
        mesh.setColorAt(i, colors[i]);
      });
      mesh.castShadow = mesh.receiveShadow = true;
      group.add(mesh);
    });
    return (p, w, h, l, c, q = new T.Quaternion()) => {
      matrices.push(new T.Matrix4().compose(p, q, new V(w, h, l)));
      colors.push(new T.Color(c));
    };
  }
  const rock = batch(new T.DodecahedronGeometry(1, 0)),
    wood = batch(new T.CylinderGeometry(0.82, 1, 1, 9)),
    leaf = batch(new T.IcosahedronGeometry(1), foliage);
  const clay = batch(new T.CylinderGeometry(1, 0.86, 1, 48)),
    pot = d.pot;
  for (const x of [-0.85, 0.85])
    for (const z of [-0.48, 0.48])
      clay(new V(x, 0.09, z), 0.22, 0.18, 0.17, pot);
  clay(new V(0, 0.35, 0), 1.53, 0.5, 1.08, pot);
  clay(new V(0, 0.58, 0), 1.61, 0.14, 1.15, pot);
  clay(new V(0, 0.655, 0), 1.49, 0.02, 1.04, "#3f2a22");
  for (let i = 0; i < 190; i++) {
    const a = rand() * 6.28,
      r = Math.sqrt(rand()),
      s = between(0.05, 0.21);
    rock(
      new V(Math.sin(a) * r * 1.35, 0.67, Math.cos(a) * r * 0.92),
      s,
      s * 0.65,
      s,
      ["#63723b", "#8f9b52", "#4b592d", "#53493b"][i % 4],
    );
  }
  for (let i = 0; i < 6; i++)
    rock(
      new V(0.53 + rand() * 0.45, 0.73, rand() * 0.33),
      0.2,
      between(0.12, 0.43),
      0.22,
      i % 2 ? "#63554c" : "#87776a",
    );
  const age = d.age / 100,
    bend = d.curve / 100,
    phase = rand() * 6.28;
  const up = new V(0, 1, 0);
  function branch(a: T.Vector3, b: T.Vector3, r: number) {
    const dir = b.clone().sub(a);
    wood(
      a.clone().lerp(b, 0.5),
      r,
      dir.length() + r * 0.36,
      r,
      "#593828",
      new T.Quaternion().setFromUnitVectors(up, dir.normalize()),
    );
    rock(a, r, r, r, "#583726");
  }
  function trunk(t: number) {
    return new V(
      -0.23 +
        t * 0.57 +
        bend * (Math.sin(t * 7.9 + phase) - Math.sin(phase)) * 0.79,
      0.74 + t * (2.45 + age * 1.23),
      bend * 0.49 * Math.sin(t * 7),
    );
  }
  const width = 0.19 + age * 0.21;
  for (let i = 0; i < 10; i++) {
    const a = i * 0.628,
      delta = new V(Math.cos(a), 0, Math.sin(a));
    let p = trunk(0.03);
    for (let j = 1; j <= 4; j++) {
      const v = trunk(0).addScaledVector(delta, j * 0.205);
      v.y = 0.86 - j * 0.052;
      branch(p, v, width * 0.48 * (1 - j * 0.17));
      p = v;
    }
  }
  for (let i = 0; i < 32; i++)
    branch(trunk(i / 32), trunk((i + 1) / 32), width * (1 - (0.935 * i) / 32));
  const tips: T.Vector3[] = [];
  function fork(
    p: T.Vector3,
    a: number,
    len: number,
    r: number,
    depth: number,
  ) {
    const q = p
      .clone()
      .add(
        new V(Math.cos(a) * len, len * between(0.1, 0.45), Math.sin(a) * len),
      );
    const mid = p.clone().lerp(q, 0.58);
    mid.y -= len * 0.12;
    branch(p, mid, r);
    branch(mid, q, r * 0.79);
    if (depth > 0)
      for (const side of [-1, 1])
        fork(
          q,
          a + side * between(0.38, 1.15),
          len * between(0.52, 0.75),
          r * 0.57,
          depth - 1,
        );
    else tips.push(q);
  }
  for (let i = 0; i < d.branches; i++) {
    const t = 0.28 + (i * 0.71) / d.branches;
    fork(
      trunk(t),
      phase + 2.4 * i,
      (1.31 - t) * (0.87 + age * 0.6),
      width * (1.16 - t) * 0.48,
      2,
    );
  }
  tips.push(trunk(1));
  for (const p of tips) {
    const size = 0.32 + d.leaves * 0.003;
    const pal = palettes[d.season];
    const winter = d.season === 3;
    for (let i = 0; i < d.leaves * (winter ? 0.15 : 1.75); i++) {
      const a = rand() * 6.28,
        k = Math.sqrt(rand()),
        e = Math.sqrt(1 - k * k) * rand(),
        w = between(0.065, 0.19);
      const pos = p
        .clone()
        .add(
          new V(
            Math.cos(a) * k * size,
            e * size * 0.61,
            Math.sin(a) * k * size,
          ),
        );
      leaf(
        pos,
        w,
        w * (winter ? 0.2 : 0.58),
        w * 0.79,
        pal[Math.min(3, Math.floor(e * 3 + rand()))],
        new T.Quaternion().setFromEuler(
          new T.Euler(rand() * 0.7, a, rand() - 0.5),
        ),
      );
    }
  }
  builders.forEach((build) => build());
  return { root, foliage };
}
function dispose(root: T.Object3D) {
  root.traverse((o) => {
    if (o instanceof T.Mesh) {
      o.geometry.dispose();
      o.material.dispose();
      if (o instanceof T.InstancedMesh) o.dispose();
    }
  });
}
function setup(el: HTMLDivElement) {
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  el.append(renderer.domElement);
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-4, 4, 4, -4, 0.1, 100);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enablePan = false;
  controls.minZoom = 0.65;
  controls.maxZoom = 3;
  controls.maxPolarAngle = Math.PI * 0.5;
  const ground = new T.Mesh(
    new T.PlaneGeometry(80, 80),
    new T.ShadowMaterial({ opacity: 0.25 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);
  scene.add(new T.HemisphereLight(0xfff8ec, 0xffd5bf, 1.6));
  const sun = new T.DirectionalLight(0xfff2d5, 2.4);
  sun.position.set(4, 8, 4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.normalBias = 0.018;
  scene.add(sun);
  let model: ReturnType<typeof tree> | undefined,
    wind = 0,
    center = new V(),
    span = 6;
  function resize() {
    const w = el.clientWidth,
      h = el.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h);
    const half = (span / 2) * Math.max(1, h / w);
    camera.top = half;
    camera.bottom = -half;
    camera.left = (-half * w) / h;
    camera.right = -camera.left;
    camera.updateProjectionMatrix();
  }
  function fit() {
    controls.target.copy(center);
    camera.zoom = 1;
    camera.position.copy(center).add(new V(3, 3.8, 13));
    controls.update();
    resize();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(el);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  renderer.setAnimationLoop((time) => {
    if (model)
      model.foliage.rotation.z = reduced.matches
        ? 0
        : wind *
          0.00021 *
          (Math.sin(time * 0.00135) + 0.25 * Math.sin(time * 0.004));
    renderer.render(scene, camera);
  });
  return {
    fit,
    rebuild(d: Bonsai) {
      const first = !model;
      if (model) {
        scene.remove(model.root);
        dispose(model.root);
      }
      model = tree(d);
      scene.add(model.root);
      wind = d.wind;
      const bounds = new T.Box3().setFromObject(model.root);
      const size = bounds.getSize(new V());
      center = bounds.getCenter(new V());
      span = Math.max(size.y, size.x, size.z) * 1.3;
      if (first) fit();
      else {
        camera.position.add(center.clone().sub(controls.target));
        controls.target.copy(center);
        controls.update();
        resize();
      }
    },
    destroy() {
      observer.disconnect();
      renderer.setAnimationLoop(null);
      controls.dispose();
      dispose(scene);
      sun.shadow.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
export default function BonsaiStudio({ data: d, update, edit }: Props<Bonsai>) {
  const mount = useRef<HTMLDivElement>(null),
    engine = useRef<ReturnType<typeof setup> | null>(null);
  const [failed, fail] = useState(false);
  useEffect(() => {
    try {
      engine.current = setup(mount.current!);
    } catch {
      fail(true);
    }
    return () => engine.current?.destroy();
  }, []);
  useEffect(() => {
    const id = requestAnimationFrame(() => engine.current?.rebuild(d));
    return () => cancelAnimationFrame(id);
  }, [d]);
  useEffect(() => {
    if (!edit) engine.current?.fit();
  }, [edit]);
  const change = (p: Partial<Bonsai>) => update({ ...d, ...p });
  return (
    <>
      {edit && (
        <aside>
          <h3>Tree form</h3>
          <button
            className="secondary wide"
            onClick={() =>
              change({ seed: 1 + Math.floor(Math.random() * 99999) })
            }
          >
            <Shuffle />
            New seed · {d.seed}
          </button>
          {(
            [
              ["age", "Age", 0, 100],
              ["curve", "Curvature", 0, 100],
              ["branches", "Branches", 3, 14],
              ["leaves", "Foliage", 0, 100],
            ] as const
          ).map(([k, l, min, max]) => (
            <Slider
              key={k}
              label={l}
              value={d[k]}
              min={min}
              max={max}
              set={(v) => change({ [k]: v })}
            />
          ))}
          <h3>Environment</h3>
          <div className="seasons">
            {seasons.map((s, i) => (
              <button
                key={s}
                className={d.season === i ? "on" : ""}
                onClick={() => change({ season: i })}
              >
                {s}
              </button>
            ))}
          </div>
          <Slider
            label="Wind"
            value={d.wind}
            set={(wind) => change({ wind })}
          />
          <Color
            label="Ceramic pot"
            value={d.pot}
            set={(pot) => change({ pot })}
          />
        </aside>
      )}
      <section className={"stage season" + d.season}>
        <div className="scene" ref={mount} />
        {failed ? (
          <div className="empty">Enable WebGL 2 to display the tree.</div>
        ) : (
          <div className="tools">
            <button onClick={() => engine.current?.fit()}>
              <RotateCcw />
              Reset view
            </button>
          </div>
        )}
      </section>
    </>
  );
}
