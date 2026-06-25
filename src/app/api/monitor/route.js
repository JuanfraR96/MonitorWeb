import { NextResponse } from 'next/server';
import https from 'https';
import http from 'http';

export const dynamic = 'force-dynamic';

function pingUrl(urlStr) {
  return new Promise((resolve) => {
    const startTime = Date.now();
    let url;
    try {
      url = new URL(urlStr);
    } catch {
      return resolve({ status: 'Error', error: 'Invalid URL', ms: 0 });
    }

    const client = url.protocol === 'https:' ? https : http;
    
    const req = client.get(url, { 
      timeout: 10000,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
      }
    }, (res) => {
      const ms = Date.now() - startTime;
      let sslDaysRemaining = null;

      if (url.protocol === 'https:') {
        // Obtenemos el certificado del socket
        const cert = res.socket.getPeerCertificate(true);
        if (cert && cert.valid_to) {
          const validTo = new Date(cert.valid_to);
          const now = new Date();
          sslDaysRemaining = Math.floor((validTo - now) / (1000 * 60 * 60 * 24));
        }
      }

      // Consumimos la data para liberar memoria
      res.on('data', () => {});
      res.on('end', () => {
        const isUp = res.statusCode >= 200 && res.statusCode < 400;
        resolve({
          status: isUp ? 'UP' : 'DOWN',
          statusCode: res.statusCode,
          ms,
          sslDaysRemaining
        });
      });
    });

    req.on('error', (err) => {
      resolve({ status: 'DOWN', error: err.message, ms: Date.now() - startTime });
    });

    req.on('timeout', () => {
      req.destroy();
      resolve({ status: 'DOWN', error: 'Timeout', ms: 10000 });
    });
  });
}

export async function POST(request) {
  try {
    const { url } = await request.json();
    if (!url) return NextResponse.json({ error: 'URL is required' }, { status: 400 });

    const result = await pingUrl(url);
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
