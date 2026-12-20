exec(open('work/fleet/service.py',encoding='utf-8-sig').read().split("edit('gfx")[0])
edit('car/Input.ts',('steer: [0.34, 0.16]', 'steer: [0.285, 0.15]'))
edit('car/Vehicle.ts',('const STEER_GAMMA = 1.5;', 'const STEER_GAMMA = 1.39;'),('rate = 2.2 / (1 + V / 14);','rate = (2.2 + .34 * (1 - smooth01((V - 17) / 18))) / (1 + V / 14);'),('    return Math.min(lock, Math.max(lock * this.lockScale / (1 + V / 7), this.limitLock(V)));', '''    // Extra lock for tight bends fades out by 125 km/h. The front slip
    // limiter still prevents steering beyond the peak of the tyre curve.
    const boost = this.assists.steeringAssist ? .095 * (1 - smooth01((V - 18) / 17)) : 0;
    return Math.min(lock, (1 + boost) * Math.max(lock * this.lockScale / (1 + V / 7), this.limitLock(V)));'''))
edit('game/RacingLine.ts',('const GRIP = 12.8','const GRIP = 10.9'),('const BRAKING = 11;', 'const BRAKING = 8.8;'),('targetSpeeds(track: TrackData)', 'targetSpeeds(track: TrackData, traction = 1)'),
('    v[i] = k > AERO + GRIP / (TOP_SPEED * TOP_SPEED) ? Math.sqrt(GRIP / (k - AERO)) : TOP_SPEED;', '''    const effective = k - AERO * traction;
    v[i] = effective > 0 ? Math.min(TOP_SPEED, Math.sqrt(GRIP * traction / effective)) : TOP_SPEED;'''),
('      v[i] = Math.min(v[i], Math.sqrt(next * next + 2 * BRAKING * step));','''      const j = (i + 1) % n;
      const ds = Math.hypot(px[j]-px[i], pz[j]-pz[i]);
      const drop = Math.max(0, track.y[i]-track.y[j]);
      // Leave some of the friction circle for turning while slowing down.
      const turn = Math.min(1, curv[i]*next*next / (GRIP*traction));
      const work = BRAKING * traction * ds * (1 - .28*turn*turn);
      v[i] = Math.min(v[i], Math.sqrt(next*next + 2*Math.max(.35*work, work - 9.81*drop)));'''),
('  return v;', '''  // Keep the minimum through the driver's reaction window. Never advance
  // the acceleration cue to before the apex, including at the lap seam.
  const guide = new Float32Array(n);
  for (let i=0; i<n; i++) {
    const lead = Math.ceil((.48*v[i]+3)/step);
    let safe = v[i];
    for(let j=1;j<=lead;j++) safe = Math.min(safe,v[(i+j)%n]);
    guide[i]=safe;
  }
  return guide;'''),
('( uCarSpeed - vSpeed ) / ( 0.14 * vSpeed + 1.5 )','( uCarSpeed - vSpeed * .94 ) / ( .095 * vSpeed + .7 )'),
('  private readonly window: number;', '  private readonly window: number;\n  private traction = 1;'),
('  update(s: number, speed: number) {', '''  update(s: number, speed: number, grip = 1, wetness = 0, health = 1) {
    const next = THREE.MathUtils.clamp(grip*(1-.29*wetness)*(.55+.45*health),.32,1);
    if (this.mesh.visible && Math.abs(this.traction-next) >= .02) {
      this.traction = next;
      const profile = targetSpeeds(this.track,next);
      const a = this.mesh.geometry.getAttribute('aSpeed');
      for (let i=0;i<a.count;i++) a.setX(i,profile[(i>>1)%profile.length]);
      a.needsUpdate = true;
    }'''))
edit('main.ts',('racingLine.update(car.telemetry.s, car.telemetry.speed);', '''racingLine.update(car.telemetry.s, car.telemetry.speed, car.vehicle.gripScale,
      car.vehicle.wetness, Math.min(...car.vehicle.tyreHealth));'''))
