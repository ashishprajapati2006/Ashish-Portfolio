import { lazy, useEffect, useMemo, useRef } from "react";
import * as T from "three";
import { Canvas, useFrame, useLoader } from "@react-three/fiber";
const glb = process.env.NEXT_PUBLIC_AVATAR_GLB;
const Rig = lazy(() => import("./Rig"));
// Head coordinates are measured on the unscaled 1254px portrait texture.
// A parametric relief approximates the cranium, nose, cheeks, glasses and torso.
function bust(segments: number) {
  const g = new T.PlaneGeometry(2, 2, segments, segments),
    pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = (pos.getX(i) + 1) * 627,
      y = (1 - pos.getY(i)) * 627;
    const bump = (a: number, b: number, w: number, h: number) =>
      Math.exp(-(((x - a) / w) ** 2 + ((y - b) / h) ** 2));
    const skull = Math.sqrt(
      Math.max(0, 1 - ((x - 610) / 330) ** 2 - ((y - 409) / 432) ** 2),
    );
    const z =
      280 * skull +
      85 * bump(586, 544, 54, 82) +
      37 * bump(579, 662, 127, 75) +
      35 * bump(480, 540, 85, 74) +
      35 * bump(708, 540, 85, 74) +
      47 * bump(590, 460, 260, 50) +
      130 * bump(622, 1120, 520, 328);
    pos.setZ(i, z / 627);
  }
  g.computeVertexNormals();
  return g;
}
const vertex = `
uniform vec2 gaze;
uniform float breath, smile;
varying vec2 point;
varying float lighting;
void main(){
vec3 v=position;
point=uv;
float head=smoothstep(-.45,-.14,v.y);
float a=gaze.x*.125*head,b=gaze.y*.092*head;
v.z-=.21;
v.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*v.xz;
v.yz=mat2(cos(b),-sin(b),sin(b),cos(b))*v.yz;
v.y+=breath*(.006+.009*(1.-head))+head*.014*smile;
lighting=dot(normal,vec3(gaze.x,gaze.y,0.))*.115;
gl_Position=projectionMatrix*modelViewMatrix*vec4(v,1.);
}`;
const fragment = `
uniform sampler2D photo;
uniform vec2 gaze;
uniform float blink,smile;
varying vec2 point;
varying float lighting;
void main(){
vec2 p=vec2(point.x,1.-point.y)*1254.;
for(int i=0;i<2;i++){
vec2 center=i==0?vec2(493,458):vec2(683,454);
vec2 d=p-center;
float m=1.-smoothstep(.48,1.,length(d/vec2(48.,23.)));
p-=vec2(11.,6.)*gaze*m*(1.-blink);
float lid=1.-smoothstep(.67,1.,length(d/vec2(56.,30.)));
p.y+=blink*lid*clamp(d.y*10.,-22.,22.);
}
p.y+=smile*9.*exp(-pow(abs(abs(p.x-593.)-83.)/41.,2.)-pow(abs(p.y-647.)/34.,2.));
vec4 tex=sRGBTransferEOTF(texture2D(photo,vec2(p.x/1254.,1.-p.y/1254.)));
float edge=smoothstep(.13,.48,abs(point.x-.5));
vec3 rim=mix(vec3(.025,.060,.09),vec3(.075,.028,.12),point.x);
gl_FragColor=vec4(tex.rgb*(1.+lighting)+rim*edge*tex.a,tex.a);
#include <colorspace_fragment>
}`;
function Head({
  tap,
  ready,
  high,
}: {
  high: boolean;
  tap: React.RefObject<number>;
  ready: () => void;
}) {
  const texture = useLoader(T.TextureLoader, "/images/avatar.webp");
  const geo = useMemo(() => bust(high ? 180 : 96), [high]);
  const uniforms = useMemo(
    () => ({
      photo: { value: texture },
      gaze: { value: new T.Vector2() },
      blink: { value: 0 },
      breath: { value: 0 },
      smile: { value: 0 },
    }),
    [texture],
  );
  const dest = useRef(new T.Vector2()),
    vel = useRef(new T.Vector2()),
    next = useRef(3),
    last = useRef(0);
  useEffect(() => {
    const move = (e: PointerEvent) => {
      dest.current.set(
        T.MathUtils.clamp((e.clientX / innerWidth - 0.66) * 2.8, -1, 1),
        T.MathUtils.clamp((0.46 - e.clientY / innerHeight) * 2.2, -1, 1),
      );
      last.current = performance.now();
    };
    const reset = () => dest.current.set(0, 0);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerdown", move);
    document.addEventListener("pointerleave", reset);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", move);
      document.removeEventListener("pointerleave", reset);
      geo.dispose();
    };
  }, [texture, geo]);
  const seen = useRef(false),
    material = useRef<T.ShaderMaterial>(null);
  useFrame(({ clock }, dt) => {
    if (!material.current) return;
    const uniforms = material.current.uniforms;
    if (!seen.current) {
      requestAnimationFrame(ready);
      seen.current = true;
    }
    const now = performance.now(),
      t = clock.elapsedTime,
      elapsed = t - next.current;
    if (now - last.current > 3000)
      dest.current.set(0.08 * Math.sin(t), 0.05 * Math.cos(t));
    const g = uniforms.gaze.value,
      step = Math.min(dt, 0.045);
    vel.current
      .addScaledVector(dest.current, 110 * step)
      .addScaledVector(g, -110 * step)
      .multiplyScalar(Math.exp(-15 * step));
    g.addScaledVector(vel.current, step);
    uniforms.blink.value =
      elapsed >= 0 && elapsed < 0.19
        ? Math.pow(Math.sin((elapsed / 0.19) * Math.PI), 1.5)
        : 0;
    if (elapsed > 0.2) next.current = t + 2.5 + Math.random() * 4;
    uniforms.breath.value = Math.sin(1.58 * t + 0.15 * Math.sin(t * 0.32));
    const f = (now - tap.current) / 1300;
    uniforms.smile.value = f < 1 ? Math.sin(Math.PI * f) : 0;
  });
  return (
    <mesh geometry={geo} scale={0.993}>
      <shaderMaterial
        ref={material}
        transparent
        uniforms={uniforms}
        vertexShader={vertex}
        fragmentShader={fragment}
      />
    </mesh>
  );
}
export default function Face({
  tap,
  ready,
  high,
  active,
}: {
  tap: React.RefObject<number>;
  ready: () => void;
  high: boolean;
  active: boolean;
}) {
  return (
    <Canvas
      frameloop={active ? "always" : "never"}
      dpr={[1, high ? 1.8 : 1.25]}
      orthographic
      camera={{ left: -1, right: 1, top: 1, bottom: -1, position: [0, 0, 3] }}
      gl={{ alpha: true, antialias: high, powerPreference: "low-power" }}
    >
      {glb ? (
        <Rig url={glb} tap={tap} ready={ready} />
      ) : (
        <Head high={high} tap={tap} ready={ready} />
      )}
    </Canvas>
  );
}
