import assert from 'node:assert/strict'
import test from 'node:test'
import handler from '../api/[...path].mjs'
import nextEventHandler from '../api/events/next.mjs'
import { governableCountries } from './catalog.mjs'

function createResponse() {
  return {
    statusCode: 0,
    headers: {},
    writeHead(statusCode, headers) {
      this.statusCode = statusCode
      this.headers = headers
    },
    end(body) {
      this.body = JSON.parse(body)
    },
  }
}

test('Vercel API function serves experiment configuration', async () => {
  const response = createResponse()
  await handler({
    method: 'GET',
    url: '/api/experiments',
    headers: { host: 'localhost' },
  }, response)

  assert.equal(response.statusCode, 200)
  assert.ok(Array.isArray(response.body.experiments))
  assert.ok(Array.isArray(response.body.countries))
})

test('Vercel API function accepts an already-parsed JSON body', async () => {
  const response = createResponse()
  await handler({
    method: 'POST',
    url: '/api/events/next',
    headers: { host: 'localhost' },
    body: { actorCountry: governableCountries[0].code },
  }, response)

  assert.equal(response.statusCode, 200)
  assert.equal(typeof response.body.event, 'object')
})

test('Vercel nested event route serves the next event endpoint', async () => {
  const response = createResponse()
  await nextEventHandler({
    method: 'POST',
    url: '/api/events/next',
    headers: { host: 'localhost' },
    body: { actorCountry: governableCountries[0].code },
  }, response)

  assert.equal(response.statusCode, 200)
  assert.equal(typeof response.body.event, 'object')
})
