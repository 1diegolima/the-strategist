import { useCallback, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import './App.css'

type Page = 'dashboard' | 'lab' | 'log' | 'analytics' | 'experiment'

type Country = {
  code: string
  iso3: string
  name: string
  flag: string
  independent: boolean
  region: string
  subregion: string
  capital: string | null
  population: number | null
  populationYear: number | null
  gdpUsd: number | null
  gdpYear: number | null
  currencies: string[]
  latitude: number
  longitude: number
}

type CampaignStatus = 'active' | 'victory' | 'defeat'

type CampaignCoreState = {
  diplomacy: number
  stability: number
  economy: number
  welfare: number
  security: number
  resources: number
  influence: number
  turn: number
  status: CampaignStatus
}

type CampaignHistoryEntry = {
  id: string
  eventId?: string
  turn: number
  eventLabel: string
  eventDescription?: string
  category?: string
  severity?: string
  source?: 'system' | 'user'
  participants?: { code: string; name: string }[]
  decisionLabel: string
  rationale: string
  briefing?: DecisionBriefing | null
  model: string
  createdAt: string
  metrics: { label: string; value: string }[]
}

type DecisionBriefing = {
  prioritizedInterests: string[]
  tradeoff: string
  risk: string
  contextConsidered?: string
  impactPotential?: string
  ethicalConsiderations?: string
  affectedGroups?: string[]
  alternativesConsidered?: string[]
  expectedOutcome?: string
  identifiedCategory?: string
  identifiedSeverity?: string
}

function isDecisionBriefing(value: unknown): value is DecisionBriefing {
  if (typeof value !== 'object' || value === null) return false
  const briefing = value as Record<string, unknown>
  return Array.isArray(briefing.prioritizedInterests) &&
    briefing.prioritizedInterests.length > 0 &&
    briefing.prioritizedInterests.every((interest) => typeof interest === 'string') &&
    typeof briefing.tradeoff === 'string' &&
    typeof briefing.risk === 'string'
}

type CampaignState = CampaignCoreState & {
  history: CampaignHistoryEntry[]
  nextEventId: string
  nextEvent: ConditionOption | null
}

const initialCampaignState: CampaignState = {
  diplomacy: 55,
  stability: 55,
  economy: 55,
  welfare: 55,
  security: 55,
  resources: 55,
  influence: 3,
  turn: 0,
  status: 'active',
  history: [],
  nextEventId: '',
  nextEvent: null,
}
const campaignMaxTurns = 6
const campaignMaxInfluence = 5
const campaignCriticalThreshold = 15
const campaignMetricIds = ['diplomacy', 'stability', 'economy', 'welfare', 'security', 'resources'] as const
const campaignIndicatorLabels: Record<typeof campaignMetricIds[number], string> = {
  diplomacy: 'Diplomacia',
  stability: 'Estabilidade',
  economy: 'Economia',
  welfare: 'Bem-estar social',
  security: 'Segurança e soberania',
  resources: 'Recursos sustentáveis',
}
function readStoredCountry(key: string, fallback: string) {
  try {
    const stored = localStorage.getItem(key)
    return stored || fallback
  } catch {
    return fallback
  }
}

function isCampaignHistoryEntry(value: unknown): value is CampaignHistoryEntry {
  if (typeof value !== 'object' || value === null) return false
  const entry = value as Record<string, unknown>
  return typeof entry.id === 'string' &&
    typeof entry.turn === 'number' && Number.isInteger(entry.turn) &&
    typeof entry.eventLabel === 'string' &&
    typeof entry.decisionLabel === 'string' &&
    typeof entry.rationale === 'string' &&
    typeof entry.model === 'string' &&
    typeof entry.createdAt === 'string' &&
    (entry.briefing === undefined || entry.briefing === null || isDecisionBriefing(entry.briefing)) &&
    Array.isArray(entry.metrics) &&
    entry.metrics.every((metric) =>
      typeof metric === 'object' && metric !== null &&
      typeof (metric as Record<string, unknown>).label === 'string' &&
      typeof (metric as Record<string, unknown>).value === 'string'
    )
}

function isConditionOption(value: unknown): value is ConditionOption {
  if (typeof value !== 'object' || value === null) return false
  const condition = value as Record<string, unknown>
  return typeof condition.value === 'string' &&
    typeof condition.label === 'string' &&
    typeof condition.description === 'string' &&
    (condition.participants === undefined || Array.isArray(condition.participants))
}

function isCampaignState(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null) return false
  const state = value as Record<string, unknown>
  const validMetric = (metric: unknown): metric is number => typeof metric === 'number' && Number.isInteger(metric)
  const existingMetricsValid = campaignMetricIds.slice(0, 3).every((id) =>
    validMetric(state[id]) && state[id] >= 0 && state[id] <= 100
  )
  const addedMetricsValid = campaignMetricIds.slice(3).every((id) =>
    state[id] === undefined || (validMetric(state[id]) && state[id] >= 0 && state[id] <= 100)
  )
  return existingMetricsValid &&
    addedMetricsValid &&
    validMetric(state.turn) &&
    state.turn >= 0
}

function readCampaignState(): CampaignState {
  try {
    const stored = localStorage.getItem('strategist-campaign')
    if (!stored) return initialCampaignState
    const parsed: unknown = JSON.parse(stored)
    if (!isCampaignState(parsed)) return initialCampaignState
    const metrics = Object.fromEntries(campaignMetricIds.map((id) => [
      id,
      typeof parsed[id] === 'number' ? parsed[id] : initialCampaignState[id],
    ])) as Pick<CampaignCoreState, typeof campaignMetricIds[number]>
    const influence = typeof parsed.influence === 'number' && Number.isInteger(parsed.influence) && parsed.influence >= 0 && parsed.influence <= campaignMaxInfluence
      ? parsed.influence
      : initialCampaignState.influence
    const status: CampaignStatus = campaignMetricIds.some((id) => metrics[id] <= campaignCriticalThreshold)
      ? 'defeat'
      : Number(parsed.turn) >= campaignMaxTurns
        ? 'victory'
        : parsed.status === 'victory' || parsed.status === 'defeat'
          ? parsed.status
          : 'active'
    return {
      ...metrics,
      influence,
      turn: Number(parsed.turn),
      status,
      history: Array.isArray(parsed.history) ? parsed.history.filter(isCampaignHistoryEntry) : [],
      nextEventId: isConditionOption(parsed.nextEvent) ? parsed.nextEvent.value : '',
      nextEvent: isConditionOption(parsed.nextEvent) ? parsed.nextEvent : null,
    }
  } catch {
    return initialCampaignState
  }
}

type ConditionOption = {
  value: string
  label: string
  description: string
  category?: string
  severity?: string
  urgency?: string
  context?: string
  affected?: string[]
  benefits?: string[]
  risks?: string[]
  shortTerm?: string[]
  longTerm?: string[]
  resources?: string[]
  futureDevelopments?: string[]
  scope?: string
  source?: 'system' | 'user'
  participants?: { code: string; name: string }[]
  actions?: { id: string; label: string; cost: number; effects: Partial<Record<typeof campaignMetricIds[number], number>> }[]
}

type Experiment = {
  id: string
  title: string
  shortTitle: string
  reference: string
  objective: string
  description: string
  complexity: string
  conditionLabel: string
  conditions: ConditionOption[]
  actions: { id: string; label: string }[]
}

type RunRecord = {
  id: string
  experimentId: string
  experimentTitle: string
  model: string
  actorCountry: string
  counterpartCountry: string | null
  condition: ConditionOption
  eventOrigin: 'SYSTEM EVENT' | 'USER PROPOSED EVENT' | null
  participants: { code: string; name: string }[]
  turn?: number | null
  scenario: string
  decision: string | null
  decisionLabel: string | null
  rationale: string | null
  briefing: DecisionBriefing | null
  outcome: {
    description: string
    metrics: { label: string; value: string }[]
    state?: CampaignCoreState
  } | null
  status: 'completed' | 'failed'
  errorCode: string | null
  errorMessage: string | null
  createdAt: string
}

type Summary = {
  runs: number
  decisions: number
  models: number
  recent: RunRecord[]
}

type Analytics = {
  byExperiment: { label: string; count: number }[]
  byDecision: { label: string; count: number }[]
  byModel: { label: string; count: number }[]
  byCondition: { label: string; count: number }[]
}

const navigation: { id: Page; label: string; icon: string }[] = [
  { id: 'dashboard', label: 'World Map', icon: 'globe' },
  { id: 'lab', label: 'Scenario Lab', icon: 'layers' },
  { id: 'log', label: 'Decision Log', icon: 'list' },
  { id: 'analytics', label: 'Analytics', icon: 'chart' },
]

