const express = require('express');
const cors = require('cors');
const app = express();
const PORT = 3001;
const axios = require('axios');
const bodyParser = require('body-parser');
const ollamaModule = require('./ollama');
console.log('ollamaModule:', ollamaModule);
const { callOllama } = ollamaModule;
const db = require('./db');

app.use(cors());
app.use(express.json());
app.use(bodyParser.json());

// Autocomplete API
app.post('/autocomplete', async (req, res) => {
  const { code } = req.body;
  try {
    // Use English prompt for better model compatibility
    const prompt = `Based on the following code, intelligently complete the next line or step. Only return completion suggestions, one per line, no explanation, no extra text:\n${code}`;
    const response = await axios.post(
      'http://localhost:11434/api/generate',
      {
        model: 'deepseek-r1:8b',
        prompt: prompt,
        stream: false
      }
    );
    // Print raw model output for debugging
    console.log('Ollama Autocomplete Raw Response:', response.data.response);
    // Simple split and trim
    const suggestions = response.data.response
      .split('\n')
      .map(s => s.trim())
      .filter(Boolean)
      .slice(0, 3);
    res.json({ suggestions });
  } catch (err) {
    res.status(500).json({ error: 'Ollama request failed', detail: err.message });
  }
});

// Lint API
app.post('/lint', async (req, res) => {
  const { code } = req.body;
  try {
    const prompt = `请帮我分析以下代码的所有潜在错误（包括语法、逻辑、边界条件、潜在死循环等），并用中文详细解释每个错误的原因，给出修改建议和示例代码，并为这段代码自动生成常见算法题目的边界条件测试用例及说明。代码如下：\n${code}`;
    const response = await axios.post(
      'http://localhost:11434/api/generate',
      {
        model: 'deepseek-r1:8b',
        prompt: prompt,
        stream: false
      }
    );
    console.log('Ollama Lint Response:', response.data);
    let aiResult = response.data.response || '';
    // 去除<think>标签和前后空行
    aiResult = aiResult.replace(/^<think>\s*/i, '').trim();
    res.json({ result: aiResult });
  } catch (err) {
    res.status(500).json({ error: 'Ollama request failed', detail: err.message });
  }
});

app.post('/ask', async (req, res) => {
  const { question } = req.body;
  try {
    const response = await axios.post(
      'http://localhost:11434/api/generate',
      {
        model: 'deepseek-r1:8b', // 必须和你实际运行的模型名一致
        prompt: question,
        stream: false
      }
    );
    res.json({ answer: response.data.response });
  } catch (err) {
    res.status(500).json({ error: 'Ollama request failed', detail: err.message });
  }
});

// 个性化推荐 API
app.get('/recommend', (req, res) => {
  const { userId } = req.query;
  // 这里可以根据 userId 查询数据库或分析历史，先返回 mock 数据
  res.json({
    recommendation: `Hi${userId ? ' User ' + userId : ''}! Here are your personalized practice problems:\n1. Array manipulation\n2. String algorithms\n3. Dynamic programming basics\n4. Debugging challenge\n5. Edge case test writing`
  });
});

app.post('/submit-code', (req, res) => {
  const { code, language, userId } = req.body;
  // 这里可以保存代码、分析、打分等，先返回 mock
  res.json({
    success: true,
    message: 'Code submitted successfully!',
    nextStep: 'You can now get personalized practice.'
  });
});

app.post('/generate-diagram', async (req, res) => {
  const { description } = req.body;
  if (!description) {
    return res.status(400).json({ error: 'Description is required' });
  }
  try {
    const prompt = `Convert the following description into a Mermaid flowchart. Only output the Mermaid code, do not add any explanation or extra text:\n${description}`;
    const mermaid = await callOllama(prompt); // 返回纯 Mermaid 代码
    res.json({ mermaid });
  } catch (err) {
    console.error('generate-diagram error:', err); // 新增详细错误日志
    res.status(500).json({ error: 'Failed to generate diagram', detail: err.message });
  }
});

// 提交一次练习
app.post('/practice-record', (req, res) => {
  const { userId, questionId, correct, timeSpent, usedSyntax } = req.body;
  const timestamp = Date.now();
  db.run(
    `INSERT INTO practice_records (userId, questionId, correct, timeSpent, usedSyntax, timestamp)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [userId, questionId, correct ? 1 : 0, timeSpent, JSON.stringify(usedSyntax), timestamp],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ success: true, id: this.lastID });
    }
  );
});

// 查询进度报告
app.get('/progress-report', (req, res) => {
  const { userId } = req.query;
  db.all(
    `SELECT * FROM practice_records WHERE userId = ? ORDER BY timestamp ASC`,
    [userId],
    (err, rows) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ records: rows });
    }
  );
});

// 查询成就
app.get('/achievements', (req, res) => {
  const { userId } = req.query;
  db.all(
    `SELECT * FROM achievements WHERE userId = ?`,
    [userId],
    (err, rows) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ achievements: rows });
    }
  );
});

// 检查并添加“连续5天完成练习”成就
function checkAndAddStreakAchievement(userId) {
  db.all(
    `SELECT DISTINCT date(timestamp/1000, 'unixepoch') as day FROM practice_records WHERE userId = ? ORDER BY day DESC LIMIT 5`,
    [userId],
    (err, rows) => {
      if (rows && rows.length === 5) {
        // 检查是否连续
        let isStreak = true;
        for (let i = 0; i < 4; i++) {
          const d1 = new Date(rows[i].day);
          const d2 = new Date(rows[i + 1].day);
          if ((d1 - d2) / (1000 * 60 * 60 * 24) !== 1) {
            isStreak = false;
            break;
          }
        }
        if (isStreak) {
          db.get(
            `SELECT * FROM achievements WHERE userId = ? AND achievement = ?`,
            [userId, '连续5天完成练习'],
            (err, row) => {
              if (!row) {
                db.run(
                  `INSERT INTO achievements (userId, achievement, achievedAt) VALUES (?, ?, ?)`,
                  [userId, '连续5天完成练习', Date.now()]
                );
              }
            }
          );
        }
      }
    }
  );
}

// 在 /practice-record 接口插入后调用
// checkAndAddStreakAchievement(userId);

app.use((err, req, res, next) => {
  console.error('Global error:', err);
  res.status(500).json({ error: err.message || 'Internal Server Error' });
});

app.listen(PORT, () => {                                  
  console.log(`Server running on http://localhost:${PORT}`);
}); 