import * as T from "three";
import { useEffect, useRef, useState } from "react";
import { useActive } from "./Universe";
function disposeGroup(group: T.Group) {
  group.traverse((o) => {
    if (o instanceof T.Mesh || o instanceof T.Line) {
      o.geometry.dispose();
      o.material.dispose();
      if (o instanceof T.InstancedMesh) o.dispose();
    }
  });
  group.clear();
}
function makeCluster(group: T.Group, k: number, iteration: number) {
  const pts = Array.from(
    { length: 150 },
    (_, i) =>
      new T.Vector3(
        Math.cos((i % 3) * 2.094) * 1.05 + 0.51 * Math.sin(33 * i),
        Math.sin((i % 3) * 2.094) * 1.05 + 0.5 * Math.cos(17 * i),
        Math.cos(i * 0.13) * 0.75,
      ),
  );
  let centers = Array.from({ length: k }, (_, i) => pts[i * 7].clone());
  const assign = () =>
    pts.map((v) =>
      centers.reduce(
        (a, c, j) =>
          c.distanceToSquared(v) < centers[a].distanceToSquared(v) ? j : a,
        0,
      ),
    );
  let labels = assign();
  for (let j = 0; j < iteration; j++) {
    centers = centers.map((c, i) => {
      const s = pts.filter((_, l) => labels[l] === i);
      return s.length
        ? s.reduce((u, v) => u.add(v), new T.Vector3()).divideScalar(s.length)
        : c;
    });
    labels = assign();
  }
  const colors = [0x9967ff, 0x25dafa, 0xffaf47, 0xf257bb, 0x28db90];
  const mesh = new T.InstancedMesh(
    new T.SphereGeometry(0.052, 10, 8),
    new T.MeshBasicMaterial(),
    pts.length,
  );
  pts.forEach((v, i) => {
    mesh.setMatrixAt(i, new T.Matrix4().setPosition(v));
    mesh.setColorAt(i, new T.Color(colors[labels[i]]));
  });
  group.add(mesh);
  centers.forEach((v) => {
    const p = new T.Mesh(
      new T.OctahedronGeometry(0.16),
      new T.MeshStandardMaterial({ color: 0xffffff, emissive: 0x666666 }),
    );
    p.position.copy(v);
    group.add(p);
  });
}
export default function ObjectView({
  kind,
  simple,
  k = 3,
  iteration = 3,
}: {
  kind: string;
  simple: boolean;
  k?: number;
  iteration?: number;
}) {
  const { ref, active } = useActive(),
    host = useRef<HTMLDivElement>(null);
  const [mounted, mount] = useState(false);
  const controls = useRef<{
    play: (visible: boolean) => void;
    update: (k: number, i: number) => void;
  } | null>(null);
  useEffect(() => {
    if (active) mount(true);
  }, [active]);
  useEffect(() => {
    if (!mounted) return;
    const el = host.current!,
      scene = new T.Scene(),
      group = new T.Group(),
      camera = new T.PerspectiveCamera(42, 1, 0.1, 50);
    const battery = !!el.closest('[data-quality="Battery Saver"]');
    let renderer: T.WebGLRenderer;
    try {
      if (!window.WebGL2RenderingContext) return;
      const canvas = document.createElement("canvas");
      const context = canvas.getContext("webgl2", {
        antialias: !battery,
        alpha: true,
        powerPreference: "low-power",
      });
      if (!context) return;
      renderer = new T.WebGLRenderer({ canvas, context, alpha: true });
    } catch {
      return;
    }
    el.appendChild(renderer.domElement);
    renderer.setPixelRatio(
      Math.min(devicePixelRatio, battery ? 1 : innerWidth < 800 ? 1.25 : 1.6),
    );
    camera.position.z = 5.5;
    const resize = () => {
      const { clientWidth: w, clientHeight: h } = el;
      if (!w || !h) return;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.position.z = 5.5 / Math.min(w / h, 1);
      camera.updateProjectionMatrix();
      if (simple) renderer.render(scene, camera);
    };
    const ro = new ResizeObserver(resize);
    ro.observe(el);
    resize();
    scene.add(group, new T.HemisphereLight(0xffffff, 0x6655ff, 1.65));
    for (const [x, col] of [
      [4, 0x6cbaff],
      [-4, 0xffffff],
      [0, 0xcc6eff],
    ]) {
      const l = new T.DirectionalLight(col, 3.2);
      l.position.set(x, 3, x ? 3 : -3);
      scene.add(l);
    }
    let dead = false,
      visible = false;
    const satellite = new T.Group();
    function add(g: T.BufferGeometry, c: number, y = 0) {
      const o = new T.Mesh(
        g,
        new T.MeshStandardMaterial({
          color: c,
          metalness: 0.54,
          roughness: 0.27,
          side: T.DoubleSide,
        }),
      );
      group.add(o);
      o.position.y = y;
      return o;
    }
    function line(v: T.Vector3[], color = 0x84caff) {
      group.add(
        new T.Line(
          new T.BufferGeometry().setFromPoints(v),
          new T.LineBasicMaterial({ color, transparent: true, opacity: 0.8 }),
        ),
      );
    }
    const gold = 0xffbc43,
      violet = 0x8362fb;
    if (kind === "globe") {
      const segments = battery ? 24 : innerWidth < 800 ? 32 : 56;
      const globe = add(
        new T.SphereGeometry(1.49, segments, segments),
        0x171354,
      );
      globe.material.roughness = 0.64;
      globe.material.metalness = 0.24;
      group.rotation.x = 0.24;
      const halo = new T.Mesh(
        new T.SphereGeometry(1.56, segments, segments),
        new T.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          blending: T.AdditiveBlending,
          vertexShader:
            "varying float rim;void main(){vec4 p=modelViewMatrix*vec4(position,1.);rim=1.-max(dot(normalize(normalMatrix*normal),normalize(-p.xyz)),0.);gl_Position=projectionMatrix*p;}",
          fragmentShader:
            "varying float rim;void main(){gl_FragColor=vec4(.18,.62,1.,.7*pow(rim,2.4));}",
        }),
      );
      group.add(halo);
      satellite.rotation.z = 0.4;
      group.add(satellite);
      const unit = add(new T.BoxGeometry(0.13, 0.1, 0.12), 0xe8eeff);
      satellite.add(unit);
      unit.position.x = 1.8;
      for (const y of [-0.16, 0.16]) {
        const panel = add(new T.BoxGeometry(0.09, 0.18, 0.045), 0x588dff);
        unit.add(panel);
        panel.position.y = y;
      }
      function xyz(lng: number, lat: number, r = 1.51) {
        return new T.Vector3().setFromSphericalCoords(
          r,
          ((90 - lat) * Math.PI) / 180,
          ((lng - 75) * Math.PI) / 180,
        );
      }
      for (let i = 0; i < 24; i++)
        line(
          Array.from({ length: 61 }, (_, j) => xyz(i * 15, j * 3 - 90, 1.495)),
          0x4438ac,
        );
      for (let i = -75; i < 90; i += 15)
        line(
          Array.from({ length: 121 }, (_, j) => xyz(j * 3, i, 1.495)),
          0x4438ac,
        );
      Promise.all([
        import("topojson-client"),
        import("world-atlas/land-110m.json"),
      ])
        .then(([topo, world]) => {
          if (dead) return;
          const obj = world.default;
          const m = topo.mesh(
            obj as unknown as Parameters<typeof topo.mesh>[0],
            obj.objects.land as unknown as Parameters<typeof topo.mesh>[1],
          );
          const edges: T.Vector3[] = [];
          for (const poly of m.coordinates) {
            const points = poly.map(([lng, lat]) => xyz(lng, lat));
            for (let j = 1; j < points.length; j++)
              edges.push(points[j - 1], points[j]);
          }
          group.add(
            new T.LineSegments(
              new T.BufferGeometry().setFromPoints(edges),
              new T.LineBasicMaterial({
                color: 0x8cdfff,
                transparent: true,
                opacity: 0.78,
              }),
            ),
          );
          if (visible) renderer.render(scene, camera);
        })
        .catch(() => {
          /* The graticule and location remain available offline. */
        });
      const kota = xyz(75.86, 25.18, 1.535);
      const pin = add(new T.SphereGeometry(0.055, 16, 12), 0xffb457);
      pin.position.copy(kota);
      pin.material.emissive.setHex(0xff963c);
      const beacon = add(new T.TorusGeometry(0.098, 0.009, 6, 28), 0x79f9e2);
      beacon.position.copy(kota);
      beacon.lookAt(kota.clone().multiplyScalar(2));
      for (const [x, y] of [
        [-1, 52],
        [121, 30],
        [139, 36],
        [52, 24],
        [104, 1],
      ]) {
        const end = xyz(x, y);
        line(
          new T.QuadraticBezierCurve3(
            kota,
            kota.clone().add(end).normalize().multiplyScalar(2.35),
            end,
          ).getPoints(48),
          0xc09aff,
        );
      }
    } else if (kind === "cap") {
      add(new T.CylinderGeometry(0.9, 0.78, 0.96, 48), 0x392391, -0.24);
      add(new T.BoxGeometry(2.5, 0.15, 2.5), violet, 0.32).rotation.y = 0.6;
      add(new T.SphereGeometry(0.12), gold, 0.4);
      line(
        [
          new T.Vector3(0, 0.42, 0),
          new T.Vector3(1.23, 0.42, 0.36),
          new T.Vector3(1.23, -0.58, 0.36),
        ],
        gold,
      );
      add(new T.CylinderGeometry(0.05, 0.13, 0.45), gold, -0.7).position.set(
        1.23,
        -0.7,
        0.36,
      );
      group.rotation.x = 0.35;
    } else if (kind === "trophy") {
      add(
        new T.LatheGeometry(
          [
            [0, -0.4],
            [0.35, -0.32],
            [0.63, -0.03],
            [0.82, 0.43],
            [0.88, 1.15],
            [0.8, 1.15],
            [0.72, 0.48],
            [0.53, 0.1],
            [0, -0.22],
          ].map(([x, y]) => new T.Vector2(x, y)),
          64,
        ),
        gold,
      );
      for (const x of [-1, 1]) {
        const o = add(new T.TorusGeometry(0.52, 0.078, 12, 60), gold, 0.49);
        o.position.x = x * 0.79;
      }
      add(new T.CylinderGeometry(0.13, 0.24, 0.68), gold, -0.65);
      add(new T.CylinderGeometry(0.48, 0.63, 0.2, 32), gold, -1);
      add(new T.CylinderGeometry(0.64, 0.77, 0.35, 32), 0x413394, -1.25);
      group.rotation.x = 0.17;
    } else if (kind !== "cluster")
      add(new T.TorusKnotGeometry(1, 0.28, 140, 18), violet);
    let drag = false,
      lx = 0,
      ly = 0,
      ax = 0,
      id = 0;
    const down = (e: PointerEvent) => {
      el.setPointerCapture(e.pointerId);
      drag = true;
      lx = e.clientX;
      ly = e.clientY;
    };
    const move = (e: PointerEvent) => {
      if (!drag) return;
      ax += (e.clientX - lx) * 0.015;
      group.rotation.x = T.MathUtils.clamp(
        group.rotation.x + (e.clientY - ly) * 0.01,
        -1,
        1,
      );
      lx = e.clientX;
      if (simple) draw(0);
      ly = e.clientY;
    };
    const up = () => {
      drag = false;
    };
    el.onpointerdown = down;
    el.onpointermove = move;
    el.onlostpointercapture = up;
    let time = 0,
      last = 0;
    function draw(t: number) {
      if (!visible || dead) return;
      const delta = Math.min(50, t - last);
      last = t;
      if (!simple && !drag) time += delta;
      group.position.y = 0.06 * Math.sin(time * 0.0016);
      group.rotation.y =
        ax + Math.sin(time * 0.00032) * (kind === "globe" ? 0.68 : 0.4);
      satellite.rotation.y = time * 0.00032;
      renderer.render(scene, camera);
      if (!simple) id = requestAnimationFrame(draw);
    }
    el.onkeydown = (e) => {
      if (!["ArrowLeft", "ArrowRight"].includes(e.key)) return;
      e.preventDefault();
      ax += e.key === "ArrowLeft" ? -0.18 : 0.18;
      if (simple) draw(0);
    };
    controls.current = {
      play(show) {
        visible = show;
        cancelAnimationFrame(id);
        if (visible) draw(performance.now());
      },
      update(count, step) {
        if (kind !== "cluster") return;
        disposeGroup(group);
        makeCluster(group, count, step);
        if (simple) draw(0);
      },
    };
    return () => {
      dead = true;
      controls.current = null;
      ro.disconnect();
      cancelAnimationFrame(id);
      el.onkeydown =
        el.onpointerdown =
        el.onpointermove =
        el.onlostpointercapture =
          null;
      disposeGroup(group);
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [mounted, kind, simple]);
  useEffect(() => {
    controls.current?.update(k, iteration);
  }, [k, iteration, mounted, kind, simple]);
  useEffect(() => {
    controls.current?.play(active);
  }, [active, mounted, kind, simple]);
  return (
    <div className="objectView" ref={ref} data-kind={kind}>
      <div
        ref={host}
        tabIndex={0}
        aria-label={
          "Interactive " +
          kind +
          (kind === "globe" ? " centered on Kota, India" : "") +
          ". Drag or use left and right arrow keys to rotate."
        }
        role="img"
      >
        <span className="fallback">
          {kind === "cluster"
            ? k + " clusters"
            : kind === "globe"
              ? "Kota, India"
              : kind === "cap"
                ? "RTU"
                : "✧"}
        </span>
      </div>
    </div>
  );
}
