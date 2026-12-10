import assert from 'node:assert/strict'
import test from 'node:test'

import { cmsUploadType, createCmsMediaRewriter } from './cms-media.ts'

test('rewrites verified CMS upload URLs in data and markup to same-origin paths', () => {
  const { rewriteCmsMedia, isCmsPermalink } = createCmsMediaRewriter(
    'https://cms.example.com:8443/',
  )
  assert.equal(
    rewriteCmsMedia('<img src="https://cms.bateco.vn/wp-content/uploads/2026/10/hình.svg">'),
    '<img src="/media/2026/10/h%C3%ACnh.svg">',
  )
  assert.equal(
    rewriteCmsMedia('//cms.example.com:8443/wp-content/uploads/2026/10/photo.webp?v=2'),
    '/media/2026/10/photo.webp?v=2',
  )
  assert.ok(isCmsPermalink('https://cms.bateco-investment.vn/projects/example/'))
  assert.ok(!isCmsPermalink('https://cms.bateco.vn.example.com/projects/example/'))
})

test('limits media to recognized files in the public year and month upload paths', () => {
  const { rewriteCmsMedia } = createCmsMediaRewriter()
  for (const path of [
    '2026/10/tool.php',
    '2026/10/photo.jpg/extra',
    '2026/10/nested%2Fphoto.jpg',
    'private/2026/10/cv.pdf',
  ]) {
    const url = `https://cms.bateco.vn/wp-content/uploads/${path}`
    assert.equal(rewriteCmsMedia(url), url)
  }
  assert.equal(cmsUploadType(['2026', '10', 'photo.WEBP']), 'image/webp')
  assert.equal(cmsUploadType(['2026', '13', 'photo.jpg']), undefined)
  assert.equal(cmsUploadType(['2026', '10', '../photo.jpg']), undefined)
})
