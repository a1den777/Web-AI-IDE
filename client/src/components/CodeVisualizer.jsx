import React, { useState } from 'react';

const languageMap = {
  python: { label: 'Python', pyTutor: 'py=3' },
  javascript: { label: 'JavaScript', pyTutor: 'js=es6' }
};

export default function CodeVisualizer() {
  const [code, setCode] = useState('');
  const [language, setLanguage] = useState('python');
  const [showViz, setShowViz] = useState(false);

  const userId = 'u123'; // 实际项目可从登录态或 props 获取
  const questionId = 'code-visualizer-demo';

  const getTutorUrl = () => {
    const base = 'https://pythontutor.com/iframe-embed.html';
    const langParam = languageMap[language].pyTutor;
    return `${base}#code=${encodeURIComponent(code)}&origin=opt-frontend.js&${langParam}&cumulative=false&heapPrimitives=nevernest&mode=edit`;
  };

  return (
    <div>
      <div style={{ marginBottom: 12 }}>
        <label style={{ marginRight: 8 }}>Language:</label>
        <select value={language} onChange={e => setLanguage(e.target.value)}>
          {Object.entries(languageMap).map(([key, val]) => (
            <option key={key} value={key}>{val.label}</option>
          ))}
        </select>
      </div>
      <textarea
        rows={8}
        cols={60}
        value={code}
        onChange={e => setCode(e.target.value)}
        placeholder="Enter your code here..."
        style={{ marginBottom: 12 }}
      />
      <br />
      <button onClick={() => setShowViz(true)} style={{ marginBottom: 16 }}>Visualize Execution</button>
      {showViz && (
        <div style={{ marginTop: 20 }}>
          <iframe
            title="Python Tutor"
            width="800"
            height="450"
            src={getTutorUrl()}
            frameBorder="0"
          />
        </div>
      )}
    </div>
  );
} 