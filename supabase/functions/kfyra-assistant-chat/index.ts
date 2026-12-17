// KFYRA — IA no servidor (estrutura, NÃO implantada nesta etapa).
// Regras: chave do provedor só em segredo do servidor; nunca no navegador.
// verify_jwt deve ficar ligado; validar sessão, empresa, papel e
// departamento no servidor e consultar somente dados autorizados (RLS).
// Sem segredo configurado, responder 501 sem inventar resposta.

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  const auth = req.headers.get("authorization") || "";
  if (!auth.startsWith("Bearer ")) return json({ error: "unauthorized" }, 401);

  const providerKey = Deno.env.get("AI_PROVIDER_API_KEY");
  if (!providerKey) {
    return json({
      error: "assistant_not_configured",
      message: "IA do servidor ainda não configurada. Use as respostas locais do painel.",
    }, 501);
  }

  // TODO antes de implantar:
  // 1) criar cliente Supabase com o JWT do usuário (respeita RLS);
  // 2) resolver company_id/papel/departamento pelo vínculo, nunca pelo corpo;
  // 3) ferramentas de consulta autorizadas (pendências, ponto, relatórios);
  // 4) histórico em tabelas com RLS por usuário/empresa/assistente;
  // 5) limites de tamanho/uso e auditoria de ações.
  return json({ error: "not_implemented" }, 501);
});
