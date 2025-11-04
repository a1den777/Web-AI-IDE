import React, { useState, useEffect, useRef } from 'react';
import mermaid from 'mermaid';

export default function DiagramGenerator() {
  const [description, setDescription] = useState('');
  const [diagramCode, setDiagramCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const diagramRef = useRef(null);

  useEffect(() => {
    if (diagramCode && diagramRef.current) {
      try {
        mermaid.contentLoaded();
        mermaid.init(undefined, diagramRef.current);
      } catch (e) {
        setError('Failed to render diagram');
      }
    }
  }, [diagramCode]);

  const generateDiagram = async () => {
    setLoading(true);
    setError('');
    setDiagramCode('');
    try {
      const res = await fetch('http://localhost:3001/generate-diagram', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ description }),
      });
      const data = await res.json();
      setDiagramCode(data.mermaid);
    } catch (e) {
      setError('Failed to generate diagram');
    }
    setLoading(false);
  };

  return (
    <div>
      <textarea
        rows={4}
        cols={60}
        value={description}
        onChange={e => setDescription(e.target.value)}
        placeholder="Describe your algorithm or structure in natural language..."
        style={{ marginBottom: 12 }}
      />
      <br />
      <button onClick={generateDiagram} disabled={loading || !description} style={{ marginBottom: 16 }}>
        {loading ? 'Generating...' : 'Generate Diagram'}
      </button>
      {error && <div style={{ color: 'red' }}>{error}</div>}
      {diagramCode && (
        <div ref={diagramRef}>
          <div className="mermaid">{diagramCode}</div>
        </div>
      )}
    </div>
  );
} 