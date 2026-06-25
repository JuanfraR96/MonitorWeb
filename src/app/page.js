"use client";

import { useState, useEffect } from 'react';

export default function Home() {
  const [websites, setWebsites] = useState([]);
  const [newUrl, setNewUrl] = useState('');
  const [newName, setNewName] = useState('');
  const [statuses, setStatuses] = useState({});
  const [activeTab, setActiveTab] = useState('monitor'); // monitor, seo

  useEffect(() => {
    fetchWebsites();
  }, []);

  useEffect(() => {
    // Ping all websites when they are loaded or added
    websites.forEach(site => {
      if (!statuses[site.id]) {
        pingSite(site);
      }
    });
    
    // Set interval to ping every 30 seconds
    const interval = setInterval(() => {
      websites.forEach(pingSite);
    }, 30000);
    
    return () => clearInterval(interval);
  }, [websites]);

  const fetchWebsites = async () => {
    const res = await fetch('/api/websites');
    const data = await res.json();
    setWebsites(data);
  };

  const addWebsite = async (e) => {
    e.preventDefault();
    if (!newUrl || !newName) return;
    
    const res = await fetch('/api/websites', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: newUrl, name: newName })
    });
    
    if (res.ok) {
      setNewUrl('');
      setNewName('');
      fetchWebsites();
    }
  };

  const removeWebsite = async (id) => {
    await fetch(`/api/websites?id=${id}`, { method: 'DELETE' });
    setWebsites(websites.filter(w => w.id !== id));
  };

  const pingSite = async (site) => {
    setStatuses(prev => {
      // Si ya hay un estado anterior, no lo sobreescribimos para mantenerlo visible.
      // Solo mostramos PENDING si es la primera vez que se carga.
      if (!prev[site.id]) {
        return { ...prev, [site.id]: { status: 'PENDING' } };
      }
      return prev;
    });

    try {
      const res = await fetch('/api/monitor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: site.url })
      });
      const data = await res.json();
      setStatuses(prev => ({ ...prev, [site.id]: data }));
    } catch (e) {
      setStatuses(prev => ({ ...prev, [site.id]: { status: 'DOWN', error: 'Network Error' } }));
    }
  };

  return (
    <main style={{ padding: '40px', maxWidth: '1200px', margin: '0 auto' }}>
      <header className="flex justify-between items-center mb-8">
        <div>
          <h1 style={{ fontSize: '2.5rem', margin: '0 0 8px 0', background: 'linear-gradient(to right, #3b82f6, #10b981)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
            AeroMonitor
          </h1>
          <p className="text-muted" style={{ margin: 0 }}>Vigilancia y rendimiento en tiempo real</p>
        </div>
        
        <div className="flex gap-2">
          <button 
            className={`btn ${activeTab === 'monitor' ? '' : 'btn-danger'}`} 
            style={activeTab === 'monitor' ? {} : { background: 'transparent', color: 'var(--text-main)', border: '1px solid var(--panel-border)' }}
            onClick={() => setActiveTab('monitor')}
          >
            Monitor
          </button>
          <button 
            className={`btn ${activeTab === 'seo' ? '' : 'btn-danger'}`} 
            style={activeTab === 'seo' ? {} : { background: 'transparent', color: 'var(--text-main)', border: '1px solid var(--panel-border)' }}
            onClick={() => setActiveTab('seo')}
          >
            Herramientas SEO
          </button>
        </div>
      </header>

      {activeTab === 'monitor' && (
        <>
          <section className="glass-panel mb-8">
            <h2 style={{ marginTop: 0 }}>Añadir Nuevo Sitio</h2>
            <form onSubmit={addWebsite} className="flex gap-4 items-center">
              <input 
                type="text" 
                placeholder="Nombre (Ej. Mi Blog)" 
                className="input-field" 
                value={newName} 
                onChange={e => setNewName(e.target.value)} 
                required 
              />
              <input 
                type="url" 
                placeholder="https://ejemplo.com" 
                className="input-field" 
                value={newUrl} 
                onChange={e => setNewUrl(e.target.value)} 
                required 
              />
              <button type="submit" className="btn" style={{ whiteSpace: 'nowrap' }}>Añadir Monitor</button>
            </form>
          </section>

          <div className="glass-panel" style={{ padding: 0, overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ background: 'rgba(0,0,0,0.2)', borderBottom: '1px solid var(--panel-border)' }}>
                  <th style={{ padding: '16px' }}>Estado</th>
                  <th style={{ padding: '16px' }}>Nombre</th>
                  <th style={{ padding: '16px' }}>URL</th>
                  <th style={{ padding: '16px' }}>Latencia</th>
                  <th style={{ padding: '16px' }}>SSL (Días)</th>
                  <th style={{ padding: '16px', textAlign: 'right' }}>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {websites.map(site => {
                  const status = statuses[site.id] || { status: 'PENDING' };
                  const isUp = status.status === 'UP';
                  const isPending = status.status === 'PENDING';
                  
                  return (
                    <tr key={site.id} style={{ borderBottom: '1px solid var(--panel-border)' }}>
                      <td style={{ padding: '16px' }}>
                        <div className="flex items-center gap-2">
                          <div className={`status-indicator ${isPending ? 'status-loading' : (isUp ? 'status-up' : 'status-down')}`}></div>
                          <span style={{ color: isUp ? 'var(--accent-green)' : (isPending ? 'var(--text-muted)' : 'var(--accent-red)'), fontWeight: 600 }}>
                            {isPending ? '...' : (isUp ? 'Online' : 'Error')}
                          </span>
                        </div>
                        {status.error && !isPending && (
                           <div className="text-sm mt-1" style={{ color: 'var(--accent-red)' }}>{status.error}</div>
                        )}
                      </td>
                      <td style={{ padding: '16px', fontWeight: 600 }}>{site.name}</td>
                      <td style={{ padding: '16px' }}>
                        <a href={site.url} target="_blank" rel="noreferrer" className="text-muted" style={{ textDecoration: 'none' }}>{site.url}</a>
                      </td>
                      <td style={{ padding: '16px' }}>
                        {isPending ? '--' : `${status.ms} ms`}
                      </td>
                      <td style={{ padding: '16px' }}>
                        {isPending ? '--' : (status.sslDaysRemaining || 'N/A')}
                      </td>
                      <td style={{ padding: '16px', textAlign: 'right' }}>
                        <button 
                          onClick={() => removeWebsite(site.id)}
                          style={{ padding: '6px 12px', borderRadius: '6px', fontSize: '14px', border: '1px solid rgba(239, 68, 68, 0.2)', background: 'rgba(239, 68, 68, 0.1)', color: 'var(--accent-red)', cursor: 'pointer' }}
                        >
                          Eliminar
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            
            {websites.length === 0 && (
              <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
                No hay sitios monitorizados. Añade uno para comenzar.
              </div>
            )}
          </div>
        </>
      )}

      {activeTab === 'seo' && <SeoTool />}
    </main>
  );
}

function SeoTool() {
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const analyzeSeo = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/seo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url })
      });
      const data = await res.json();
      if (res.ok) {
        setResult(data);
      } else {
        setError(data.error);
      }
    } catch (err) {
      setError('Error al conectar con la API');
    }
    setLoading(false);
  };

  return (
    <div>
      <section className="glass-panel mb-8">
        <h2 style={{ marginTop: 0 }}>Analizador SEO Básico</h2>
        <p className="text-muted mb-8">Verifica las etiquetas Meta, títulos y estado general del SEO de cualquier página.</p>
        <form onSubmit={analyzeSeo} className="flex gap-4">
          <input 
            type="url" 
            placeholder="https://ejemplo.com" 
            className="input-field" 
            value={url} 
            onChange={e => setUrl(e.target.value)} 
            required 
          />
          <button type="submit" className="btn" disabled={loading} style={{ whiteSpace: 'nowrap' }}>
            {loading ? 'Analizando...' : 'Analizar Web'}
          </button>
        </form>
      </section>

      {error && (
        <div className="glass-panel mb-8" style={{ borderLeft: '4px solid var(--accent-red)' }}>
          <p style={{ color: 'var(--accent-red)', margin: 0 }}>{error}</p>
        </div>
      )}

      {result && (
        <div className="glass-panel">
          <h3 style={{ marginTop: 0, borderBottom: '1px solid var(--panel-border)', paddingBottom: '16px' }}>Resultados del Análisis</h3>
          
          <div className="mt-4">
            <h4 className="text-muted" style={{ margin: '0 0 8px 0' }}>Título ({result.title.length} chars)</h4>
            <p style={{ background: 'rgba(0,0,0,0.3)', padding: '12px', borderRadius: '8px', marginTop: 0 }}>
              {result.title || <i className="text-muted">Sin título</i>}
            </p>
          </div>
          
          <div className="mt-4">
            <h4 className="text-muted" style={{ margin: '0 0 8px 0' }}>Meta Descripción ({result.description.length} chars)</h4>
            <p style={{ background: 'rgba(0,0,0,0.3)', padding: '12px', borderRadius: '8px', marginTop: 0 }}>
              {result.description || <i className="text-muted">Sin descripción</i>}
            </p>
          </div>

          <h4 className="mt-8 mb-4">Auditoría</h4>
          <div className="grid">
            {result.checks.map((check, i) => (
              <div key={i} className="stat-box" style={{ textAlign: 'left', borderLeft: `4px solid ${check.status === 'PASS' ? 'var(--accent-green)' : (check.status === 'WARN' ? '#f59e0b' : 'var(--accent-red)')}` }}>
                <div style={{ fontWeight: 600 }}>{check.name}</div>
                <div className="text-sm text-muted mt-2">{check.message}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
