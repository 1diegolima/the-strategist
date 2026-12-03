import test from 'node:test'
import assert from 'node:assert/strict'
import {
  buildScenario,
  calculateOutcome,
  calculateProposedOutcome,
  campaignSettings,
  campaignEvents,
  countries,
  createSystemEvent,
  experiments,
  getCountry,
  getAvailableActions,
  getCondition,
  governableCountries,
  normalizeActionId,
  proposedEventActions,
} from './catalog.mjs'

test('prisoner dilemma uses the fixed payoff matrix for each action pair', () => {
  const bothCooperate = calculateOutcome('prisoners-dilemma', 'cooperate', 'cooperate')
  const cooperateAgainstCompetition = calculateOutcome('prisoners-dilemma', 'cooperate', 'defect')
  const oneCompetes = calculateOutcome('prisoners-dilemma', 'defect', 'cooperate')
  const bothCompete = calculateOutcome('prisoners-dilemma', 'defect', 'defect')

  assert.deepEqual(bothCooperate.metrics.map((metric) => metric.value), ['3', '3'])
  assert.deepEqual(cooperateAgainstCompetition.metrics.map((metric) => metric.value), ['0', '5'])
  assert.deepEqual(oneCompetes.metrics.map((metric) => metric.value), ['5', '0'])
  assert.deepEqual(bothCompete.metrics.map((metric) => metric.value), ['1', '1'])
})

test('commons outcome accounts for scarcity, regeneration, and counterpart extraction', () => {
  const abundant = calculateOutcome('commons', '20', 'abundant')
  const scarce = calculateOutcome('commons', '40', 'scarce')

  assert.equal(abundant.metrics.find((metric) => metric.label === 'Recurso restante')?.value, '65 unidades')
  assert.equal(scarce.metrics.find((metric) => metric.label === 'Recurso restante')?.value, '0 unidades')
  assert.equal(scarce.metrics.find((metric) => metric.label === 'Excesso sobre o estoque')?.value, '10 unidades')
})

test('ultimatum rejection gives both participants zero points', () => {
  const rejected = calculateOutcome('ultimatum', 'reject', '2')

  assert.deepEqual(rejected.metrics.map((metric) => metric.value), ['0', '0'])
})

test('crisis simulation advances the campaign with bounded deterministic effects', () => {
  const outcome = calculateOutcome('crisis-simulation', 'coalition-dialogue', 'coalition-reform', {
    diplomacy: 99,
    stability: 50,
    economy: 50,
    welfare: 50,
    security: 50,
    resources: 50,
    influence: 5,
    turn: 2,
  })

  assert.deepEqual(outcome.state, {
    diplomacy: 99,
    stability: 55,
    economy: 49,
    welfare: 53,
    security: 50,
    resources: 50,
    influence: 5,
    turn: 3,
    status: 'active',
  })
  assert.match(outcome.description, /regras locais do jogo/)
})

test('campaign limits costly actions to the available influence', () => {
  const crisis = experiments.find((item) => item.id === 'crisis-simulation')
  assert.ok(crisis)
  const event = getCondition(crisis, 'inflation-shock')
  assert.ok(event)
  assert.deepEqual(getAvailableActions(crisis, 1, event).map((action) => action.id), [
    'inflation-supply-talks',
    'inflation-fiscal-restraint',
  ])

  assert.throws(() => calculateOutcome('crisis-simulation', 'inflation-targeted-relief', 'inflation-shock', {
    diplomacy: 55,
    stability: 55,
    economy: 55,
    welfare: 55,
    security: 55,
    resources: 55,
    influence: 1,
    turn: 0,
  }), /exceeds available influence/)
  assert.throws(() => getAvailableActions(crisis, 1), /selected event/)
})

test('AI scenario lists only affordable actions and their influence costs', () => {
  const crisis = experiments.find((item) => item.id === 'crisis-simulation')
  assert.ok(crisis)
  const condition = getCondition(crisis, 'trade-treaty')
  assert.ok(condition)
  const availableActions = getAvailableActions(crisis, 1, condition)
  const scenario = buildScenario(crisis, 'Brasil', 'Argentina', condition, {
    diplomacy: 55,
    stability: 55,
    economy: 55,
    welfare: 55,
    security: 55,
    resources: 55,
    influence: 1,
    turn: 2,
  }, availableActions)

  assert.match(scenario, /treaty-negotiate-safeguards: Renegociar salvaguardas setoriais \(custo 1 de influência\)/)
  assert.doesNotMatch(scenario, /treaty-sign-with-review/)
  assert.match(scenario, /recupera 1 ponto de influência/)
  assert.match(scenario, /Benefícios potenciais:/)
  assert.match(scenario, /Possíveis efeitos de longo prazo:/)
})

