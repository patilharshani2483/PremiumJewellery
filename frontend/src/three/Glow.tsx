import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";

/** Velvet and gold can produce a stray not-a-number pixel at glancing angles; bloom would smear it across the whole picture. */
const CLEAN = {
  uniforms: { tDiffuse: { value: null } },
  vertexShader: "varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
  fragmentShader: "varying vec2 u; uniform sampler2D tDiffuse; void main(){ vec3 c=texture2D(tDiffuse,u).rgb; gl_FragColor=vec4(c.r>=0.&&c.r<900.?min(c.r,60.):0.,c.g>=0.&&c.g<900.?min(c.g,60.):0.,c.b>=0.&&c.b<900.?min(c.b,60.):0.,1.); }",
};
/** Soft bloom around the brightest lights. Replaces the normal render, so the scene needs its own background. */
export function Glow({ strength = 0.4, radius = 0.6, threshold = 0.9 }: { strength?: number; radius?: number; threshold?: number }) {
  const { gl, scene, camera, size, viewport } = useThree();
  const composer = useMemo(() => {
    const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
    const c = new EffectComposer(gl, target);
    c.addPass(new RenderPass(scene, camera));
    c.addPass(new ShaderPass(CLEAN));
    c.addPass(new UnrealBloomPass(new THREE.Vector2(256, 256), strength, radius, threshold));
    c.addPass(new OutputPass());
    return c;
  }, [gl, scene, camera, strength, radius, threshold]);
  useEffect(() => { composer.setPixelRatio(viewport.dpr); composer.setSize(size.width, size.height); }, [composer, size, viewport.dpr]);
  useEffect(() => () => { composer.passes.forEach((p) => p.dispose()); composer.dispose(); }, [composer]);
  useFrame((_, d) => composer.render(d), 1);
  return null;
}
