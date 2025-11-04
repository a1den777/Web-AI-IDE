import React, { useState } from 'react';
import MonacoEditor from '@monaco-editor/react';
import MainIDE from './MainIDE';
import './ide-modal.css';
import ProgressReport from './components/ProgressReport';
import CodeVisualizer from './components/CodeVisualizer';
import DiagramGenerator from './components/DiagramGenerator';

const API_BASE = 'http://localhost:3001';

// 假设用内存对象，生产环境建议用数据库
const userHistory = {
  // userId: [{ code, result, timestamp }]
};

const questionBank = [
  { id: 1, title: "Reverse Linked List", topic: "数据结构", level: "进阶", description: "...", solution: "..." },
  { id: 2, title: "FizzBuzz", topic: "算法", level: "入门", description: "...", solution: "..." },
  // ...更多题目
];

// 代码块提取函数
function extractCodeBlocks(text: string): string[] {
  const regex = /```[a-zA-Z]*\n([\s\S]*?)```/g;
  let match, blocks: string[] = [];
  while ((match = regex.exec(text)) !== null) {
    blocks.push(match[1]);
  }
  return blocks;
}

// 过滤建议内容
function filterSuggestions(suggestions: string[]): string[] {
  return suggestions
    .map(s => s.trim())
    .filter(s =>
      s && // 非空
      !/^([,.:;\s]+)$/.test(s) && // 不是全符号
      s.length > 1 // 长度大于1
    )
    .filter((s, i, arr) => arr.indexOf(s) === i); // 去重
}