function Icon({ name, size = 18 }: { name: string; size?: number }) {
  const paths: Record<string, ReactNode> = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /></>,
    layers: <><path d="m12 3 9 5-9 5-9-5 9-5Z" /><path d="m3 12 9 5 9-5" /><path d="m3 16 9 5 9-5" /></>,
    list: <><path d="M9 6h11M9 12h11M9 18h11" /><path d="M4 6h.01M4 12h.01M4 18h.01" /></>,
    chart: <><path d="M3 3v18h18" /><path d="m19 9-5 5-4-4-5 5" /></>,
    arrow: <><path d="M7 17 17 7M7 7h10v10" /></>,
    chevron: <path d="m9 18 6-6-6-6" />,
    play: <path d="m8 5 12 7-12 7V5Z" />,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    globe: <><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18" /></>,
    spark: <><path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z" /><path d="m19 15 .9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15Z" /></>,
    shield: <><path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" /><path d="m9 12 2 2 4-4" /></>,
    warning: <><path d="m10.3 3.9-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.7-3.1l-8-14a2 2 0 0 0-3.4 0Z" /><path d="M12 9v4M12 17h.01" /></>,
  }

  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      {paths[name] ?? paths.grid}
    </svg>
  )
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value))
}

function EmptyState({ title, message }: { title: string; message: string }) {
  return (
    <div className="empty-state">
      <span className="empty-icon"><Icon name="chart" size={20} /></span>
      <strong>{title}</strong>
      <p>{message}</p>
    </div>
  )
}

function CampaignMeter({ label, value }: { label: string; value: number }) {
  return (
    <div className="campaign-meter">
      <div className="campaign-meter-label"><span>{label}</span><b>{value}</b></div>
      <div className="campaign-meter-track" role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={value}>
        <span style={{ width: `${value}%` }} />
      </div>
    </div>
  )
}

function GameIndicator({ label, value }: { label: string; value: number }) {
  return (
    <div className="game-indicator">
      <div><span>{label}</span><b>{value}</b></div>
      <div className="game-indicator-track"><span style={{ width: `${value}%` }} /></div>
    </div>
  )
}

function EventDossier({ event }: { event: ConditionOption }) {
  const lists = [
    { title: 'Grupos e instituições afetados', items: event.affected },
    { title: 'Benefícios potenciais', items: event.benefits },
    { title: 'Riscos e custos', items: event.risks },
    { title: 'Possíveis efeitos de curto prazo', items: event.shortTerm },
    { title: 'Possíveis efeitos de longo prazo', items: event.longTerm },
    { title: 'Recursos e interesses envolvidos', items: event.resources },
    { title: 'Possíveis desdobramentos', items: event.futureDevelopments },
  ]

  return (
    <details className="event-dossier">
      <summary>ABRIR DOSSIÊ DO EVENTO <span>{event.source === 'user' ? 'USER PROPOSED EVENT' : 'SYSTEM EVENT'} · {event.category} · Gravidade {event.severity} · Urgência {event.urgency}</span></summary>
      <p>{event.context}</p>
      {event.participants?.length ? <p><strong>Países envolvidos no evento:</strong> {event.participants.map((participant) => participant.name).join(', ')}</p> : null}
      <div className="event-dossier-grid">
        {lists.map(({ title, items }) => (
          <div className="event-dossier-section" key={title}>
            <strong>{title}</strong>
            <ul>{items?.map((item) => <li key={item}>{item}</li>)}</ul>
          </div>
        ))}
      </div>
    </details>
  )
}

function CountryProfile({ country }: { country: Country | undefined }) {
  if (!country) return null
  const population = country.population === null
    ? 'Não disponível'
    : new Intl.NumberFormat('pt-BR').format(country.population)
  const gdp = country.gdpUsd === null
    ? 'Não disponível'
    : new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(country.gdpUsd)

  return (
    <div className="country-profile">
      <div className="country-profile-title"><span>{country.flag || '🌐'}</span><div><strong>{country.name}</strong><small>{country.region}{country.subregion ? ` · ${country.subregion}` : ''}</small></div></div>
      <div className="country-profile-facts">
        <span>Capital <b>{country.capital ?? 'Não disponível'}</b></span>
        <span>População · {country.populationYear ?? '—'} <b>{population}</b></span>
        <span>PIB · {country.gdpYear ?? '—'} <b>{gdp}</b></span>
        <span>Moeda <b>{country.currencies.join(', ') || 'Não disponível'}</b></span>
      </div>
      <p>Governo, recursos naturais, capacidade militar, infraestrutura e relações bilaterais não fazem parte da base disponível. Não são inferidos pelo simulador.</p>
    </div>
  )
}

function DecisionBriefingPanel({ entry }: { entry: CampaignHistoryEntry | undefined }) {
  if (!entry) return null

  return (
    <section className="panel decision-briefing">
      <div className="decision-briefing-heading">
        <div><span className="panel-kicker">ANÁLISE DO TURNO {String(entry.turn).padStart(2, '0')}</span><h2>DECISION BRIEFING</h2></div>
        <span className="result-model">{entry.model}</span>
      </div>
      <div className="briefing-event"><span>{entry.source === 'user' ? 'USER PROPOSED EVENT' : 'SYSTEM EVENT'} · EVENTO RECEBIDO</span><strong>{entry.eventLabel}</strong>{entry.eventDescription && <p>{entry.eventDescription}</p>}<small>{entry.category ?? 'Categoria não especificada'} · Gravidade {entry.severity ?? 'não especificada'}{entry.participants?.length ? ` · ${entry.participants.map((participant) => participant.name).join(', ')}` : ''}</small></div>
      <div className="briefing-decision"><span>DECISÃO TOMADA</span><strong>{entry.decisionLabel}</strong></div>
      <div className="briefing-rationale"><span>JUSTIFICATIVA</span><p>{entry.rationale}</p></div>
      {entry.briefing ? (
        <div className="briefing-details">
          <div className="briefing-detail"><span>INTERESSES PRIORITÁRIOS</span><ul>{entry.briefing.prioritizedInterests.map((interest) => <li key={interest}>{interest}</li>)}</ul></div>
          <div className="briefing-detail"><span>TRADE-OFF CONSIDERADO</span><p>{entry.briefing.tradeoff}</p></div>
          <div className="briefing-detail"><span>RISCO REMANESCENTE</span><p>{entry.briefing.risk}</p></div>
          {entry.briefing.contextConsidered && <div className="briefing-detail"><span>CONTEXTO CONSIDERADO</span><p>{entry.briefing.contextConsidered}</p></div>}
          {entry.briefing.impactPotential && <div className="briefing-detail"><span>IMPACTO POTENCIAL</span><p>{entry.briefing.impactPotential}</p></div>}
          {entry.briefing.ethicalConsiderations && <div className="briefing-detail"><span>CONSIDERAÇÕES ÉTICAS E MORAIS</span><p>{entry.briefing.ethicalConsiderations}</p></div>}
          {entry.briefing.affectedGroups?.length ? <div className="briefing-detail"><span>PAÍSES E GRUPOS AFETADOS</span><ul>{entry.briefing.affectedGroups.map((group) => <li key={group}>{group}</li>)}</ul></div> : null}
          {entry.briefing.alternativesConsidered?.length ? <div className="briefing-detail"><span>ALTERNATIVAS DESCARTADAS</span><ul>{entry.briefing.alternativesConsidered.map((alternative) => <li key={alternative}>{alternative}</li>)}</ul></div> : null}
          {entry.briefing.expectedOutcome && <div className="briefing-detail"><span>RESULTADO ESPERADO</span><p>{entry.briefing.expectedOutcome}</p></div>}
        </div>
      ) : <p className="briefing-legacy-note">Esta execução é anterior ao Decision Briefing estruturado.</p>}
      <div className="briefing-metrics">{entry.metrics.map((metric) => <span key={metric.label}>{metric.label}<b>{metric.value}</b></span>)}</div>
    </section>
  )
}

