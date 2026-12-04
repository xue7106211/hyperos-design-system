import { execFileSync } from 'node:child_process';
import path from 'node:path';

const cache = new Map<string, Date>();

const ISO_DATE = /^\d{4}-\d{2}-\d{2}T/;

/**
 * 解析 `git log --pretty=format:%cI --name-only`。
 * 同一文件只保留最先出现的时间（log 从新到旧，即最后一次提交）。
 */
export function parseGitLogMtimes(output: string): Map<string, Date> {
  const index = new Map<string, Date>();
  let current: Date | null = null;

  for (const line of output.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed) continue;

    if (ISO_DATE.test(trimmed)) {
      const date = new Date(trimmed);
      current = Number.isNaN(date.getTime()) ? null : date;
      continue;
    }

    const file = trimmed.replace(/\\/g, '/');
    if (current && !index.has(file)) index.set(file, current);
  }

  return index;
}

let docMtimes: Map<string, Date> | null | undefined;

/** 一次 git log 取出 content/docs 下各文件的最后提交时间。git 不可用时为 null。 */
function loadDocMtimes(): Map<string, Date> | null {
  if (docMtimes !== undefined) return docMtimes;

  try {
    const output = execFileSync(
      'git',
      ['log', '--pretty=format:%cI', '--name-only', '--', 'content/docs'],
      {
        cwd: process.cwd(),
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'ignore'],
        maxBuffer: 16 * 1024 * 1024,
      },
    );
    docMtimes = parseGitLogMtimes(output);
  } catch {
    docMtimes = null;
  }

  return docMtimes;
}

/**
 * 读取仓库内某文件的 git 最后提交时间（committer date）。
 * 无提交记录或 git 不可用时返回 null。
 */
export function getGitFileMtime(repoRelativePath: string): Date | null {
  const normalized = repoRelativePath.replace(/\\/g, '/');
  const cached = cache.get(normalized);
  if (cached) return cached;

  const indexed = loadDocMtimes()?.get(normalized);
  if (!indexed) return null;

  cache.set(normalized, indexed);
  return indexed;
}

/** 文档更新时间：优先 git 最后提交，否则当前时间 */
export function getDocUpdatedAt(pagePath: string): Date {
  const relative = path.posix.join(
    'content/docs',
    pagePath.endsWith('.mdx') ? pagePath : `${pagePath}.mdx`,
  );
  return getGitFileMtime(relative) ?? new Date();
}

/** 格式化为 YYYY-MM-DD（Asia/Shanghai） */
export function formatDocUpdatedAt(date: Date): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}
