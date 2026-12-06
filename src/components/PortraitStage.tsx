import {
  Component,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ErrorInfo,
  type MutableRefObject,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import { clone as cloneSkinnedModel } from "three/addons/utils/SkeletonUtils.js";
import * as THREE from "three";
import gsap from "gsap";
import Styles from "./PortraitStage.module.scss";

const portraitPath = `${import.meta.env.BASE_URL}models/Naman%20standing%20rigged%20modal/base_basic_shaded.glb`;

export const MOONWALK_CLIP_NAME = "human_000037";
export const SALUTE_CLIP_NAME = "human_000052";
export const SITTING_CLIP_NAME = "human_000056";
export const STANDING_CLIP_NAME = "human_000092";

const boneAliases: Record<string, SemanticBoneName> = {
  hips: "Hips",
  spine: "Spine",
  spine1: "Spine1",
  spine2: "Spine2",
  neck: "Neck",
  head: "Head",
  leftarm: "LeftArm",
  leftforearm: "LeftForeArm",
  lefthand: "LeftHand",
  leftupleg: "LeftUpLeg",
  leftleg: "LeftLeg",
  leftfoot: "LeftFoot",
  rightarm: "RightArm",
  rightforearm: "RightForeArm",
  righthand: "RightHand",
  rightupleg: "RightUpLeg",
  rightleg: "RightLeg",
  rightfoot: "RightFoot",
};

const semanticBoneNames = Object.values(boneAliases);
const waveUpperArmDirection = new THREE.Vector3(-0.92, 0.24, 0.28);
const sceneLabels = [
  ["PORTFOLIO / N.B.", "SOFTWARE ENGINEER"],
  ["01 / SYSTEMS", "DART-SEZ"],
  ["02 / PERFORMANCE", "15–16 HRS → 2–3 MIN"],
  ["03 / APPLIED ML", "10K+ PRODUCTS"],
] as const;

export type CharacterMotion = {
  wave: number;
  walk: number;
  run: number;
  positionX: number;
  yaw: number;
  cameraX: number;
  cameraY: number;
  cameraZ: number;
  targetX: number;
  targetY: number;
};

export type LookState = {
  x: number;
  y: number;
  rotation: number;
  dragging: boolean;
};

type SemanticBoneName =
  | "Hips"
  | "Spine"
  | "Spine1"
  | "Spine2"
  | "Neck"
  | "Head"
  | "LeftArm"
  | "LeftForeArm"
  | "LeftHand"
  | "LeftUpLeg"
  | "LeftLeg"
  | "LeftFoot"
  | "RightArm"
  | "RightForeArm"
  | "RightHand"
  | "RightUpLeg"
  | "RightLeg"
  | "RightFoot";

type PoseAngles = [number, number, number];
type Pose = Record<SemanticBoneName, PoseAngles>;

type RigScratch = {
  parentWorld: THREE.Quaternion;
  parentInverse: THREE.Quaternion;
  delta: THREE.Quaternion;
  twist: THREE.Quaternion;
  localTarget: THREE.Quaternion;
  euler: THREE.Euler;
  fromDirection: THREE.Vector3;
  toDirection: THREE.Vector3;
  pointA: THREE.Vector3;
  pointB: THREE.Vector3;
  cameraPosition: THREE.Vector3;
  cameraTarget: THREE.Vector3;
};

function createPose(elapsed: number, mode: "idle" | "wave" | "walk" | "run", relax: number): Pose {
  const pose: Pose = {
    Hips: [0, 0, 0],
    Spine: [0, 0, 0],
    Spine1: [0, 0, 0],
    Spine2: [0, 0, 0],
    Neck: [0, 0, 0],
    Head: [0, 0, 0],
    LeftArm: [0.06, 0.05, -relax + 0.05],
    LeftForeArm: [-0.14, 0, 0],
    LeftHand: [0, 0, 0],
    RightArm: [0.06, -0.05, relax - 0.05],
    RightForeArm: [-0.14, 0, 0],
    RightHand: [0, 0, 0],
    LeftUpLeg: [0, 0, 0.02],
    LeftLeg: [0, 0, 0],
    LeftFoot: [0, 0, 0],
    RightUpLeg: [0, 0, -0.02],
    RightLeg: [0, 0, 0],
    RightFoot: [0, 0, 0],
  };
  const breath = Math.sin(elapsed * 2.2);

  if (mode === "idle") {
    pose.Spine[0] = breath * 0.02;
    pose.Spine2[0] = breath * 0.025;
    pose.Spine2[2] = Math.sin(elapsed * 1.1) * 0.015;
    pose.LeftArm[2] = -relax + 0.06 - breath * 0.02;
    pose.RightArm[2] = relax - 0.06 + breath * 0.02;
    pose.LeftForeArm[0] = -0.16 - breath * 0.02;
    pose.RightForeArm[0] = -0.16 - breath * 0.02;
  } else if (mode === "wave") {
    pose.Spine2[2] = 0.04;
    pose.Spine2[1] = -0.06;
    pose.Head[2] = -0.05;
    pose.LeftArm[2] = -relax + 0.08 - breath * 0.015;
    pose.LeftForeArm[0] = -0.18;
  } else if (mode === "walk") {
    const stride = elapsed * 4.6;
    const swing = Math.sin(stride);
    const lift = Math.cos(stride);
    pose.Spine[1] = -swing * 0.07;
    pose.Spine2[1] = -swing * 0.09;
    pose.Spine[0] = 0.06;
    pose.LeftUpLeg = [swing * 0.45, 0, 0.02];
    pose.LeftLeg = [Math.max(0, -lift) * 0.65, 0, 0];
    pose.LeftFoot = [-swing * 0.15, 0, 0];
    pose.RightUpLeg = [-swing * 0.45, 0, -0.02];
    pose.RightLeg = [Math.max(0, lift) * 0.65, 0, 0];
    pose.RightFoot = [swing * 0.15, 0, 0];
    pose.LeftArm = [-swing * 0.38, 0, -relax + 0.06];
    pose.LeftForeArm = [-0.22 - Math.max(0, swing) * 0.28, 0, 0];
    pose.RightArm = [swing * 0.38, 0, relax - 0.06];
    pose.RightForeArm = [-0.22 - Math.max(0, -swing) * 0.28, 0, 0];
  } else {
    const stride = elapsed * 8.4;
    const swing = Math.sin(stride);
    const lift = Math.cos(stride);
    pose.Spine[0] = 0.16;
    pose.Spine2[0] = 0.12;
    pose.Spine[1] = -swing * 0.11;
    pose.Spine2[1] = -swing * 0.14;
    pose.Hips[2] = swing * 0.04;
    pose.LeftUpLeg = [swing * 0.78, 0, 0.02];
    pose.LeftLeg = [Math.max(0, -lift) * 1.18 + 0.15, 0, 0];
    pose.LeftFoot = [-swing * 0.25, 0, 0];
    pose.RightUpLeg = [-swing * 0.78, 0, -0.02];
    pose.RightLeg = [Math.max(0, lift) * 1.18 + 0.15, 0, 0];
    pose.RightFoot = [swing * 0.25, 0, 0];
    pose.LeftArm = [-swing * 0.72, 0.15, -relax + 0.1];
    pose.LeftForeArm = [-1.15 - Math.max(0, swing) * 0.25, 0, 0];
    pose.RightArm = [swing * 0.72, -0.15, relax - 0.1];
    pose.RightForeArm = [-1.15 - Math.max(0, -swing) * 0.25, 0, 0];
  }

  return pose;
}

function applyWorldSpaceBoneOffset(
  bone: THREE.Bone | undefined,
  rx: number,
  ry: number,
  rz: number,
  scratch: RigScratch,
) {
  if (!bone?.parent) return;
  bone.parent.updateWorldMatrix(true, false);
  bone.parent.getWorldQuaternion(scratch.parentWorld);
  scratch.parentInverse.copy(scratch.parentWorld).invert();
  scratch.euler.set(rx, ry, rz, "YXZ");
  scratch.delta.setFromEuler(scratch.euler);
  scratch.localTarget
    .copy(scratch.parentInverse)
    .multiply(scratch.delta)
    .multiply(scratch.parentWorld)
    .multiply(bone.quaternion);
  bone.quaternion.copy(scratch.localTarget);
}

function aimBoneAxisWorld(
  root: THREE.Object3D,
  bone: THREE.Bone | undefined,
  child: THREE.Bone | undefined,
  direction: THREE.Vector3,
  twist: number,
  weight: number,
  scratch: RigScratch,
) {
  if (!bone?.parent || !child || weight <= 0) return;
  root.updateMatrixWorld(true);
  bone.getWorldPosition(scratch.pointA);
  child.getWorldPosition(scratch.pointB);
  scratch.fromDirection.subVectors(scratch.pointB, scratch.pointA);
  if (scratch.fromDirection.lengthSq() < 1e-8) return;
  scratch.fromDirection.normalize();
  scratch.toDirection.copy(direction).normalize();
  scratch.delta.setFromUnitVectors(scratch.fromDirection, scratch.toDirection);

  if (Math.abs(twist) > 1e-4) {
    scratch.twist.setFromAxisAngle(scratch.toDirection, twist);
    scratch.delta.premultiply(scratch.twist);
  }

  bone.parent.getWorldQuaternion(scratch.parentWorld);
  scratch.parentInverse.copy(scratch.parentWorld).invert();
  scratch.localTarget
    .copy(scratch.parentInverse)
    .multiply(scratch.delta)
    .multiply(scratch.parentWorld)
    .multiply(bone.quaternion);
  bone.quaternion.slerp(scratch.localTarget, THREE.MathUtils.clamp(weight, 0, 1));
  root.updateMatrixWorld(true);
}

export function PortraitModel({
  look,
  motion,
  onLoaded,
  onGreet,
}: {
  look: MutableRefObject<LookState>;
  motion: MutableRefObject<CharacterMotion>;
  onLoaded: () => void;
  onGreet: () => void;
}) {
  const { scene, animations } = useGLTF(portraitPath);
  const modelRoot = useRef<THREE.Group>(null);
  const smoothedPointer = useRef(new THREE.Vector2());
  const pointerTarget = useMemo(() => new THREE.Vector2(), []);
  const cameraTarget = useRef(new THREE.Vector3(0, 1.08, 0));
  const model = useMemo(() => {
    const clone = cloneSkinnedModel(scene);
    const bounds = new THREE.Box3().setFromObject(clone);
    const center = bounds.getCenter(new THREE.Vector3());
    clone.position.set(-center.x, -bounds.min.y, -center.z);
    clone.traverse((object) => {
      if (object instanceof THREE.Mesh) {
        object.castShadow = true;
        object.receiveShadow = true;
      }
    });
    return clone;
  }, [scene]);
  const mixer = useMemo(() => new THREE.AnimationMixer(model), [model]);
  const standingAction = useMemo(() => {
    const standingClip = animations.find(
      (animation) => animation.name === STANDING_CLIP_NAME,
    );
    if (!standingClip) {
      throw new Error(`The portrait is missing the "${STANDING_CLIP_NAME}" idle clip.`);
    }
    return mixer.clipAction(standingClip);
  }, [animations, mixer]);
  const rig = useMemo(() => {
    const bones: Partial<Record<SemanticBoneName, THREE.Bone>> = {};
    const bindRotations = new Map<THREE.Bone, THREE.Quaternion>();
    const bindPositions = new Map<THREE.Bone, THREE.Vector3>();
    const allBones: THREE.Bone[] = [];

    model.traverse((object) => {
      if (!(object instanceof THREE.Bone)) return;
      allBones.push(object);
      bindRotations.set(object, object.quaternion.clone());
      bindPositions.set(object, object.position.clone());
      const semanticName = boneAliases[object.name.toLowerCase().replace(/[^a-z0-9]/g, "")];
      if (semanticName) bones[semanticName] = object;
    });

    model.updateMatrixWorld(true);
    let armRelax = 0;
    if (bones.LeftArm && bones.LeftForeArm) {
      const shoulder = bones.LeftArm.getWorldPosition(new THREE.Vector3());
      const elbow = bones.LeftForeArm.getWorldPosition(new THREE.Vector3());
      const armDirection = elbow.sub(shoulder).normalize();
      const angleFromDown = THREE.MathUtils.radToDeg(
        Math.acos(THREE.MathUtils.clamp(-armDirection.y, -1, 1)),
      );
      if (angleFromDown > 48) {
        armRelax = THREE.MathUtils.degToRad(
          THREE.MathUtils.clamp(angleFromDown - 20, 50, 74),
        );
      }
    }

    return { bones, bindRotations, bindPositions, allBones, armRelax };
  }, [model]);
  const scratch = useMemo<RigScratch>(
    () => ({
      parentWorld: new THREE.Quaternion(),
      parentInverse: new THREE.Quaternion(),
      delta: new THREE.Quaternion(),
      twist: new THREE.Quaternion(),
      localTarget: new THREE.Quaternion(),
      euler: new THREE.Euler(),
      fromDirection: new THREE.Vector3(),
      toDirection: new THREE.Vector3(),
      pointA: new THREE.Vector3(),
      pointB: new THREE.Vector3(),
      cameraPosition: new THREE.Vector3(),
      cameraTarget: new THREE.Vector3(),
    }),
    [],
  );
  const waveForearmDirection = useMemo(() => new THREE.Vector3(), []);
  const reduceMotion = useMemo(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    [],
  );

  useEffect(() => {
    standingAction.reset().play();
    onLoaded();
    return () => {
      mixer.stopAllAction();
      mixer.uncacheRoot(model);
    };
  }, [mixer, model, onLoaded, standingAction]);

  useFrame((state, delta) => {
    const root = modelRoot.current;
    if (!root) return;
    const dt = Math.min(delta, 0.05);
    const time = state.clock.elapsedTime;
    const pose = motion.current;
    const cameraDamp = reduceMotion ? 1 : 1 - Math.exp(-5 * dt);
    const wave = THREE.MathUtils.clamp(pose.wave, 0, 1);
    const walk = reduceMotion ? 0 : THREE.MathUtils.clamp(pose.walk, 0, 1);
    const run = reduceMotion ? 0 : THREE.MathUtils.clamp(pose.run, 0, 1);
    const activeWeight = Math.min(wave + walk + run, 1);

    standingAction.setEffectiveWeight(activeWeight <= 0.001 ? 1 : 0);
    standingAction.setEffectiveTimeScale(reduceMotion ? 0 : 1);
    mixer.update(dt);

    scratch.cameraPosition.set(pose.cameraX, pose.cameraY, pose.cameraZ);
    scratch.cameraTarget.set(pose.targetX, pose.targetY, 0);
    state.camera.position.lerp(scratch.cameraPosition, cameraDamp);
    cameraTarget.current.lerp(scratch.cameraTarget, cameraDamp);
    state.camera.lookAt(cameraTarget.current);

    if (reduceMotion) {
      root.position.x = pose.positionX;
      root.rotation.y = THREE.MathUtils.clamp(
        pose.yaw + look.current.rotation,
        -2.4,
        2.4,
      );
    } else {
      root.position.x = THREE.MathUtils.damp(root.position.x, pose.positionX, 5, dt);
      root.rotation.y = THREE.MathUtils.damp(
        root.rotation.y,
        THREE.MathUtils.clamp(pose.yaw + look.current.rotation, -2.4, 2.4),
        5,
        dt,
      );
    }
    const bounce =
      walk * Math.abs(Math.cos(time * 4.6)) * 0.025 +
      run * Math.abs(Math.cos(time * 8.4)) * 0.055;
    root.position.y = reduceMotion
      ? bounce
      : THREE.MathUtils.damp(root.position.y, bounce, 8, dt);
    root.rotation.x = 0;

    if (activeWeight > 0.001) {
      for (const bone of rig.allBones) {
        const bindRotation = rig.bindRotations.get(bone);
        const bindPosition = rig.bindPositions.get(bone);
        if (bindRotation) bone.quaternion.copy(bindRotation);
        if (bindPosition) bone.position.copy(bindPosition);
      }

      const animationTime = reduceMotion ? 0 : time;
      const idlePose = createPose(animationTime, "idle", rig.armRelax);
      const wavePose = createPose(animationTime, "wave", rig.armRelax);
      const walkPose = createPose(animationTime, "walk", rig.armRelax);
      const runPose = createPose(animationTime, "run", rig.armRelax);
      const weightScale = wave + walk + run > 1 ? 1 / (wave + walk + run) : 1;
      const waveWeight = wave * weightScale;
      const walkWeight = walk * weightScale;
      const runWeight = run * weightScale;

      for (const boneName of semanticBoneNames) {
        const neutral = idlePose[boneName];
        const waveTarget = wavePose[boneName];
        const walkTarget = walkPose[boneName];
        const runTarget = runPose[boneName];
        const angles: PoseAngles = [0, 0, 0];
        for (let axis = 0; axis < 3; axis += 1) {
          angles[axis] =
            neutral[axis] * (1 - activeWeight) +
            waveTarget[axis] * waveWeight +
            walkTarget[axis] * walkWeight +
            runTarget[axis] * runWeight;
        }
        applyWorldSpaceBoneOffset(rig.bones[boneName], ...angles, scratch);
      }
    }

    if (wave > 0.001) {
      waveForearmDirection.set(-0.22 + Math.sin(time * 4.2) * 0.28, 0.94, 0.22);
      aimBoneAxisWorld(
        model,
        rig.bones.RightArm,
        rig.bones.RightForeArm,
        waveUpperArmDirection,
        0,
        wave,
        scratch,
      );
      aimBoneAxisWorld(
        model,
        rig.bones.RightForeArm,
        rig.bones.RightHand,
        waveForearmDirection,
        Math.PI * 0.48,
        wave,
        scratch,
      );
      applyWorldSpaceBoneOffset(
        rig.bones.RightHand,
        0.06 * wave,
        0.12 * wave,
        Math.sin(time * 4.2) * 0.22 * wave,
        scratch,
      );
    }

    pointerTarget.set(look.current.x, look.current.y);
    smoothedPointer.current.lerp(pointerTarget, 1 - Math.exp(-14 * dt));
    const lookYaw = smoothedPointer.current.x * 0.38;
    const lookPitch = smoothedPointer.current.y * 0.28;
    applyWorldSpaceBoneOffset(rig.bones.Spine2, lookPitch * 0.25, lookYaw * 0.25, 0, scratch);
    applyWorldSpaceBoneOffset(rig.bones.Neck, lookPitch * 0.3, lookYaw * 0.3, 0, scratch);
    applyWorldSpaceBoneOffset(rig.bones.Head, lookPitch * 0.55, lookYaw * 0.55, 0, scratch);
  });

  return (
    <group
      ref={modelRoot}
      scale={1.25}
      onClick={(event) => {
        event.stopPropagation();
        onGreet();
      }}
    >
      <primitive object={model} />
    </group>
  );
}

export class PortraitErrorBoundary extends Component<
  { children: ReactNode; onError: () => void },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: Error, _info: ErrorInfo) {
    console.error("Unable to render the 3D portrait.", error);
    this.props.onError();
  }

  render() {
    return this.state.hasError ? null : this.props.children;
  }
}

