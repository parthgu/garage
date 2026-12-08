"use client";

import { Text } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useRef, useState } from "react";
import { Color, type Group, MathUtils, Matrix4, type Mesh, type PerspectiveCamera, Quaternion, Vector3 } from "three";
import { car } from "@/cars";
import { heroPose } from "./Rig";
import { COLORS, STUDIO, stage } from "./stage";

/**
 * The giant type. In the hero it is a real object standing in the studio
 * behind the car (so it parallaxes and is occluded for free). During the swoop
 * it is flown - position, rotation, scale - to the top-left corner of the
 * screen, where it lands exactly on the DOM corner label, which then takes over.
 */

const FONT = "/fonts/ArchivoBlack-Regular.ttf";
/** italic lean, matches the stripe graphic (tan of the angle) */
export const TYPE_SKEW = 0.2;
/** where the collapsed "M4" sits, px from the top-left; keep in sync with <CornerLabel> */
export const LABEL = { left: 28, top: 28, cap: 22 } as const;

type TroikaText = Mesh & {
  textRenderInfo?: { visibleBounds: [number, number, number, number] };
  fillOpacity: number;
  color: Color;
};

const shear = new Matrix4().set(1, TYPE_SKEW, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1);
const m = new Matrix4();
const heroPos = new Vector3();
const labelPos = new Vector3();
const pos = new Vector3();
const scl = new Vector3();
const quat = new Quaternion();
const identity = new Quaternion();
const typeColour = new Color(COLORS.type);
const inkColour = new Color(COLORS.ink);
const colour = new Color();

export function HeroType() {
  const group = useRef<Group>(null);
  const main = useRef<TroikaText>(null);
  const sub = useRef<TroikaText>(null);
  const tag = useRef<TroikaText>(null);
  const invalidate = useThree((s) => s.invalidate);
  // metrics of the main word at fontSize 1: [left, right, capHeight]
  const [metrics, setMetrics] = useState<[number, number, number] | null>(null);

  useFrame(({ camera, size }) => {
    const g = group.current;
    if (!g) return;
    if (!metrics || stage.swoop >= 0.9995) {
      g.visible = false;
      return;
    }
    g.visible = true;
    const [left, right, cap] = metrics;
    const width = right - left;
    const cam = camera as PerspectiveCamera;
    const aspect = size.width / size.height;
    const tanV = Math.tan(MathUtils.degToRad(cam.fov) / 2);

    // ---- hero: size the word against what the hero camera sees at the type's depth ----
    const hp = heroPose(size.width, size.height);
    const visH = 2 * Math.tan(MathUtils.degToRad(hp.fov) / 2) * (hp.r - STUDIO.typeZ);
    const visW = visH * aspect;
    const portrait = aspect < 0.8;
    const heroScale = Math.min((visW * (portrait ? 1.1 : 0.94)) / width, (visH * (portrait ? 0.3 : 0.66)) / cap);
    const hero = 1 - stage.swoop;
    // stand the word on the same on-screen ground line as the car (it is further away, so lower in the world)
    const groundLine = (-hp.ty * -STUDIO.typeZ) / hp.r;
    heroPos.set(
      -(left + right) * 0.5 * heroScale - cap * heroScale * TYPE_SKEW * 0.5 - stage.parallax.x * 0.22 * hero,
      groundLine + (portrait ? visH * 0.2 : 0) + stage.scroll * 0.3 * hero,
      STUDIO.typeZ,
    );

    // ---- corner label: same word, pinned to the screen ---------------------------
    const d = cam.position.length();
    const pxToWorld = (2 * tanV * d) / size.height;
    const labelScale = (LABEL.cap * pxToWorld) / cap;
    // the rig may shift the projection (view offset) to keep the car clear of UI; undo it here
    const shiftX = cam.view?.enabled ? cam.view.offsetX : 0;
    const shiftY = cam.view?.enabled ? cam.view.offsetY : 0;
    labelPos
      .set(
        // (the word keeps its left side bearing, like the DOM label it lands on)
        -tanV * d * aspect + (LABEL.left + shiftX) * pxToWorld,
        tanV * d - (LABEL.top + LABEL.cap + shiftY) * pxToWorld,
        -d,
      )
      .applyMatrix4(cam.matrixWorld);

    // ---- blend ---------------------------------------------------------------------
    const t = stage.swoop * stage.swoop * (3 - 2 * stage.swoop);
    pos.lerpVectors(heroPos, labelPos, t);
    quat.slerpQuaternions(identity, cam.quaternion, t);
    const s = heroScale * Math.pow(labelScale / heroScale, t);
    m.compose(pos, quat, scl.setScalar(s)).multiply(shear);
    g.matrix.copy(m);
    g.matrixWorldNeedsUpdate = true;

    // white in the hero (the car is the dark element), ink as a label on the paper
    if (main.current) main.current.color = colour.lerpColors(typeColour, inkColour, MathUtils.smoothstep(stage.swoop, 0.35, 0.9));

    // secondary lines leave early; they don't fit in a corner label
    const fade = MathUtils.clamp(1 - stage.swoop * 3.2, 0, 1);
    if (sub.current) sub.current.fillOpacity = fade;
    if (tag.current) tag.current.fillOpacity = fade;
  });

  return (
    <group ref={group} matrixAutoUpdate={false} visible={false}>
      <Text
        ref={main}
        font={FONT}
        fontSize={1}
        letterSpacing={-0.045}
        anchorX="left"
        anchorY="bottom-baseline"
        color={COLORS.type}
        sdfGlyphSize={256}
        renderOrder={2}
        material-toneMapped={false}
        material-depthWrite={false}
        onSync={(text: TroikaText) => {
          const info = text.textRenderInfo;
          // the word is all flat-topped capitals/figures, so its ink height is the cap height
          if (info) setMetrics([info.visibleBounds[0], info.visibleBounds[2], info.visibleBounds[3]]);
          invalidate();
        }}
      >
        {car.title}
      </Text>
      {metrics && (
        <>
          <Text
            ref={sub}
            font={FONT}
            fontSize={0.043}
            letterSpacing={0.01}
            anchorX="left"
            anchorY="bottom-baseline"
            position={[metrics[0] + 0.004, metrics[2] + 0.028, 0]}
            color={COLORS.ink}
            sdfGlyphSize={128}
            renderOrder={2}
            material-toneMapped={false}
            material-depthWrite={false}
            onSync={invalidate}
          >
            {car.subtitle.toUpperCase().replace("XDRIVE", "xDRIVE")}
          </Text>
          <Text
            ref={tag}
            font={FONT}
            fontSize={0.043}
            letterSpacing={0.01}
            anchorX="right"
            anchorY="bottom-baseline"
            position={[metrics[1] - 0.004, metrics[2] + 0.028, 0]}
            color={COLORS.accent}
            sdfGlyphSize={128}
            renderOrder={2}
            material-toneMapped={false}
            material-depthWrite={false}
            onSync={invalidate}
          >
            {car.chassis}
          </Text>
        </>
      )}
    </group>
  );
}
