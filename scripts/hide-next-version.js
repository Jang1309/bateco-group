module.exports = function hideNextVersion(source) {
  // shortcut: Matches Next.js 16.5.1 internals, recheck these transforms when upgrading Next.js.
  const result = source
    .replace(/const version = "[^"]+";\r?\n(window\.next = \{\r?\n)    version,\r?\n/, '$1')
    .replace('__nccwpck_require__.ab=__dirname+"/";', '__nccwpck_require__.ab="/";')

  if (result === source) {
    throw new Error(`Next.js browser module changed: ${this.resourcePath}`)
  }
  return result
}