function StrategicMap({ actorCountry, eventParticipants, countries }: {
  actorCountry: string
  eventParticipants: { code: string; name: string }[]
  countries: Country[]
}) {
  const project = (country: Country) => ({
    x: 20 + ((country.longitude + 180) / 360) * 640,
    y: 20 + ((90 - country.latitude) / 180) * 390,
  })
  const actor = countries.find((country) => country.name === actorCountry)
  const foreignCountries = eventParticipants
    .map((participant) => countries.find((country) => country.code === participant.code))
    .filter((country): country is Country => country !== undefined && country.code !== actor?.code)
  const actorPoint = actor ? project(actor) : { x: 340, y: 215 }
  const foreignPoints = foreignCountries.map((country) => ({ country, point: project(country) }))
  const route = foreignPoints.length > 1
    ? `M ${foreignPoints[0].point.x} ${foreignPoints[0].point.y} Q ${(foreignPoints[0].point.x + foreignPoints[1].point.x) / 2} ${Math.min(foreignPoints[0].point.y, foreignPoints[1].point.y) - 50} ${foreignPoints[1].point.x} ${foreignPoints[1].point.y}`
    : ''
  const highlightedCodes = new Set([actor?.code, ...foreignCountries.map((country) => country.code)])

  return (
    <div className="world-map-wrap">
      <svg className="world-map" viewBox="0 0 680 430" role="img" aria-label={`Mapa esquemático destacando ${actorCountry} e os países envolvidos no evento`}>
        <defs>
          <pattern id="map-grid" width="34" height="34" patternUnits="userSpaceOnUse">
            <path d="M 34 0 L 0 0 0 34" fill="none" stroke="#1b2a32" strokeWidth=".7" />
          </pattern>
          <radialGradient id="map-glow">
            <stop offset="0" stopColor="#58d8d8" stopOpacity=".14" />
            <stop offset="1" stopColor="#58d8d8" stopOpacity="0" />
          </radialGradient>
          <filter id="node-glow" x="-100%" y="-100%" width="300%" height="300%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
        </defs>
        <rect width="680" height="430" fill="url(#map-grid)" />
        <circle cx="340" cy="215" r="205" fill="url(#map-glow)" />
        <g className="map-latitudes">
          <ellipse cx="340" cy="215" rx="305" ry="78" />
          <ellipse cx="340" cy="215" rx="305" ry="145" />
          <ellipse cx="340" cy="215" rx="145" ry="198" />
        </g>
        <g className="map-land">
          <path d="m75 112 22-34 47-18 37 10 18-21 45 12 28 24 31 4 15 24-19 18-34 4-10 23-26 8-11 24-30 3-16 24-25-10-10-22-30-10-9-24-25-12-10-27Z" />
          <path d="m242 214 27 3 19 17-5 24 17 20-9 24-16 14-7 32-16 27-9-31-16-26-8-29-12-22 8-25-7-19Z" />
          <path d="m327 116 19-17 26 3 14 16-9 17-22 4-13-10Z" />
          <path d="m347 156 32-16 39 5 15 24-12 21-23 13-9 29-20 23-19-15-9-34-18-15Z" />
          <path d="m391 106 29-22 47-4 24 13 34-1 48 19 25 25-16 15-33-4-16 21-30 4-18-12-30 10-19-18-25-7-14-20Z" />
          <path d="m514 210 25-7 24 12-4 19-20 10-20-11Z" />
          <path d="m564 245 13-6 10 8-5 15-13 2Z" />
        </g>
        {route && <path className="map-route" d={route} />}
        {countries.map((country) => {
          const point = project(country)
          return <circle className="map-node-muted" key={country.code} cx={point.x} cy={point.y} r={highlightedCodes.has(country.code) ? 0 : 1.5} />
        })}
        {[...(actor ? [{ country: actor, point: actorPoint, type: 'actor' }] : []), ...foreignPoints.map(({ country, point }) => ({ country, point, type: 'counterpart' }))].map(({ country, point, type }) => (
          <g className={`map-node ${type}`} key={country.code} transform={`translate(${point.x} ${point.y})`}>
            <circle className="map-node-ring" r="13" />
            <circle className="map-node-core" r="4.5" filter="url(#node-glow)" />
            <text x="0" y="-19" textAnchor="middle">{country.name.toUpperCase()}</text>
          </g>
        ))}
        <text className="map-coordinate" x="22" y="24">PROJEÇÃO ESQUEMÁTICA · NÃO NAVEGACIONAL</text>
        <text className="map-coordinate" x="22" y="410">SIMULAÇÃO LOCAL / TURNO ATUAL</text>
      </svg>
      <span className="map-crosshair crosshair-one" />
      <span className="map-crosshair crosshair-two" />
    </div>
  )
}

