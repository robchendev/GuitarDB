import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
  mkdirSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const upstreamSha256 =
  '557cd4e1662be7940e1261f5e5f3b2e11e8f383fac0a45b81380721bac4924ea';
const sha256 = (value: string | Uint8Array) =>
  createHash('sha256').update(value).digest('hex');

export function notationSourceArchive(
  files: ReadonlyMap<string, string | Uint8Array>,
) {
  const upstream = readFileSync(
    new URL('./third-party/alphatab-1.9.0-upstream.tar.gz', import.meta.url),
  );
  if (sha256(upstream) !== upstreamSha256)
    throw new Error(
      'The pinned alphaTab preferred source archive does not match.',
    );
  const packageInfo: unknown = JSON.parse(
    readFileSync(
      new URL(
        './node_modules/@coderline/alphatab/package.json',
        import.meta.url,
      ),
      'utf8',
    ),
  );
  if (
    !packageInfo ||
    typeof packageInfo !== 'object' ||
    !('version' in packageInfo) ||
    packageInfo.version !== '1.9.0'
  )
    throw new Error('The pinned alphaTab source version does not match.');
  const directory = mkdtempSync(join(tmpdir(), 'guitardb-notation-source-'));
  try {
    execFileSync('tar', ['-xzf', '-', '-C', directory], { input: upstream });
    const modified = join(directory, 'modified');
    const integration = join(directory, 'guitardb');
    mkdirSync(modified);
    mkdirSync(integration);
    const checksums: Record<string, string> = {};
    for (const [name, content] of files) {
      writeFileSync(join(modified, name), content);
      checksums[`modified/${name}`] = sha256(content);
    }
    for (const name of [
      'notation-renderer.ts',
      'notation-source.ts',
      'vite.config.ts',
      'package.json',
      'package-lock.json',
    ]) {
      const content = readFileSync(new URL(`./${name}`, import.meta.url));
      writeFileSync(join(integration, name), content);
      checksums[`guitardb/${name}`] = sha256(content);
    }
    mkdirSync(join(integration, 'third-party'));
    writeFileSync(
      join(integration, 'third-party/alphatab-1.9.0-upstream.tar.gz'),
      upstream,
    );
    writeFileSync(
      join(directory, 'provenance.json'),
      JSON.stringify(
        {
          version: 1,
          renderer: '@coderline/alphatab@1.9.0',
          upstream: {
            repository: 'https://github.com/CoderLine/alphaTab',
            commit: '9f1aa10460df1b326123d28a2222f7b20d081e61',
            archiveSha256: upstreamSha256,
            preferredSource: 'upstream/packages/alphatab/src',
          },
          modifications: {
            preferredSource: [
              'guitardb/notation-renderer.ts',
              'guitardb/notation-source.ts',
            ],
            completePatchedModules: [
              'modified/alphaTab.core.mjs',
              'modified/alphaTab.mjs',
            ],
          },
          npmLockfile: 'guitardb/package-lock.json',
          checksums,
        },
        null,
        2,
      ),
    );
    return execFileSync(
      'tar',
      [
        '-czf',
        '-',
        '-C',
        directory,
        'upstream',
        'modified',
        'guitardb',
        'provenance.json',
      ],
      {
        maxBuffer: 16 * 1024 * 1024,
        env: { ...process.env, COPYFILE_DISABLE: '1' },
      },
    );
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}
