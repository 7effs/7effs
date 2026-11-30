// Phase 1 (texture extraction). Additive: nothing here replaces or relaxes an existing test.
//
// The block <style id="jaye-premium-atmospheric-materials"> used to embed two WebP textures as base64 data URIs. They now live in
// assets/ and the block points at them. This file pins that:
//   - each standalone file is byte-for-byte the image that used to be embedded (size, SHA-256, and the re-encoded data URI),
//   - the block changed only in its url(...) values (everything else in it is identical to the original),
//   - the two url(...) values are exactly the expected root-absolute paths, each naming a file that exists,
//   - no copy of either embedded texture is left in the page.
// The pins come from the page at main = 1d101b0. Changing one is an owner decision and has to be said out loud in the report.
import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { blocks, loadPage, root, sha12, sha256 } from './_helpers/page.mjs'

const BLOCK_ID = 'jaye-premium-atmospheric-materials'

// In the order they appear in the block. `rule` is what must immediately precede each url(...).
const TEXTURES = [
  {
    file: 'assets/saturn-planet.webp',
    url: 'url("/assets/saturn-planet.webp")',
    rule: /\.saturn-planet\{background-image:$/,
    bytes: 86166,
    sha256: '44471c2cfef1c65cfd64885e4e3904ac1db48284ad2eaec9b1f5aa5ff28dee0f',
    dataUriSha256: '21e0024ccfdfdf7b4b686359edb1b5d189a17a60aa352f7fb0714658b0a8aa6c',
    embeddedPrefix: 'UklGRo5QAQBXRUJQVlA4WAoAAAAQ',
  },
  {
    file: 'assets/parent-space-atlas.webp',
    url: 'url("/assets/parent-space-atlas.webp")',
    rule: /\.parent-space-atlas-visual::before\{[^}]*background:$/,
    bytes: 23754,
    sha256: '6a0fed10a4d58d17d01ba49855282ec043f22862714d32b23d03f324ff12ada3',
    dataUriSha256: 'cc98cbb671530973958762955810cd401060cfe3ff570f68ec0ccec93ec38a54',
    embeddedPrefix: 'UklGRsJcAABXRUJQVlA4WAoAAAAQ',
  },
]

// sha12 of the block body with every url(...) replaced by url(X): identical before and after the extraction.
const MASKED_BLOCK = '9c08844336dd'
const URL_RE = /url\([^)]*\)/g
const mask = (css) => css.replace(URL_RE, 'url(X)')

const page = loadPage()
const block = blocks(page).find((b) => b.tag === 'style' && b.id === BLOCK_ID)

test('the block exists exactly once', () => {
  assert.ok(block, `<style id="${BLOCK_ID}"> is missing`)
  assert.equal(page.split(`id="${BLOCK_ID}"`).length - 1, 1)
})

test('each standalone texture is byte-for-byte the image that used to be embedded', () => {
  for (const t of TEXTURES) {
    const path = join(root, t.file)
    assert.ok(existsSync(path), `${t.file} is missing`)
    const bytes = readFileSync(path)
    assert.equal(bytes.length, t.bytes, `${t.file}: size`)
    assert.equal(sha256(bytes), t.sha256, `${t.file}: SHA-256 of the decoded bytes`)
    // a well-formed WebP container: RIFF, little-endian length of everything after the first 8 bytes, WEBP
    assert.equal(bytes.subarray(0, 4).toString('latin1'), 'RIFF', `${t.file}: RIFF`)
    assert.equal(bytes.subarray(8, 12).toString('latin1'), 'WEBP', `${t.file}: WEBP`)
    assert.equal(bytes.readUInt32LE(4) + 8, bytes.length, `${t.file}: container length`)
    // re-encoding the file gives back the exact data URI that was embedded (hash of the original string)
    assert.equal(sha256('data:image/webp;base64,' + bytes.toString('base64')), t.dataUriSha256, `${t.file}: re-encoded data URI`)
  }
})

test('the block changed only in its url(...) values', () => {
  assert.equal(sha12(mask(block.body)), MASKED_BLOCK, 'anything other than a url(...) value in the block changed')
  // the check can fail: any other edit to the block moves the hash
  assert.notEqual(sha12(mask(block.body.replace('opacity:.56', 'opacity:.57'))), MASKED_BLOCK)
  assert.notEqual(sha12(mask(block.body + ' ')), MASKED_BLOCK)
})

test('the two url(...) values are the expected root-absolute paths, in place, and each names a file that exists', () => {
  const found = [...block.body.matchAll(URL_RE)]
  assert.deepEqual(found.map((m) => m[0]), TEXTURES.map((t) => t.url))
  found.forEach((m, i) => {
    assert.match(block.body.slice(0, m.index), TEXTURES[i].rule, `${TEXTURES[i].file}: wrong rule in front of its url(...)`)
    assert.ok(existsSync(join(root, TEXTURES[i].file)), `${TEXTURES[i].file} does not exist`)
  })
})

test('no embedded copy of either texture is left in the page, and the block carries no data: URI', () => {
  assert.ok(!/data:/i.test(block.body), 'the block still contains a data: URI')
  for (const t of TEXTURES) assert.ok(!page.includes(t.embeddedPrefix), `an embedded copy of ${t.file} is back in the page`)
})
