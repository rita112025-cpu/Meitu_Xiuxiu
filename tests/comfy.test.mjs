import { test } from 'node:test';
import assert from 'node:assert/strict';
import { detect, workflow, upscaleVideo } from '../js/comfy.js';

const nodes = () => Object.fromEntries(['VHS_LoadVideo', 'VHS_VideoCombine', 'VHS_BatchManager', 'UpscaleModelLoader', 'ImageUpscaleWithModel', 'ImageScale'].map((name) => [name, name === 'UpscaleModelLoader' ? { input: { required: { model_name: ['COMBO', { options: ['test.pth'] }] } } } : {}]));
const response = (value) => Response.json(value);

test('detect supports current ComfyUI COMBO model lists', async (t) => {
  t.mock.method(globalThis, 'fetch', async (url) => response(url.endsWith('object_info') ? nodes() : {}));
  assert.deepEqual(await detect(), { available: true, models: ['test.pth'], reason: '' });
});

test('detect supports legacy model lists and reports missing models', async (t) => {
  const info = nodes();
  info.UpscaleModelLoader.input.required.model_name = [[]];
  t.mock.method(globalThis, 'fetch', async (url) => response(url.endsWith('object_info') ? info : {}));
  assert.match((await detect()).reason, /尚未安裝放大模型/);
  info.UpscaleModelLoader.input.required.model_name = [['old.pth']];
  assert.deepEqual((await detect()).models, ['old.pth']);
});

test('detect reports missing VHS and offline services', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => response({}));
  assert.match((await detect()).reason, /缺少節點/);
  globalThis.fetch = async () => { throw new TypeError('offline'); };
  assert.equal((await detect()).available, false);
});

test('workflow connects shared batch manager and original audio', () => {
  const graph = workflow({ video: 'a.mp4', model: 'test.pth', width: 3840, height: 2160, fps: 30, format: 'mp4', prefix: 'xiuxiu/a' });
  assert.equal(graph['1'].inputs.frames_per_batch, 1);
  assert.deepEqual(graph['6'].inputs.meta_batch, graph['2'].inputs.meta_batch);
  assert.deepEqual(graph['6'].inputs.audio, ['2', 2]);
  assert.equal(graph['2'].inputs.format, 'None');
});

function stubJob(t, { fail, abort, onDownload } = {}) {
  let clientId, polls = 0, submitted = 0;
  const posts = [];
  t.mock.method(globalThis, 'fetch', async (url, options = {}) => {
    if (url.endsWith('/upload/image')) return response({ name: 'fixture.mp4', subfolder: 'xiuxiu' });
    if (url.endsWith('/prompt')) { clientId = JSON.parse(options.body).client_id; submitted++; return response({ prompt_id: 'first' }); }
    if (url.includes('/history')) {
      polls++;
      if (abort) { abort.abort(); throw new DOMException('Aborted', 'AbortError'); }
      const job = { prompt: [0, 'batch', {}, { client_id: clientId }], status: { messages: fail ? [['execution_error', { node_type: 'ImageScale', exception_message: 'bad size' }]] : [] }, outputs: { '6': polls === 1 ? { unfinished_batch: [true] } : { gifs: [{ filename: 'final.mp4', subfolder: 'xiuxiu', type: 'output' }] } } };
      return response({ batch: job, unrelated: { prompt: [0, 'other', {}, { client_id: 'other' }], outputs: { '6': { gifs: [{ filename: 'wrong.mp4', type: 'output' }] } } } });
    }
    if (url.includes('/view?')) { onDownload?.(url); return new Response('video'); }
    if (url.endsWith('/queue') && !options.method) return response({ queue_running: [[0, 'ours', {}, { client_id: clientId }], [1, 'theirs', {}, { client_id: 'other' }]], queue_pending: [[2, 'pending', {}, { client_id: clientId }]] });
    posts.push([url, JSON.parse(options.body)]);
    return response({});
  });
  return { posts, submissions: () => submitted };
}
const opts = () => ({ file: new File(['fixture'], 'fixture.mp4', { type: 'video/mp4' }), model: 'test.pth', width: 640, height: 360, fps: 24, format: 'mp4', pollMs: 0 });

test('tracks VHS requeues by client_id without submitting duplicate prompts', async (t) => {
  const state = stubJob(t, { onDownload: (url) => assert.match(url, /final.mp4/) });
  assert.equal(await (await upscaleVideo(opts())).blob.text(), 'video');
  assert.equal(state.submissions(), 1);
});

test('node errors include node type and server message', async (t) => {
  stubJob(t, { fail: true });
  await assert.rejects(upscaleVideo(opts()), /ImageScale.*bad size/);
});

test('cancellation only deletes and interrupts this client jobs', async (t) => {
  const abort = new AbortController();
  const state = stubJob(t, { abort });
  await assert.rejects(upscaleVideo({ ...opts(), signal: abort.signal }), { name: 'AbortError' });
  assert.ok(state.posts.some(([url, body]) => url.endsWith('/interrupt') && body.prompt_id === 'ours'));
  assert.ok(state.posts.every(([, body]) => body.prompt_id !== 'theirs' && !body.clear));
  assert.ok(state.posts.some(([, body]) => body.delete?.[0] === 'pending'));
});

test('already cancelled jobs do not upload anything', async (t) => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => { throw new Error('unexpected'); });
  const abort = new AbortController(); abort.abort();
  await assert.rejects(upscaleVideo({ ...opts(), signal: abort.signal }), { name: 'AbortError' });
  assert.equal(fetch.mock.callCount(), 0);
});

test('HTTP errors do not silently pass', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => new Response('', { status: 500 }));
  await assert.rejects(upscaleVideo(opts()), /HTTP 500/);
});
