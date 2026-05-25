const request = require("supertest");
const { app, tools } = require("../server");

describe("Testes Unitários (Seção 8)", () => {
  test("TU-001: calculate deve somar 2 + 2 e retornar 4", () => {
    const resultado = tools.calculate("2+2");
    expect(resultado).toBe("4");
  });

  test("TU-002: calculate deve multiplicar 5 * 3 e retornar 15", () => {
    const resultado = tools.calculate("5*3");
    expect(resultado).toBe("15");
  });

  test("TU-003: calculate deve retornar erro para expressão inválida", () => {
    const resultado = tools.calculate("10+");
    expect(resultado).toBe("Erro ao calcular");
  });

  test("TU-004: getTime deve retornar uma string com data e hora", () => {
    const resultado = tools.getTime();
    expect(typeof resultado).toBe("string");
    expect(resultado.length).toBeGreaterThan(0);
  });
});

describe("Testes Funcionais (Seção 11)", () => {
  test("TF-001: POST /chat deve responder com JSON contendo reply e sessionId", async () => {
    const resposta = await request(app)
      .post("/chat")
      .send({
        message: "Olá, quem é você?"
      });

    expect(resposta.statusCode).toBe(200);
    expect(resposta.body).toHaveProperty("reply");
    expect(resposta.body).toHaveProperty("sessionId");
  });

  test("TF-002: POST /chat deve manter a mesma sessão quando sessionId é enviado", async () => {
    const primeiraResposta = await request(app)
      .post("/chat")
      .send({
        message: "Olá"
      });

    const sessionId = primeiraResposta.body.sessionId;

    const segundaResposta = await request(app)
      .post("/chat")
      .send({
        message: "Você lembra da conversa anterior?",
        sessionId
      });

    expect(segundaResposta.statusCode).toBe(200);
    expect(segundaResposta.body).toHaveProperty("reply");
    expect(segundaResposta.body.sessionId).toBe(sessionId);
  });
});

describe("Testes Funcionais - Cenários Negativos (Seção 11)", () => {
  test("TF-003: POST /chat deve retornar status 400 se a mensagem estiver vazia", async () => {
    const resposta = await request(app)
      .post("/chat")
      .send({ message: "" });

    // Esperamos que a API valide dados vazios e não deixe passar para a IA
    expect(resposta.statusCode).toBe(400);
  });

  test("TF-004: POST /chat deve retornar status 400 se não enviar o campo message", async () => {
    const resposta = await request(app)
      .post("/chat")
      .send({}); // Payload vazio sem a chave message

    // Esperamos que a API rejeite a requisição mal formatada
    expect(resposta.statusCode).toBe(400);
  });

  test("TF-005: Rota inexistente deve retornar erro 404 (Not Found)", async () => {
    const resposta = await request(app).get("/rota-que-nao-existe");

    expect(resposta.statusCode).toBe(404);
  });
});

describe("Testes Não Funcionais (Seção 12)", () => {
  test("TNF-001: [Desempenho] A rota /chat deve responder em tempo aceitável", async () => {
    const inicio = Date.now();
    
    await request(app)
      .post("/chat")
      .send({ message: "Teste de velocidade" });
      
    const tempoDeResposta = Date.now() - inicio;

    // A chamada vai até a Groq e volta. Vamos garantir que demore menos de 3000ms (3 segundos)
    expect(tempoDeResposta).toBeLessThan(3000); 
  });

  test("TNF-002: [Confiabilidade] A API deve retornar headers no formato JSON", async () => {
    const resposta = await request(app)
      .post("/chat")
      .send({ message: "Oi" });

    expect(resposta.headers["content-type"]).toMatch(/application\/json/);
  });
});