import * as T from 'three';
/** Shared unit cube/materials. All geometry is original procedural artwork. */
export class VoxelParts {
  readonly geometry = new T.BoxGeometry(1, 1, 1);
  private materials = new Map<string, T.MeshLambertMaterial>();
  material(color: string) {
    let m = this.materials.get(color);
    if (!m) { m = new T.MeshLambertMaterial({color}); this.materials.set(color, m); }
    return m;
  }
  box(parent: T.Object3D, color: string, x: number, y: number, z: number, w: number, h: number, d: number) {
    const mesh = new T.Mesh(this.geometry, this.material(color));
    mesh.position.set(x,y,z); mesh.scale.set(w,h,d); parent.add(mesh); return mesh;
  }
  dispose() { this.geometry.dispose(); for (const m of this.materials.values()) m.dispose(); }
}
export function beam(mesh: T.Object3D, from: T.Vector3, to: T.Vector3, width: number) {
  mesh.position.copy(from).lerp(to,.5); mesh.scale.set(width,from.distanceTo(to),width);
  mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),to.clone().sub(from).normalize());
}
