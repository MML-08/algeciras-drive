// Publish dist/ to the gh-pages branch, which GitHub Pages serves.
// Run `npm run deploy` (it builds first). The branch holds only the latest
// build, so it is replaced on every deploy.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const git = (args, cwd = root) => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();

if (!fs.existsSync(path.join(dist, 'index.html'))) throw Error('Run `npm run build` first.');
const remote = process.env.DEPLOY_REMOTE || git(['remote', 'get-url', 'origin']);
const commit = git(['rev-parse', '--short', 'HEAD']);
const name = process.env.GIT_AUTHOR_NAME || git(['config', 'user.name']);
const email = process.env.GIT_AUTHOR_EMAIL || git(['config', 'user.email']);

fs.rmSync(path.join(dist, '.git'), { recursive: true, force: true });
try {
  git(['init', '-q', '-b', 'gh-pages'], dist);
  git(['-c', 'core.autocrlf=false', 'add', '-A'], dist);
  git(['-c', `user.name=${name}`, '-c', `user.email=${email}`, 'commit', '-q', '-m', `Deploy ${commit}`], dist);
  git(['push', '-q', '--force', remote, 'gh-pages'], dist);
  console.log(`Deployed ${commit} to gh-pages.`);
} finally {
  fs.rmSync(path.join(dist, '.git'), { recursive: true, force: true });
}
