import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import './__fixtures__/setup.mjs';

const { previewFor, cropRect, fitCrop } = await import('./preview.ts');
const { createNodeIndex } = await import('./node-index.ts');
const { fetchScreenImage, clearImageCache } = await import('./figma-client.ts');
const { handlePreview } = await import('./service.ts');

const bbox = (x, y, width, height) => ({ absoluteBoundingBox: { x, y, width, height } });
const root = {
  id: '1:1',
  name: 'Section',
  type: 'SECTION',
  ...bbox(-500, -500, 2000, 3000),
  children: [
    {
      id: '145:10716',
      name: '手机端',
      type: 'FRAME',
      ...bbox(100, 200, 392, 2160),
      children: [
        {
          id: '145:10998',
          name: '日期',
          type: 'INSTANCE',
          ...bbox(260, 340, 60, 60),
          children: [{ id: 'I145:10998;146:11699', name: '选中', type: 'FRAME', ...bbox(272, 348, 48, 51) }],
        },
      ],
    },
  ],
};
const nodes = createNodeIndex(root);

describe('previewFor', () => {
  it('locates instance-internal layers relative to their screen', () => {
    const preview = previewFor('I145:10998;146:11699', '1:1', nodes, 'FILE');
    assert.deepEqual(preview, {
      fileKey: 'FILE',
      screenId: '145:10716',
      screen: { width: 392, height: 2160 },
      box: { x: 172, y: 148, width: 48, height: 51 },
    });
  });

  it('records the file version when given', () => {
    assert.equal(previewFor('I145:10998;146:11699', '1:1', nodes, 'FILE', '2026-12-07T12:00:00Z').version, '2026-12-07T12:00:00Z');
    assert.equal('version' in previewFor('I145:10998;146:11699', '1:1', nodes, 'FILE'), false);
  });

  it('returns undefined without coordinates', () => {
    const bare = createNodeIndex({ id: '1:1', name: 'x', type: 'FRAME', children: [{ id: '1:2', name: 'y', type: 'TEXT' }] });
    assert.equal(previewFor('1:2', '1:1', bare, 'FILE'), undefined);
  });
});

describe('cropRect', () => {
  const preview = { fileKey: 'F', screenId: 's', screen: { width: 392, height: 2160 }, box: { x: 172, y: 148, width: 48, height: 51 } };

  it('pads 60px on every side', () => {
    assert.deepEqual(cropRect(preview), { x: 112, y: 88, width: 168, height: 171 });
  });

  it('clamps to the screen edges', () => {
    assert.deepEqual(cropRect({ ...preview, box: { x: 10, y: 2140, width: 30, height: 20 } }), { x: 0, y: 2080, width: 100, height: 80 });
  });

  it('falls back to the whole screen when the layer is off-screen', () => {
    assert.deepEqual(cropRect({ ...preview, box: { x: 600, y: 10, width: 20, height: 20 } }), { x: 0, y: 0, width: 392, height: 2160 });
  });
});

describe('fitCrop', () => {
  const preview = { fileKey: 'F', screenId: 's', screen: { width: 392, height: 2160 }, box: { x: 172, y: 148, width: 48, height: 51 } };
  const aspect = 168 / 128;

  it('expands to the thumbnail aspect around the layer', () => {
    const crop = fitCrop(preview, aspect);
    assert.ok(Math.abs(crop.width / crop.height - aspect) < 1e-9);
    assert.ok(crop.x <= 172 && crop.x + crop.width >= 220);
  });

  it('shifts inside the screen at the edges', () => {
    const crop = fitCrop({ ...preview, box: { x: 2, y: 2000, width: 20, height: 150 } }, aspect);
    assert.equal(crop.x, 0);
    assert.ok(crop.y + crop.height <= 2160 + 1e-9);
  });

  it('uses the full width when the screen is too narrow', () => {
    const crop = fitCrop({ ...preview, screen: { width: 100, height: 2000 }, box: { x: 10, y: 500, width: 80, height: 300 } }, aspect);
    assert.equal(crop.width, 100);
    assert.equal(crop.x, 0);
  });
});

describe('screen image', () => {
  beforeEach(() => clearImageCache());

  const mock = (images) => {
    const calls = [];
    const fetch = async (url) => {
      calls.push(url);
      return new Response(JSON.stringify({ images }), { status: 200 });
    };
    return { fetch, calls };
  };

  it('renders each screen once at 2x and caches it', async () => {
    const { fetch, calls } = mock({ '145:10716': 'https://img/1.png' });
    const [a, b] = await Promise.all([
      fetchScreenImage('FILEKEY0000', '145:10716', { token: 't', fetch }),
      fetchScreenImage('FILEKEY0000', '145:10716', { token: 't', fetch }),
    ]);
    assert.equal(a, 'https://img/1.png');
    assert.equal(b, a);
    assert.equal(calls.length, 1);
    assert.match(calls[0], /\/images\/FILEKEY0000\?ids=145%3A10716&format=png&scale=2/);
  });

  it('renders again after the file changes', async () => {
    const { fetch, calls } = mock({ '145:10716': 'https://img/1.png' });
    await fetchScreenImage('FILEKEY0000', '145:10716', { token: 't', fetch, version: 'v1' });
    await fetchScreenImage('FILEKEY0000', '145:10716', { token: 't', fetch, version: 'v1' });
    await fetchScreenImage('FILEKEY0000', '145:10716', { token: 't', fetch, version: 'v2' });
    assert.equal(calls.length, 2);
  });

  it('does not cache failed renders', async () => {
    const empty = mock({ '145:10716': null });
    await assert.rejects(fetchScreenImage('FILEKEY0000', '145:10716', { token: 't', fetch: empty.fetch }));
    const ok = mock({ '145:10716': 'https://img/2.png' });
    assert.equal(await fetchScreenImage('FILEKEY0000', '145:10716', { token: 't', fetch: ok.fetch }), 'https://img/2.png');
  });

  it('validates preview requests', async () => {
    const config = { accessToken: 't', kitFileKeys: [] };
    const { fetch } = mock({ 'I145:1;146:2': 'https://img/3.png' });
    assert.equal((await handlePreview(new URLSearchParams({ fileKey: 'bad key', id: '1:2' }), { config, fetch })).status, 400);
    assert.equal((await handlePreview(new URLSearchParams({ fileKey: 'FILEKEY0000', id: '1:2' }), { config: null })).status, 503);
    assert.equal(
      (await handlePreview(new URLSearchParams({ fileKey: 'FILEKEY0000', id: '1:2', v: '<script>' }), { config, fetch })).status,
      400,
    );
    const ok = await handlePreview(
      new URLSearchParams({ fileKey: 'FILEKEY0000', id: 'I145:1;146:2', v: '2026-12-07T12:00:00.000Z' }),
      { config, fetch },
    );
    assert.deepEqual(ok, { status: 200, body: { ok: true, url: 'https://img/3.png' } });
  });
});
