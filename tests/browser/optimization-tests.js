(async () => {
  const results = [];
  const check = (value, message) => { if (!value) throw new Error(message); };
  const run = async (name, action) => {
    try { await action(); results.push({ name, status: 'PASS' }); }
    catch (error) { results.push({ name, status: 'FAIL', detail: error.message }); }
  };
  const { createCanvasPool, mk } = await import('/js/canvas.js');
  const VD = await import('/js/video.js');
  const AI = await import('/js/ai.js');
  const pixels = (canvas) => canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
  const equal = (a, b) => a.length === b.length && a.every((value, index) => value === b[index]);
  await run('Canvas pool resets pixels and drawing state', async () => {
    const pool = createCanvasPool(), first = pool.get('test', 16, 16), ctx = first.getContext('2d');
    ctx.fillRect(0, 0, 16, 16); ctx.globalAlpha = 0.2; ctx.filter = 'blur(3px)'; ctx.globalCompositeOperation = 'destination-in';
    const reused = pool.get('test', 16, 16);
    check(first === reused, 'canvas was not reused');
    check(pixels(reused).every((v) => v === 0), 'pixels were not cleared');
    check(ctx.globalAlpha === 1 && ctx.filter === 'none' && ctx.globalCompositeOperation === 'source-over', 'drawing state leaked');
    check(pool.get('test', 32, 16).width === 32, 'resize failed');
  });
  await run('Pooled matte equals fresh output across background changes', async () => {
    const frame = mk(32, 24), ctx = frame.getContext('2d'); ctx.fillStyle = '#a93f27'; ctx.fillRect(0, 0, 32, 24);
    const a = { w: 8, h: 6, alpha: Float32Array.from({ length: 48 }, (_, i) => i / 47) }, pool = createCanvasPool();
    let previous;
    for (const bg of ['white', 'transparent', 'blur', 'color', 'green', 'white']) {
      const fresh = VD.applyMatte(frame, a, bg, '#335577');
      const reused = VD.applyMatte(frame, a, bg, '#335577', pool);
      check(equal(pixels(fresh), pixels(reused)), 'different pixels for ' + bg);
      if (bg === 'white' && previous) check(previous === reused, 'output canvas was not reused');
      if (bg === 'white') previous = reused;
    }
  });
  await run('Static mask cache equals uncached inpaint and reuses prepared data', async () => {
    const src = mk(128, 96), ctx = src.getContext('2d'); ctx.fillStyle = '#bc8e66'; ctx.fillRect(0, 0, 128, 96);
    const mask = mk(128, 96); mask.getContext('2d').fillRect(42, 32, 28, 20);
    const box = { x: 42, y: 32, w: 28, h: 20 }, cache = new WeakMap();
    const uncached = await AI.inpaint(src, mask, { box });
    const first = await AI.inpaint(src, mask, { box, maskCache: cache });
    const prepared = cache.get(mask);
    const second = await AI.inpaint(src, mask, { box, maskCache: cache });
    check(prepared === cache.get(mask), 'mask was prepared again');
    check(equal(pixels(uncached), pixels(first)) && equal(pixels(first), pixels(second)), 'cache changed output');
  });
  await run('Transparent WebM streaming preserves alpha and all frames', async () => {
    const frame = mk(64, 36), ctx = frame.getContext('2d'); ctx.fillStyle = '#e06542'; ctx.fillRect(32, 0, 32, 36);
    const video = document.createElement('video');
    video.muted = true;
    const stream = frame.captureStream(10), chunks = [];
    const recorder = new MediaRecorder(stream, { mimeType: 'video/webm;codecs=vp9' });
    recorder.ondataavailable = (event) => chunks.push(event.data);
    const stopped = new Promise((resolve) => { recorder.onstop = resolve; });
    let tick = 0;
    recorder.start();
    const timer = setInterval(() => { ctx.fillStyle = `hsl(${tick++ * 15} 70% 55%)`; ctx.fillRect(32, 0, 32, 36); }, 75);
    await new Promise((resolve) => setTimeout(resolve, 850));
    clearInterval(timer); recorder.stop(); await stopped;
    stream.getTracks().forEach((track) => track.stop());
    const source = await VD.loadVideo(new File(chunks, 'alpha-source.webm', { type: 'video/webm' }));
    let frames = 0;
    const { blob } = await VD.exportVideo({ V: source, fps: 10, format: 'webm', alpha: true, outW: 64, outH: 36, frameFn: async () => { frames++; return frame; } });
    const url = URL.createObjectURL(blob);
    try {
      video.src = url;
      await new Promise((resolve, reject) => { video.onloadeddata = resolve; video.onerror = () => reject(new Error('cannot decode output')); });
      await VD.seek(video, Math.min(0.3, video.duration / 2));
      const out = mk(64, 36); out.getContext('2d').drawImage(video, 0, 0);
      const data = pixels(out);
      check(data[(18 * 64 + 8) * 4 + 3] < 16, 'transparent half became opaque');
      check(data[(18 * 64 + 48) * 4 + 3] > 240, 'opaque half lost alpha');
      check(blob.size > 100 && video.duration > 0.3 && frames >= 4, `frames missing: ${frames}, duration=${video.duration}`);
    } finally { URL.revokeObjectURL(url); URL.revokeObjectURL(source.url); video.removeAttribute('src'); video.load(); }
  });
  await run('ComfyUI panel handles missing models and connected selection', async () => {
    const { vtools } = await import('/js/tools-video.js');
    const main = await import('/js/main.js');
    const core = await import('/js/core.js');
    const savedFetch = window.fetch;
    let models = [];
    window.fetch = async (url, options) => {
      if (!String(url).startsWith('/comfy/')) return savedFetch(url, options);
      const nodes = Object.fromEntries(['VHS_LoadVideo', 'VHS_VideoCombine', 'VHS_BatchManager', 'UpscaleModelLoader', 'ImageUpscaleWithModel', 'ImageScale'].map((name) => [name, name === 'UpscaleModelLoader' ? { input: { required: { model_name: ['COMBO', { options: models }] } } } : {}]));
      return Response.json(String(url).endsWith('object_info') ? nodes : {});
    };
    const wait = async () => { for (let i = 0; i < 100 && document.querySelector('#uComfyStatus').textContent.includes('正在'); i++) await new Promise((resolve) => setTimeout(resolve, 10)); };
    try {
      core.S.mode = 'video';
      main.selectTool('vup'); await wait();
      check(document.querySelector('#uBackend [value=comfy]').disabled, 'missing models should disable backend');
      check(document.querySelector('#uComfyStatus').textContent.includes('尚未安裝'), 'missing model reason not shown');
      models = ['sample.pth'];
      vtools.vup.bind(); await new Promise((resolve) => setTimeout(resolve, 50));
      const backend = document.querySelector('#uBackend'); backend.value = 'comfy'; backend.dispatchEvent(new Event('change'));
      check(!document.querySelector('#uComfyModels').hidden, 'model selector is hidden');
      check(document.querySelector('#uComfyModel').value === 'sample.pth', 'model list missing');
      check(document.querySelector('input[name=um]').disabled, 'browser model controls should be disabled');
      backend.value = 'browser'; backend.dispatchEvent(new Event('change'));
    } finally { window.fetch = savedFetch; }
  });
  return results;
})
