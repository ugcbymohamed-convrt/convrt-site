/* Shared context for validating built pages: published blog metadata and bodies, and the committed per-route text baseline.
   Used by vite-plugin-static-routes.js (fails the build), scripts/validate-dist.mjs and the tests. A missing baseline file (a throw-away test project) simply means no per-route floor. No side effects on import. */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { expectationFor } from './pageExpectations.js'
import { pageProblems } from './pageIntegrity.js'

export const BASELINE_FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../../tests/fixtures/rendering-baseline.json')
export const readBaseline = () => (fs.existsSync(BASELINE_FILE) ? JSON.parse(fs.readFileSync(BASELINE_FILE, 'utf8')) : {})
export const blogBodies = (analyzed) => new Map(analyzed.filter((a) => a.meta).map((a) => [`${a.locale}/${a.meta.slug}`, a.body]))

/* → problems for one built page (empty array = sound). */
export const validateRoute = (p, html, ctx) => pageProblems(html, expectationFor(p, ctx))
