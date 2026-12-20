/*
 * Screenshot + frame-time rig for the graphics work (work/gfx). Load it in a preview on the menu screen:
 *   await import('http://127.0.0.1:5201/rig.js?' + Date.now())     (needs `node work/gfx/saver.mjs`)
 * It stops the page's own loop and renders frames itself, so every shot and bench uses the same camera.
 * Nothing here writes the saved settings: settings changes go to the modules directly, on a copy.
 *   __rig.view(s, lat, h, s2, lat2, h2)   camera at track s / lateral lat / height h, looking at s2 / lat2 / h2
 *   __rig.chase(back, up, ahead)          camera behind the player's car, looking past it
 *   __rig.set({ timeOfDay, weather, quality, reflections, shadows, bloom })   apply a settings copy to env + post
 *   __rig.settle(n)                       render n frames (TAA history, streaming, probe)
 *   await __rig.batch(30, 7)              GPU-bound per-frame ms: 30 frames in one task, one readback, 7 runs
 *   await __rig.shot(name)                save the next frame to work/gfx/<name>.jpg
 *   __rig.info()                          draw calls, triangles, buffer size of one frame
 */
(() => {
  const R = window.__redline;
  R.renderer.setAnimationLoop(null);
  R.front.hide();
  const hide = (el) => { for (const c of el.children) { if (c.tagName === 'CANVAS') continue; if (c.querySelector('canvas')) hide(c); else c.style.display = 'none'; } };
  hide(document.body);
  const cam = R.camera, gl = R.renderer.getContext(), px = new Uint8Array(4);
  const SAVE = 'http://127.0.0.1:5201/save/';
  let last = null;
  const place = () => {
    if (!last) return;
    if (last.chase) {
      const o = R.car.object; o.updateMatrixWorld();
      const p = o.getWorldPosition(cam.position.clone());
      const f = cam.position.clone().set(0, 0, 1).applyQuaternion(o.getWorldQuaternion(cam.quaternion.clone())).setY(0).normalize();
      if (last.flip) f.multiplyScalar(-1);
      cam.position.copy(p).addScaledVector(f, -last.back); cam.position.y += last.up;
      cam.lookAt(p.x + f.x * last.ahead, p.y + 0.9, p.z + f.z * last.ahead);
      cam.updateMatrixWorld();
      return;
    }
    if (last.ds) { last.s += last.ds; last.s2 += last.ds; }
    const p = R.track.worldPoint(R.track.wrap(last.s), last.lat), q = R.track.worldPoint(R.track.wrap(last.s2), last.lat2);
    cam.position.set(p.x, p.y + last.h, p.z);
    cam.lookAt(q.x, q.y + last.h2, q.z);
    cam.updateMatrixWorld();
  };
  const one = () => {
    place();
    const focus = R.car.object.getWorldPosition(cam.position.clone());
    R.env.update(1 / 60, cam, focus);
    R.trackWorld.update(1 / 60, cam, focus);
    R.post.render(1 / 60);
  };
  let cur = { ...R.settings };
  window.__rig = {
    one,
    view(s, lat, h, s2, lat2, h2 = 1) { last = { s, lat, h, s2, lat2, h2 }; this.settle(60); return 'ok'; },
    /** a camera driving along the track at ds metres per frame (0.75 = 162 km/h at 60 fps) */
    drive(s, lat = 0, h = 1.2, ds = 0.75) { last = { s, lat, h, s2: s + 40, lat2: lat, h2: 0.8, ds }; this.settle(60); return 'ok'; },
    chase(back = 6.5, up = 1.9, ahead = 14, flip = false) { last = { chase: true, back, up, ahead, flip }; this.settle(60); return 'ok'; },
    set(patch) {
      cur = { ...cur, ...patch };
      if (patch.quality || patch.renderScale) {
        const b = { low: 0.85, medium: 1, high: 1.25 }[cur.quality];
        R.renderer.setPixelRatio(Math.min(devicePixelRatio, b) * cur.renderScale);
      }
      R.env.applySettings(cur);
      R.trackWorld.applySettings?.(cur);
      R.post.applySettings(cur);
      R.post.setSize(innerWidth, innerHeight);
      this.settle(60);
      return cur;
    },
    settle(n = 60) { for (let i = 0; i < n; i++) one(); return n; },
    info() {
      const info = R.renderer.info; info.autoReset = false; info.reset(); one();
      const r = { calls: info.render.calls, tris: info.render.triangles };
      info.autoReset = true;
      const size = R.renderer.getDrawingBufferSize(cam.position.clone());
      return { ...r, buffer: [size.x, size.y], programs: info.programs?.length };
    },
    async batch(n = 30, runs = 7) {
      const ch = new MessageChannel(), yieldP = () => new Promise((r) => { ch.port1.onmessage = r; ch.port2.postMessage(0); });
      this.settle(20);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      const per = [];
      for (let k = 0; k < runs; k++) {
        await yieldP();
        const t0 = performance.now();
        for (let i = 0; i < n; i++) one();
        gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
        per.push((performance.now() - t0) / n);
      }
      per.sort((a, b) => a - b);
      return { median: +per[Math.floor(per.length / 2)].toFixed(2), perFrame: per.map((x) => +x.toFixed(2)) };
    },
    /** key:fill on the road near the bottom of the frame: scene-linear luminance with and without the sun */
    keyfill(pts = [[300, 120], [400, 80], [150, 250], [1200, 300], [670, 60]]) {
      const T = R.post.sceneTarget.constructor, s = R.renderer.getDrawingBufferSize(cam.position.clone());
      const rt = new T(s.x, s.y, { type: 1016 });
      const half = (h) => { const e = (h >> 10) & 31, m = h & 1023; return e === 0 ? m * 2 ** -24 : (1 + m / 1024) * 2 ** (e - 15); };
      const lum = (x, y) => { const b = new Uint16Array(4); R.renderer.readRenderTargetPixels(rt, x, y, 1, 1, b); return 0.2126 * half(b[0]) + 0.7152 * half(b[1]) + 0.0722 * half(b[2]); };
      const rend = () => { place(); R.renderer.setRenderTarget(rt); R.renderer.render(R.scene, cam); R.renderer.setRenderTarget(null); };
      rend(); const full = pts.map((p) => lum(...p));
      const sun = R.env.sun, I = sun.intensity; sun.intensity = 0; rend(); const fill = pts.map((p) => lum(...p)); sun.intensity = I; rt.dispose();
      return { ratio: full.map((v, i) => +((v - fill[i]) / fill[i]).toFixed(2)), full: full.map((v) => +v.toFixed(3)) };
    },
    /** the standard comparison: chase view, clear then rain (puddle mirror on), `rounds` alternations of 30x7 batches */
    async std(rounds = 3) {
      this.chase(6.5, 1.9, 14, true);
      const out = { clear: [], rain: [] };
      for (let k = 0; k < rounds; k++) {
        this.set({ weather: 'clear' }); out.clear.push((await this.batch(30, 7)).median);
        this.set({ weather: 'rain' }); out.rain.push((await this.batch(30, 7)).median);
      }
      this.set({ weather: 'clear' });
      const info = this.info();
      return { ...out, calls: info.calls, tris: info.tris, buffer: info.buffer };
    },
    async shot(name, settle = 30) {
      this.settle(settle);
      one();
      const blob = await new Promise((r) => R.renderer.domElement.toBlob(r, 'image/jpeg', 0.9));
      await fetch(SAVE + name + '.jpg', { method: 'POST', body: blob });
      return name;
    },
  };
  return 'rig ready';
})();
