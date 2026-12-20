// KFYRA — IA no servidor (estrutura pronta, NÃO implantada nesta etapa).
// verify_jwt ligado no deploy; chave do provedor só em segredo do servidor;
// empresa/papel/departamento resolvidos pelo vínculo, nunca pelo corpo;
// consultas com JWT do usuário (RLS decide), sem service_role.
// Histórico grava só se as tabelas propostas existirem; senão history_saved=false.
// Env: SUPABASE_URL, SUPABASE_ANON_KEY, AI_PROVIDER_API_KEY,
// AI_PROVIDER_BASE_URL (OpenAI-compatível), AI_PROVIDER_MODEL.

import {
  assistantAllowedForProfile,
  buildSystemPrompt,
  containsFinanceRequest,
  containsSensitiveRequest,
  profileFrom,
  scopeForProfile,
  validateAssistantRequest,
  type AuthorizedContext,
} from "../_shared/assistant-core.ts";

const cors = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "authorization, apikey, content-type",
  "access-control-allow-methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "content-type": "application/json" },
  });

async function rest(base: string, anonKey: string, jwt: string, path: string, init: RequestInit = {}) {
  return fetch(`${base}${path}`, {
    ...init,
    headers: {
      apikey: anonKey,
      authorization: `Bearer ${jwt}`,
      "content-type": "application/json",
      ...(init.headers || {}),
    },
  });
}

