# Local ComfyUI outputs

`havana-golden-hour-16x9.png` is a newly generated 1536 x 864 image inspired by the user's supplied Havana reference: golden hour, teal colonial buildings, vintage cars, and a Caribbean street atmosphere. The reference was inspected visually; its pixels were not uploaded or used for image-to-image conditioning.

- Engine: local ComfyUI 0.41.0, SDXL Base 1.0.
- Seed: 2026102201; steps: 30; CFG: 6.5; sampler: dpmpp_2m; scheduler: karras.
- Reproducible API graph: `havana-workflow-api.json`.
- Submission result: `havana-job.json`.
- Generated successfully on 2026-10-22, Asia/Taipei.

`vhs-live-smoke-result.mp4` is an integration-test artifact from a synthetic one-second video with audio. It passed through the actual serve.py proxy, upload endpoint, VHS loader, shared batch manager, ImageScale, VHS combine, history, and download endpoint. Four batches produced eight frames at 128 x 72 with an audio track. `vhs-live-smoke-report.json` records the result and `vhs-live-workflow-api.json` records the graph. This test bypassed AI upscaling because no upscale model was installed.

Verification: 4 Vitest tests, 21 Node tests, 7 proxy tests, and 33 browser checks passed. One existing browser scenario remains CANNOT_VERIFY. Browser checks cover transparent WebM, canvas reuse, static mask cache equality, and ComfyUI panel states. Desktop and mobile captures are in `ui-check/` and use a simulated model list.
