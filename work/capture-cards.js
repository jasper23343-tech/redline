// Renders the Play-screen card art from the game itself and posts each image to tools/card-saver.mjs.
// In the page (production build, menu open): eval this file, then await __cards.run(names?) or __cards.preview(def).
(() => {
  const R = window.__redline;
  const THREE_V = R.camera.position.constructor;
  const W = 1280, H = 720;
  const v = () => new THREE_V();

  // camera placed in the car's track frame: along (+ ahead), side (+ right), up; looks at the car + lookAhead
  const SHOTS = {
    gt3:       { s: 1150, t: -1.0, hour: 17.6, cam: { along: 5.6, side: -3.1, up: 0.75, look: 0.4 } },
    endurance: { s: 5000, t: 0.6,  hour: 19.55, cam: { along: 7.5, side: 3.4, up: 1.0, look: -1.2 } },
    timetrial: { s: 19500, t: 0.2, hour: 12.5, ghost: 14, cam: { along: -8.5, side: -2.4, up: 1.9, look: 8 } },
    drift:     { s: 20400, t: 0, hour: 18.6, yaw: 0.5, cam: { along: 6.0, side: 5.2, up: 1.1, look: 0 } },
    open:      { s: 2600, t: -1.2, hour: 8.6,  cam: { along: -22, side: -9, up: 7.5, look: 30 } },
    formula:   { s: 20300, t: 0, hour: 15.0, noCar: true, cam: { along: -2, side: 0.5, up: 0.6, look: 60 } },
    career:    { s: 20690, t: 0, hour: 12.5, noCar: true, cam: { along: -40, side: -6, up: 4, look: 40 } },
    karting:   { s: 11950, t: 0, hour: 15.5, noCar: true, cam: { along: -18, side: -3, up: 2.2, look: 25 } },
    rally:     { s: 4400, t: 0, hour: 9.5, noCar: true, cam: { along: -12, side: 2, up: 1.4, look: 40 } },
  };

  const frameAt = (s, t) => {
    const fr = R.track.frameAt(R.track.wrap(s));
    const p = R.track.worldPoint(R.track.wrap(s), t, v());
    return { p, tan: fr.tan.clone(), right: fr.right.clone(), up: v().set(0, 1, 0) };
  };

  function place(def) {
    const { p, tan, right, up } = frameAt(def.s, def.t);
    R.car.reset(R.track.wrap(def.s));
    R.car.object.visible = !def.noCar;
    // settle the suspension, then pose the car where the shot wants it
    const still = { throttle: 0, brake: 1, steer: 0, shiftUp: false, shiftDown: false, lookBack: false, lookLeft: false, lookRight: false };
    for (let i = 0; i < 30; i++) R.car.step(1 / 60, still);
    R.car.update(1 / 60, false);
    const o = R.car.object;
    o.position.add(right.clone().multiplyScalar(def.t));
    if (def.yaw) { o.rotateY(def.yaw); }
    o.updateMatrix(); o.updateMatrixWorld(true);
    // ghost: the same car a few metres ahead
    R.ghost.object.visible = !!def.ghost;
    if (def.ghost) {
      const g = frameAt(def.s + def.ghost, def.t - 1.6);
      R.ghost.object.position.copy(o.position).add(g.p.clone().sub(p));
      R.ghost.object.quaternion.copy(o.quaternion);
      R.ghost.object.updateMatrix(); R.ghost.object.updateMatrixWorld(true);
    }
    const c = def.cam, cam = R.camera;
    const base = def.noCar ? p : o.position.clone();
    cam.position.copy(base).addScaledVector(tan, c.along).addScaledVector(right, c.side).addScaledVector(up, c.up);
    cam.lookAt(base.clone().addScaledVector(tan, c.look).addScaledVector(up, def.noCar ? 0.8 : 0.6));
    R.env.setTime(def.hour);
  }

  async function render(def, frames = 48) {
    const gl = R.renderer.getContext(), px = new Uint8Array(4);
    place(def);
    const focus = R.camera.position.clone();
    for (let i = 0; i < frames; i++) {
      R.env.update(1 / 60, R.camera, focus);
      R.trackWorld.update(1 / 60, R.camera, focus);
      R.post.render(1 / 60);
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      if (i % 8 === 7) await new Promise((r) => setTimeout(r, 0));
    }
    R.post.render(1 / 60); // again, synchronously: the drawing buffer is cleared once the page composites
    const src = R.renderer.domElement;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const sw = src.width, sh = src.height, k = Math.max(W / sw, H / sh);
    c.getContext('2d').drawImage(src, (W - sw * k) / 2, (H - sh * k) / 2, sw * k, sh * k);
    return c;
  }

  const begin = () => {
    R.renderer.setAnimationLoop(null);
    R.front.hide(); R.ui.setHudVisible(false); R.racingLine.mesh.visible = false;
    document.querySelector('.rl').style.display = 'none';
  };

  window.__cards = {
    SHOTS,
    /** renders one shot and shows it full-window (for framing) */
    async preview(def) {
      begin();
      const c = await render(typeof def === 'string' ? SHOTS[def] : def);
      let img = document.getElementById('cardprev');
      if (!img) { img = document.createElement('img'); img.id = 'cardprev'; img.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;object-fit:contain;z-index:99999;background:#000'; document.body.appendChild(img); }
      img.src = c.toDataURL('image/jpeg', 0.85);
      await img.decode();
      return 'ok';
    },
    /** renders and saves the named shots (all by default) */
    async run(names = Object.keys(SHOTS)) {
      begin();
      const out = [];
      for (const n of names) {
        const c = await render(SHOTS[n]);
        const blob = await new Promise((r) => c.toBlob(r, 'image/webp', 0.8));
        const res = await fetch('http://localhost:5199/save/' + n, { method: 'POST', body: blob });
        out.push(n + ':' + (res.ok ? blob.size : 'fail'));
      }
      return out.join(' ');
    },
  };
  return 'cards ready';
})();