// 只保留英文内容
function filterEnglishText(text: string): string {
  return text
    .split('\n')
    .map(line => line.replace(/[^a-zA-Z0-9.,:;!?()\[\]{}<>@#%&*+=\-_/\\'\"\s]/g, ''))
    .filter(line => /[a-zA-Z]/.test(line))
    .join('\n');
}

// 提炼Suggestions精华
function extractKeySuggestions(suggestions: string[]): string[] {
  return filterSuggestions(suggestions)
    .filter(s => /[a-zA-Z0-9_]/.test(s))
    .slice(0, 3);
}
// 提炼Lint Result精华
function extractKeyLintResult(text: string): string {
  const keywords = /(error|suggest|fix|recommend|should|problem|issue|warning|tip|advice|improve|correct|solution|avoid|must|fail|incorrect|exception|bug|debug)/i;
  const sentences = text.split(/[.?!\n]/).map(s => s.trim()).filter(Boolean);
  const keySentences = sentences.filter(s => keywords.test(s)).slice(0, 5);
  return keySentences.length > 0 ? keySentences.join('. ') + '.' : sentences.slice(0, 3).join('. ') + '.';
}

function App() {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('user');
    return saved ? JSON.parse(saved) : null;
  });
  const userId = 'user1'; // 临时写死，后续可用登录用户ID
  const [code, setCode] = useState('// Enter your code...');
  const [language, setLanguage] = useState('javascript');
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [errors, setErrors] = useState<{ line: number; message: string }[]>([]);
  const [messages, setMessages] = useState([
    { role: 'system', content: 'You are a helpful coding assistant.' }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [linting, setLinting] = useState(false);
  const [lintResult, setLintResult] = useState('');
  const [showFullLint, setShowFullLint] = useState(false);
  const [debugMessages, setDebugMessages] = useState([
    { role: 'system', content: 'You are a helpful coding assistant. Please help the user debug their code based on their question.' }
  ]);
  const [debugInput, setDebugInput] = useState('');
  const [debugLoading, setDebugLoading] = useState(false);
  const [recommendation, setRecommendation] = useState('');
  const [showFullSuggestions, setShowFullSuggestions] = useState(false);
  const [showProgress, setShowProgress] = useState(false);
  const [showCodeViz, setShowCodeViz] = useState(false);
  const [showDiagramGen, setShowDiagramGen] = useState(false);
  const [showSuggestionsModal, setShowSuggestionsModal] = useState(false);
  const [showLintModal, setShowLintModal] = useState(false);

  // Autocomplete
  const handleAutocomplete = async () => {
    const res = await fetch(`${API_BASE}/autocomplete`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code, language })
    });
    const data = await res.json();
    setSuggestions(data.suggestions || []);
  };

  // Linting
  const handleLint = async () => {
    setLinting(true);
    setLintResult('');
    const prompt = `Please analyze the following code for all potential errors (syntax, logic, edge cases, infinite loops, etc.), explain each error in detail, and provide suggestions and example code. Also, generate boundary test cases for common algorithm problems. Code:\n${code}`;
    const res = await fetch(`${API_BASE}/lint`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt })
    });
    const data = await res.json();
    setLintResult(data.result || data.error || 'No result.');
    setLinting(false);
  };

  const handleSubmitCode = async () => {
    try {
      const res = await fetch(`${API_BASE}/submit-code`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, code, result: lintResult })
      });
      const data = await res.json();
      if (data.success) {
        // --- 新增：提交练习数据 ---
        const questionId = 'app-tsx-demo';
        const correct = lintResult.toLowerCase().includes('no error'); // 简单模拟判题
        const timeSpent = 60; // 可用定时器记录
        const usedSyntax = language === 'python'
          ? (code.includes('for') ? ['for'] : [])
          : (code.includes('for') ? ['for'] : []);
        fetch(`${API_BASE}/practice-record`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userId,
            questionId,
            correct,
            timeSpent,
            usedSyntax
          })
        });
        // --- 结束 ---
        alert('Code submitted successfully!');
      } else {
        alert('Failed to submit code.');
      }
    } catch (error) {
      console.error('Error submitting code:', error);
      alert('An error occurred while submitting code.');
    }
  };

  const fetchRecommendation = async () => {
    const res = await fetch(`${API_BASE}/recommend?userId=${userId}`);
    const data = await res.json();
    setRecommendation(data.recommendation);
  };

  // 用 modalType 控制弹窗类型
  const [modalType, setModalType] = useState<'code' | 'diagram' | null>(null); // 'code' | 'diagram' | null
  const openCodeViz = () => setModalType('code');
  const openDiagramGen = () => setModalType('diagram');
  const closeModal = () => setModalType(null);

  return (
    <div
      style={{
        minHeight: '100vh',
        minWidth: '100vw',
        background: 'linear-gradient(135deg, #e0e7ef 0%, #f8fafc 100%)', // 更柔和渐变
        padding: 0,
        margin: 0,
        fontFamily: 'Segoe UI, Arial, sans-serif',
        boxSizing: 'border-box',
        overflow: 'hidden',
        letterSpacing: 0.01,
      }}
    >
      <div style={{ display: 'flex', minHeight: '100vh', width: '100vw' }}>
        {/* 主内容区 */}
        <div
          style={{
            flex: 1,
            maxWidth: 900,
            margin: '40px auto',
            background: '#fff',
            borderRadius: 24, // 更大圆角
            boxShadow: '0 8px 32px rgba(37,99,235,0.10)', // 更柔和阴影
            padding: 40, // 增加内边距
            minWidth: 0,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'flex-start',
            transition: 'box-shadow 0.3s',
          }}
        >
          <h2 style={{ fontWeight: 800, fontSize: 32, color: '#2563eb', marginBottom: 16, letterSpacing: 0.5 }}>AI Web IDE</h2>
          <div style={{
            border: '1px solid #e5e7eb',
            borderRadius: 16,
            padding: 20,
            marginBottom: 32,
            background: '#f9fafb',
            boxShadow: '0 2px 8px rgba(37,99,235,0.04)',
            transition: 'box-shadow 0.3s',
          }}>
            <h3 style={{ margin: 0, marginBottom: 12, fontWeight: 700, color: '#222', fontSize: 22 }}>Code Editor</h3>
            <MonacoEditor
              height="400px"
              language={language === 'cpp' ? 'cpp' : language}
              value={code}
              onChange={value => setCode(value || '')}
              options={{ fontSize: 16 }}
            />
          </div>
          <div style={{ marginBottom: 20 }}>
            <label style={{ fontWeight: 600, marginRight: 8 }}>Language: </label>
            <select value={language} onChange={e => setLanguage(e.target.value)} style={{ borderRadius: 6, padding: '6px 12px', fontSize: 16, border: '1px solid #d1d5db', outline: 'none', transition: 'border 0.2s' }}>
              <option value="javascript">JavaScript</option>
              <option value="python">Python</option>
              <option value="cpp">C++</option>
            </select>
          </div>
          <div style={{ marginTop: 12, marginBottom: 8 }}>
            <button
              style={{
                background: 'linear-gradient(90deg, #2563eb 0%, #60a5fa 100%)',
                color: '#fff',
                border: 'none',
                borderRadius: 8,
                padding: '10px 28px',
                fontWeight: 700,
                fontSize: 17,
                marginRight: 12,
                cursor: 'pointer',
                boxShadow: '0 2px 8px rgba(37,99,235,0.10)',
                transition: 'background 0.2s, box-shadow 0.2s, transform 0.1s',
              }}
              onClick={handleAutocomplete}
              onMouseOver={e => e.currentTarget.style.background = 'linear-gradient(90deg, #1d4ed8 0%, #3b82f6 100%)'}
              onMouseOut={e => e.currentTarget.style.background = 'linear-gradient(90deg, #2563eb 0%, #60a5fa 100%)'}
              onMouseDown={e => e.currentTarget.style.transform = 'scale(0.97)'}
              onMouseUp={e => e.currentTarget.style.transform = 'scale(1)'}
            >
              Autocomplete
            </button>
            <button
              onClick={handleLint}
              style={{
                background: linting ? '#a5b4fc' : 'linear-gradient(90deg, #f59e42 0%, #fbbf24 100%)',
                color: '#fff',
                border: 'none',
                borderRadius: 8,
                padding: '10px 28px',
                fontWeight: 700,
                fontSize: 17,
                marginLeft: 8,
                cursor: linting ? 'not-allowed' : 'pointer',
                boxShadow: '0 2px 8px rgba(251,191,36,0.10)',
                transition: 'background 0.2s, box-shadow 0.2s, transform 0.1s',
              }}
              disabled={linting}
              onMouseOver={e => { if (!linting) e.currentTarget.style.background = 'linear-gradient(90deg, #f59e42 0%, #fbbf24 80%)'; }}
              onMouseOut={e => { if (!linting) e.currentTarget.style.background = 'linear-gradient(90deg, #f59e42 0%, #fbbf24 100%)'; }}
              onMouseDown={e => e.currentTarget.style.transform = 'scale(0.97)'}
              onMouseUp={e => e.currentTarget.style.transform = 'scale(1)'}
            >
              {linting ? 'Linting...' : 'Lint & Explain'}
            </button>
          </div>
          <div style={{
            marginTop: 24,
            display: 'flex',
            gap: 32,
            flexWrap: 'wrap'
          }}>
            <div style={{
              flex: 1,
              minWidth: 260,
              background: '#f1f5f9',
              borderRadius: 16,
              padding: 20,
              boxShadow: '0 2px 8px rgba(37,99,235,0.06)',
              transition: 'box-shadow 0.3s',
              marginBottom: 8,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'flex-start',
              justifyContent: 'center',
            }}>
              <h4 style={{ color: '#2563eb', margin: 0, marginBottom: 10, fontWeight: 700, fontSize: 18 }}>Suggestions</h4>
              <button onClick={() => setShowSuggestionsModal(true)} style={{ background: '#2563eb', color: '#fff', border: 'none', borderRadius: 8, padding: '8px 20px', fontWeight: 600, fontSize: 16, cursor: 'pointer', marginTop: 8 }}>View Suggestions</button>
            </div>
            <div style={{
              flex: 1,
              minWidth: 260,
              background: '#fef2f2',
              borderRadius: 16,
              padding: 20,
              boxShadow: '0 2px 8px rgba(220,38,38,0.06)',
              transition: 'box-shadow 0.3s',
              marginBottom: 8,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'flex-start',
              justifyContent: 'center',
            }}>
              <h4 style={{ color: '#dc2626', margin: 0, marginBottom: 10, fontWeight: 700, fontSize: 18 }}>AI Lint Result</h4>
              <button onClick={() => setShowLintModal(true)} style={{ background: '#dc2626', color: '#fff', border: 'none', borderRadius: 8, padding: '8px 20px', fontWeight: 600, fontSize: 16, cursor: 'pointer', marginTop: 8 }}>View Lint Result</button>
            </div>
          </div>
          <div style={{ marginTop: 20 }}>
            <h4 style={{ fontWeight: 700, fontSize: 17 }}>Errors:</h4>
            <ul style={{ fontSize: 15 }}>
              {errors.map((e, i) => <li key={i}>Line {e.line}: {e.message}</li>)}
            </ul>
          </div>
          <div style={{ marginTop: 20 }}>
            <button
              onClick={handleSubmitCode}
              style={{
                background: 'linear-gradient(90deg, #22c55e 0%, #4ade80 100%)',
                color: '#fff',
                border: 'none',
                borderRadius: 8,
                padding: '10px 28px',
                fontWeight: 700,
                fontSize: 17,
                cursor: 'pointer',
                boxShadow: '0 2px 8px rgba(34,197,94,0.10)',
                transition: 'background 0.2s, box-shadow 0.2s, transform 0.1s',
              }}
              onMouseOver={e => e.currentTarget.style.background = 'linear-gradient(90deg, #16a34a 0%, #22d3ee 100%)'}
              onMouseOut={e => e.currentTarget.style.background = 'linear-gradient(90deg, #22c55e 0%, #4ade80 100%)'}
              onMouseDown={e => e.currentTarget.style.transform = 'scale(0.97)'}
              onMouseUp={e => e.currentTarget.style.transform = 'scale(1)'}
            >
              Submit Code
            </button>
          </div>
          <div style={{ marginTop: 20 }}>
            <button
              onClick={fetchRecommendation}
              style={{
                background: 'linear-gradient(90deg, #6366f1 0%, #818cf8 100%)',
                color: '#fff',
                border: 'none',
                borderRadius: 8,
                padding: '10px 28px',
                fontWeight: 700,
                fontSize: 17,
                marginRight: 8,
                cursor: 'pointer',
                boxShadow: '0 2px 8px rgba(99,102,241,0.10)',
                transition: 'background 0.2s, box-shadow 0.2s, transform 0.1s',
              }}
              onMouseOver={e => e.currentTarget.style.background = 'linear-gradient(90deg, #4f46e5 0%, #818cf8 100%)'}
              onMouseOut={e => e.currentTarget.style.background = 'linear-gradient(90deg, #6366f1 0%, #818cf8 100%)'}
              onMouseDown={e => e.currentTarget.style.transform = 'scale(0.97)'}
              onMouseUp={e => e.currentTarget.style.transform = 'scale(1)'}
            >
              Get Personalized Practice
            </button>
          </div>
          <div style={{
            whiteSpace: 'pre-wrap',
            marginTop: 16,
            background: '#f6f8fa',
            border: '1px solid #e1e4e8',
            borderRadius: 10,
            padding: 18,
            fontFamily: 'Consolas, monospace',
            color: '#333',
            fontSize: 15
          }}>
            {recommendation}
          </div>
          {/* 在主内容区底部渲染 ProgressReport */}
          {showProgress && (
            <div style={{
              position: 'fixed',
              top: 0,
              left: 0,
              width: '100vw',
              height: '100vh',
              background: 'rgba(0,0,0,0.25)',
              zIndex: 1000,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <div style={{
                background: '#fff',
                borderRadius: 12,
                boxShadow: '0 8px 32px rgba(0,0,0,0.18)',
                padding: 32,
                minWidth: 600,
                maxWidth: '90vw',
                maxHeight: '90vh',
                overflowY: 'auto',
                position: 'relative'
              }}>
                <button
                  onClick={() => setShowProgress(false)}
                  style={{
                    position: 'absolute',
                    top: 16,
                    right: 16,
                    background: '#f3f4f6',
                    border: 'none',
                    borderRadius: 6,
                    padding: '4px 12px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    fontSize: 18
                  }}
                >
                  X
                </button>
                <ProgressReport userId={userId} />
              </div>
            </div>
          )}
          <div style={{ display: 'flex', justifyContent: 'center', gap: 24, marginTop: 48 }}>
            <button
              onClick={openCodeViz}
              style={{ background: 'linear-gradient(90deg, #2563eb 0%, #60a5fa 100%)', color: '#fff', border: 'none', borderRadius: 8, padding: '10px 28px', fontWeight: 700, fontSize: 17, cursor: 'pointer', boxShadow: '0 2px 8px rgba(37,99,235,0.10)', transition: 'background 0.2s, box-shadow 0.2s, transform 0.1s' }}
              onMouseOver={e => e.currentTarget.style.background = 'linear-gradient(90deg, #1d4ed8 0%, #3b82f6 100%)'}
              onMouseOut={e => e.currentTarget.style.background = 'linear-gradient(90deg, #2563eb 0%, #60a5fa 100%)'}
              onMouseDown={e => e.currentTarget.style.transform = 'scale(0.97)'}
              onMouseUp={e => e.currentTarget.style.transform = 'scale(1)'}
            >
              Visualize Execution
            </button>
            <button
              onClick={openDiagramGen}
              style={{ background: 'linear-gradient(90deg, #2563eb 0%, #60a5fa 100%)', color: '#fff', border: 'none', borderRadius: 8, padding: '10px 28px', fontWeight: 700, fontSize: 17, cursor: 'pointer', boxShadow: '0 2px 8px rgba(37,99,235,0.10)', transition: 'background 0.2s, box-shadow 0.2s, transform 0.1s' }}
              onMouseOver={e => e.currentTarget.style.background = 'linear-gradient(90deg, #1d4ed8 0%, #3b82f6 100%)'}
              onMouseOut={e => e.currentTarget.style.background = 'linear-gradient(90deg, #2563eb 0%, #60a5fa 100%)'}
              onMouseDown={e => e.currentTarget.style.transform = 'scale(0.97)'}
              onMouseUp={e => e.currentTarget.style.transform = 'scale(1)'}
            >
              Generate Diagram
            </button>
            <button
              onClick={() => setShowProgress(true)}
              style={{ background: 'linear-gradient(90deg, #2563eb 0%, #60a5fa 100%)', color: '#fff', border: 'none', borderRadius: 8, padding: '10px 28px', fontWeight: 700, fontSize: 17, cursor: 'pointer', boxShadow: '0 2px 8px rgba(37,99,235,0.10)', transition: 'background 0.2s, box-shadow 0.2s, transform 0.1s' }}
              onMouseOver={e => e.currentTarget.style.background = 'linear-gradient(90deg, #1d4ed8 0%, #3b82f6 100%)'}
              onMouseOut={e => e.currentTarget.style.background = 'linear-gradient(90deg, #2563eb 0%, #60a5fa 100%)'}
              onMouseDown={e => e.currentTarget.style.transform = 'scale(0.97)'}
              onMouseUp={e => e.currentTarget.style.transform = 'scale(1)'}
            >
              View Progress Report
            </button>
          </div>
        </div>
        {/* 聊天区固定在右侧且不可折叠 */}
        <div
          style={{
            width: 560,
            minWidth: 400,
            maxWidth: 640,
            height: '100vh',
            background: 'linear-gradient(135deg, #f3f4f6 0%, #e0e7ef 100%)',
            borderLeft: '1px solid #e5e7eb',
            display: 'flex',
            flexDirection: 'column',
            boxSizing: 'border-box',
            position: 'relative',
            overflow: 'hidden',
            boxShadow: '0 8px 32px rgba(37,99,235,0.08)',
          }}
        >
          <div style={{
            padding: 40,
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            height: '100%',
            boxSizing: 'border-box',
          }}>
            <h3 style={{ marginTop: 0, fontWeight: 800, color: '#2563eb', fontSize: 24, letterSpacing: 0.5 }}>AI Code Debug Chat</h3>
            <div style={{
              minHeight: 0,
              flex: 1,
              overflowY: 'auto',
              marginBottom: 12
            }}>
              {debugMessages.filter(m => m.role !== 'system').map((msg, idx) => {
                const codeBlocks = extractCodeBlocks(msg.content);
                return (
                  <div
                    key={idx}
                    style={{
                      background: msg.role === 'user' ? '#dbeafe' : '#fef9c3',
                      color: '#222',
                      borderRadius: 8,
                      padding: '8px 12px',
                      margin: '8px 0',
                      textAlign: msg.role === 'user' ? 'right' : 'left',
                      maxWidth: '80%',
                      marginLeft: msg.role === 'user' ? '20%' : 0
                    }}
                  >
                    <b>{msg.role === 'user' ? 'You' : 'AI'}:</b> {msg.content.replace(/```[\s\S]*?```/g, '').trim()}
                    {/* 渲染所有代码块 */}
                    {codeBlocks.map((code, i) => (
                      <div key={i} style={{ position: 'relative', marginTop: 8, marginBottom: 8 }}>
                        <pre style={{ background: '#f3f4f6', borderRadius: 8, padding: 12, overflowX: 'auto' }}>{code}</pre>
                        <button
                          onClick={() => setCode(code)}
                          style={{ position: 'absolute', top: 8, right: 8, background: '#2563eb', color: '#fff', border: 'none', borderRadius: 6, padding: '4px 12px', fontWeight: 600, cursor: 'pointer', fontSize: 14, fontFamily: 'Segoe UI, Arial, "Microsoft YaHei", "微软雅黑", sans-serif' }}
                        >
                          Insert to Editor
                        </button>
                      </div>
                    ))}
                  </div>
                );
              })}
              {debugLoading && <div><i style={{ color: '#2563eb' }}>AI is thinking...</i></div>}
            </div>
            <form
              onSubmit={async e => {
                e.preventDefault();
                if (!debugInput.trim()) return;
                const newMessages = [...debugMessages, { role: 'user', content: debugInput }];
                setDebugMessages(newMessages);
                setDebugLoading(true);
                setDebugInput('');
                // 拼接代码和问题描述
                const prompt = `请结合以下代码和我的问题，帮我定位错误并给出调试建议。\n【代码】\n${code}\n【我的问题】\n${debugInput}`;
                const res = await fetch('http://localhost:3001/ask', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ question: prompt })
                });
                const data = await res.json();
                setDebugMessages([...newMessages, { role: 'assistant', content: data.answer }]);
                setDebugLoading(false);
              }}
              style={{ display: 'flex', gap: 8 }}
            >
              <input
                style={{
                  border: '1px solid #d1d5db',
                  borderRadius: 8,
                  padding: '12px 18px',
                  fontSize: 16,
                  width: '100%',
                  marginBottom: 8,
                  transition: 'border 0.2s',
                }}
                value={debugInput}
                onChange={e => setDebugInput(e.target.value)}
                placeholder="Describe your code issue..."
                disabled={debugLoading}
              />
              <button
                type="submit"
                disabled={debugLoading || !debugInput.trim()}
                style={{
                  background: 'linear-gradient(90deg, #2563eb 0%, #60a5fa 100%)',
                  color: '#fff',
                  border: 'none',
                  borderRadius: 8,
                  padding: '10px 28px',
                  fontWeight: 700,
                  fontSize: 17,
                  cursor: debugLoading || !debugInput.trim() ? 'not-allowed' : 'pointer',
                  boxShadow: '0 2px 8px rgba(37,99,235,0.10)',
                  transition: 'background 0.2s, box-shadow 0.2s, transform 0.1s',
                }}
                onMouseOver={e => { if (!(debugLoading || !debugInput.trim())) e.currentTarget.style.background = 'linear-gradient(90deg, #1d4ed8 0%, #3b82f6 100%)'; }}
                onMouseOut={e => { if (!(debugLoading || !debugInput.trim())) e.currentTarget.style.background = 'linear-gradient(90deg, #2563eb 0%, #60a5fa 100%)'; }}
                onMouseDown={e => e.currentTarget.style.transform = 'scale(0.97)'}
                onMouseUp={e => e.currentTarget.style.transform = 'scale(1)'}
              >
                Send
              </button>
            </form>
          </div>
        </div>
      </div>
      {/* 合并弹窗逻辑 */}
      {modalType && (
        <div style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', background: 'rgba(0,0,0,0.25)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'background 0.3s' }}>
          <div style={{ background: '#fff', borderRadius: 20, boxShadow: '0 8px 32px rgba(37,99,235,0.18)', padding: 40, minWidth: 600, maxWidth: '90vw', maxHeight: '90vh', overflowY: 'auto', position: 'relative', transition: 'box-shadow 0.3s' }}>
            <button onClick={() => setModalType(null)} style={{ position: 'absolute', top: 16, right: 16, background: '#f3f4f6', border: 'none', borderRadius: 8, padding: '4px 16px', fontWeight: 700, cursor: 'pointer', fontSize: 20, color: '#2563eb', transition: 'background 0.2s' }}>X</button>
            {modalType === 'code' && <CodeVisualizer />}
            {modalType === 'diagram' && <DiagramGenerator />}
          </div>
        </div>
      )}
      {/* Suggestions 弹窗 */}
      {showSuggestionsModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', background: 'rgba(0,0,0,0.25)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ background: '#fff', borderRadius: 20, boxShadow: '0 8px 32px rgba(37,99,235,0.18)', padding: 40, minWidth: 400, maxWidth: 600, maxHeight: '80vh', overflowY: 'auto', position: 'relative' }}>
            <button onClick={() => setShowSuggestionsModal(false)} style={{ position: 'absolute', top: 16, right: 16, background: '#f3f4f6', border: 'none', borderRadius: 8, padding: '4px 16px', fontWeight: 700, cursor: 'pointer', fontSize: 20, color: '#2563eb', transition: 'background 0.2s' }}>X</button>
            <h2 style={{ color: '#2563eb', fontWeight: 800, fontSize: 24, marginBottom: 24 }}>Suggestions</h2>
            <ul style={{ fontSize: 16 }}>
              {extractKeySuggestions(suggestions).length === 0 && <li style={{ color: '#888' }}>No valid suggestions.</li>}
              {extractKeySuggestions(suggestions).map((s, i) => (
                <li key={i} style={{ marginBottom: 8 }}>
                  {/^[\w]+\s*\(.*\)$/.test(s) || /[=;{}]/.test(s)
                    ? <code style={{ background: '#f3f4f6', borderRadius: 4, padding: '2px 6px' }}>{s}</code>
                    : s}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
      {/* Lint Result 弹窗 */}
      {showLintModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', background: 'rgba(0,0,0,0.25)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ background: '#fff', borderRadius: 20, boxShadow: '0 8px 32px rgba(220,38,38,0.18)', padding: 40, minWidth: 400, maxWidth: 600, maxHeight: '80vh', overflowY: 'auto', position: 'relative' }}>
            <button onClick={() => setShowLintModal(false)} style={{ position: 'absolute', top: 16, right: 16, background: '#f3f4f6', border: 'none', borderRadius: 8, padding: '4px 16px', fontWeight: 700, cursor: 'pointer', fontSize: 20, color: '#dc2626', transition: 'background 0.2s' }}>X</button>
            <h2 style={{ color: '#dc2626', fontWeight: 800, fontSize: 24, marginBottom: 24 }}>AI Lint Result</h2>
            <div style={{ fontSize: 16, whiteSpace: 'pre-wrap' }}>
              {extractKeyLintResult(filterEnglishText(lintResult))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
