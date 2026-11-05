// Local ComfyUI API. VHS owns batch requeueing; jobs retain our unique client_id.
import { abortCheck } from './canvas.js';

/**
 * @typedef {{available: boolean, models: string[], reason: string}} Detection
 * @typedef {{file: File, model: string, width: number, height: number, fps: number,
 * format: string, signal?: AbortSignal, onProgress?: (value: number, label?: string) => void,
 * pollMs?: number}} UpscaleOptions
 * @typedef {{video: string, model: string, width: number, height: number, fps: number,
 * format: string, prefix: string}} WorkflowOptions
 */

async function api(path, { signal, ...options } = {}) {
  const response = await fetch('/comfy' + path, {
    ...options, signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(120000)]) : AbortSignal.timeout(120000),
  });
  if (!response.ok) {
    const detail = await response.text();
    throw new Error(`ComfyUI ${path}: HTTP ${response.status}${detail ? ' ' + detail.slice(0, 1500) : ''}`);
  }
  return response;
}
const json = async (path, options) => {
  const body = await (await api(path, options)).text();
  return body ? JSON.parse(body) : {};
};
const post = (path, body, signal) => json(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal });

/** @param {{signal?: AbortSignal}} options @returns {Promise<Detection>} */
export async function detect({ signal } = {}) {
  try {
    signal = signal ? AbortSignal.any([signal, AbortSignal.timeout(5000)]) : AbortSignal.timeout(5000);
    await json('/system_stats', { signal });
    const nodes = await json('/object_info', { signal });
    const required = ['VHS_LoadVideo', 'VHS_VideoCombine', 'VHS_BatchManager', 'UpscaleModelLoader', 'ImageUpscaleWithModel', 'ImageScale'];
    const missing = required.filter((name) => !nodes[name]);
    if (missing.length) return { available: false, models: [], reason: '缺少節點：' + missing.join('、') };
    const spec = nodes.UpscaleModelLoader.input.required.model_name;
    const models = Array.isArray(spec[0]) ? spec[0] : spec[1]?.options || [];
    return { available: models.length > 0, models, reason: models.length ? '' : 'ComfyUI 尚未安裝放大模型（models/upscale_models）' };
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    return { available: false, models: [], reason: '無法連線到本機 ComfyUI，請確認服務與 serve.py 已啟動' };
  }
}

/** @param {WorkflowOptions} options @returns {Record<string, {class_type: string, inputs: Record<string, unknown>}>} */
export function workflow({ video, model, width, height, fps, format, prefix }) {
  const batch = Math.max(1, Math.min(16, Math.floor(128 * 1024 * 1024 / (width * height * 3 * 4))));
  return {
    '1': { class_type: 'VHS_BatchManager', inputs: { frames_per_batch: batch } },
    '2': { class_type: 'VHS_LoadVideo', inputs: { video, force_rate: fps, custom_width: 0, custom_height: 0, frame_load_cap: 0, skip_first_frames: 0, select_every_nth: 1, format: 'None', meta_batch: ['1', 0] } },
    '3': { class_type: 'UpscaleModelLoader', inputs: { model_name: model } },
    '4': { class_type: 'ImageUpscaleWithModel', inputs: { upscale_model: ['3', 0], image: ['2', 0] } },
    '5': { class_type: 'ImageScale', inputs: { image: ['4', 0], upscale_method: 'lanczos', width, height, crop: 'disabled' } },
    '6': { class_type: 'VHS_VideoCombine', inputs: { images: ['5', 0], audio: ['2', 2], meta_batch: ['1', 0], frame_rate: fps, loop_count: 0, filename_prefix: prefix, format: format === 'mp4' ? 'video/h264-mp4' : 'video/webm', pingpong: false, save_output: true, pix_fmt: 'yuv420p', crf: 19, save_metadata: true, trim_to_audio: false } },
  };
}

async function cancel(clientId) {
  // Never clear the shared queue or globally interrupt another user's job.
  for (let attempt = 0; attempt < 2; attempt++) {
    const queue = await json('/queue');
    const ours = (items) => (items || []).filter((item) => item[3]?.client_id === clientId);
    const pending = ours(queue.queue_pending).map((item) => item[1]);
    if (pending.length) await post('/queue', { delete: pending });
    for (const item of ours(queue.queue_running)) await post('/interrupt', { prompt_id: item[1] });
    if (attempt === 0) await pause(100);
  }
}

function pause(ms, signal) {
  return new Promise((resolve, reject) => {
    abortCheck(signal);
    const done = () => { signal?.removeEventListener('abort', aborted); resolve(); };
    const timer = setTimeout(done, ms);
    const aborted = () => { clearTimeout(timer); signal.removeEventListener('abort', aborted); reject(new DOMException('Aborted', 'AbortError')); };
    signal?.addEventListener('abort', aborted, { once: true });
  });
}

/** @param {UpscaleOptions} options @returns {Promise<{blob: Blob, note: string}>} */
export async function upscaleVideo({ file, model, width, height, fps, format, signal, onProgress, pollMs = 1000 }) {
  const clientId = crypto.randomUUID();
  let submitted = false;
  try {
    abortCheck(signal);
    onProgress?.(0, '上傳到本機 ComfyUI…');
    const form = new FormData();
    form.append('image', file, clientId + (file.name?.match(/\.[a-z0-9]+$/i)?.[0] || (file.type === 'video/webm' ? '.webm' : '.mp4')));
    form.append('type', 'input');
    form.append('subfolder', 'xiuxiu');
    const uploaded = await json('/upload/image', { method: 'POST', body: form, signal });
    const video = (uploaded.subfolder ? uploaded.subfolder + '/' : '') + uploaded.name;
    const prefix = 'xiuxiu/' + clientId;
    submitted = true;
    await post('/prompt', { client_id: clientId, prompt: workflow({ video, model, width, height, fps, format, prefix }) }, signal);
    const deadline = Date.now() + 6 * 60 * 60 * 1000;
    while (Date.now() < deadline) {
      abortCheck(signal);
      const history = await json('/history?max_items=1000', { signal });
      const jobs = Object.values(history).filter((job) => job.prompt?.[3]?.client_id === clientId);
      for (const job of jobs) {
        const error = job.status?.messages?.find(([type]) => type === 'execution_error' || type === 'execution_interrupted');
        if (error) throw new Error(`ComfyUI 節點 ${error[1]?.node_type || error[1]?.node_id || ''}：${error[1]?.exception_message || '工作已中止'}`);
        const output = job.outputs?.['6'];
        const result = output?.gifs?.find((entry) => entry.type === 'output');
        if (result && !output.unfinished_batch?.[0]) {
          onProgress?.(0.95, '下載本機處理結果…');
          const query = new URLSearchParams({ filename: result.filename, subfolder: result.subfolder || '', type: result.type });
          const blob = await (await api('/view?' + query, { signal })).blob();
          onProgress?.(1);
          return { blob, note: '由本機 ComfyUI 處理；原始檔與結果會保留在 ComfyUI。' };
        }
      }
      onProgress?.(Math.min(0.9, 0.1 + jobs.length * 0.02), `ComfyUI 處理中（已完成 ${jobs.length} 批）…`);
      await pause(pollMs, signal);
    }
    throw new Error('ComfyUI 處理逾時，請查看本機服務');
  } catch (error) {
    if (submitted) {
      try { await cancel(clientId); }
      catch (cleanupError) { throw new Error(`${error.message}；無法停止 ComfyUI 工作：${cleanupError.message}`, { cause: error }); }
    }
    throw error;
  }
}
