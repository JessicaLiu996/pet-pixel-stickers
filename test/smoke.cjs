'use strict'

const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const { execFileSync, spawnSync } = require('node:child_process')
const root = path.resolve(__dirname, '../skills/pet-pixel-stickers')
const { loadImage, checkSticker } = require(path.join(root, 'scripts/png.cjs'))
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pet-pixel-test-'))
const file = name => path.join(tmp, name)

function run(script, ...args) {
  return spawnSync(process.execPath, [path.join(root, 'scripts', script), ...args], { encoding: 'utf8' })
}

try {
  const cat = loadImage(path.join(root, 'assets/curious-cat.png'))
  const check = checkSticker(cat)
  assert.deepEqual(check.margins, [39, 28, 36, 28])
  assert.equal(check.major, 456)
  assert.equal(check.review, false)

  // Synthetic mask with ample padding and a detached accent. No source photo required.
  const master = file('master.png')
  execFileSync('magick', ['-size', '1024x1024', 'xc:none', '-fill', '#d2beae',
    '-draw', 'rectangle 192,192 831,831', '-fill', '#42322c',
    '-draw', 'rectangle 852,192 891,231', 'PNG32:' + master])
  const cfg = file('config.json')
  const out = file('out.png')
  const params = { eyes: [], marks: [[1, 0, 0]] }
  fs.writeFileSync(cfg, JSON.stringify(params))
  const auto = run('finish.cjs', master, cfg, out)
  assert.equal(auto.status, 0, auto.stderr)
  const pitch = Number(auto.stdout.match(/cell=([0-9.]+)/)[1])
  assert.ok(pitch >= 5.2 && pitch <= 5.7)
  const decoded = loadImage(out)
  assert.equal(checkSticker(decoded).review, false)
  const alpha = (x, y) => decoded.b[(y * 512 + x) * 4 + 3]
  assert.equal(alpha(468, 60), 255)
  assert.equal(alpha(452, 60), 0)

  const fixed = file('fixed.png')
  fs.writeFileSync(cfg, JSON.stringify({ ...params, grid: 94 }))
  const pinned = run('finish.cjs', master, cfg, fixed)
  assert.equal(pinned.status, 0, pinned.stderr)
  assert.match(pinned.stdout, /grid=94,/)
  assert.match(pinned.stderr, /Review fur/)

  const before = fs.readFileSync(out)
  assert.notEqual(run('finish.cjs', master, cfg, out).status, 0)
  assert.deepEqual(fs.readFileSync(out), before)
  fs.writeFileSync(cfg, JSON.stringify({ ...params, grid: 0 }))
  assert.notEqual(run('finish.cjs', master, cfg, file('bad.png')).status, 0)
  assert.ok(!fs.existsSync(file('bad.png')))
  console.log('Passed PNG, margins, symbols, grid, validation and overwrite checks.')
} finally {
  fs.rmSync(tmp, { recursive: true, force: true })
}
