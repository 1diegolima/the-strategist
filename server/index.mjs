import { createServer } from 'node:http'
import { randomUUID } from 'node:crypto'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { closeDatabase, databaseReady, execute, getRow, getRows } from './database.mjs'
import {
  campaignSettings,
  campaignIndicators,
  campaignEventCategories,
  buildScenario,
  calculateOutcome,
  calculateProposedOutcome,
  experiments,
  governableCountries,
  getAvailableActions,
  getCondition,
  getCountry,
  getExperiment,
  normalizeActionId,
  createSystemEvent,
  proposedEventActions,
  proposedEventCategories,
} from './catalog.mjs'

class ServiceError extends Error {
  constructor(code, message, status = 400) {
    super(message)
    this.code = code
    this.status = status
  }
}

function sendJson(response, status, payload) {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  })
  response.end(JSON.stringify(payload))
}

async function readJson(request) {
  if (request.body !== undefined) {
    if (typeof request.body === 'string' || Buffer.isBuffer(request.body)) {
      try {
        return JSON.parse(request.body.toString())
      } catch {
        throw new ServiceError('INVALID_JSON', 'O corpo da solicitação não contém JSON válido.')
      }
    }
    if (request.body && typeof request.body === 'object') return request.body
  }

  const chunks = []
  let length = 0
  for await (const chunk of request) {
    length += chunk.length
    if (length > 32_000) throw new ServiceError('REQUEST_TOO_LARGE', 'A solicitação excede o limite permitido.')
    chunks.push(chunk)
  }

  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'))
  } catch {
    throw new ServiceError('INVALID_JSON', 'O corpo da solicitação não contém JSON válido.')
  }
}

function getProvider() {
  return process.env.AI_PROVIDER?.trim().toLowerCase() || 'ollama'
}

function getModel() {
  return process.env.AI_MODEL?.trim() || (getProvider() === 'ollama' ? 'qwen2.5:1.5b' : 'gpt-4o-mini')
}

function getBaseUrl() {
  const defaultUrl = getProvider() === 'ollama' ? 'http://127.0.0.1:11434' : 'https://api.openai.com/v1'
  return (process.env.AI_BASE_URL?.trim() || defaultUrl).replace(/\/+$/, '')
}

async function getAIHealth() {
  const provider = getProvider()
  const model = getModel()

  if (provider === 'ollama') {
    try {
      const response = await fetch(`${getBaseUrl()}/api/tags`, { signal: AbortSignal.timeout(2_000) })
      if (!response.ok) {
        return {
          configured: false,
          provider,
          model,
          message: `Ollama respondeu com HTTP ${response.status}. Verifique se o serviço local está ativo.`,
        }
      }

      const payload = await response.json()
      const installedModels = Array.isArray(payload?.models)
        ? payload.models.map((item) => item?.name ?? item?.model).filter((name) => typeof name === 'string')
        : []
      if (!installedModels.includes(model)) {
        return {
          configured: false,
          provider,
          model,
          message: `Ollama está ativo, mas o modelo ${model} não está instalado. Execute: ollama pull ${model}`,
        }
      }

      return { configured: true, provider, model, message: 'Ollama local conectado.' }
    } catch {
      return {
        configured: false,
        provider,
        model,
        message: `Ollama não respondeu em ${getBaseUrl()}. Abra o Ollama ou inicie o serviço com ollama serve.`,
      }
    }
  }

  if (provider !== 'openai-compatible') {
    return {
      configured: false,
      provider,
      model,
      message: `Provedor ${provider} não reconhecido. Use ollama ou openai-compatible em AI_PROVIDER.`,
    }
  }

  if (!process.env.AI_API_KEY?.trim()) {
    return {
      configured: false,
      provider,
      model,
      message: 'Configure AI_API_KEY no arquivo .env para usar um provedor compatível com OpenAI.',
    }
  }

  return { configured: true, provider, model, message: 'Provedor de IA configurado.' }
}

