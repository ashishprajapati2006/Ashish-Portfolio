import { useFrame, useLoader } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { clone } from "three/addons/utils/SkeletonUtils.js";
import * as T from "three";
// Optional replacement bust. Export facing +Z with local Y up and centered origin.
export default function Rig({
  url,
  tap,
  ready,
}: {
  url: string;
  tap: React.RefObject<number>;
  ready: () => void;
}) {
  const { scene } = useLoader(GLTFLoader, url);
  const model = useMemo(() => clone(scene), [scene]);
  const group = useRef<T.Group>(null);
  const input = useRef(new T.Vector2()),
    gaze = useRef(new T.Vector2()),
    last = useRef(0),
    blink = useRef(2.8);
  const state = useRef<{
    joints: { bone: T.Object3D; rest: T.Quaternion }[];
    faces: T.Mesh[];
  } | null>(null);
  useEffect(() => {
    const faces: T.Mesh[] = [];
    model.traverse((o) => {
      if (o instanceof T.Mesh && o.morphTargetDictionary) faces.push(o);
    });
    state.current = {
      joints: ["Head", "LeftEye", "RightEye"].flatMap((name) => {
        const bone = model.getObjectByName(name);
        return bone ? [{ bone, rest: bone.quaternion.clone() }] : [];
      }),
      faces,
    };
    const move = (e: PointerEvent) => {
      input.current.set(
        T.MathUtils.clamp((e.clientX / innerWidth - 0.65) * 2, -1, 1),
        T.MathUtils.clamp(1 - (e.clientY / innerHeight) * 2, -1, 1),
      );
      last.current = performance.now();
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerdown", move);
    const frame = requestAnimationFrame(ready);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", move);
      cancelAnimationFrame(frame);
    };
  }, [model, ready]);
  useFrame(({ clock }, dt) => {
    if (!group.current || !state.current) return;
    const now = performance.now(),
      t = clock.elapsedTime,
      phase = t - blink.current;
    if (phase > 0.2) blink.current = t + 2 + Math.random() * 4;
    if (now - last.current > 2500) input.current.set(0, 0);
    const g = gaze.current.lerp(input.current, 1 - Math.exp(-9 * dt));
    group.current.position.y = Math.sin(t * 2) * 0.009;
    for (const { bone, rest } of state.current.joints) {
      const a = bone.name === "Head" ? 0.16 : 0.24;
      bone.quaternion
        .copy(rest)
        .multiply(
          new T.Quaternion().setFromEuler(
            new T.Euler(-g.y * a * 0.67, g.x * a, 0),
          ),
        );
    }
    animateFaces(state.current.faces, phase, now, tap.current);
  });
  return (
    <>
      <ambientLight intensity={1.3} />
      <directionalLight position={[-3, 4, 4]} intensity={2.5} />
      <pointLight position={[1, 0.5, -0.8]} color="#915bff" intensity={5} />
      <group ref={group}>
        <primitive object={model} />
      </group>
    </>
  );
}

function animateFaces(
  faces: T.Mesh[],
  phase: number,
  now: number,
  tapTime: number,
) {
  for (const face of faces) {
    const dict = face.morphTargetDictionary!,
      values = face.morphTargetInfluences!;
    for (const key of [
      "eyeBlinkLeft",
      "eyeBlinkRight",
      "mouthSmileLeft",
      "mouthSmileRight",
    ])
      if (key in dict)
        values[dict[key]] = key.startsWith("eye")
          ? phase > 0 && phase < 0.18
            ? Math.sin((phase / 0.18) * Math.PI)
            : 0
          : 0.1 + 0.6 * Math.exp(-Math.abs(now - tapTime - 300) / 400);
  }
}
