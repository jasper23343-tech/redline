/*
 * Frame-cost benchmark for the anti-aliasing paths. Paste into the console on the menu screen of
 * http://localhost:5189/?aa=taa (or ?aa=msaa, ?aa=fxaa) as soon as the page has loaded.
 *
 * Drives whole frames itself through __redline.frame(), so it does not depend on requestAnimationFrame (which
 * a hidden or background page throttles), and reads one pixel back after each one so the GPU work lands inside
 * the timed region (in Chrome gl.finish() returns before the GPU is done: it reported 3 ms for a 2M triangle
 * frame). It times every frame the menu's attract camera spends between 60 m and 210 m past its
 * start point, so every run covers the same stretch of track. The result is left on window.__bench.
 */
(async () => {
  const R = window.__redline, gl = R.renderer.getContext(), track = R.track;
  const FROM = 60, TO = 210;
  const origin = track.wrap(track.length - 60 - 400);
  const channel = new MessageChannel();
  const yieldToPage = () => new Promise((r) => { channel.port1.onmessage = r; channel.port2.postMessage(0); });
  const times = [], pixel = new Uint8Array(4);
  let hint = -1, along = 0, calls = 0, triangles = 0;
  window.__bench = { done: false };
  const render = R.post.render.bind(R.post);
  R.post.render = (dt) => { // scene statistics come from the first pass, before later passes overwrite them
    const info = R.renderer.info;
    info.autoReset = false; info.reset(); render(dt); info.autoReset = true;
    calls = info.render.calls; triangles = info.render.triangles;
  };
  while (along < TO) {
    const t0 = performance.now();
    R.frame();
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
    const ms = performance.now() - t0;
    const at = track.project(R.camera.position.x, R.camera.position.z, hint);
    hint = at.i;
    along = track.wrap(at.s - origin);
    if (along > track.length / 2) along = 0; // still behind the start point
    if (along >= FROM && along < TO) times.push(ms);
    window.__bench.along = along;
    await yieldToPage();
  }
  R.post.render = render;
  times.sort((a, b) => a - b);
  const q = (p) => +times[Math.min(times.length - 1, Math.floor(times.length * p))].toFixed(2);
  const size = R.renderer.getDrawingBufferSize(R.camera.position.clone());
  window.__bench = {
    done: true, aa: new URLSearchParams(location.search).get('aa') || 'taa', frames: times.length,
    median: q(0.5), p10: q(0.1), p90: q(0.9), max: q(1), buffer: [size.x, size.y], calls, triangles,
    quality: R.settings.quality, glError: gl.getError(), hidden: document.hidden,
  };
})();