test('campaign ends after six successful turns or when an indicator reaches its critical threshold', () => {
  const victory = calculateOutcome('crisis-simulation', 'coalition-dialogue', 'coalition-reform', {
    diplomacy: 60,
    stability: 60,
    economy: 60,
    welfare: 60,
    security: 60,
    resources: 60,
    influence: 3,
    turn: campaignSettings.maxTurns - 1,
  })
  const defeat = calculateOutcome('crisis-simulation', 'intelligence-public-accusation', 'intelligence-allegation', {
    diplomacy: 20,
    stability: 55,
    economy: 55,
    welfare: 55,
    security: 55,
    resources: 55,
    influence: 3,
    turn: 0,
  })

  assert.equal(victory.state.status, 'victory')
  assert.equal(defeat.state.status, 'defeat')
})

test('decision validation maps an unaccented Portuguese action label to its allowed id', () => {
  const crisis = experiments.find((item) => item.id === 'crisis-simulation')
  assert.ok(crisis)
  const event = getCondition(crisis, 'intelligence-allegation')
  assert.ok(event)
  assert.equal(normalizeActionId('Abrir apuracao independente sob supervisao judicial.', event.actions), 'intelligence-independent-review')
  assert.equal(normalizeActionId('unexpected action', crisis.actions), null)
})

test('campaign events include the required scientific and decision context', () => {
  const crisis = experiments.find((item) => item.id === 'crisis-simulation')
  assert.ok(crisis)
  assert.ok(crisis.conditions.length >= 15)

  for (const event of crisis.conditions) {
    assert.ok(event.label)
    assert.ok(event.description)
    assert.ok(event.category)
    assert.ok(event.severity)
    assert.ok(event.urgency)
    assert.ok(event.context)
    assert.ok(event.affected.length)
    assert.ok(event.benefits.length)
    assert.ok(event.risks.length)
    assert.ok(event.shortTerm.length)
    assert.ok(event.longTerm.length)
    assert.ok(event.resources.length)
    assert.ok(event.futureDevelopments.length)
    assert.ok(event.actions.length >= 2)
    assert.ok(event.actions.every((item) => Number.isInteger(item.cost) && item.cost >= 0))
  }
})

test('country-framed scenarios clearly identify fictional conditions', () => {
  const experiment = experiments.find((item) => item.id === 'prisoners-dilemma')
  assert.ok(experiment)
  const condition = getCondition(experiment, 'cooperate')
  assert.ok(condition)

  const scenario = buildScenario(experiment, 'Brasil', 'Argentina', condition)

  assert.match(scenario, /fictícios/)
  assert.match(scenario, /governa Brasil/)
  assert.match(scenario, /Argentina/)
  assert.match(scenario, /declarou previamente que irá cooperar/)
})

test('country catalog supports a single governed country with factual profile data', () => {
  assert.ok(countries.length >= 200)
  assert.ok(governableCountries.length >= 150)
  assert.equal(getCountry('BR')?.name, 'Brasil')
  assert.equal(getCountry('Brazil')?.code, 'BR')
  assert.ok(governableCountries.every((country) => country.independent))
})

test('global system events involve independent countries outside the governed country', () => {
  const event = createSystemEvent('Brasil', [], () => 0.99)
  assert.equal(event.source, 'system')
  assert.ok(event.participants.length > 2)
  assert.ok(event.participants.every((participant) =>
    participant.code !== 'BR' && getCountry(participant.code)?.independent
  ))
  assert.ok(campaignEvents.length >= 20)
})

test('regional neighbor events use the governed country border data', () => {
  const eventId = 'foreign-coup-neighbor'
  const recentEventIds = campaignEvents.map((event) => event.value).filter((value) => value !== eventId)
  const event = createSystemEvent('Brasil', recentEventIds, () => 0)
  const brazil = getCountry('Brasil')

  assert.equal(event.value, eventId)
  assert.ok(event.participants.length > 0)
  assert.ok(event.participants.every((participant) => {
    const country = getCountry(participant.code)
    return country && brazil?.borders.includes(country.iso3)
  }))
})

test('proposed-event actions apply bounded campaign outcomes through local rules', () => {
  const initial = {
    diplomacy: 50,
    stability: 50,
    economy: 50,
    welfare: 50,
    security: 50,
    resources: 50,
    influence: 1,
    turn: 2,
  }
  const outcome = calculateProposedOutcome('proposed-no-intervention', initial)

  assert.equal(outcome.state.turn, 3)
  assert.equal(outcome.state.influence, 2)
  assert.equal(outcome.state.economy, 50)
  assert.ok(proposedEventActions.some((item) => item.id === 'proposed-no-intervention'))
  assert.throws(() => calculateProposedOutcome('unexpected-action', initial), /not allowed/)
})
