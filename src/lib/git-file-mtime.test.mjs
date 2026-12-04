import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { parseGitLogMtimes } from './git-file-mtime.ts';

describe('parseGitLogMtimes', () => {
  it('同一文件只保留较新的提交时间', () => {
    const output = [
      '2026-12-04T11:31:00+08:00',
      'content/docs/os4/general/design-token.mdx',
      '',
      '2026-12-01T00:00:00Z',
      'content/docs/os4/general/design-token.mdx',
      'content/docs/os4/general/meta.json',
      '',
    ].join('\n');

    const index = parseGitLogMtimes(output);

    assert.equal(
      index.get('content/docs/os4/general/design-token.mdx')?.toISOString(),
      new Date('2026-12-04T11:31:00+08:00').toISOString(),
    );
    assert.equal(
      index.get('content/docs/os4/general/meta.json')?.toISOString(),
      new Date('2026-12-01T00:00:00Z').toISOString(),
    );
  });
});
