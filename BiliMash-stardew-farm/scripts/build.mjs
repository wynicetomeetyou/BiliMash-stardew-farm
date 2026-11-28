import { execFileSync } from 'node:child_process';
import { cp, lstat, mkdir, mkdtemp, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const extension = path.resolve(root, 'extension');
const readJSON = async file => JSON.parse(await readFile(file, 'utf8'));
const config = await readJSON(path.join(root, 'scripts', 'build-config.json'));
const manifest = await readJSON(path.join(extension, 'manifest.json'));

async function safeDirectory(directory) {
  const info = await lstat(directory).catch(error => {
    if (error.code !== 'ENOENT') throw error;
    return null;
  });
  if (info && (!info.isDirectory() || info.isSymbolicLink())) {
    throw new Error(`需要普通文件夹：${directory}`);
  }
  return info !== null;
}

async function checkScripts(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) await checkScripts(file);
    else if (entry.name.endsWith('.js')) execFileSync(process.execPath, ['--check', file], { stdio: 'inherit' });
  }
}

async function bundle(media, output) {
  if (!config.entries) return;
  const { build } = await import('esbuild');
  await build({
    absWorkingDir: root,
    entryPoints: config.entries,
    outdir: output ?? path.join(root, 'dist', 'extension'),
    write: Boolean(output),
    bundle: true,
    format: 'iife',
    target: 'chrome120',
    loader: { '.css': 'text' },
    legalComments: 'eof',
    minify: config.minify,
    define: config.mediaIndex ? { __MEDIA__: JSON.stringify(media) } : {},
  });
}

async function loadAssets(directory) {
  const files = await readJSON(path.join(root, 'asset-files.json'));
  for (const file of files) {
    if (path.posix.normalize(file) !== file || file.startsWith('../') || /[:\\]/.test(file) || path.isAbsolute(file)) {
      throw new Error(`无效的素材路径：${file}`);
    }
    const info = await lstat(path.join(directory, file)).catch(error => {
      if (error.code !== 'ENOENT') throw error;
      return null;
    });
    if (!info?.isFile() || !info.size) throw new Error(`缺少本地素材：${file}。请核对路径及版本，详见 README。`);
  }
  return files;
}

async function buildExtension(assetDirectory) {
  const files = await loadAssets(assetDirectory);
  const media = config.mediaIndex && await readJSON(path.join(assetDirectory, config.mediaIndex));
  if (media && (!media.sprites || !media.audio)) throw new Error('本地媒体索引格式无效。');
  const dist = path.resolve(root, 'dist');
  const output = path.join(dist, 'extension');
  await safeDirectory(dist);
  const hasPrevious = await safeDirectory(output);
  await mkdir(dist, { recursive: true });
  const staging = await mkdtemp(path.join(dist, '.build-'));
  if (path.dirname(staging) !== dist) throw new Error('构建临时目录超出 dist。');
  const next = path.join(staging, 'extension');
  const previous = path.join(staging, 'previous');
  let keepStaging = false;
  try {
    await cp(extension, next, { recursive: true });
    for (const file of files) {
      const destination = path.join(next, file);
      await mkdir(path.dirname(destination), { recursive: true });
      await cp(path.join(assetDirectory, file), destination);
    }
    await bundle(media, next);
    const notice = await readFile(path.join(root, 'THIRD_PARTY_NOTICES.md'), 'utf8');
    await writeFile(path.join(next, 'THIRD_PARTY_NOTICES.md'), notice.replaceAll('](extension/', ']('));
    await cp(path.join(root, 'LICENSE'), path.join(next, 'LICENSE'));
    const entries = [manifest.background.service_worker, manifest.action?.default_popup,
      ...manifest.content_scripts.flatMap(entry => [...(entry.js ?? []), ...(entry.css ?? [])]),
      ...Object.values(manifest.icons ?? {}), ...Object.values(manifest.action?.default_icon ?? {})].filter(Boolean);
    for (const file of entries) await lstat(path.join(next, file));
    if (hasPrevious) await rename(output, previous);
    try {
      await rename(next, output);
    } catch (error) {
      if (hasPrevious) {
        keepStaging = true;
        await rename(previous, output);
        keepStaging = false;
      }
      throw error;
    }
    console.log(`已构建 ${manifest.name} ${manifest.version}\n在扩展管理页加载：${output}`);
  } finally {
    if (!keepStaging) await rm(staging, { recursive: true, force: true });
  }
}

try {
  const [argument, ...extra] = process.argv.slice(2);
  if (!argument || extra.length) throw new Error('用法：npm run build -- "本地素材文件夹的路径"。详见 README。');
  if (argument === '--check') {
    await checkScripts(extension);
    await bundle({ sprites: {}, audio: {} });
    console.log(`${manifest.name} ${manifest.version} 源码检查通过。`);
  } else {
    await buildExtension(path.resolve(argument));
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
