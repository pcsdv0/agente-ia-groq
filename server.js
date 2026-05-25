require("dotenv").config();
const express = require("express");
const cors = require("cors");
const axios = require("axios");
const { v4: uuidv4 } = require("uuid");

const app = express();
app.use(cors());
app.use(express.json());

// 🧠 Memória em memória
const sessions = {};

// 🛠️ Tools do agente
const tools = {
  getTime: () => new Date().toLocaleString(),
  calculate: (expression) => {
    try {
      return eval(expression).toString();
    } catch {
      return "Erro ao calcular";
    }
  }
};

const SYSTEM_PROMPT = `Você é um Agente de IA inteligente. Responda normalmente ou use TOOLS: getTime | calculate(expression).`;

app.post("/chat", async (req, res) => {
  // 🛑 VALIDAÇÃO DE SEGURANÇA (Fix para os testes TF-003 e TF-004)
  const { message, sessionId } = req.body;
  if (!message || typeof message !== 'string' || message.trim() === "") {
    return res.status(400).json({ error: "Mensagem inválida ou vazia" });
  }

  const id = sessionId || uuidv4();

  if (!sessions[id]) {
    sessions[id] = [{ role: "system", content: SYSTEM_PROMPT }];
  }

  sessions[id].push({ role: "user", content: message });

  try {
    const response = await axios.post(
      "https://api.groq.com/openai/v1/chat/completions",
      {
        model: "llama-3.1-8b-instant",
        messages: sessions[id]
      },
      {
        headers: {
          Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
          "Content-Type": "application/json"
        }
      }
    );

    let reply = response.data.choices[0].message.content;

    if (reply.startsWith("TOOL:")) {
      const [, rest] = reply.split("TOOL:");
      const [toolName, arg] = rest.split("|").map(s => s.trim());
      if (tools[toolName]) {
        const result = tools[toolName](arg);
        sessions[id].push({ role: "assistant", content: `Resultado da tool ${toolName}: ${result}` });
        reply = `🛠️ Resultado: ${result}`;
      } else {
        reply = "Tool não encontrada";
      }
    } else {
      sessions[id].push({ role: "assistant", content: reply });
    }

    res.json({ reply, sessionId: id });

  } catch (err) {
    // Log detalhado para o seu relatório de Debugging
    res.status(500).json({ error: "Erro no agente" });
  }
});

// Controle de ambiente para testes
if (process.env.NODE_ENV !== 'test') {
  const porta = process.env.PORT || 3000;
  app.listen(porta, () => {
    console.log(`🤖 Agente rodando em http://localhost:${porta}`);
  });
}

module.exports = { app, tools };