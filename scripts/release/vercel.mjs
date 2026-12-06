/**
 * The two production projects and the handful of Vercel API calls the launch
 * needs: read and change an environment variable, start a deployment from
 * git, wait for it. The token comes from VERCEL_TOKEN or the CLI's login.
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const TEAM = 'team_jrEbJADsCAqP4ZA1Cyjm6JAW';
export const REPO_ID = 1126931515;

export const PROJECTS = {
  game: { id: 'prj_HrHTa6FcMkB9B7gu2OcYVETuvDSN', name: 'neverdieguy-26', domain: 'https://neverdieguy.com' },
  bones: { id: 'prj_aL1imGNhpGSzs4FlC7JlpfAKKxSB', name: 'neverdie-design', domain: 'https://neverdie.design' },
};

export const LOCK_KEY = 'VITE_VACATION';

function token() {
  if (process.env.VERCEL_TOKEN) return process.env.VERCEL_TOKEN;
  const file = path.join(os.homedir(), 'Library/Application Support/com.vercel.cli/auth.json');
  if (fs.existsSync(file)) return JSON.parse(fs.readFileSync(file, 'utf8')).token;
  throw new Error('No Vercel token: set VERCEL_TOKEN or run `vercel login`.');
}

export async function api(method, route, body) {
  const url = new URL(`https://api.vercel.com${route}`);
  url.searchParams.set('teamId', TEAM);
  const res = await fetch(url, {
    method,
    headers: { Authorization: `Bearer ${token()}`, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.error) throw new Error(`${method} ${route}: ${data.error?.message ?? res.status}`);
  return data;
}

export const envList = async (projectId) => (await api('GET', `/v9/projects/${projectId}/env`)).envs;

export async function envFind(projectId, key, target = 'production') {
  return (await envList(projectId)).find((e) => e.key === key && (e.target ?? []).includes(target));
}

export const envUpsert = (projectId, key, value, target = ['production']) =>
  api('POST', `/v10/projects/${projectId}/env?upsert=true`, { key, value, type: 'plain', target });

export const envDelete = (projectId, envId) => api('DELETE', `/v9/projects/${projectId}/env/${envId}`);

/** Start a build of `ref` from git; production when `production`, else a preview. */
export function deploy(project, { production = false, ref = 'main' } = {}) {
  return api('POST', '/v13/deployments', {
    name: project.name,
    project: project.id,
    ...(production ? { target: 'production' } : {}),
    gitSource: { type: 'github', repoId: REPO_ID, ref },
  });
}

export async function waitReady(deploymentId, { timeoutMs = 10 * 60_000, everyMs = 5_000 } = {}) {
  const started = Date.now();
  for (;;) {
    const d = await api('GET', `/v13/deployments/${deploymentId}`);
    if (d.readyState === 'READY') return d;
    if (d.readyState === 'ERROR' || d.readyState === 'CANCELED') throw new Error(`deployment ${deploymentId} ${d.readyState}`);
    if (Date.now() - started > timeoutMs) throw new Error(`deployment ${deploymentId} still ${d.readyState} after ${timeoutMs / 1000}s`);
    await new Promise((r) => setTimeout(r, everyMs));
  }
}

export const team = () => api('GET', `/v2/teams/${TEAM}`);
