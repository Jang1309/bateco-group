import ENV from '@/configs/env'
import { cmsUploadType } from '@/lib/cms-media'

type Context = { params: Promise<{ path: string[] }> }

export async function GET(request: Request, { params }: Context) {
  const { path } = await params
  const contentType = cmsUploadType(path)
  if (!ENV.CMS || !contentType) return new Response(null, { status: 404 })

  const url = new URL(`/wp-content/uploads/${path.map(encodeURIComponent).join('/')}`, ENV.CMS)
  const range = request.headers.get('Range')

  try {
    const upstream = await fetch(url, {
      method: request.method,
      redirect: 'manual',
      cache: 'no-store',
      signal: request.signal,
      headers: range && /^bytes=(?:\d+-\d*|-\d+)$/.test(range) ? { Range: range } : undefined,
    })

    if (upstream.status === 416) {
      const contentRange = upstream.headers.get('Content-Range')
      await upstream.body?.cancel()
      return new Response(null, {
        status: 416,
        headers: contentRange ? { 'Content-Range': contentRange } : undefined,
      })
    }

    const upstreamType = upstream.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase()
    const attachment = contentType === 'image/svg+xml' || contentType.startsWith('application/')
    if (
      !upstream.ok ||
      (upstreamType !== contentType && !(attachment && upstreamType === 'application/octet-stream'))
    ) {
      await upstream.body?.cancel()
      return new Response(null, { status: upstream.status >= 500 ? 502 : 404 })
    }

    const headers = new Headers({
      'Content-Type': contentType,
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': upstream.status === 206 ? 'private, no-store' : 'public, max-age=3600',
    })
    if (attachment) headers.set('Content-Disposition', 'attachment')
    for (const name of ['Accept-Ranges', 'Content-Range']) {
      const value = upstream.headers.get(name)
      if (value) headers.set(name, value)
    }

    return new Response(upstream.body, { status: upstream.status, headers })
  } catch {
    return new Response(null, { status: 502 })
  }
}

export const HEAD = GET
