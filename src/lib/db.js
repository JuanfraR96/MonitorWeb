import { sql } from '@vercel/postgres';

export async function initDb() {
  // Crea la tabla automáticamente la primera vez
  await sql`
    CREATE TABLE IF NOT EXISTS websites (
      id TEXT PRIMARY KEY,
      url TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      createdAt TEXT NOT NULL
    )
  `;
}

export async function getWebsites() {
  await initDb();
  const { rows } = await sql`SELECT * FROM websites ORDER BY createdAt DESC`;
  return rows;
}

export async function addWebsite(url, name) {
  await initDb();
  
  const { rows: existing } = await sql`SELECT * FROM websites WHERE url = ${url}`;
  if (existing.length > 0) {
    throw new Error('El sitio web ya existe en la lista');
  }
  
  const id = Date.now().toString();
  const createdAt = new Date().toISOString();
  
  await sql`
    INSERT INTO websites (id, url, name, createdAt) 
    VALUES (${id}, ${url}, ${name}, ${createdAt})
  `;
  
  return { id, url, name, createdAt };
}

export async function removeWebsite(id) {
  await initDb();
  await sql`DELETE FROM websites WHERE id = ${id}`;
}
