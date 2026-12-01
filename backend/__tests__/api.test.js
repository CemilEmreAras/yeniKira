const request = require('supertest')
const app = require('../api/index')

describe('API Health Check', () => {
  it('should return 200 for root endpoint', async () => {
    const res = await request(app).get('/')
    expect(res.statusCode).toBe(200)
    expect(res.body).toHaveProperty('message')
  })

  it('should handle 404 for unknown routes without echoing the request', async () => {
    const res = await request(app).get('/unknown-route')
    expect(res.statusCode).toBe(404)
    expect(res.body).toEqual({ error: 'Not found' })
  })
})

describe('CORS Headers', () => {
  it('should include CORS headers for an allowed origin', async () => {
    const res = await request(app).get('/').set('Origin', 'http://localhost:3000')
    expect(res.headers['access-control-allow-origin']).toBe('http://localhost:3000')
  })
})
