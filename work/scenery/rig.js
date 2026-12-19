/*
 * Screenshot + frame-time rig for the scenery work. Paste into the console of a loaded preview
 * (menu screen). It stops the page's own animation loop and renders frames itself, so every
 * shot and every bench run uses exactly the same camera.
 *   __rig.view(s, lat, h, s2, lat2, h2)  camera at track s / lateral lat / height h, looking at s2 / lat2 / h2
 *   __rig.world(x, z, h, x2, z2, h2)  the same in world x / z, heights above the ground
 *   __rig.settle(n)                      render n frames (TAA history, streaming)
 *   await __rig.bench(n)                 n timed frames with a pixel readback each -> { median, p10, p90, calls, tris }
 */
(() => {
  const R = window.__redline;
  R.renderer.setAnimationLoop(null);
  R.front.hide();
  const hide = (el) => { for (const c of el.children) { if (c.tagName === 'CANVAS') continue; if (c.querySelector('canvas')) hide(c); else c.style.display = 'none'; } };
  hide(document.body);
  R.env.setTime(14);
  const cam = R.camera, gl = R.renderer.getContext(), px = new Uint8Array(4);
  let last = { s: 0, lat: 0, h: 2, s2: 30, lat2: 0, h2: 1 };
  const place = () => {
    if (last.world) {   // world x, z with heights above the ground
      const g = (x, z) => R.env.heightAt(x, z);
      cam.position.set(last.x, g(last.x, last.z) + last.h, last.z);
      cam.lookAt(last.x2, g(last.x2, last.z2) + last.h2, last.z2);
      cam.updateMatrixWorld();
      return;
    }
    const p = R.track.worldPoint(R.track.wrap(last.s), last.lat), q = R.track.worldPoint(R.track.wrap(last.s2), last.lat2);
    cam.position.set(p.x, p.y + last.h, p.z);
    cam.lookAt(q.x, q.y + last.h2, q.z);
    cam.updateMatrixWorld();
  };
  const one = () => {
    place();
    R.env.update(1 / 60, cam, cam.position);
    R.trackWorld.update(1 / 60, cam, cam.position);
    R.post.render(1 / 60);
  };
  window.__rig = {
    view(s, lat, h, s2, lat2, h2 = 1) { last = { s, lat, h, s2, lat2, h2 }; this.settle(40); return 'ok'; },
    world(x, z, h, x2, z2, h2 = 2) { last = { world: true, x, z, h, x2, z2, h2 }; this.settle(40); return 'ok'; },
    settle(n = 40) { for (let i = 0; i < n; i++) one(); return n; },
    // GPU-bound cost: n frames in one task (nothing is presented, so no vsync wait), one readback at the end;
    // repeated `runs` times with a yield between -> per-frame ms, median of the runs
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
      return { perFrame: per.map((x) => +x.toFixed(2)), median: +per[Math.floor(per.length / 2)].toFixed(2) };
    },
    async bench(n = 150) {
      const ch = new MessageChannel(), yieldP = () => new Promise((r) => { ch.port1.onmessage = r; ch.port2.postMessage(0); });
      this.settle(30);
      const t = []; let calls = 0, tris = 0;
      for (let i = 0; i < n; i++) {
        const info = R.renderer.info;
        const t0 = performance.now();
        info.autoReset = false; info.reset();
        one();
        calls = Math.max(calls, info.render.calls); tris = Math.max(tris, info.render.triangles);
        info.autoReset = true;
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
        t.push(performance.now() - t0);
        await yieldP();
      }
      t.sort((a, b) => a - b);
      const q = (p) => +t[Math.min(t.length - 1, Math.floor(t.length * p))].toFixed(2);
      const size = R.renderer.getDrawingBufferSize(cam.position.clone());
      return { median: q(0.5), p10: q(0.1), p90: q(0.9), calls, tris, buffer: [size.x, size.y], hidden: document.hidden };
    },
  };
  return 'rig ready';
})();