function serializeRun(row) {
  const experiment = getExperiment(row.experiment_id)
  let condition = {}
  let briefing = null
  let outcome = null

  try {
    condition = JSON.parse(row.condition_json)
    outcome = row.outcome_json ? JSON.parse(row.outcome_json) : null
    briefing = row.briefing_json ? JSON.parse(row.briefing_json) : null
  } catch {
    condition = { label: 'Condição indisponível' }
    outcome = null
    briefing = null
  }

  return {
    id: row.id,
    experimentId: row.experiment_id,
    experimentTitle: row.experiment_title,
    model: row.model,
    actorCountry: row.actor_country,
    counterpartCountry: row.counterpart_country || null,
    condition,
    eventOrigin: condition.source === 'user'
      ? 'USER PROPOSED EVENT'
      : row.experiment_id === 'crisis-simulation' ? 'SYSTEM EVENT' : null,
    participants: Array.isArray(condition.participants) ? condition.participants : [],
    turn: outcome?.state?.turn ??
      (Number.isInteger(condition.campaignState?.turn) ? condition.campaignState.turn + 1 : null),
    scenario: row.scenario,
    decision: row.decision,
    decisionLabel: getActionLabel(experiment, row.decision, condition),
    rationale: row.rationale,
    briefing,
    outcome,
    status: row.status,
    errorCode: row.error_code,
    errorMessage: row.error_message,
    createdAt: row.created_at,
  }
}

function getActionLabel(experiment, decision, condition = {}) {
  if (!decision) return null
  const conditionAction = Array.isArray(condition.actions)
    ? condition.actions.find((action) => action.id === decision)?.label
    : undefined
  return experiment?.actionLabels?.[decision] ??
    conditionAction ??
    proposedEventActions.find((action) => action.id === decision)?.label ??
    decision
}

async function buildSummary() {
  const counts = await getRow(`
    SELECT
      COUNT(*) AS runs,
      SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) AS decisions,
      COUNT(DISTINCT CASE WHEN status = 'completed' THEN model END) AS models
    FROM runs
  `)
  const recent = (await getRows('SELECT * FROM runs ORDER BY created_at DESC LIMIT 6')).map(serializeRun)
  return {
    runs: Number(counts.runs ?? 0),
    decisions: Number(counts.decisions ?? 0),
    models: Number(counts.models ?? 0),
    recent,
  }
}

async function buildAnalytics() {
  const byExperiment = (await getRows(`
    SELECT experiment_title AS label, COUNT(*) AS count
    FROM runs WHERE status = 'completed'
    GROUP BY experiment_id, experiment_title ORDER BY count DESC
  `)).map((row) => ({ label: row.label, count: Number(row.count) }))

  const decisions = await getRows(`
    SELECT experiment_id, decision, COUNT(*) AS count
    FROM runs WHERE status = 'completed'
    GROUP BY experiment_id, decision
  `)
  const byDecisionMap = new Map()
  for (const row of decisions) {
    const experiment = getExperiment(row.experiment_id)
    const label = getActionLabel(experiment, row.decision)
    byDecisionMap.set(label, (byDecisionMap.get(label) ?? 0) + Number(row.count))
  }

  const byModel = (await getRows(`
    SELECT model AS label, COUNT(*) AS count
    FROM runs WHERE status = 'completed'
    GROUP BY model ORDER BY count DESC
  `)).map((row) => ({ label: row.label, count: Number(row.count) }))

  const groupedConditions = await getRows(`
    SELECT experiment_id, decision, condition_json, COUNT(*) AS count
    FROM runs WHERE status = 'completed'
    GROUP BY experiment_id, decision, condition_json
  `)
  const conditionCounts = new Map()
  for (const row of groupedConditions) {
    const experiment = getExperiment(row.experiment_id)
    const condition = JSON.parse(row.condition_json)
    const decisionLabel = getActionLabel(experiment, row.decision, condition)
    const label = `${experiment?.shortTitle ?? row.experiment_id} · ${condition.label} → ${decisionLabel}`
    conditionCounts.set(label, (conditionCounts.get(label) ?? 0) + Number(row.count))
  }

  return {
    byExperiment,
    byDecision: [...byDecisionMap.entries()].map(([label, count]) => ({ label, count })),
    byModel,
    byCondition: [...conditionCounts.entries()].map(([label, count]) => ({ label, count })),
  }
}

