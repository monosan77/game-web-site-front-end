import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

// 頂点の色と glow（kit.ts）で塗る材質。のっぺりしないよう、表面にかすれを足す
export function createPaint(options: THREE.MeshStandardMaterialParameters = {}) {
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, ...options });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "attribute float glow;\nvarying float vGlow;\nvarying vec3 vSpot;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nvGlow = glow; vSpot = position;",
      );
    shader.fragmentShader =
      `varying float vGlow;
varying vec3 vSpot;
float hash(vec3 p) { return fract(sin(dot(p, vec3(12.9, 78.2, 37.7))) * 43758.5); }
float grain(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y),
    f.z);
}
` +
      shader.fragmentShader
        .replace(
          "#include <color_fragment>",
          `#include <color_fragment>
diffuseColor.rgb *= mix(0.89 + 0.22 * grain(vSpot * vec3(13.0, 30.0, 13.0)), 1.0, clamp(abs(vGlow), 0.0, 1.0));`,
        )
        .replace(
          "#include <emissivemap_fragment>",
          "#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * max(vGlow, 0.0);",
        )
        .replace(
          "#include <metalnessmap_fragment>",
          `#include <metalnessmap_fragment>
float metal = clamp(-vGlow, 0.0, 1.0);
metalnessFactor = max(metalnessFactor, metal);
roughnessFactor = mix(roughnessFactor, 0.27, metal);`,
        );
  };
  return material;
}

// 金属に映り込む、部屋の明かり
export function createReflection(renderer: THREE.WebGLRenderer) {
  const generator = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const target = generator.fromScene(room, 0.04);
  room.dispose();
  generator.dispose();
  return target;
}

// まんなかが明るく、ふちに向かって消える丸。にじむ光・地面の明かり・砂ぼこりに使う
export function createGlowTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const fade = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    fade.addColorStop(0, "rgba(255,255,255,1)");
    fade.addColorStop(0.35, "rgba(255,255,255,.35)");
    fade.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = fade;
    ctx.fillRect(0, 0, 64, 64);
  }
  return new THREE.CanvasTexture(canvas);
}

let supported: boolean | null = null;
// 3D を描けるブラウザか。描けないまま作ると three がエラーを出すため、先に確かめる
export function canUse3D() {
  if (supported === null) {
    const gl = document.createElement("canvas").getContext("webgl2");
    supported = gl !== null;
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
  }
  return supported;
}
