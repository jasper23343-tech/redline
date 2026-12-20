// Car check shots and Play-strip thumbnails, rendered by the game itself and posted to tools/cars/shot-saver.mjs.
// In the page (production build, ?car=<id>, menu open): eval this file, then
//   await __shots.session('day')         start Open Drive (day | night), stop the page loop, hide the UI
//   __shots.live('chase' | 'cockpit' | 'bonnet', n)   n real frames from the game's own camera
//   __shots.orbit(az, el, dist, lookY)    a still camera around the car (az 0 = ahead, PI/2 = right side)
//   await __shots.save('ingame', name)    the canvas as work/cars/ingame/<name>.jpg
//   await __shots.thumb(id)               a 3/4 front render cropped to the car -> public/assets/ui/cars/<id>.webp
(() => {
  const R = window.__redline;
  const V = R.camera.position.constructor;
  const SAVE = 'http://localhost:5198/save/';
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const hideUI = () => {
    const hide = (el) => { for (const c of el.children) { if (c.tagName === 'CANVAS') continue; if (c.querySelector('canvas')) hide(c); else c.style.display = 'none'; } };
    hide(document.body);
  };
  const still = (n, brake = 0) => {
    const cam = R.camera;
    for (let i = 0; i < n; i++) {
      R.env.update(1 / 60, cam, cam.position);
      R.trackWorld.update(1 / 60, cam, cam.position);
      R.car.model.update(R.car.vehicle, brake, 1 / 60);
      R.post.render(1 / 60);
    }
  };
  const blob = (canvas, type, q) => new Promise((r) => canvas.toBlob(r, type, q));
  let last = null;

  window.__shots = {
    async session(variant = 'day') {
      R.front.cb({ type: 'start', mode: 'open', variant });
      await wait(2500);
      R.renderer.setAnimationLoop(null);
      hideUI();
      return R.state;
    },
    live(mode, n = 60) {
      R.car.setCameraMode(mode);
      for (let i = 0; i < n; i++) R.frame();
      last = null;
      return mode;
    },
    orbit(az, el, d, ty = 0.7, n = 40, brake = 0) {
      const o = R.car.object, c = o.position.clone(), cam = R.camera;
      const f = new V(0, 0, -1).applyQuaternion(o.quaternion), r = new V(1, 0, 0).applyQuaternion(o.quaternion);
      const p = c.clone().addScaledVector(f, Math.cos(az) * Math.cos(el) * d).addScaledVector(r, Math.sin(az) * Math.cos(el) * d);
      p.y += Math.sin(el) * d + ty;
      cam.position.copy(p);
      cam.lookAt(c.x, c.y + ty, c.z);
      cam.updateMatrixWorld();
      R.car.setInterior?.(false, false);
      last = { az, el, d, ty, brake };
      still(n, brake);
      return 'ok';
    },
    async save(kind, name) {
      if (last) still(1, last.brake); else R.frame();
      const b = await blob(R.renderer.domElement, 'image/jpeg', 0.88);
      await fetch(`${SAVE}${kind}/${name}.jpg`, { method: 'POST', body: b });
      return b.size;
    },
    async thumb(id, W = 480, H = 216) {
      this.orbit(-0.75, 0.1, 6.4, 0.55, 60);
      // crop to the car's projected bounds, kept at W:H
      const cv = R.renderer.domElement, cw = cv.width, ch = cv.height;
      const pts = [];
      const o = R.car.object;
      const b = { min: new V(Infinity, Infinity, Infinity), max: new V(-Infinity, -Infinity, -Infinity) };
      o.updateMatrixWorld(true);
      R.car.model.root.traverse((m) => {
        if (!m.isMesh || !m.visible) return;
        m.geometry.computeBoundingBox();
        const bb = m.geometry.boundingBox;
        for (let i = 0; i < 8; i++) {
          const q = new V(i & 1 ? bb.max.x : bb.min.x, i & 2 ? bb.max.y : bb.min.y, i & 4 ? bb.max.z : bb.min.z).applyMatrix4(m.matrixWorld).project(R.camera);
          pts.push([(q.x * 0.5 + 0.5) * cw, (0.5 - q.y * 0.5) * ch]);
        }
      });
      for (const [x, y] of pts) { b.min.x = Math.min(b.min.x, x); b.max.x = Math.max(b.max.x, x); b.min.y = Math.min(b.min.y, y); b.max.y = Math.max(b.max.y, y); }
      let w = (b.max.x - b.min.x) * 1.08, h = (b.max.y - b.min.y) * 1.12;
      if (w / h < W / H) w = h * (W / H); else h = w / (W / H);
      const cx = (b.min.x + b.max.x) / 2, cy = (b.min.y + b.max.y) / 2;
      still(1);
      const out = document.createElement('canvas');
      out.width = W; out.height = H;
      out.getContext('2d').drawImage(cv, cx - w / 2, cy - h / 2, w, h, 0, 0, W, H);
      const bl = await blob(out, 'image/webp', 0.86);
      await fetch(`${SAVE}thumb/${id}.webp`, { method: 'POST', body: bl });
      return bl.size;
    },
    /**
     * GPU-bound frame cost from the current still camera (orbit first): n frames in one task, one pixel
     * readback at the end, `runs` times with a yield between -> per-frame ms per run and their median
     */
    async bench(n = 30, runs = 7) {
      const gl = R.renderer.getContext(), px = new Uint8Array(4);
      const ch = new MessageChannel(), yieldP = () => new Promise((r) => { ch.port1.onmessage = r; ch.port2.postMessage(0); });
      const read = () => { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); };
      still(20); read();
      const per = [];
      for (let k = 0; k < runs; k++) {
        await yieldP();
        const t0 = performance.now();
        still(n); read();
        per.push((performance.now() - t0) / n);
      }
      per.sort((a, b) => a - b);
      return { median: +per[runs >> 1].toFixed(2), runs: per.map((x) => +x.toFixed(2)), calls: R.renderer.info.render.calls, tris: R.renderer.info.render.triangles };
    },
    /** frame cost of the loaded car in three views: the orbit still, chase and cockpit, each the median of 3 benches */
    async perf() {
      const med = (a) => a.sort((x, y) => x - y)[a.length >> 1];
      const views = { orbit: () => this.orbit(-0.75, 0.1, 6.4, 0.55, 40), chase: () => this.live('chase', 60), cockpit: () => this.live('cockpit', 60) };
      const out = {};
      for (const [k, go] of Object.entries(views)) {
        const m = [];
        for (let i = 0; i < 3; i++) { go(); m.push((await this.bench(30, 11)).median); }
        out[k] = { median: med([...m]), benches: m };
      }
      return out;
    },
    /** the check set for the loaded car: cockpit, bonnet, chase, thumbnail, then night front / rear / braking */
    async all(id) {
      const out = {};
      this.live('cockpit', 60); out.cockpit = await this.save('ingame', `${id}-cockpit`);
      this.live('bonnet', 60); out.bonnet = await this.save('ingame', `${id}-bonnet`);
      this.live('chase', 90); out.chase = await this.save('ingame', `${id}-chase`);
      out.thumb = await this.thumb(id);
      R.front.cb({ type: 'start', mode: 'open', variant: 'night' });
      hideUI();
      this.live('chase', 120); out.nightChase = await this.save('ingame', `${id}-night-chase`);
      this.orbit(-0.55, 0.08, 7, 0.6, 60); out.nightFront = await this.save('ingame', `${id}-night-front`);
      this.orbit(Math.PI - 0.6, 0.1, 6.5, 0.6, 60, 1); out.nightBrake = await this.save('ingame', `${id}-night-brake`);
      return out;
    },
  };
  return 'shots ready';
})();
