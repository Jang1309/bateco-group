export const CMS_MEDIA_CSP = "sandbox; default-src 'none'; style-src 'unsafe-inline'"

const mediaTypes: Readonly<Record<string, string>> = {
  avif: 'image/avif',
  gif: 'image/gif',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  svg: 'image/svg+xml',
  webp: 'image/webp',
  ico: 'image/x-icon',
  mp3: 'audio/mpeg',
  mp4: 'video/mp4',
  webm: 'video/webm',
  pdf: 'application/pdf',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xls: 'application/vnd.ms-excel',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
}

export function cmsUploadType([year, month, file, ...rest]: string[]) {
  // shortcut: only public year/month uploads, extend for a verified public storage layout
  if (
    rest.length ||
    !/^\d{4}$/.test(year) ||
    !/^(0[1-9]|1[0-2])$/.test(month) ||
    !file ||
    /[\\/%\u0000-\u001f\u007f]/.test(file)
  ) {
    return undefined
  }

  const extension = /\.([a-z0-9]+)$/i.exec(file)?.[1].toLowerCase()
  return extension && Object.hasOwn(mediaTypes, extension) ? mediaTypes[extension] : undefined
}

export function createCmsMediaRewriter(cmsOrigin?: string) {
  const hosts = new Set(['cms.bateco.vn', 'cms.bateco-investment.vn'])
  if (cmsOrigin) hosts.add(new URL(cmsOrigin).host)
  const alternatives = [...hosts]
    .map((host) => host.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    .join('|')
  const uploadUrl = new RegExp(
    `(?<![\\w/:])(?:https?:)?//(?:${alternatives})/wp-content/uploads/(\\d{4}/\\d{2}/[^\\s"'<>/\\\\?#,)]+)(?=$|[\\s"'<>?#,)])`,
    'gi',
  )
  const cmsPermalink = new RegExp(`^(?:https?:)?//(?:${alternatives})(?=[/?#]|$)`, 'i')

  const rewriteCmsMedia = (text: string) =>
    text.replace(uploadUrl, (original, path: string) => {
      try {
        const segments = path.split('/').map(decodeURIComponent)
        return cmsUploadType(segments)
          ? `/media/${segments.map(encodeURIComponent).join('/')}`
          : original
      } catch {
        return original
      }
    })

  return { rewriteCmsMedia, isCmsPermalink: (text: string) => cmsPermalink.test(text) }
}