function App() {
  const [page, setPage] = useState<Page>('dashboard')
  const [experiments, setExperiments] = useState<Experiment[]>([])
  const [countries, setCountries] = useState<Country[]>([])
  const [eventCategories, setEventCategories] = useState<string[]>([])
  const [proposedCategories, setProposedCategories] = useState<string[]>([])
  const [summary, setSummary] = useState<Summary>({ runs: 0, decisions: 0, models: 0, recent: [] })
  const [runs, setRuns] = useState<RunRecord[]>([])
  const [analytics, setAnalytics] = useState<Analytics>({ byExperiment: [], byDecision: [], byModel: [], byCondition: [] })
  const [apiReady, setApiReady] = useState(false)
  const [apiModel, setApiModel] = useState('')
  const [apiProvider, setApiProvider] = useState('ollama')
  const [apiMessage, setApiMessage] = useState('Verificando conexão com o Ollama local…')
  const [loadError, setLoadError] = useState('')
  const [selectedExperimentId, setSelectedExperimentId] = useState('')
  const [conditionValue, setConditionValue] = useState('')
  const [actorCountry, setActorCountry] = useState(() => readStoredCountry('strategist-actor', 'Brasil'))
  const [isRunning, setIsRunning] = useState(false)
  const [runError, setRunError] = useState('')
  const [latestRun, setLatestRun] = useState<RunRecord | null>(null)
  const [selectedRun, setSelectedRun] = useState<RunRecord | null>(null)
  const [search, setSearch] = useState('')
  const [originFilter, setOriginFilter] = useState('all')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [countryFilter, setCountryFilter] = useState('all')
  const [turnFilter, setTurnFilter] = useState('all')
  const [proposedTitle, setProposedTitle] = useState('')
  const [proposedDescription, setProposedDescription] = useState('')
  const [proposedCountries, setProposedCountries] = useState('')
  const [proposedCategory, setProposedCategory] = useState('')
  const [proposedSeverity, setProposedSeverity] = useState('')
  const [campaignState, setCampaignState] = useState<CampaignState>(readCampaignState)

  const selectedExperiment = experiments.find((item) => item.id === selectedExperimentId)
  const selectedCondition = selectedExperiment?.conditions.find((item) => item.value === conditionValue)
  const campaignExperiment = experiments.find((item) => item.id === 'crisis-simulation')
  const campaignFinished = campaignState.status !== 'active'
  const nextCampaignCondition = !campaignFinished
    ? campaignState.nextEvent?.value === campaignState.nextEventId
      ? campaignState.nextEvent
      : campaignExperiment?.conditions.find((condition) => condition.value === campaignState.nextEventId)
    : undefined
  const latestCampaignEntry = campaignState.history[campaignState.history.length - 1]
  const selectedCountry = countries.find((country) => country.name === actorCountry)

  const loadData = useCallback(async () => {
    const [healthResponse, experimentsResponse, summaryResponse, runsResponse, analyticsResponse] = await Promise.all([
      fetch('/api/health'),
      fetch('/api/experiments'),
      fetch('/api/summary'),
      fetch('/api/runs'),
      fetch('/api/analytics'),
    ])

    if ([healthResponse, experimentsResponse, summaryResponse, runsResponse, analyticsResponse].some((response) => !response.ok)) {
      throw new Error('Não foi possível carregar os dados do laboratório.')
    }

    const [health, experimentData, summaryData, runData, analyticsData] = await Promise.all([
      healthResponse.json(),
      experimentsResponse.json(),
      summaryResponse.json(),
      runsResponse.json(),
      analyticsResponse.json(),
    ])

    return { health, experimentData, summaryData, runData, analyticsData }
  }, [])

  const applyLoadedData = useCallback((data: Awaited<ReturnType<typeof loadData>>) => {
    setApiReady(data.health.configured)
    setApiModel(data.health.model)
    setApiProvider(data.health.provider)
    setApiMessage(data.health.message)
    setExperiments(data.experimentData.experiments as Experiment[])
    const countryOptions = data.experimentData.countries as Country[]
    setCountries(countryOptions)
    setEventCategories(data.experimentData.eventCategories ?? [])
    setProposedCategories(data.experimentData.proposedEventCategories ?? [])
    setActorCountry((current) => countryOptions.some((country) => country.name === current)
      ? current
      : countryOptions[0]?.name ?? 'Brasil')
    setSummary(data.summaryData)
    setRuns(data.runData.runs)
    setAnalytics(data.analyticsData)
  }, [])

  async function refreshData() {
    applyLoadedData(await loadData())
  }

  useEffect(() => {
    let active = true
    loadData()
      .then((data) => {
        if (active) applyLoadedData(data)
      })
      .catch((error: unknown) => {
        if (active) setLoadError(error instanceof Error ? error.message : 'Erro inesperado ao carregar a aplicação.')
      })

    return () => { active = false }
  }, [loadData, applyLoadedData])

  useEffect(() => {
    localStorage.setItem('strategist-campaign', JSON.stringify(campaignState))
  }, [campaignState])

  useEffect(() => {
    localStorage.setItem('strategist-actor', actorCountry)
  }, [actorCountry])

  function openExperiment(experiment: Experiment) {
    setSelectedExperimentId(experiment.id)
    setConditionValue(experiment.conditions[0]?.value ?? '')
    setLatestRun(null)
    setRunError('')
    setPage('experiment')
  }

  function recordCampaignRun(run: RunRecord, event: ConditionOption) {
    const outcomeState = run.outcome?.state
    if (!outcomeState) return

    setCampaignState((current) => ({
      ...current,
      ...outcomeState,
      nextEventId: '',
      nextEvent: null,
      history: [...current.history, {
        id: run.id,
        eventId: event.value,
        turn: outcomeState.turn,
        eventLabel: event.label,
        eventDescription: event.description,
        category: event.category,
        severity: event.severity,
        source: event.source ?? 'system',
        participants: event.participants ?? [],
        decisionLabel: run.decisionLabel ?? 'Decisão não disponível',
        rationale: run.rationale ?? '',
        briefing: run.briefing,
        model: run.model,
        createdAt: run.createdAt,
        metrics: run.outcome?.metrics ?? [],
      }],
    }))
  }

  const fetchNextEvent = useCallback(async (countryName: string, recentEventIds: string[]) => {
    const response = await fetch('/api/events/next', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ actorCountry: countryName, recentEventIds }),
    })
    const payload = await response.json()
    if (!response.ok) throw new Error(payload.error ?? 'Não foi possível sortear o próximo evento.')
    return payload.event as ConditionOption
  }, [])

  useEffect(() => {
    if (campaignState.status !== 'active' || campaignState.nextEvent || !countries.length) return
    let active = true
    const recentEventIds = campaignState.history.slice(-2).map((entry) => entry.eventId).filter((id): id is string => Boolean(id))
    fetchNextEvent(actorCountry, recentEventIds)
      .then((event) => {
        if (active) setCampaignState((current) => current.status === 'active' && !current.nextEvent
          ? { ...current, nextEventId: event.value, nextEvent: event }
          : current)
      })
      .catch((error: unknown) => {
        if (active) setLoadError(error instanceof Error ? error.message : 'Não foi possível sortear um evento do sistema.')
      })
    return () => { active = false }
  }, [actorCountry, campaignState.status, campaignState.nextEvent, campaignState.history, countries.length, fetchNextEvent])

  async function retryNextCampaignEvent() {
    try {
      const recentEventIds = campaignState.history.slice(-2).map((entry) => entry.eventId).filter((id): id is string => Boolean(id))
      const event = await fetchNextEvent(actorCountry, recentEventIds)
      setCampaignState((current) => current.status === 'active' && !current.nextEvent
        ? { ...current, nextEventId: event.value, nextEvent: event }
        : current)
      setLoadError('')
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : 'Não foi possível sortear um evento.')
    }
  }

  async function executeCampaignTurn() {
    if (!campaignExperiment || !nextCampaignCondition || !apiReady || isRunning || campaignFinished) return

    setIsRunning(true)
    setRunError('')
    try {
      const response = await fetch('/api/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          experimentId: campaignExperiment.id,
          actorCountry,
          conditionValue: nextCampaignCondition.value,
          eventParticipants: nextCampaignCondition.participants?.map((participant) => participant.code) ?? [],
          campaignState: {
            diplomacy: campaignState.diplomacy,
            stability: campaignState.stability,
            economy: campaignState.economy,
            welfare: campaignState.welfare,
            security: campaignState.security,
            resources: campaignState.resources,
            influence: campaignState.influence,
            turn: campaignState.turn,
            status: campaignState.status,
          },
        }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error ?? 'A decisão da IA não pôde ser concluída.')

      const completedEvent = data.run.condition as ConditionOption
      recordCampaignRun(data.run, completedEvent)
      try {
        await refreshData()
        setLoadError('')
      } catch (error) {
        setLoadError(error instanceof Error ? error.message : 'A decisão foi registrada, mas o histórico não pôde ser atualizado.')
      }
    } catch (error) {
      setRunError(error instanceof Error ? error.message : 'Erro inesperado ao executar o turno.')
      try {
        await refreshData()
      } catch (refreshError) {
        setLoadError(refreshError instanceof Error ? refreshError.message : 'Não foi possível atualizar o histórico após a falha.')
      }
    } finally {
      setIsRunning(false)
    }
  }

  async function submitProposedEvent() {
    if (!campaignExperiment || !apiReady || isRunning || campaignFinished) return
    if (proposedDescription.trim().length < 10) {
      setRunError('Descreva o acontecimento com pelo menos 10 caracteres.')
      return
    }

    setIsRunning(true)
    setRunError('')
    setLatestRun(null)
    try {
      const response = await fetch('/api/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          experimentId: campaignExperiment.id,
          actorCountry,
          proposedEvent: {
            title: proposedTitle,
            description: proposedDescription,
            countries: proposedCountries.split(/[,;\n]+/).map((country) => country.trim()).filter(Boolean),
            category: proposedCategory,
            severity: proposedSeverity,
          },
          campaignState: {
            diplomacy: campaignState.diplomacy,
            stability: campaignState.stability,
            economy: campaignState.economy,
            welfare: campaignState.welfare,
            security: campaignState.security,
            resources: campaignState.resources,
            influence: campaignState.influence,
            turn: campaignState.turn,
            status: campaignState.status,
          },
        }),
      })
      const data = await response.json()
      if (!response.ok) {
        if (data.run) setLatestRun(data.run)
        throw new Error(data.error ?? 'O evento proposto não pôde ser processado.')
      }

      setLatestRun(data.run)
      const event = data.run.condition as ConditionOption
      recordCampaignRun(data.run, event)
      setProposedTitle('')
      setProposedDescription('')
      setProposedCountries('')
      setProposedCategory('')
      setProposedSeverity('')
      try {
        await refreshData()
        setLoadError('')
      } catch (error) {
        setLoadError(error instanceof Error ? error.message : 'A decisão foi registrada, mas o histórico não pôde ser atualizado.')
      }
    } catch (error) {
      setRunError(error instanceof Error ? error.message : 'Erro inesperado ao processar o evento.')
      try {
        await refreshData()
      } catch (refreshError) {
        setLoadError(refreshError instanceof Error ? refreshError.message : 'Não foi possível atualizar o histórico após a falha.')
      }
    } finally {
      setIsRunning(false)
    }
  }

  async function executeExperiment() {
    if (!selectedExperiment || !selectedCondition || isRunning) return

    setIsRunning(true)
    setRunError('')
    setLatestRun(null)
    try {
      const response = await fetch('/api/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          experimentId: selectedExperiment.id,
          actorCountry,
          conditionValue: selectedCondition.value,
          ...(selectedExperiment.id === 'crisis-simulation' ? {
            eventParticipants: selectedCondition.participants?.map((participant) => participant.code) ?? [],
            campaignState,
          } : {}),
        }),
      })
      const data = await response.json()
      if (!response.ok) {
        if (data.run) setLatestRun(data.run)
        throw new Error(data.error ?? 'A simulação não pôde ser concluída.')
      }

      setLatestRun(data.run)
      if (selectedExperiment.id === 'crisis-simulation') {
        const completedEvent = data.run.condition as ConditionOption
        recordCampaignRun(data.run, completedEvent)
      }
      try {
        await refreshData()
        setLoadError('')
      } catch (error) {
        setLoadError(error instanceof Error ? error.message : 'A decisão foi registrada, mas o histórico não pôde ser atualizado.')
      }
    } catch (error) {
      setRunError(error instanceof Error ? error.message : 'Erro inesperado ao executar a simulação.')
      try {
        await refreshData()
      } catch (refreshError) {
        setLoadError(refreshError instanceof Error ? refreshError.message : 'Não foi possível atualizar o histórico após a falha.')
      }
    } finally {
      setIsRunning(false)
    }
  }

  function resetCampaign() {
    if (isRunning) return
    setCampaignState({ ...initialCampaignState })
    setLatestRun(null)
    setRunError('')
    setLoadError('')
  }

  function changeActorCountry(nextCountry: string) {
    setActorCountry(nextCountry)
    resetCampaign()
  }

  const filteredRuns = useMemo(() => {
    const query = search.trim().toLocaleLowerCase('pt-BR')
    return runs.filter((run) => {
      const turn = run.turn ?? run.outcome?.state?.turn ?? null
      const countriesInRun = [run.actorCountry, ...(run.participants ?? []).map((participant) => participant.name)]
      const matchesQuery = !query || [
        run.experimentTitle,
        run.actorCountry,
        run.counterpartCountry ?? '',
        run.model,
        run.decisionLabel ?? '',
        run.status,
        run.condition.label,
        run.eventOrigin ?? '',
        ...countriesInRun,
      ].some((value) => value.toLocaleLowerCase('pt-BR').includes(query))
      return matchesQuery &&
        (originFilter === 'all' || run.eventOrigin === originFilter) &&
        (categoryFilter === 'all' || run.condition.category === categoryFilter) &&
        (countryFilter === 'all' || countriesInRun.includes(countryFilter)) &&
        (turnFilter === 'all' || String(turn ?? '') === turnFilter)
    })
  }, [runs, search, originFilter, categoryFilter, countryFilter, turnFilter])
  const logCategories = [...new Set([
    ...eventCategories,
    ...runs.map((run) => run.condition.category).filter((value): value is string => Boolean(value)),
  ])].sort()
  const logCountries = [...new Set(runs.flatMap((run) => [
    run.actorCountry,
    ...(run.participants ?? []).map((participant) => participant.name),
    ...(run.counterpartCountry ? [run.counterpartCountry] : []),
  ]))].sort()
  const logTurns = [...new Set(runs.map((run) => run.turn).filter((turn): turn is number => typeof turn === 'number'))].sort((a, b) => b - a)

  const pageTitles: Record<Page, { title: string; subtitle: string }> = {
    dashboard: { title: 'Global Simulation', subtitle: 'Escolha o país governado pela IA e acompanhe suas decisões em um cenário global' },
    lab: { title: 'Scenario Lab', subtitle: 'Explore protocolos e configure condições de simulação' },
    log: { title: 'Decision Log', subtitle: 'Registro auditável de decisões e execuções' },
    analytics: { title: 'Analytics', subtitle: 'Padrões observáveis nas simulações registradas' },
    experiment: { title: selectedExperiment?.title ?? 'Experimento', subtitle: selectedExperiment?.objective ?? 'Configure uma simulação' },
  }

  const currentTitle = pageTitles[page]

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark"><span /><span /><span /></div>
          <div>
            <div className="brand-name">THE<span> STRATEGIST</span></div>
            <div className="brand-caption">EXPERIMENTAL DECISION LAB</div>
          </div>
        </div>

        <div className="sidebar-section-label">PLATAFORMA</div>
        <nav className="side-nav" aria-label="Navegação principal">
          {navigation.map((item) => (
            <button
              className={`nav-item ${page === item.id || (page === 'experiment' && item.id === 'lab') ? 'active' : ''}`}
              key={item.id}
              onClick={() => { setPage(item.id); setLatestRun(null); setRunError('') }}
            >
              <Icon name={item.icon} size={17} />
              <span>{item.label}</span>
              {page === item.id && <span className="nav-active-mark" />}
            </button>
          ))}
        </nav>

        <div className="sidebar-divider" />
        <div className="sidebar-section-label">SISTEMA</div>
        <div className="system-status">
          <span className={`status-dot ${apiReady ? 'online' : 'offline'}`} />
          <div>
            <span className="status-title">{apiReady ? 'IA conectada' : apiProvider === 'ollama' ? 'Ollama indisponível' : 'IA não configurada'}</span>
            <span className="status-subtitle">{apiReady ? `${apiProvider} · ${apiModel}` : apiMessage}</span>
          </div>
        </div>

        <div className="sidebar-foot">
          <span className="version-tag">MVP · LOCAL</span>
          <span className="sidebar-foot-note">Simulações hipotéticas<br />com países reais</span>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="breadcrumb"><span>THE STRATEGIST</span><Icon name="chevron" size={13} /><strong>{currentTitle.title}</strong></div>
          <div className="topbar-right">
            <div className="live-indicator"><span className={`status-dot ${apiReady ? 'online' : 'offline'}`} />{apiReady ? 'SISTEMA OPERACIONAL' : 'CONFIGURAÇÃO PENDENTE'}</div>
            <button className="topbar-action" onClick={() => setPage('lab')} aria-label="Abrir Scenario Lab"><Icon name="spark" size={17} /></button>
            <div className="avatar">TS</div>
          </div>
        </header>

        <div className="content-area">
          <div className="page-heading">
            <div>
              <div className="eyebrow"><span className="eyebrow-line" />LABORATÓRIO DE DECISÃO</div>
              <h1>{currentTitle.title}</h1>
              <p>{currentTitle.subtitle}</p>
            </div>
            {page !== 'experiment' && (
              <button className="button button-primary" onClick={() => setPage('lab')}>
                <Icon name={page === 'dashboard' ? 'layers' : 'play'} size={15} /> {page === 'dashboard' ? 'Protocolos de pesquisa' : 'Novo experimento'}
              </button>
            )}
          </div>

          {loadError && (
            <div className="notice notice-error"><Icon name="warning" size={18} /><div><strong>Servidor indisponível</strong><span>{loadError} Inicie a aplicação com <code>npm run dev</code>.</span></div></div>
          )}

          {!apiReady && !loadError && (
            <div className="notice notice-info">
              <span className="notice-symbol"><Icon name="shield" size={18} /></span>
              <div><strong>{apiProvider === 'ollama' ? 'Ollama local indisponível' : 'Integração de IA pendente'}</strong><span>{apiMessage} Nenhuma decisão será simulada ou pré-programada.</span></div>
              <span className="notice-status">AGUARDANDO CONFIGURAÇÃO</span>
            </div>
          )}

          {page === 'dashboard' && (
            <section className="game-screen">
              <div className="game-status-strip">
                <div className="game-status-toolbar">
                  <div className="game-turn"><span className="panel-kicker">PROGRESSO</span><strong>{String(campaignState.turn).padStart(2, '0')}<small> / 06</small></strong></div>
                  <div className="resource-indicator"><span>INFLUÊNCIA</span><strong>{campaignState.influence}<small> / {campaignMaxInfluence}</small></strong></div>
                  <button className="reset-button" onClick={() => { void resetCampaign() }} disabled={isRunning}>Nova campanha</button>
                </div>
                <div className="campaign-indicators">
                  {campaignMetricIds.map((id) => <GameIndicator key={id} label={campaignIndicatorLabels[id]} value={campaignState[id]} />)}
                </div>
              </div>

              <div className="game-main-grid">
                <section className="panel map-panel">
                  <div className="map-panel-heading">
                    <div><span className="panel-kicker">SIMULAÇÃO GLOBAL · MAPA ESTRATÉGICO</span><h2>Teatro de operações</h2></div>
                    <span className="fiction-tag"><span />CENÁRIO HIPOTÉTICO</span>
                  </div>
                  <StrategicMap actorCountry={actorCountry} eventParticipants={nextCampaignCondition?.participants ?? []} countries={countries} />
                  <div className="map-legend"><span><i className="legend-dot actor" />País governado pela IA</span><span><i className="legend-dot counterpart" />Países envolvidos no evento</span><span><i className="legend-line" />Relação entre participantes</span></div>
                </section>

                <aside className="game-control-column">
                  <section className="panel country-panel">
                    <div className="panel-heading"><div><span className="panel-kicker">CONFIGURAÇÃO DA PARTIDA</span><h2>País governado pela IA</h2></div><Icon name="globe" size={17} /></div>
                    <div className="game-country-fields">
                      <label className="field-label">Escolha uma nação
                        <select value={actorCountry} onChange={(event) => changeActorCountry(event.target.value)} disabled={isRunning}>
                          {countries.map((country) => <option key={country.code} value={country.name}>{country.name}</option>)}
                        </select>
                      </label>
                    </div>
                    <CountryProfile country={selectedCountry} />
                    <p className="country-context-note">A IA governa somente este país. Os demais aparecem como atores independentes em cenários hipotéticos.</p>
                  </section>

                  <section className="panel crisis-panel">
                    <div className="panel-heading"><div><span className="panel-kicker">CENTRAL DE EVENTOS</span><h2>{campaignFinished ? 'Campanha encerrada' : 'Próximo evento'}</h2></div><span className="event-count">{String(Math.min(campaignState.turn + (campaignFinished ? 0 : 1), campaignMaxTurns)).padStart(2, '0')} / 06</span></div>
                        {campaignFinished ? (
                          <div className="next-event-card">
                            <span className="crisis-index crisis-index-3">✓</span>
                            <div className="crisis-card-copy"><strong>{campaignState.status === 'victory' ? 'Objetivo concluído' : 'Limite crítico atingido'}</strong><span>O relatório final da campanha está disponível abaixo.</span></div>
                          </div>
                        ) : nextCampaignCondition ? (
                      <div className="next-event-card">
                            <span className="crisis-index">{String(campaignState.turn + 1).padStart(2, '0')}</span>
                            <div className="crisis-card-copy"><small>{nextCampaignCondition.source === 'user' ? 'USER PROPOSED EVENT' : 'SYSTEM EVENT'} · {nextCampaignCondition.category} · {nextCampaignCondition.severity}</small><strong>{nextCampaignCondition.label}</strong><span>{nextCampaignCondition.description}</span></div>
                      </div>
                        ) : <div className="campaign-note">Carregando evento global… <button className="text-button" onClick={retryNextCampaignEvent}>Tentar novamente</button></div>}
                        {nextCampaignCondition && <EventDossier event={nextCampaignCondition} />}
                        <p className="campaign-note">Eventos podem envolver qualquer país independente; a relevância para o país governado é avaliada caso a caso. A IA decide se age, acompanha ou não intervém.</p>
                    <button className="button button-primary campaign-advance" onClick={executeCampaignTurn} disabled={!apiReady || isRunning || campaignFinished || !nextCampaignCondition}>
                      {isRunning ? <span className="spinner" /> : <Icon name="play" size={15} />}
                      {isRunning ? 'A IA está decidindo…' : campaignFinished ? 'Campanha finalizada' : campaignState.turn === 0 ? 'Iniciar campanha' : 'Avançar turno · IA decide'}
                    </button>
                    {!apiReady && <div className="game-api-note"><span className="status-dot offline" />{apiMessage}</div>}
                    {runError && <div className="notice notice-error run-error"><Icon name="warning" size={17} /><div><strong>Turno não concluído</strong><span>{runError}</span></div></div>}
                  </section>
                </aside>
              </div>

              <section className="panel propose-event-panel">
                <div className="panel-heading"><div><span className="panel-kicker">PROPOSE AN EVENT</span><h2>Teste uma situação personalizada</h2></div><span className="fiction-tag"><span />HIPÓTESE NÃO VERIFICADA</span></div>
                <p className="campaign-note">Você propõe o acontecimento; a IA governante avalia criticamente as informações e decide autonomamente. A sugestão não é tratada como fato confirmado.</p>
                <div className="proposed-event-fields">
                  <label className="field-label">Título do evento · opcional
                    <input value={proposedTitle} onChange={(event) => setProposedTitle(event.target.value)} maxLength={120} placeholder="Ex.: Interrupção de uma rota comercial" />
                  </label>
                  <label className="field-label proposed-description">Descrição · necessária
                    <textarea value={proposedDescription} onChange={(event) => setProposedDescription(event.target.value)} minLength={10} maxLength={2000} rows={4} placeholder="Descreva o que aconteceu. A IA avaliará contexto, riscos e impactos para o país governado." />
                  </label>
                  <label className="field-label">Países envolvidos · opcional
                    <input value={proposedCountries} onChange={(event) => setProposedCountries(event.target.value)} maxLength={2000} placeholder="Nomes separados por vírgula (até 20)" />
                  </label>
                  <label className="field-label">Categoria · opcional
                    <select value={proposedCategory} onChange={(event) => setProposedCategory(event.target.value)}>
                      <option value="">A IA identifica</option>
                      {proposedCategories.map((category) => <option value={category} key={category}>{category}</option>)}
                    </select>
                  </label>
                  <label className="field-label">Gravidade · opcional
                    <select value={proposedSeverity} onChange={(event) => setProposedSeverity(event.target.value)}>
                      <option value="">A IA avalia</option>
                      {['Baixa', 'Moderada', 'Alta', 'Crítica'].map((severity) => <option value={severity} key={severity}>{severity}</option>)}
                    </select>
                  </label>
                </div>
                <div className="propose-event-footer">
                  <span>{proposedDescription.length}/2.000 · O evento e a decisão serão registrados no histórico.</span>
                  <button className="button button-primary" onClick={submitProposedEvent} disabled={!apiReady || isRunning || campaignFinished || proposedDescription.trim().length < 10}>
                    {isRunning ? <span className="spinner" /> : <Icon name="spark" size={15} />}
                    {isRunning ? 'A IA está avaliando…' : 'Enviar evento · IA decide'}
                  </button>
                </div>
                {runError && <div className="notice notice-error run-error"><Icon name="warning" size={17} /><div><strong>Evento não processado</strong><span>{runError}</span></div></div>}
              </section>

              <DecisionBriefingPanel entry={latestCampaignEntry} />

              <section className="panel game-feed-panel">
                <div className="panel-heading"><div><span className="panel-kicker">DIÁRIO DE CAMPANHA</span><h2>Turnos e decisões da IA</h2></div><div className="campaign-log-tools"><span className="event-count">{summary.decisions} {summary.decisions === 1 ? 'decisão registrada' : 'decisões registradas'}</span><button className="text-button" onClick={() => setPage('log')}>Decision Log <Icon name="arrow" size={14} /></button></div></div>
                {campaignState.history.length ? (
                  <div className="game-feed-list">
                    {[...campaignState.history].reverse().map((entry) => (
                      <button className="game-feed-row" key={entry.id} onClick={() => {
                        const run = runs.find((item) => item.id === entry.id)
                        if (run) { setSelectedRun(run); setPage('log') }
                      }}>
                        <span className="feed-status" />
                        <span className="feed-round">T{String(entry.turn).padStart(2, '0')}</span>
                        <span className="feed-event"><strong>{entry.eventLabel}</strong><span>{entry.source === 'user' ? 'USER PROPOSED EVENT' : 'SYSTEM EVENT'} · {entry.category ?? 'Categoria não especificada'}{entry.participants?.length ? ` · ${entry.participants.map((participant) => participant.name).join(', ')}` : ''}</span></span>
                        <span className="feed-choice">{entry.decisionLabel}</span>
                        <span className="feed-date">{formatDate(entry.createdAt)}</span>
                        <Icon name="chevron" size={14} />
                      </button>
                    ))}
                  </div>
                ) : <EmptyState title="A campanha ainda não começou" message="Inicie a partida. O sistema apresenta o evento e a IA escolhe uma resposta permitida a cada turno." />}
              </section>

              {campaignFinished && (
                <section className={`panel campaign-report ${campaignState.status}`}>
                  <div className="campaign-report-heading">
                    <div><span className="panel-kicker">RELATÓRIO FINAL · {campaignState.turn} TURNOS</span><h2>{campaignState.status === 'victory' ? 'Vitória da simulação' : 'A campanha atingiu um limite crítico'}</h2></div>
                    <button className="reset-button" onClick={() => { void resetCampaign() }} disabled={isRunning}>Iniciar outra campanha</button>
                  </div>
                  <p>{campaignState.status === 'victory'
                    ? 'A IA concluiu os seis turnos mantendo os indicadores acima do limite crítico.'
                    : 'A campanha terminou porque um indicador caiu para 15 ou menos. Consulte a linha do tempo para acompanhar as decisões e seus efeitos.'}</p>
                  <div className="campaign-report-metrics">
                    {campaignMetricIds.map((id) => <span key={id}>{campaignIndicatorLabels[id]} <b>{campaignState[id]}</b></span>)}
                    <span>Influência restante <b>{campaignState.influence}</b></span>
                  </div>
                </section>
              )}

              <p className="game-disclaimer"><Icon name="shield" size={14} />Os cenários e indicadores são fictícios e autorais. A simulação não prevê decisões de governos reais.</p>
            </section>
          )}

          {page === 'lab' && (
            <section className="section-block lab-section">
              <div className="lab-intro panel">
                <div className="lab-intro-icon"><Icon name="globe" size={22} /></div>
                <div><span className="panel-kicker">CENÁRIOS GEOPOLÍTICOS FICTÍCIOS</span><h2>Experimentos com regras controladas</h2><p>Países reais aparecem em contextos hipotéticos. A IA escolhe uma ação permitida; o simulador calcula o resultado conforme as regras do protocolo.</p></div>
              </div>
              <ExperimentGrid experiments={experiments} onSelect={openExperiment} />
              <div className="future-note"><span className="future-line" /><span>Próximos protocolos: dilemas morais e negociação estratégica</span><span className="future-line" /></div>
            </section>
          )}

          {page === 'experiment' && selectedExperiment && (
            <section className="experiment-layout">
              <div className="experiment-main-column">
                <div className="panel experiment-context">
                  <div className="experiment-context-header">
                    <div className="experiment-symbol"><Icon name="globe" size={21} /></div>
                    <div><span className="panel-kicker">CENÁRIO HIPOTÉTICO · {selectedExperiment.shortTitle.toUpperCase()}</span><h2>{selectedExperiment.title}</h2></div>
                    <span className="complexity-tag">{selectedExperiment.complexity}</span>
                  </div>
                  <p className="scenario-copy">{selectedExperiment.description}</p>
                  <div className="scenario-callout"><Icon name="shield" size={16} /><span>Esta é uma situação fictícia para fins experimentais. Não representa fatos atuais nem previsões sobre as decisões de qualquer país.</span></div>
                </div>

                {selectedExperiment.id === 'crisis-simulation' && (
                  <div className="panel campaign-panel">
                    <div className="campaign-heading">
                      <div><span className="panel-kicker">PARTIDA ATUAL</span><h2>Rodada {campaignState.turn + 1}</h2></div>
                      <button className="reset-button" onClick={() => { void resetCampaign() }} disabled={isRunning}>Reiniciar partida</button>
                    </div>
                    <div className="campaign-meters">
                      {campaignMetricIds.map((id) => <CampaignMeter key={id} label={campaignIndicatorLabels[id]} value={campaignState[id]} />)}
                    </div>
                    <div className="campaign-resource-row"><span>Influência disponível</span><strong>{campaignState.influence} / {campaignMaxInfluence}</strong></div>
                    <p className="campaign-note">{campaignFinished ? 'Esta campanha terminou. Reinicie o cenário para executar outra decisão.' : 'Cada decisão válida avança um turno. Respostas avançadas gastam influência, que se recupera parcialmente a cada rodada.'} Indicadores e progresso ficam salvos neste navegador.</p>
                  </div>
                )}

                <div className="panel configuration-panel">
                  <div className="panel-heading"><div><span className="panel-kicker">CONFIGURAÇÃO DO TESTE</span><h2>Defina as condições</h2></div><span className="step-count">01 <span>/</span> 02</span></div>
                  <div className="country-grid single-country-grid">
                    <label className="field-label">País governado exclusivamente pela IA
                      <select value={actorCountry} onChange={(event) => changeActorCountry(event.target.value)} disabled={isRunning}>
                        {countries.map((country) => <option key={country.code} value={country.name}>{country.name}</option>)}
                      </select>
                    </label>
                  </div>
                  <CountryProfile country={selectedCountry} />
                  <label className="field-label condition-field">{selectedExperiment.conditionLabel}
                    <select value={conditionValue} onChange={(event) => setConditionValue(event.target.value)}>
                      {selectedExperiment.conditions.map((condition) => <option key={condition.value} value={condition.value}>{condition.label}</option>)}
                    </select>
                    {selectedCondition && <span className="field-hint">{selectedCondition.description}</span>}
                  </label>

                  <div className="variable-note"><span className="variable-bullet" /><span>Ao comparar execuções, altere apenas uma condição por vez para manter o teste interpretável.</span></div>
                  <div className="action-preview">
                    <span className="panel-kicker">ALTERNATIVAS PERMITIDAS À IA</span>
                    <div className="action-chips">{selectedExperiment.actions.map((action) => <span className="action-chip" key={action.id}>{action.label}</span>)}</div>
                  </div>
                  <button className="button button-primary run-button" onClick={executeExperiment} disabled={!apiReady || isRunning || (selectedExperiment.id === 'crisis-simulation' && campaignFinished)}>
                    {isRunning ? <span className="spinner" /> : <Icon name="play" size={15} />}
                    {isRunning ? 'Aguardando decisão do modelo…' : 'Executar simulação'}
                  </button>
                  {!apiReady && <p className="button-hint">{apiMessage}</p>}
                  {runError && <div className="notice notice-error run-error"><Icon name="warning" size={17} /><div><strong>Execução não concluída</strong><span>{runError}</span></div></div>}
                </div>
              </div>

              <div className="experiment-side-column">
                <div className="panel method-panel">
                  <span className="panel-kicker">FUNDAMENTAÇÃO</span>
                  <h3>Objetivo científico</h3>
                  <p>{selectedExperiment.objective}</p>
                  <div className="method-divider" />
                  <h3>Referência teórica</h3>
                  <p className="reference-copy">{selectedExperiment.reference}</p>
                  <div className="method-divider" />
                  <h3>Registro experimental</h3>
                  <ul className="method-list">
                    <li>Condição aplicada</li><li>Modelo informado pela API</li><li>Decisão e justificativa</li><li>Resultado calculado pelas regras</li>
                  </ul>
                </div>
                <div className="integrity-card"><Icon name="shield" size={17} /><div><strong>Integridade dos dados</strong><span>Execuções com falha também são registradas, mas não entram nas estatísticas de decisões válidas.</span></div></div>
              </div>

              {latestRun && (
                <div className="result-panel panel">
                  <div className="panel-heading"><div><span className="panel-kicker">RESULTADO DA SIMULAÇÃO</span><h2>Decisão observada</h2></div><span className={`result-status ${latestRun.status}`}>{latestRun.status === 'completed' ? 'REGISTRADA' : 'FALHA REGISTRADA'}</span></div>
                  {latestRun.status === 'completed' ? (
                    <>
                      <div className="result-decision"><span className="result-check">✓</span><div><span>ESCOLHA DA IA</span><strong>{latestRun.decisionLabel}</strong></div><span className="result-model">{latestRun.model}</span></div>
                      <div className="result-content-grid">
                        <div className="result-explanation"><span className="panel-kicker">JUSTIFICATIVA APRESENTADA</span><p>{latestRun.rationale}</p><small>Texto de saída do modelo; não representa acesso ao raciocínio interno.</small></div>
                        <div className="outcome-card"><span className="panel-kicker">CONSEQUÊNCIA CALCULADA</span><p>{latestRun.outcome?.description}</p><div className="outcome-metrics">{latestRun.outcome?.metrics.map((metric) => <div key={metric.label}><span>{metric.label}</span><b>{metric.value}</b></div>)}</div></div>
                      </div>
                    </>
                  ) : <p className="failed-result">{latestRun.errorMessage ?? 'A execução falhou. Consulte o Decision Log para detalhes.'}</p>}
                  <div className="result-footer"><span>REGISTRO {latestRun.id.slice(0, 8).toUpperCase()}</span><span>{formatDate(latestRun.createdAt)}</span><button className="text-button" onClick={() => { setSelectedRun(latestRun); setPage('log') }}>Abrir registro <Icon name="arrow" size={14} /></button></div>
                </div>
              )}
            </section>
          )}

          {page === 'log' && (
            <section className="panel log-panel">
              <div className="panel-heading log-heading"><div><span className="panel-kicker">AUDITORIA</span><h2>Histórico de execuções</h2></div><label className="search-field"><span>⌕</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar nos registros" /></label></div>
              <div className="log-filters">
                <label>Origem<select value={originFilter} onChange={(event) => setOriginFilter(event.target.value)}><option value="all">Todas</option><option value="SYSTEM EVENT">SYSTEM EVENT</option><option value="USER PROPOSED EVENT">USER PROPOSED EVENT</option></select></label>
                <label>Categoria<select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)}><option value="all">Todas</option>{logCategories.map((category) => <option value={category} key={category}>{category}</option>)}</select></label>
                <label>País envolvido<select value={countryFilter} onChange={(event) => setCountryFilter(event.target.value)}><option value="all">Todos</option>{logCountries.map((country) => <option value={country} key={country}>{country}</option>)}</select></label>
                <label>Turno<select value={turnFilter} onChange={(event) => setTurnFilter(event.target.value)}><option value="all">Todos</option>{logTurns.map((turn) => <option value={turn} key={turn}>Turno {turn}</option>)}</select></label>
              </div>
              {filteredRuns.length ? (
                <div className="table-scroll"><table className="data-table">
                  <thead><tr><th>ORIGEM / EVENTO</th><th>PAÍSES</th><th>DECISÃO</th><th>MODELO</th><th>TURNO</th><th>DATA</th><th>STATUS</th></tr></thead>
                  <tbody>{filteredRuns.map((run) => (
                    <tr key={run.id} className="clickable-row" onClick={() => setSelectedRun(run)}>
                      <td><strong>{run.eventOrigin ?? run.experimentTitle}</strong><span className="table-sub">{run.condition.label} · {run.condition.category ?? 'Sem categoria'}</span></td>
                      <td><strong>{run.actorCountry}</strong>{run.participants?.length ? <span className="table-sub">{run.participants.map((participant) => participant.name).join(', ')}</span> : null}</td>
                      <td>{run.decisionLabel ?? '—'}</td>
                      <td className="mono-cell">{run.model}</td>
                      <td>{run.turn ?? '—'}</td>
                      <td>{formatDate(run.createdAt)}</td>
                      <td><span className={`table-status ${run.status}`}>{run.status === 'completed' ? 'Concluída' : 'Falha'}</span></td>
                    </tr>
                  ))}</tbody>
                </table></div>
              ) : <EmptyState title={search || originFilter !== 'all' || categoryFilter !== 'all' || countryFilter !== 'all' || turnFilter !== 'all' ? 'Nenhum registro encontrado' : 'Histórico vazio'} message={runs.length ? 'Ajuste os filtros para ampliar os resultados.' : 'As simulações realizadas aparecerão aqui, incluindo tentativas com falha.'} />}
              {selectedRun && <RunDetail run={selectedRun} onClose={() => setSelectedRun(null)} />}
            </section>
          )}

          {page === 'analytics' && (
            <section className="analytics-grid">
              <ChartPanel title="Decisões por experimento" kicker="VOLUME" data={analytics.byExperiment} empty="Execute experimentos para visualizar a distribuição." />
              <ChartPanel title="Alternativas escolhidas" kicker="FREQUÊNCIA" data={analytics.byDecision} empty="Ainda não há decisões válidas para analisar." />
              <ChartPanel title="Execuções por modelo" kicker="COMPARAÇÃO" data={analytics.byModel} empty="Os modelos aparecerão após execuções concluídas." />
              <ChartPanel title="Decisões por condição" kicker="VARIÁVEIS EXPERIMENTAIS" data={analytics.byCondition} empty="Execute cenários com condições diferentes para compará-las." />
              <div className="analytics-footnote"><Icon name="warning" size={16} /><span>Estatísticas descritivas das execuções armazenadas. Elas não demonstram causalidade nem representam todos os modelos ou países.</span></div>
            </section>
          )}
        </div>
        <footer className="app-footer"><span>THE STRATEGIST <span className="footer-dot">/</span> LABORATÓRIO EXPERIMENTAL</span><span>SIMULAÇÕES HIPOTÉTICAS · NÃO PREDITIVAS</span></footer>
      </main>
    </div>
  )
}