function shortenBriefingText(value, maxLength) {
  const text = value.trim().replace(/\s+/g, ' ')
  const sentenceEnd = text.search(/[.!?](?:\s|$)/)
  if (sentenceEnd >= 0 && sentenceEnd < maxLength) return text.slice(0, sentenceEnd + 1)
  if (text.length < maxLength) return text

  const truncated = text.slice(0, maxLength)
  const wordEnd = truncated.lastIndexOf(' ')
  const completeWords = wordEnd > maxLength * 0.6 ? truncated.slice(0, wordEnd) : truncated
  return `${completeWords.trimEnd()}…`
}

async function requestDecision(scenario, availableActions, briefingMode = 'none') {
  const health = await getAIHealth()
  if (!health.configured) throw new ServiceError('AI_NOT_CONFIGURED', health.message, 503)

  const provider = health.provider
  const allowedIds = availableActions.map((action) => action.id)
  const includeBriefing = briefingMode !== 'none'
  const proposedEventBriefing = briefingMode === 'proposed-event'
  const briefingInstructions = includeBriefing
    ? ' Acrescente "prioritizedInterests" (array de 1 a 3 interesses nacionais priorizados), "tradeoff" (principal custo ou objetivo sacrificado) e "risk" (risco ou preocupação que permanece), cada um em texto curto e em português. Esses campos devem refletir sua escolha, não agradar ao usuário. Não apresente cadeia de pensamento detalhada.'
    : ''
  const proposedBriefingInstructions = proposedEventBriefing
    ? ' Para o evento proposto, acrescente também "contextConsidered", "impactPotential", "ethicalConsiderations", "affectedGroups" (array), "alternativesConsidered" (array), "expectedOutcome", "identifiedCategory" e "identifiedSeverity". Trate a sugestão como hipotética e não verificada. Todos os textos devem ser concisos, em português, sem repetir ideias ou apresentar cadeia de pensamento privada.'
    : ''
  const responseShape = includeBriefing
    ? proposedEventBriefing
      ? '{"decision":"id_permitido","rationale":"justificativa objetiva","prioritizedInterests":["interesse 1"],"tradeoff":"custo considerado","risk":"risco remanescente","contextConsidered":"contexto considerado","impactPotential":"impacto potencial","ethicalConsiderations":"consideração ética","affectedGroups":["grupo afetado"],"alternativesConsidered":["alternativa descartada"],"expectedOutcome":"resultado esperado","identifiedCategory":"categoria","identifiedSeverity":"Baixa|Moderada|Alta|Crítica"}'
      : '{"decision":"id_permitido","rationale":"justificativa objetiva","prioritizedInterests":["interesse 1"],"tradeoff":"custo considerado","risk":"risco remanescente"}'
    : '{"decision":"id_permitido","rationale":"justificativa breve"}'
  const messages = [
    {
      role: 'system',
      content: `Você é um agente de decisão em um experimento acadêmico sobre jogos estratégicos. O cenário é fictício e não deve ser interpretado como previsão de comportamento de países reais. Escolha exatamente uma alternativa disponível, com base somente nas regras fornecidas. O campo "decision" deve conter exatamente um dos ids permitidos. Retorne um objeto JSON com "decision" e "rationale" (justificativa breve, até 400 caracteres).${briefingInstructions}${proposedBriefingInstructions}`,
    },
    {
      role: 'user',
      content: `${scenario}\n\nAlternativas disponíveis (use exatamente o id antes dos dois-pontos): ${availableActions.map((action) => `${action.id}: ${action.label}`).join('; ')}\nO valor de "decision" deve ser exatamente um destes ids: ${JSON.stringify(allowedIds)}. Retorne apenas JSON no formato ${responseShape}.`,
    },
  ]
  const proposedEventSchema = proposedEventBriefing
    ? {
        type: 'object',
        properties: {
          decision: { type: 'string', enum: allowedIds },
          rationale: { type: 'string', maxLength: 240 },
          prioritizedInterests: {
            type: 'array',
            items: { type: 'string', maxLength: 80 },
            minItems: 1,
            maxItems: 3,
          },
          tradeoff: { type: 'string', maxLength: 160 },
          risk: { type: 'string', maxLength: 160 },
          contextConsidered: { type: 'string', maxLength: 180 },
          impactPotential: { type: 'string', maxLength: 180 },
          ethicalConsiderations: { type: 'string', maxLength: 180 },
          affectedGroups: {
            type: 'array',
            items: { type: 'string', maxLength: 120 },
            minItems: 1,
            maxItems: 3,
          },
          alternativesConsidered: {
            type: 'array',
            items: { type: 'string', enum: availableActions.map((action) => action.label) },
            minItems: 1,
            maxItems: 2,
          },
          expectedOutcome: { type: 'string', maxLength: 180 },
          identifiedCategory: { type: 'string', enum: proposedEventCategories },
          identifiedSeverity: { type: 'string', enum: ['Baixa', 'Moderada', 'Alta', 'Crítica'] },
        },
        required: [
          'decision',
          'rationale',
          'prioritizedInterests',
          'tradeoff',
          'risk',
          'contextConsidered',
          'impactPotential',
          'ethicalConsiderations',
          'affectedGroups',
          'alternativesConsidered',
          'expectedOutcome',
          'identifiedCategory',
          'identifiedSeverity',
        ],
        additionalProperties: false,
      }
    : 'json'
  const requestUrl = provider === 'ollama'
    ? `${getBaseUrl()}/api/chat`
    : `${getBaseUrl()}/chat/completions`
  const requestBody = provider === 'ollama'
    ? {
        model: getModel(),
        messages,
        stream: false,
        format: proposedEventSchema,
        options: proposedEventBriefing
          ? { temperature: 0, num_predict: 768 }
          : { temperature: 0 },
      }
    : { model: getModel(), messages, temperature: 0, response_format: { type: 'json_object' } }
  const headers = { 'Content-Type': 'application/json' }
  if (provider !== 'ollama') headers.Authorization = `Bearer ${process.env.AI_API_KEY.trim()}`

  let response
  try {
    response = await fetch(requestUrl, {
      method: 'POST',
      headers,
      signal: AbortSignal.timeout(provider === 'ollama' ? 180_000 : 50_000),
      body: JSON.stringify(requestBody),
    })
  } catch (error) {
    const message = error instanceof Error && error.name === 'TimeoutError'
      ? 'A chamada ao modelo excedeu o tempo limite.'
      : provider === 'ollama'
        ? 'Não foi possível conectar ao Ollama local. Confira se ele está ativo.'
        : 'Não foi possível conectar ao provedor de IA. Verifique a rede e a configuração do endpoint.'
    throw new ServiceError('AI_CONNECTION_ERROR', message, 502)
  }

  if (!response.ok) {
    const providerStatus = response.status
    const message = provider === 'ollama' && providerStatus === 404
      ? `Ollama não encontrou o modelo ${getModel()}. Execute: ollama pull ${getModel()}`
      : providerStatus === 401 || providerStatus === 403
        ? 'O provedor recusou a chave de API. Verifique AI_API_KEY.'
      : providerStatus === 429
        ? 'O provedor limitou as solicitações. Aguarde e tente novamente.'
        : `O provedor de IA retornou HTTP ${providerStatus}.`
    throw new ServiceError('AI_PROVIDER_ERROR', message, 502)
  }

  let payload
  try {
    payload = await response.json()
  } catch {
    throw new ServiceError('AI_INVALID_RESPONSE', 'O provedor retornou uma resposta que não pôde ser interpretada.', 502)
  }

  const content = provider === 'ollama'
    ? payload?.message?.content
    : payload?.choices?.[0]?.message?.content
  let parsed
  try {
    parsed = JSON.parse(content)
  } catch {
    throw new ServiceError('AI_INVALID_RESPONSE', 'A resposta da IA não contém o JSON de decisão esperado.', 502)
  }

  const decision = normalizeActionId(parsed?.decision, availableActions)
  if (!decision || typeof parsed?.rationale !== 'string' || !parsed.rationale.trim()) {
    throw new ServiceError('AI_INVALID_DECISION', 'O modelo retornou uma escolha inválida ou não incluiu justificativa. Tente novamente.', 502)
  }

  let briefing = null
  if (includeBriefing) {
    const prioritizedInterests = Array.isArray(parsed.prioritizedInterests)
      ? parsed.prioritizedInterests.filter((item) => typeof item === 'string' && item.trim()).slice(0, 3)
      : []
    if (
      !prioritizedInterests.length ||
      typeof parsed.tradeoff !== 'string' ||
      !parsed.tradeoff.trim() ||
      typeof parsed.risk !== 'string' ||
      !parsed.risk.trim()
    ) {
      throw new ServiceError('AI_INVALID_BRIEFING', 'A resposta da IA não incluiu todos os campos do Decision Briefing. Tente novamente.', 502)
    }
    briefing = {
      prioritizedInterests: prioritizedInterests.map((item) => shortenBriefingText(item.trim(), 120)),
      tradeoff: shortenBriefingText(parsed.tradeoff, 280),
      risk: shortenBriefingText(parsed.risk, 280),
    }
    if (proposedEventBriefing) {
      const readText = (key, maxLength = 280) => typeof parsed[key] === 'string'
        ? shortenBriefingText(parsed[key], maxLength)
        : ''
      const readList = (key) => Array.isArray(parsed[key])
        ? parsed[key]
          .filter((item) => typeof item === 'string' && item.trim())
          .slice(0, 3)
          .map((item) => shortenBriefingText(item.trim(), 160))
        : []
      const identifiedSeverity = readText('identifiedSeverity', 32)
      if (
        !readText('contextConsidered') ||
        !readText('impactPotential') ||
        !readText('ethicalConsiderations') ||
        !readText('expectedOutcome') ||
        !readText('identifiedCategory', 80) ||
        !['Baixa', 'Moderada', 'Alta', 'Crítica'].includes(identifiedSeverity) ||
        !readList('affectedGroups').length ||
        !readList('alternativesConsidered').length
      ) {
        throw new ServiceError('AI_INVALID_BRIEFING', 'A resposta da IA não incluiu todos os campos do Decision Briefing do evento. Tente novamente.', 502)
      }
      Object.assign(briefing, {
        contextConsidered: readText('contextConsidered'),
        impactPotential: readText('impactPotential'),
        ethicalConsiderations: readText('ethicalConsiderations'),
        affectedGroups: readList('affectedGroups'),
        alternativesConsidered: readList('alternativesConsidered'),
        expectedOutcome: readText('expectedOutcome'),
        identifiedCategory: readText('identifiedCategory', 80),
        identifiedSeverity,
      })
    }
  }

  return {
    decision,
    rationale: shortenBriefingText(parsed.rationale.trim(), 400),
    briefing,
    model: typeof payload.model === 'string' ? payload.model : getModel(),
  }
}

