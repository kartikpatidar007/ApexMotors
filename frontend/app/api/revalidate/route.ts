import { revalidatePath } from 'next/cache';
import { NextResponse, type NextRequest } from 'next/server';

export async function POST(request: NextRequest) {
  const expectedSecret =
    process.env.REVALIDATE_SECRET ||
    (process.env.NODE_ENV !== 'production' ? 'dev-revalidate-secret' : '');
  const providedSecret = request.headers.get('x-revalidate-secret');

  if (!expectedSecret || !providedSecret || providedSecret !== expectedSecret) {
    return NextResponse.json({ error: 'Unauthorized revalidation token' }, { status: 401 });
  }

  let paths: string[] = ['/'];
  try {
    const body = await request.json();
    if (Array.isArray(body?.paths) && body.paths.length > 0) {
      paths = body.paths.filter((p: unknown): p is string => typeof p === 'string');
    }
  } catch {
    // fallback to root
  }

  for (const p of paths) {
    revalidatePath(p);
  }

  return NextResponse.json({ revalidated: true, paths, timestamp: new Date().toISOString() });
}