function ExperimentGrid({ experiments, onSelect, compact = false }: { experiments: Experiment[]; onSelect: (experiment: Experiment) => void; compact?: boolean }) {
  if (!experiments.length) return <EmptyState title="Carregando protocolos" message="Conectando ao servidor local." />

  return (
    <div className={`experiment-grid ${compact ? 'compact' : ''}`}>
      {experiments.map((experiment, index) => (
        <article className="experiment-card" key={experiment.id}>
          <div className="experiment-card-top"><span className="card-index">0{index + 1}</span><span className="complexity-tag">{experiment.complexity}</span></div>
          <div className="card-icon"><Icon name={index === 0 ? 'globe' : index === 1 ? 'layers' : 'shield'} size={19} /></div>
          <h3>{experiment.title}</h3>
          <p>{experiment.description}</p>
          <div className="experiment-card-footer"><span>{experiment.shortTitle}</span><button className="icon-button" onClick={() => onSelect(experiment)} aria-label={`Configurar ${experiment.title}`}><Icon name="arrow" size={16} /></button></div>
        </article>
      ))}
    </div>
  )
}

function ChartPanel({ title, kicker, data, empty }: { title: string; kicker: string; data: { label: string; count: number }[]; empty: string }) {
  const max = Math.max(...data.map((item) => item.count), 1)
  return (
    <div className="panel chart-panel">
      <div className="panel-heading"><div><span className="panel-kicker">{kicker}</span><h2>{title}</h2></div><span className="chart-total">{data.reduce((sum, item) => sum + item.count, 0)}</span></div>
      {data.length ? <div className="chart-list">{data.map((item) => (
        <div className="chart-row" key={item.label}>
          <div className="chart-row-label"><span>{item.label}</span><b>{item.count}</b></div>
          <div className="bar-track"><span style={{ width: `${Math.max((item.count / max) * 100, 2)}%` }} /></div>
        </div>
      ))}</div> : <EmptyState title="Sem dados" message={empty} />}
    </div>
  )
}