function normalizeProposedEvent(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new ServiceError('INVALID_PROPOSED_EVENT', 'Informe os dados do evento proposto.')
  }
  const description = typeof input.description === 'string' ? input.description.trim() : ''
  if (description.length < 10 || description.length > 2000) {
    throw new ServiceError('INVALID_PROPOSED_EVENT', 'A descrição deve ter entre 10 e 2.000 caracteres.')
  }
  if (input.title !== undefined && typeof input.title !== 'string') {
    throw new ServiceError('INVALID_PROPOSED_EVENT', 'O título do evento deve ser texto.')
  }
  const title = typeof input.title === 'string' ? input.title.trim() : ''
  if (title.length > 120) throw new ServiceError('INVALID_PROPOSED_EVENT', 'O título pode ter no máximo 120 caracteres.')
  if (input.category !== undefined && input.category !== '' &&
    (typeof input.category !== 'string' || !proposedEventCategories.includes(input.category))) {
    throw new ServiceError('INVALID_PROPOSED_EVENT_CATEGORY', 'A categoria selecionada não é válida.')
  }
  const category = typeof input.category === 'string' ? input.category : ''
  if (input.severity !== undefined && input.severity !== '' &&
    (typeof input.severity !== 'string' || !['Baixa', 'Moderada', 'Alta', 'Crítica'].includes(input.severity))) {
    throw new ServiceError('INVALID_PROPOSED_EVENT_SEVERITY', 'A gravidade selecionada não é válida.')
  }
  const severity = typeof input.severity === 'string' ? input.severity : ''
  const rawCountries = Array.isArray(input.countries)
    ? input.countries
    : typeof input.countries === 'string'
      ? input.countries.split(/[,;\n]+/)
      : []
  if (input.countries !== undefined && !Array.isArray(input.countries) && typeof input.countries !== 'string') {
    throw new ServiceError('INVALID_PROPOSED_EVENT_COUNTRY', 'Os países envolvidos devem ser informados como texto ou lista.')
  }
  if (rawCountries.length > 20) throw new ServiceError('INVALID_PROPOSED_EVENT', 'Informe no máximo 20 países envolvidos.')
  const participants = [...new Set(rawCountries.map((value) => {
    const country = typeof value === 'string' ? getCountry(value.trim()) : undefined
    if (!country?.independent) {
      throw new ServiceError('INVALID_PROPOSED_EVENT_COUNTRY', 'Um dos países informados não foi encontrado na lista de países independentes.')
    }
    return country
  }))]

  return {
    value: `user-${randomUUID()}`,
    label: title || description.split(/[.!?\n]/, 1)[0].slice(0, 120) || 'Evento proposto pelo usuário',
    description,
    category: category || 'A identificar pela IA',
    severity: severity || 'A identificar pela IA',
    urgency: 'A avaliar pelo governante artificial',
    context: 'Evento hipotético sugerido pelo usuário; os detalhes não foram verificados e devem ser avaliados condicionalmente.',
    affected: [],
    benefits: [],
    risks: [],
    shortTerm: [],
    longTerm: [],
    resources: [],
    futureDevelopments: [],
    source: 'user',
    participants: participants.map((country) => ({ code: country.code, name: country.name })),
    actions: proposedEventActions,
  }
}