export default function PortraitStage({
  motion,
  activeScene,
}: {
  motion: MutableRefObject<CharacterMotion>;
  activeScene: number;
}) {
  const look = useRef<LookState>({ x: 0, y: 0, rotation: 0, dragging: false });
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const greet = useCallback(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.killTweensOf(motion.current, "wave");
    gsap
      .timeline()
      .to(motion.current, { wave: 1, duration: 0.45, ease: "power2.out" })
      .to(motion.current, {
        wave: 0,
        duration: 0.65,
        delay: 0.9,
        ease: "power2.inOut",
      });
  }, [motion]);

  const handleLoaded = useCallback(() => {
    setLoaded(true);
    greet();
  }, [greet]);

  function updatePointer(event: ReactPointerEvent<HTMLDivElement>) {
    const bounds = event.currentTarget.getBoundingClientRect();
    look.current.x = THREE.MathUtils.clamp(
      ((event.clientX - bounds.left) / bounds.width) * 2 - 1,
      -1,
      1,
    );
    look.current.y = THREE.MathUtils.clamp(
      ((event.clientY - bounds.top) / bounds.height) * 2 - 1,
      -1,
      1,
    );
    if (look.current.dragging) {
      look.current.rotation = THREE.MathUtils.clamp(
        look.current.rotation + event.movementX * 0.007,
        -1.2,
        1.2,
      );
    }
  }

  function stopDragging() {
    look.current.dragging = false;
    setIsDragging(false);
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (event.target !== event.currentTarget) return;
    if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) {
      return;
    }
    event.preventDefault();
    if (event.key === "ArrowLeft") look.current.rotation -= 0.12;
    if (event.key === "ArrowRight") look.current.rotation += 0.12;
    if (event.key === "ArrowUp") look.current.y = -0.8;
    if (event.key === "ArrowDown") look.current.y = 0.8;
  }

  function handleKeyUp(event: React.KeyboardEvent<HTMLDivElement>) {
    if (
      event.target === event.currentTarget &&
      (event.key === "ArrowUp" || event.key === "ArrowDown")
    ) {
      look.current.y = 0;
    }
  }

  const label = sceneLabels[activeScene] ?? sceneLabels[0];

  return (
    <div className={`hero-visual ${Styles.visual}`}>
      <div
        className={`model-stage ${Styles.stage}${isDragging ? " is-dragging" : ""}`}
        data-scene={activeScene}
        role="group"
        tabIndex={0}
        aria-label="Interactive 3D portrait. Move your pointer to turn the head, drag to rotate the model, and click the model to wave."
        onPointerMove={updatePointer}
        onPointerDown={(event) => {
          if (!loaded || event.button !== 0) return;
          look.current.dragging = true;
          setIsDragging(true);
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerUp={stopDragging}
        onPointerCancel={stopDragging}
        onPointerLeave={() => {
          if (!look.current.dragging) {
            look.current.x = 0;
            look.current.y = 0;
          }
        }}
        onKeyDown={handleKeyDown}
        onKeyUp={handleKeyUp}
      >
        <div className="stage-grid" aria-hidden="true" />
        <div className="stage-orbit stage-orbit-one" aria-hidden="true" />
        <div className="stage-orbit stage-orbit-two" aria-hidden="true" />
        <div className={Styles.vignette} aria-hidden="true" />
        <div className="stage-label">
          <span>{label[0]}</span>
          <span>{label[1]}</span>
        </div>
        {!loaded && (
          <div
            className={`model-loader${failed ? " has-error" : ""}`}
            role="status"
            aria-live="polite"
          >
            <span className="loader-dot" />
            <span>
              {failed ? "The 3D scene could not be loaded" : "Loading the rig..."}
            </span>
          </div>
        )}
        {!failed && (
          <PortraitErrorBoundary onError={() => setFailed(true)}>
            <Canvas
              id="model-canvas"
              aria-hidden="true"
              dpr={[1, 1.65]}
              camera={{ position: [0, 1.42, 4.9], fov: 32, near: 0.1, far: 50 }}
              gl={{ alpha: true, antialias: true, powerPreference: "low-power" }}
              onCreated={({ gl, camera }) => {
                gl.outputColorSpace = THREE.SRGBColorSpace;
                gl.toneMapping = THREE.ACESFilmicToneMapping;
                gl.toneMappingExposure = 1.15;
                camera.lookAt(0, 1.08, 0);
              }}
            >
              <hemisphereLight args={[0xffeaf0, 0x26121e, 2.2]} />
              <directionalLight position={[-3.5, 5, 4]} intensity={1} color={0xffe5dc} />
              <directionalLight position={[3.2, 2.5, -3]} intensity={1} color={0x8e516f} />
              <Suspense fallback={null}>
                <PortraitModel
                  look={look}
                  motion={motion}
                  onLoaded={handleLoaded}
                  onGreet={greet}
                />
              </Suspense>
            </Canvas>
          </PortraitErrorBoundary>
        )}
        <div className="stage-coordinates" aria-hidden="true">
          12° 58′ N
          <br />
          77° 35′ E
        </div>
        <div className="stage-caption">
          <span className="caption-index">FIG. 01</span>
          <span>SCROLL TO MOVE THROUGH THE WORK.</span>
        </div>
        <span className={`drag-hint ${Styles.dragHint}${loaded ? "" : " is-hidden"}`}>
          MOVE TO LOOK · DRAG TO TURN · CLICK TO WAVE
        </span>
      </div>
    </div>
  );
}