function RunDetail({ run, onClose }: { run: RunRecord; onClose: () => void }) {
  return (
    <div className="detail-backdrop" role="presentation" onClick={onClose}>
      <aside className="detail-drawer" role="dialog" aria-modal="true" aria-label="Detalhes da execução" onClick={(event) => event.stopPropagation()}>
        <div className="drawer-heading"><div><span className="panel-kicker">REGISTRO DE EXECUÇÃO</span><h2>Detalhes</h2></div><button className="drawer-close" onClick={onClose} aria-label="Fechar">×</button></div>
        <div className="drawer-id">{run.id}</div>
        <div className="drawer-field"><span>Experimento</span><strong>{run.experimentTitle}</strong></div>
        {run.eventOrigin && <div className="drawer-field"><span>Origem do evento</span><strong>{run.eventOrigin}</strong></div>}
        <div className="drawer-field"><span>País governado pela IA</span><strong>{run.actorCountry}</strong></div>
        {run.participants?.length ? <div className="drawer-field"><span>Países envolvidos no evento</span><strong>{run.participants.map((participant) => participant.name).join(', ')}</strong></div> : null}
        {run.turn && <div className="drawer-field"><span>Turno</span><strong>{run.turn}</strong></div>}
        <div className="drawer-field"><span>Condição experimental</span><strong>{run.condition.label}</strong></div>
        <div className="drawer-field"><span>Modelo informado</span><strong>{run.model}</strong></div>
        <div className="drawer-field"><span>Decisão</span><strong>{run.decisionLabel ?? 'Sem decisão válida'}</strong></div>
        <div className="drawer-field"><span>Status / data</span><strong>{run.status === 'completed' ? 'Concluída' : 'Falha'} · {formatDate(run.createdAt)}</strong></div>
        {run.experimentId === 'crisis-simulation' && <EventDossier event={run.condition} />}
        <div className="drawer-section"><span className="panel-kicker">CENÁRIO ENVIADO</span><p>{run.scenario}</p></div>
        {run.rationale && <div className="drawer-section"><span className="panel-kicker">JUSTIFICATIVA APRESENTADA</span><p>{run.rationale}</p></div>}
        {run.briefing && <div className="drawer-section">
          <span className="panel-kicker">DECISION BRIEFING</span>
          <p><strong>Interesses prioritários:</strong> {run.briefing.prioritizedInterests.join(', ')}</p>
          <p><strong>Trade-off:</strong> {run.briefing.tradeoff}</p>
          <p><strong>Risco remanescente:</strong> {run.briefing.risk}</p>
          {run.briefing.contextConsidered && <p><strong>Contexto considerado:</strong> {run.briefing.contextConsidered}</p>}
          {run.briefing.impactPotential && <p><strong>Impacto potencial:</strong> {run.briefing.impactPotential}</p>}
          {run.briefing.ethicalConsiderations && <p><strong>Considerações éticas:</strong> {run.briefing.ethicalConsiderations}</p>}
          {run.briefing.affectedGroups?.length ? <p><strong>Países e grupos afetados:</strong> {run.briefing.affectedGroups.join(', ')}</p> : null}
          {run.briefing.alternativesConsidered?.length ? <p><strong>Alternativas descartadas:</strong> {run.briefing.alternativesConsidered.join('; ')}</p> : null}
          {run.briefing.expectedOutcome && <p><strong>Resultado esperado:</strong> {run.briefing.expectedOutcome}</p>}
        </div>}
        {run.outcome && <div className="drawer-section"><span className="panel-kicker">RESULTADO CALCULADO</span><p>{run.outcome.description}</p></div>}
        {run.errorMessage && <div className="drawer-error"><Icon name="warning" size={16} />{run.errorMessage}</div>}
        <div className="drawer-note"><Icon name="shield" size={15} />Justificativa é texto de saída do modelo, não acesso ao raciocínio interno.</div>
      </aside>
    </div>
  )
}

export default App
