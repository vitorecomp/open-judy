import { NextRequest, NextResponse } from 'next/server';

const CANDIDATE_UPSTREAMS = [
  process.env.DOCUMENT_SERVICE_URL,
  'http://document-service:8092',
  'http://open-judy-document-service:8092',
  'http://localhost:8092',
  'http://127.0.0.1:8092',
  'http://host.docker.internal:8092',
].filter(Boolean) as string[];

async function proxyToDocumentService(
  req: NextRequest,
  context: { params: Promise<{ path?: string[] }> }
): Promise<NextResponse> {
  const resolvedParams = await context.params;
  const subPath = resolvedParams?.path?.length ? `/${resolvedParams.path.join('/')}` : '';
  const search = req.nextUrl.search || '';
  const targetRelativePath = `/api/v1/documents${subPath}${search}`;

  const method = req.method;
  const headers = new Headers();
  const contentType = req.headers.get('content-type');
  if (contentType) headers.set('content-type', contentType);
  const auth = req.headers.get('authorization');
  if (auth) headers.set('authorization', auth);
  const devUser = req.headers.get('x-dev-mock-user');
  if (devUser) headers.set('x-dev-mock-user', devUser);

  let bodyBuffer: ArrayBuffer | undefined;
  if (method !== 'GET' && method !== 'HEAD') {
    bodyBuffer = await req.arrayBuffer();
  }

  let lastError: any = null;
  for (const base of CANDIDATE_UPSTREAMS) {
    try {
      const upstreamUrl = `${base.replace(/\/$/, '')}${targetRelativePath}`;
      const res = await fetch(upstreamUrl, {
        method,
        headers,
        body: bodyBuffer ? bodyBuffer.slice(0) : undefined,
        cache: 'no-store',
      });
      const resHeaders = new Headers();
      const resContentType = res.headers.get('content-type');
      if (resContentType) resHeaders.set('content-type', resContentType);
      const resDisposition = res.headers.get('content-disposition');
      if (resDisposition) resHeaders.set('content-disposition', resDisposition);
      const data = await res.arrayBuffer();
      return new NextResponse(data, {
        status: res.status,
        headers: resHeaders,
      });
    } catch (err) {
      lastError = err;
    }
  }

  return NextResponse.json(
    {
      error: 'Serviço de Documentos (document-service :8092) indisponível no momento',
      details: lastError?.message || 'Connection refused',
    },
    { status: 503 }
  );
}

export async function GET(req: NextRequest, ctx: { params: Promise<{ path?: string[] }> }) {
  return proxyToDocumentService(req, ctx);
}

export async function POST(req: NextRequest, ctx: { params: Promise<{ path?: string[] }> }) {
  return proxyToDocumentService(req, ctx);
}

export async function PUT(req: NextRequest, ctx: { params: Promise<{ path?: string[] }> }) {
  return proxyToDocumentService(req, ctx);
}

export async function PATCH(req: NextRequest, ctx: { params: Promise<{ path?: string[] }> }) {
  return proxyToDocumentService(req, ctx);
}

export async function DELETE(req: NextRequest, ctx: { params: Promise<{ path?: string[] }> }) {
  return proxyToDocumentService(req, ctx);
}
