import * as THREE from "three";

const holder = new THREE.Object3D();
const color = new THREE.Color();
const UP = new THREE.Vector3(0, 1, 0);
const from = new THREE.Vector3();
const direction = new THREE.Vector3();

export type Pose = {
  x: number;
  y: number;
  z: number;
  ry?: number;
  rx?: number;
  rz?: number;
  scale?: number;
  // 高さだけ、scale の何倍にするか
  tall?: number;
};

// 同じ形をたくさん、1回の描画で出す。毎コマ clear して、出すぶんだけ add する
export class Instances {
  readonly mesh: THREE.InstancedMesh;
  constructor(
    geometry: THREE.BufferGeometry,
    material: THREE.Material,
    private readonly max: number,
    options: { shadow?: boolean; tinted?: boolean; order?: number } = {},
  ) {
    this.mesh = new THREE.InstancedMesh(geometry, material, max);
    this.mesh.castShadow = this.mesh.receiveShadow = options.shadow ?? false;
    this.mesh.renderOrder = options.order ?? 0;
    this.mesh.frustumCulled = false;
    if (options.tinted) this.mesh.setColorAt(0, color.set("#ffffff"));
    this.mesh.count = 0;
  }
  clear() {
    this.mesh.count = 0;
  }
  private push(tint?: THREE.ColorRepresentation, strength = 1) {
    const { mesh } = this;
    if (mesh.count >= this.max) return;
    holder.updateMatrix();
    mesh.setMatrixAt(mesh.count, holder.matrix);
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) {
      mesh.setColorAt(mesh.count, color.set(tint ?? "#ffffff").multiplyScalar(strength));
      mesh.instanceColor.needsUpdate = true;
    }
    mesh.count++;
  }
  add({ x, y, z, ry = 0, rx = 0, rz = 0, scale = 1, tall = 1 }: Pose, tint?: THREE.ColorRepresentation, strength = 1) {
    holder.position.set(x, y, z);
    holder.rotation.set(rx, ry, rz, "YXZ");
    holder.scale.set(scale, scale * tall, scale);
    this.push(tint, strength);
  }
  // カメラのほうを向けて出す
  face(x: number, y: number, z: number, scale: number, camera: THREE.Camera, tint: string, strength = 1, tall = 1) {
    holder.position.set(x, y, z);
    holder.quaternion.copy(camera.quaternion);
    holder.scale.set(scale, scale * tall, scale);
    this.push(tint, strength);
  }
  // 2点をつなぐように出す（形は、高さ1の筒）
  span(a: THREE.Vector3, b: THREE.Vector3, width: number, tint: string, strength = 1) {
    from.copy(a);
    direction.copy(b).sub(a);
    const length = direction.length();
    if (length === 0) return;
    holder.position.copy(from).addScaledVector(direction, 0.5);
    holder.quaternion.setFromUnitVectors(UP, direction.divideScalar(length));
    holder.scale.set(width, length, width);
    this.push(tint, strength);
  }
}
