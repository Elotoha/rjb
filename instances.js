import * as T from "three";

// Instancing is limited to interchangeable meshes with the same finish.
// The stage itself stays at identity. Keep each door's animated hinges
// as transforms and submit just the surviving frames and leaves.
export function instanceDoors(stage, doors) {
  const batches = [];
  for (const width of new Set(doors.map((d) => d.width))) {
    const same = doors.filter((d) => d.width === width);
    if (same.length < 2) continue;
    for (const select of [
      (d) => d.jamb,
      (d) => d.wings[0],
      (d) => d.wings[1],
    ]) {
      const nodes = same.map(select);
      const sources = nodes.map((n) => n.children.find((m) => m.isMesh));
      const mesh = new T.InstancedMesh(
        sources[0].geometry,
        sources[0].material,
        nodes.length,
      );
      mesh.frustumCulled = false;
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      for (const [i, m] of sources.entries()) {
        m.removeFromParent();
        if (i) m.geometry.dispose();
      }
      stage.add(mesh);
      batches.push({ mesh, nodes, same });
    }
  }
  return () => {
    for (const { mesh, nodes, same } of batches) {
      let count = 0;
      for (let i = 0; i < nodes.length; i++) {
        const node = nodes[i];
        if (!same[i].jamb.visible) continue;
        node.updateWorldMatrix(true, false);
        mesh.setMatrixAt(count++, node.matrixWorld);
      }
      mesh.count = count;
      mesh.visible = count > 0;
      if (count) mesh.instanceMatrix.needsUpdate = true;
    }
  };
}
export function instanceStatic(parent, sources) {
  if (sources.length < 2) return;
  const mesh = new T.InstancedMesh(
    sources[0].geometry,
    sources[0].material,
    sources.length,
  );
  sources.forEach((s, i) => {
    s.updateMatrix();
    mesh.setMatrixAt(i, s.matrix);
    s.removeFromParent();
    if (s.material !== mesh.material) s.material.dispose();
  });
  mesh.computeBoundingSphere();
  parent.add(mesh);
}
