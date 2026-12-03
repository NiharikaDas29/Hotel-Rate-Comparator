import request from 'supertest';
import { createApp } from './app';

describe('mock supplier endpoints and search validation', () => {
  const app = createApp();

  it('returns hotel lists from both mock suppliers', async () => {
    const [supplierA, supplierB] = await Promise.all([
      request(app).get('/supplierA/hotels'),
      request(app).get('/supplierB/hotels')
    ]);

    expect(supplierA.status).toBe(200);
    expect(supplierA.body[0]).toEqual({
      hotelId: 'harbor-grand',
      name: 'Harbor Grand Hotel',
      price: 220
    });
    expect(supplierB.status).toBe(200);
    expect(supplierB.body[0].price).toBe(210);
  });

  it('rejects invalid date ranges before contacting Temporal', async () => {
    const response = await request(app)
      .post('/api/search-hotels')
      .send({
        city: 'Toronto',
        checkIn: '2026-07-03',
        checkOut: '2026-07-01'
      });

    expect(response.status).toBe(400);
    expect(response.body.error).toMatch(/valid check-in\/check-out dates/i);
  });
});
