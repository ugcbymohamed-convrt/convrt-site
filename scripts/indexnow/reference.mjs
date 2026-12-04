/* Self-healing reference baseline (no human input, no workflow change).

   The saved baseline holds page fingerprints in the format of the code that wrote them. When the fingerprint format changes (DETECTOR_VERSION in
   manifest.mjs), comparing the old fingerprints with a new build is not meaningful: it once reported 49 "changed" pages when 36 had changed and held the
   submission for a manual `since_ref` run. Instead the run rebuilds the baseline's own commit and fingerprints it with the CURRENT code, so both sides of the
   diff use one format. That is exactly what `since_ref` did by hand; this does it automatically, once, the first time a run meets an outdated baseline.
   The new baseline written after the run carries the current format, so later runs need nothing.

   Safety: nothing is sent or saved here. If the baseline's commit cannot be fetched or built, the run stops with status "reference-failed": no URL is
   submitted, the saved state is untouched, and the next run (every deployment, and every 6 hours) tries again. A failure never advances the baseline. */

import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { readInventory } from './inventory.mjs'
import { buildManifest, DETECTOR_VERSION } from './manifest.mjs'

/* True when the saved baseline was written by an older fingerprint format (or by a version that did not record one). */
export const baselineIsOutdated = (state) => Boolean(state?.baseline?.manifest && state.baseline.manifest.detector !== DETECTOR_VERSION)

const SHA = /^[0-9a-f]{7,40}$/

const defaultExec = (cmd, args, opts = {}) => execFileSync(cmd, args, { stdio: ['ignore', 'inherit', 'inherit'], ...opts })

/* Fingerprints `sha` with the current code. `exec` is injectable so tests never touch git or npm. `workdir` means "this tree is already built": its dist is
   read as it is (used by the tests and by a person debugging locally; the workflow never sets it). */
export function buildReferenceManifest(sha, { exec = defaultExec, workdir, log = () => {} } = {}) {
  if (!SHA.test(String(sha ?? ''))) throw new Error(`baseline commit "${sha}" is not a commit hash`)
  const prebuilt = Boolean(workdir)
  const dir = workdir ?? path.join(os.tmpdir(), `indexnow-reference-${sha.slice(0, 12)}`)
  log({ level: 'info', event: 'reference-build', sha, dir, prebuilt })
  try {
    if (!prebuilt) {
      exec('git', ['fetch', '--depth', '1', 'origin', sha])
      exec('git', ['worktree', 'add', '--detach', dir, 'FETCH_HEAD'])
      // Built exactly like production (same env: VITE_GTM_ID comes from the job).
      exec('npm', ['ci'], { cwd: dir })
      exec('npm', ['run', 'build'], { cwd: dir })
    }
    const inv = readInventory(path.join(dir, 'dist'), { vercelJson: path.join(dir, 'vercel.json') })
    return buildManifest(inv)
  } finally {
    if (!prebuilt) {
      try { exec('git', ['worktree', 'remove', '--force', dir]) } catch { fs.rmSync(dir, { recursive: true, force: true }) }
    }
  }
}
