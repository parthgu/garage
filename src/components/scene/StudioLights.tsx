"use client";

import { Environment, Lightformer } from "@react-three/drei";
import { memo } from "react";

/**
 * A procedural photo studio, rendered once into an environment map (no HDRI
 * download, no realtime lights). A black car only reads through what it
 * reflects, so the "lights" are big soft panels placed for its body lines:
 *  - a long overhead softbox for the roof / shoulder line,
 *  - bright strips behind the car for the rim light on the silhouette,
 *  - the pale floor and walls bouncing back from below and the sides.
 *
 * Memoised: drei's <Environment> re-renders the whole cube (and the GPU then
 * re-filters it) every time its children change, i.e. on every render of this.
 */
export const StudioLights = memo(function StudioLights() {
  return (
    <Environment resolution={256} frames={1}>
      <color attach="background" args={["#0d0d0d"]} />
      {/* overhead softbox, running the length of the car */}
      <Lightformer form="rect" intensity={2.6} color="#ffffff" position={[0, 6, 0.5]} rotation-x={Math.PI / 2} scale={[13, 4.5, 1]} />
      {/* rim strips: above/behind (towards the back wall), catching the roofline and shoulders */}
      <Lightformer form="rect" intensity={40} color="#ffffff" position={[0, 4.6, -6]} rotation-x={0.62} scale={[16, 0.4, 1]} />
      <Lightformer form="rect" intensity={7} color="#fff4ea" position={[0, 1.4, -9]} scale={[18, 0.8, 1]} />
      {/* key from the camera side: a thin strip to draw the shoulder line, and a
          dim tall panel so the flanks have a little sheen instead of going dead */}
      <Lightformer form="rect" intensity={15} color="#ffffff" position={[0, 2.3, 10]} rotation-y={Math.PI} scale={[17, 0.16, 1]} />
      <Lightformer
        form="rect"
        intensity={0.8}
        color="#ffffff"
        position={[0, 5, 9]}
        rotation-y={Math.PI}
        rotation-x={-0.4}
        scale={[15, 3, 1]}
      />
      {/* end caps: light the nose and tail */}
      <Lightformer form="rect" intensity={5} color="#ffffff" position={[10, 2.6, 0]} rotation-y={-Math.PI / 2} scale={[5, 2, 1]} />
      <Lightformer form="rect" intensity={5} color="#ffffff" position={[-10, 2.6, 0]} rotation-y={Math.PI / 2} scale={[5, 2, 1]} />
      {/* the pale studio floor, bouncing up into the sills and bumpers */}
      <Lightformer form="rect" intensity={0.5} color="#e6e3dd" position={[0, -3, 0]} rotation-x={-Math.PI / 2} scale={[40, 40, 1]} />
    </Environment>
  );
});