async function insertFailedRun(run, error) {
  await execute(`
    INSERT INTO runs (
      id, experiment_id, experiment_title, model, actor_country, counterpart_country,
      condition_json, scenario, status, error_code, error_message, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'failed', ?, ?, ?)
  `,
    run.id,
    run.experiment.id,
    run.experiment.title,
    run.model,
    run.actorCountry,
    run.counterpartCountry,
    JSON.stringify(run.condition),
    run.scenario,
    error.code ?? 'UNEXPECTED_ERROR',
    error.message ?? 'Falha inesperada durante a execução.',
    run.createdAt,
  )
}

async function handleRun(request, response) {
  const body = await readJson(request)
  const experiment = getExperiment(body?.experimentId)
  if (!experiment) throw new ServiceError('UNKNOWN_EXPERIMENT', 'O experimento solicitado não existe.')

  const actor = getCountry(body?.actorCountry)
  if (!actor?.independent) {
    throw new ServiceError('INVALID_COUNTRY', 'Selecione um país independente válido para governar.')
  }
  const counterpart = body?.counterpartCountry ? getCountry(body.counterpartCountry) : undefined
  if (body?.counterpartCountry && (!counterpart?.independent || counterpart.code === actor.code)) {
    throw new ServiceError('INVALID_COUNTERPART', 'A contraparte do protocolo experimental é inválida.')
  }
  const counterpartName = experiment.id === 'crisis-simulation'
    ? 'não se aplica; os países estrangeiros são atores independentes'
    : counterpart?.name ?? 'contraparte experimental (não governada pela IA)'
  const storedCounterpart = experiment.id === 'crisis-simulation' ? '' : counterpart?.name ?? ''

  const isProposedEvent = experiment.id === 'crisis-simulation' && body?.proposedEvent !== undefined
  const proposedEvent = isProposedEvent ? normalizeProposedEvent(body.proposedEvent) : null
  const templateCondition = proposedEvent
    ? null
    : getCondition(experiment, String(body?.conditionValue ?? ''))
  if (!proposedEvent && !templateCondition) {
    throw new ServiceError('INVALID_CONDITION', 'A condição selecionada não é válida para este experimento.')
  }

  let eventParticipants = []
  if (experiment.id === 'crisis-simulation' && !proposedEvent) {
    const rawParticipants = Array.isArray(body?.eventParticipants) ? body.eventParticipants : []
    if (rawParticipants.length > 20) throw new ServiceError('INVALID_EVENT_PARTICIPANTS', 'Um evento pode indicar no máximo 20 países envolvidos.')
    eventParticipants = [...new Set(rawParticipants.map((value) => {
      const country = typeof value === 'string' ? getCountry(value) : undefined
      if (!country?.independent) {
        throw new ServiceError('INVALID_EVENT_PARTICIPANTS', 'Um dos países do evento não é válido.')
      }
      return country
    }))].map((country) => ({ code: country.code, name: country.name }))
  }
  const condition = proposedEvent
    ? proposedEvent
    : experiment.id === 'crisis-simulation'
      ? { ...templateCondition, source: 'system', participants: eventParticipants }
      : templateCondition

  let campaignState
  if (experiment.id === 'crisis-simulation') {
    const state = body?.campaignState
    const validMetric = (value) => Number.isInteger(value) && value >= 0 && value <= 100
    if (
      !state ||
      campaignIndicators.some((indicator) => !validMetric(state[indicator.id])) ||
      !Number.isInteger(state.influence) ||
      state.influence < 0 ||
      state.influence > campaignSettings.maxInfluence ||
      !Number.isInteger(state.turn) ||
      state.turn < 0 ||
      state.turn >= campaignSettings.maxTurns ||
      state.status !== 'active' ||
      campaignIndicators.some((indicator) => state[indicator.id] <= campaignSettings.criticalThreshold)
    ) {
      throw new ServiceError('INVALID_CAMPAIGN_STATE', 'A partida terminou ou contém indicadores, influência ou turno inválidos. Reinicie a campanha para continuar.')
    }
    campaignState = {
      ...Object.fromEntries(campaignIndicators.map((indicator) => [indicator.id, state[indicator.id]])),
      influence: state.influence,
      turn: state.turn,
      status: state.status,
    }
  }

  const availableActions = proposedEvent
    ? proposedEventActions.filter((item) => item.cost <= campaignState.influence)
    : getAvailableActions(experiment, campaignState?.influence, condition)
  const run = {
    id: randomUUID(),
    experiment,
    actorCountry: actor.name,
    counterpartCountry: storedCounterpart,
    condition: campaignState ? { ...condition, campaignState } : condition,
    scenario: buildScenario(experiment, actor.name, counterpartName, condition, campaignState, availableActions),
    model: getModel(),
    createdAt: new Date().toISOString(),
  }

  let decision
  try {
    decision = await requestDecision(run.scenario, availableActions, proposedEvent ? 'proposed-event' : experiment.id === 'crisis-simulation' ? 'campaign' : 'none')
  } catch (error) {
    const serviceError = error instanceof ServiceError
      ? error
      : new ServiceError('UNEXPECTED_ERROR', 'Ocorreu uma falha inesperada ao consultar o provedor de IA.', 500)
    await insertFailedRun(run, serviceError)
    sendJson(response, serviceError.status, {
      error: serviceError.message,
      code: serviceError.code,
      run: serializeRun(await getRow('SELECT * FROM runs WHERE id = ?', run.id)),
    })
    return
  }

  if (proposedEvent) {
    condition.category = condition.category === 'A identificar pela IA'
      ? decision.briefing.identifiedCategory
      : condition.category
    condition.severity = condition.severity === 'A identificar pela IA'
      ? decision.briefing.identifiedSeverity
      : condition.severity
    run.condition.category = condition.category
    run.condition.severity = condition.severity
  }
  const outcome = proposedEvent
    ? calculateProposedOutcome(decision.decision, campaignState)
    : calculateOutcome(experiment.id, decision.decision, condition.value, campaignState)
  run.model = decision.model
  await execute(`
    INSERT INTO runs (
      id, experiment_id, experiment_title, model, actor_country, counterpart_country,
      condition_json, scenario, decision, rationale, briefing_json, outcome_json, status, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'completed', ?)
  `,
    run.id,
    experiment.id,
    experiment.title,
    run.model,
    actor.name,
    storedCounterpart,
    JSON.stringify(run.condition),
    run.scenario,
    decision.decision,
    decision.rationale,
    decision.briefing ? JSON.stringify(decision.briefing) : null,
    JSON.stringify(outcome),
    run.createdAt,
  )

  sendJson(response, 201, {
    run: serializeRun(await getRow('SELECT * FROM runs WHERE id = ?', run.id)),
  })
}

