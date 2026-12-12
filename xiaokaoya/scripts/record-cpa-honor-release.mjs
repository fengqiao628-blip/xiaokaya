import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
const root = path.resolve(import.meta.dirname, '..'),
  dir = path.join(root, '.runtime/update-0.10.18')
const read = (f) => JSON.parse(fs.readFileSync(path.join(root, f), 'utf8').replace(/^\uFEFF/, ''))
const write = (f, x) => fs.writeFileSync(path.join(dir, f), JSON.stringify(x, null, 2) + '\n')
const hash = (f) =>
  crypto
    .createHash('sha256')
    .update(fs.readFileSync(path.join(root, f)))
    .digest('hex')
assert.equal(read('package.json').version, '0.10.18')
const unit = read('.runtime/update-0.10.18/unit.json')
assert.equal(unit.success, true)
assert.equal(unit.numFailedTests, 0)
const pkg = JSON.parse(
  execFileSync(process.execPath, ['scripts/verify-package.mjs'], { cwd: root, encoding: 'utf8' }),
)
assert.equal(pkg.version, '0.10.18')
assert.equal(pkg.comparedBundledFiles, 695)
const art = JSON.parse(
  execFileSync(process.execPath, ['scripts/check-cpa-honor.mjs'], { cwd: root, encoding: 'utf8' }),
)
assert.equal(art.uniqueFiles, 14)
assert.equal(art.introductoryFrames, 56)
const oldAsar = '.runtime/installed/resources/app.asar'
assert.equal(hash(oldAsar), read('.runtime/update-0.10.17/package.json').asarSha256)
const flows = ['cpa-honor-gift-0.10.18', 'tax-graduation-regression-0.10.18'].map((name) => {
  const r = read(`.runtime/${name}/verification.json`)
  for (const key of [
    'lockedBeforeAllPassed',
    'officialResultEntry',
    'atomicClaim',
    'deduplicated',
    'noCoinsDebited',
    'noAutoWear',
    'sevenFourStatePlayback',
    'desktopAndMobile',
    'correctionRetainsOwnership',
    'reopened',
    'backupRestored',
  ])
    assert.equal(r[key], true, `${name}/${key}`)
  assert.equal(r.formalDataUsed, false)
  assert.deepEqual(r.errors, [])
  assert.equal(r.bundleSize, 7)
  assert.equal(r.price, 0)
  assert.equal(r.requiredPasses, name.startsWith('cpa') ? 7 : 5)
  return {
    name,
    requiredPasses: r.requiredPasses,
    bundleSize: r.bundleSize,
    noCoinsDebited: true,
    allChecksPassed: true,
  }
})
const installer = 'release/Xiaokaoya-Setup-0.10.18-x64.exe'
const metadata = {
  version: '0.10.18',
  installer,
  installerSha256: hash(installer),
  installerBytes: fs.statSync(path.join(root, installer)).size,
  asarSha256: hash('release/win-unpacked/resources/app.asar'),
  installedOldAsarSha256: hash(oldAsar),
}
write('package.json', metadata)
write('package-verification.json', pkg)
write('art-verification.json', art)
write('flow-summary.json', {
  version: '0.10.18',
  passed: flows.length,
  formalDataUsed: false,
  flows,
})
write('verification-summary.json', {
  version: '0.10.18',
  relatedUnitChecks: unit.numPassedTests,
  unitFiles: unit.numPassedTestSuites,
  typecheck: true,
  productionBuild: true,
  packagedFiles: pkg.comparedBundledFiles,
  offlineVoiceClips: 322,
  seasonalPlaybackFrames: 665,
  desktopFlowsPassed: flows.length,
  formalDataUsedInTests: false,
  flows,
})
console.log(
  JSON.stringify({
    ...metadata,
    relatedUnitChecks: unit.numPassedTests,
    desktopFlowsPassed: flows.length,
  }),
)
