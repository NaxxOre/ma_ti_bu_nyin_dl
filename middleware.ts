import { NextResponse, NextRequest } from 'next/server'

export function middleware(request: NextRequest) {
  const projectId = process.env.NIGHTRACE_PROJECT_ID
  const apiKey = process.env.NIGHTRACE_API_KEY
  const ingestUrl = process.env.NIGHTRACE_INGEST_URL

  // Fire-and-forget: log request to Nightrace
  if (ingestUrl && projectId && apiKey) {
    fetch(`${ingestUrl}/api/sdk/ingest`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Nightrace-Project': projectId,
        'X-Nightrace-Key': apiKey,
      },
      body: JSON.stringify({
        method: request.method,
        path: request.nextUrl.pathname,
        host: request.nextUrl.hostname,
        ip: request.headers.get('x-forwarded-for') || 'unknown',
        userAgent: request.headers.get('user-agent'),
      }),
    }).catch(() => {}) // fire-and-forget
  }

  // Evaluate: should this request be blocked?
  return fetch(`${ingestUrl}/api/sdk/evaluate`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Nightrace-Project': projectId!,
      'X-Nightrace-Key': apiKey!,
    },
    body: JSON.stringify({
      ip: request.headers.get('x-forwarded-for') || 'unknown',
      path: request.nextUrl.pathname,
      method: request.method,
      userAgent: request.headers.get('user-agent'),
    }),
  })
    .then((res) => res.json())
    .then((data) => {
      if (data.action === 'BLOCK') {
        return new NextResponse('Blocked by Nightrace', { status: 403 })
      }
      return NextResponse.next()
    })
    .catch(() => NextResponse.next())
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
}
