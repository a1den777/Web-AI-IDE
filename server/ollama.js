const axios = require('axios');

async function callOllama(prompt, model = 'deepseek-r1:8b') {
  try {
    const response = await axios.post('http://localhost:11434/api/generate', {
      model: model,
      prompt: prompt,
      stream: false
    });
    return response.data.response;
  } catch (error) {
    console.error('Ollama API error:', error.message);
    throw new Error(`Ollama request failed: ${error.message}`);
  }
}

module.exports = { callOllama };