// GitHub provides owner/repo at build time. Keep local previews consistent.
const repository = process.env.GITHUB_REPOSITORY || 'miladbf-droid/miladbf-droid.github.io';
const [owner, repo] = repository.split('/');
const host = owner.toLowerCase() + '.github.io';
const custom = process.env.SITE_URL && new URL(process.env.SITE_URL);
export const site = custom ? custom.origin : 'https://' + host;
export const base = custom ? custom.pathname : repo.toLowerCase() === host ? '/' : '/' + repo + '/';