async function countRows(base: string, anonKey: string, jwt: string, path: string): Promise<number | null> {
  try {
    const res = await rest(base, anonKey, jwt, path, { headers: { prefer: "count=exact", range: "0-0" } });
    if (!res.ok) return null;
    const total = Number((res.headers.get("content-range") || "").split("/")[1]);
    return Number.isFinite(total) ? total : null;
  } catch {
    return null;
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY") || "";
  if (!supabaseUrl || !anonKey) return json({ error: "server_not_configured" }, 501);
  const auth = req.headers.get("authorization") || "";
  if (!auth.startsWith("Bearer ")) return json({ error: "unauthorized" }, 401);
  const jwt = auth.slice(7).trim();
  if (!jwt) return json({ error: "unauthorized" }, 401);

  let parsed: unknown;
  try { parsed = await req.json(); } catch { return json({ error: "invalid_json" }, 400); }
  const validated = validateAssistantRequest(parsed);
  if (!validated.ok) return json({ error: validated.error }, 400);
  const input = validated.value;

  const userRes = await rest(supabaseUrl, anonKey, jwt, "/auth/v1/user");
  if (!userRes.ok) return json({ error: "unauthorized" }, 401);
  const user = await userRes.json().catch(() => null);
  if (!user?.id) return json({ error: "unauthorized" }, 401);

  const membershipRes = await rest(
    supabaseUrl, anonKey, jwt,
    `/rest/v1/company_memberships?select=company_id,role&user_id=eq.${user.id}&company_id=eq.${input.companyId}&limit=1`,
  );
  const memberships = membershipRes.ok ? await membershipRes.json().catch(() => []) : [];
  const membership = Array.isArray(memberships) ? memberships[0] : null;
  if (!membership) return json({ error: "company_access_denied" }, 403);

  let jobTitle = "", departmentId: string | null = null, departmentName = "";
  const employeeRes = await rest(
    supabaseUrl, anonKey, jwt,
    `/rest/v1/employees?select=id,job_title,department_id&company_id=eq.${input.companyId}&user_id=eq.${user.id}&limit=1`,
  );
  const employees = employeeRes.ok ? await employeeRes.json().catch(() => []) : [];
  const employee = Array.isArray(employees) ? employees[0] : null;
  if (employee) { jobTitle = employee.job_title || ""; departmentId = employee.department_id || null; }
  if (departmentId) {
    const deptRes = await rest(
      supabaseUrl, anonKey, jwt,
      `/rest/v1/departamentos?select=id,nome&id=eq.${departmentId}&id_da_empresa=eq.${input.companyId}&limit=1`,
    );
    const depts = deptRes.ok ? await deptRes.json().catch(() => []) : [];
    departmentName = Array.isArray(depts) && depts[0] ? depts[0].nome || "" : "";
  }

  const derivedProfile = profileFrom(membership.role, jobTitle, departmentName);
  // Público de cada assistente é regra do servidor, não só da tela.
  // Camilly atende somente o próprio colaborador no Meu Ponto: exige vínculo
  // de colaborador e força escopo "self" mesmo para quem trabalha no
  // financeiro/RH/gestão — ela nunca vira assistente financeira nem vê
  // terceiros. Conselheira somente administrador; Pedro/Thalita somente
  // perfis do painel da empresa.
  const profile = input.assistant === "camilly" ? "colaborador" : derivedProfile;
  const scope = scopeForProfile(profile);
  const assistantAllowed = input.assistant === "camilly"
    ? Boolean(employee)
    : assistantAllowedForProfile(input.assistant, derivedProfile);
  if (!assistantAllowed) {
    return json({ error: "assistant_profile_denied", profile: derivedProfile }, 403);
  }
  if (containsSensitiveRequest(input.message) ||
      (input.assistant === "camilly" && containsFinanceRequest(input.message))) {
    return json({
      error: "topic_not_allowed",
      message: input.assistant === "camilly"
        ? "A Camilly atende somente o Meu Ponto do colaborador. Para salário ou financeiro, procure RH/financeiro pelos canais oficiais, sem enviar dados sensíveis no chat."
        : "Não trate senha, CPF, salário ou dados bancários neste chat.",
      profile,
    }, 422);
  }
  const deptFilter = scope === "department"
    ? `&department_id=eq.${departmentId || "00000000-0000-4000-8000-000000000000"}`
    : "";
  // Contagens já nascem no escopo autorizado (defesa em profundidade além
  // da RLS): colaborador só as próprias solicitações/chamados; setor só os
  // colaboradores do departamento; financeiro/contabilidade sem atestado
  // nem correção de ponto; empresa toda só administrador/RH.
  let pendingPath =
    `/rest/v1/employee_requests?select=id&company_id=eq.${input.companyId}&status=eq.pending`;
  if (scope === "self") {
    pendingPath += `&employee_id=eq.${employee?.id || "00000000-0000-4000-8000-000000000000"}`;
  } else if (scope === "department") {
    const idsRes = departmentId
      ? await rest(supabaseUrl, anonKey, jwt,
          `/rest/v1/employees?select=id&company_id=eq.${input.companyId}&department_id=eq.${departmentId}&limit=1000`)
      : null;
    const idsRows = idsRes?.ok ? await idsRes.json().catch(() => []) : [];
    const ids = Array.isArray(idsRows)
      ? idsRows.map((row: { id?: string }) => row.id).filter(Boolean)
      : [];
    pendingPath = ids.length
      ? `${pendingPath}&employee_id=in.(${ids.join(",")})`
      : "";
    if ((profile === "financeiro" || profile === "contabilidade") && pendingPath) {
      pendingPath += "&request_type=not.in.(medical_certificate,time_correction)";
    }
  }
  const supportPath =
    `/rest/v1/platform_incidents?select=id&company_id=eq.${input.companyId}` +
    "&status=in.(open,investigating,waiting_customer)" +
    (profile === "admin" || profile === "rh" ? "" : `&reported_by=eq.${user.id}`);
  const [employeesInScope, pendingRequestsInScope, openSupportTickets] = await Promise.all([
    scope === "self"
      ? Promise.resolve(employee ? 1 : 0)
      : countRows(supabaseUrl, anonKey, jwt,
          `/rest/v1/employees?select=id&company_id=eq.${input.companyId}${deptFilter}`),
    pendingPath ? countRows(supabaseUrl, anonKey, jwt, pendingPath) : Promise.resolve(0),
    countRows(supabaseUrl, anonKey, jwt, supportPath),
  ]);
  const context: AuthorizedContext = {
    profile, departmentId, employeesInScope, pendingRequestsInScope, openSupportTickets,
  };

  let conversationId = input.conversationId;
  let historySaved = false;
  try {
    if (!conversationId) {
      const created = await rest(supabaseUrl, anonKey, jwt, "/rest/v1/assistant_conversations", {
        method: "POST",
        headers: { prefer: "return=representation" },
        body: JSON.stringify({
          company_id: input.companyId, user_id: user.id, department_id: departmentId,
          assistant_key: input.assistant, title: input.message.slice(0, 80),
        }),
      });
      const rows = created.ok ? await created.json().catch(() => []) : [];
      conversationId = Array.isArray(rows) && rows[0] ? rows[0].id : null;
    }
    if (conversationId) {
      const saved = await rest(supabaseUrl, anonKey, jwt, "/rest/v1/assistant_messages", {
        method: "POST",
        body: JSON.stringify({
          conversation_id: conversationId, sender_type: "user",
          content: input.message, status: "sent",
        }),
      });
      historySaved = saved.ok;
    }
  } catch { historySaved = false; }

  const providerKey = Deno.env.get("AI_PROVIDER_API_KEY") || Deno.env.get("GROQ_API_KEY");
  const providerBase = (Deno.env.get("AI_PROVIDER_BASE_URL") || "https://api.groq.com/openai/v1").replace(/\/$/, "");
  const providerModel = Deno.env.get("AI_PROVIDER_MODEL") || "llama-3.3-70b-versatile";
  if (!providerKey || !providerBase || !providerModel) {
    return json({
      error: "assistant_not_configured",
      message: "IA do servidor ainda não configurada. Use as respostas locais do painel.",
      profile, scope, conversation_id: conversationId, history_saved: historySaved,
    }, 501);
  }

  const providerRes = await fetch(`${providerBase}/chat/completions`, {
    method: "POST",
    headers: { authorization: `Bearer ${providerKey}`, "content-type": "application/json" },
    body: JSON.stringify({
      model: providerModel, temperature: 0.3, max_tokens: 700,
      messages: [
        { role: "system", content: buildSystemPrompt(input.assistant, context) },
        { role: "user", content: input.message },
      ],
    }),
  }).catch(() => null);
  if (!providerRes || !providerRes.ok) {
    return json({ error: "provider_unavailable", conversation_id: conversationId }, 502);
  }
  const payload = await providerRes.json().catch(() => null);
  const answer = payload?.choices?.[0]?.message?.content;
  if (typeof answer !== "string" || !answer.trim()) {
    return json({ error: "provider_empty_response", conversation_id: conversationId }, 502);
  }
  if (conversationId) {
    try {
      const saved = await rest(supabaseUrl, anonKey, jwt, "/rest/v1/assistant_messages", {
        method: "POST",
        body: JSON.stringify({
          conversation_id: conversationId, sender_type: "assistant",
          content: answer.slice(0, 8000), status: "sent",
          model_metadata: { model: providerModel },
        }),
      });
      historySaved = historySaved && saved.ok;
    } catch { historySaved = false; }
  }
  return json({
    answer, assistant: input.assistant, profile, scope,
    conversation_id: conversationId, history_saved: historySaved,
  });
});