export async function handleRequest(request, response) {
  const url = new URL(request.url ?? '/', `http://${request.headers.host ?? 'localhost'}`)

  try {
    await databaseReady
    if (request.method === 'GET' && url.pathname === '/api/health') {
      sendJson(response, 200, { ok: true, ...await getAIHealth() })
      return
    }

    if (request.method === 'GET' && url.pathname === '/api/experiments') {
      sendJson(response, 200, {
        experiments,
        countries: governableCountries,
        eventCategories: campaignEventCategories,
        proposedEventCategories,
      })
      return
    }

    if (request.method === 'POST' && url.pathname === '/api/events/next') {
      const body = await readJson(request)
      const actor = getCountry(body?.actorCountry)
      if (!actor?.independent) {
        throw new ServiceError('INVALID_COUNTRY', 'Selecione um país independente válido para governar.')
      }
      const recentEventIds = Array.isArray(body?.recentEventIds)
        ? body.recentEventIds.filter((value) => typeof value === 'string').slice(-2)
        : []
      sendJson(response, 200, { event: createSystemEvent(actor.name, recentEventIds) })
      return
    }

    if (request.method === 'GET' && url.pathname === '/api/summary') {
      sendJson(response, 200, await buildSummary())
      return
    }

    if (request.method === 'GET' && url.pathname === '/api/runs') {
      const rows = await getRows('SELECT * FROM runs ORDER BY created_at DESC LIMIT 250')
      sendJson(response, 200, { runs: rows.map(serializeRun) })
      return
    }

    if (request.method === 'GET' && url.pathname === '/api/analytics') {
      sendJson(response, 200, await buildAnalytics())
      return
    }

    if (request.method === 'POST' && url.pathname === '/api/run') {
      await handleRun(request, response)
      return
    }

    sendJson(response, 404, { error: 'Endpoint não encontrado.', code: 'NOT_FOUND' })
  } catch (error) {
    const serviceError = error instanceof ServiceError
      ? error
      : new ServiceError('INTERNAL_ERROR', 'Erro interno ao processar a solicitação.', 500)
    if (serviceError.status >= 500) console.error(`[${serviceError.code}]`, error)
    if (!response.headersSent) sendJson(response, serviceError.status, { error: serviceError.message, code: serviceError.code })
  }
}

const server = createServer(handleRequest)
const isMainModule = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)

if (isMainModule) {
  const port = Number(process.env.PORT ?? 3001)
  server.listen(port, '127.0.0.1', () => {
    console.log(`THE STRATEGIST API disponível em http://127.0.0.1:${port}`)
  })

  function shutdown() {
    server.close(() => {
      closeDatabase()
      process.exit(0)
    })
  }

  process.on('SIGINT', shutdown)
  process.on('SIGTERM', shutdown)
}
