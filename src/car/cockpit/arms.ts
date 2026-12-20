import * as THREE from 'three';

const up = new THREE.Vector3(0, 1, 0);
const axis = new THREE.Vector3(), pole = new THREE.Vector3(), dir = new THREE.Vector3();

function span(part: THREE.Mesh, a: THREE.Vector3, b: THREE.Vector3) {
  part.position.lerpVectors(a, b, 0.5);
  part.scale.y = dir.subVectors(b, a).length() + 0.035;
  part.quaternion.setFromUnitVectors(up, dir.normalize());
}

/** Solve in the tilted column frame, before the steering rotation. */
export class DriverArms {
  readonly group = new THREE.Group();
  private readonly limbs;

  constructor(wheel: THREE.Group, eye: readonly number[]) {
    this.group.name = 'driver-arms';
    this.group.visible = false;
    const sleeve = new THREE.MeshStandardMaterial({ color: 0x364255, roughness: 0.88 });
    const glove = new THREE.MeshStandardMaterial({ color: 0x15181e, roughness: 0.72 });
    const trim = new THREE.MeshStandardMaterial({ color: 0xe34129 });
    const ball = new THREE.SphereGeometry(1, 10, 7);
    const inverse = wheel.quaternion.clone().invert();
    this.limbs = [-1, 1].map(side => {
      const shoulder = new THREE.Vector3(eye[0] + side * 0.2, eye[1] - 0.22, eye[2] + 0.09)
        .sub(wheel.position).applyQuaternion(inverse);
      const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.059, 0.078, 1, 10), sleeve);
      const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.043, 0.062, 1, 10), sleeve);
      const elbow = new THREE.Mesh(ball, sleeve);
      elbow.scale.setScalar(0.063);
      const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.047, 0.12, 10), glove);
      cuff.position.y = 0.41;
      const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.035, 10), trim);
      stripe.position.y = 0.34;
      lower.add(cuff, stripe);
      const hand = new THREE.Group();
      const palm = new THREE.Mesh(ball, glove);
      palm.scale.set(0.041, 0.054, 0.048);
      palm.position.set(side * 0.157, 0, 0.015);
      const thumb = new THREE.Mesh(ball, glove);
      thumb.scale.set(0.018, 0.035, 0.02);
      thumb.position.set(side * 0.123, 0.022, 0.025);
      thumb.rotation.z = side * 0.6;
      hand.add(palm, thumb);
      this.group.add(upper, lower, elbow, hand);
      return { side, shoulder, upper, lower, elbow, hand, wrist: new THREE.Vector3() };
    });
  }

  pose(spin: THREE.Quaternion) {
    for (let i = 0; i < 2; i++) {
      const { side, shoulder, upper, lower, elbow, hand, wrist } = this.limbs[i];
      hand.quaternion.copy(spin);
      wrist.set(side * 0.159, -0.012, 0.047).applyQuaternion(spin);
      // Two equal 33 cm bones. Project the outward/downward bend onto the elbow circle.
      const half = axis.subVectors(wrist, shoulder).length() * 0.5;
      axis.normalize();
      pole.set(side * 0.58, -1, -0.3);
      pole.addScaledVector(axis, -pole.dot(axis)).normalize();
      elbow.position.lerpVectors(shoulder, wrist, 0.5)
        .addScaledVector(pole, Math.sqrt(Math.max(0, 0.33 ** 2 - half ** 2)));
      span(upper, shoulder, elbow.position);
      span(lower, elbow.position, wrist);
    }
  }
}
