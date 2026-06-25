import { NextResponse } from 'next/server';
import { getWebsites, addWebsite, removeWebsite } from '@/lib/db';

export async function GET() {
  const sites = await getWebsites();
  return NextResponse.json(sites);
}

export async function POST(request) {
  try {
    const { url, name } = await request.json();
    if (!url || !name) return NextResponse.json({ error: 'URL and name are required' }, { status: 400 });
    
    // Validate URL
    let formattedUrl = url;
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
        formattedUrl = `https://${url}`;
    }
    new URL(formattedUrl);

    const site = await addWebsite(formattedUrl, name);
    return NextResponse.json(site, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}

export async function DELETE(request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'ID is required' }, { status: 400 });

    await removeWebsite(id);
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
