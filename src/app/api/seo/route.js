import { NextResponse } from 'next/server';
import * as cheerio from 'cheerio';

export async function POST(request) {
  try {
    const { url } = await request.json();
    if (!url) return NextResponse.json({ error: 'URL is required' }, { status: 400 });

    let formattedUrl = url;
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
        formattedUrl = `https://${url}`;
    }

    const response = await fetch(formattedUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; AeroMonitor-SEO/1.0)'
      }
    });

    if (!response.ok) {
      return NextResponse.json({ error: `Failed to fetch: ${response.status}` }, { status: 400 });
    }

    const html = await response.text();
    const $ = cheerio.load(html);

    const title = $('title').text() || '';
    const description = $('meta[name="description"]').attr('content') || '';
    const h1Count = $('h1').length;
    
    let h1Text = [];
    $('h1').each((i, el) => {
      h1Text.push($(el).text().trim());
    });

    // Basic SEO checks
    const checks = [
      {
        name: 'Etiqueta Title',
        status: title.length > 0 && title.length <= 60 ? 'PASS' : (title.length === 0 ? 'FAIL' : 'WARN'),
        message: title ? `Longitud: ${title.length} caracteres (ideal: 10-60).` : 'Falta etiqueta title.'
      },
      {
        name: 'Meta Description',
        status: description.length > 0 && description.length <= 160 ? 'PASS' : (description.length === 0 ? 'FAIL' : 'WARN'),
        message: description ? `Longitud: ${description.length} caracteres (ideal: 70-160).` : 'Falta meta description.'
      },
      {
        name: 'Etiqueta H1',
        status: h1Count === 1 ? 'PASS' : (h1Count === 0 ? 'FAIL' : 'WARN'),
        message: h1Count === 1 ? 'Se encontró exactamente un H1.' : `Se encontraron ${h1Count} etiquetas H1 (ideal: 1).`
      }
    ];

    return NextResponse.json({
      title,
      description,
      h1Count,
      h1Text,
      checks
    });

  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
