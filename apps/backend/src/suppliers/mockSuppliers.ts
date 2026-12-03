import type { Express, Request, Response } from 'express';
import type { SupplierHotel } from '../types';

type MockBehavior = 'normal' | 'empty' | 'error' | 'delay';

const supplierHotels: Record<'A' | 'B', SupplierHotel[]> = {
  A: [
    { hotelId: 'harbor-grand', name: 'Harbor Grand Hotel', price: 220 },
    { hotelId: 'city-center-inn', name: 'City Center Inn', price: 145 }
  ],
  B: [
    { hotelId: 'harbor-grand', name: 'Harbor Grand Hotel', price: 210 },
    { hotelId: 'city-center-inn', name: 'City Center Inn', price: 135 }
  ]
};

export function registerMockSupplierRoutes(app: Express): void {
  app.get('/supplierA/hotels', (req, res) => {
    void respondWithHotels(req, res, 'A').catch((error: unknown) => {
      sendSupplierError(res, error);
    });
  });
  app.get('/supplierB/hotels', (req, res) => {
    void respondWithHotels(req, res, 'B').catch((error: unknown) => {
      sendSupplierError(res, error);
    });
  });
}

function sendSupplierError(res: Response, error: unknown): void {
  console.error('Mock supplier failed:', error);
  if (!res.headersSent) {
    res.status(500).json({ error: 'Mock supplier could not return hotel rates.' });
  }
}

async function respondWithHotels(
  req: Request,
  res: Response,
  supplier: 'A' | 'B'
): Promise<void> {
  const behavior = configuredBehavior(supplier);
  if (behavior === 'error') {
    res.status(503).json({ error: `Supplier ${supplier} is unavailable.` });
    return;
  }
  if (behavior === 'empty') {
    res.json([]);
    return;
  }
  if (behavior === 'delay') {
    await delay(configuredDelay(supplier));
  }

  res.json(supplierHotels[supplier]);
}

function configuredBehavior(supplier: 'A' | 'B'): MockBehavior {
  const value = process.env[`SUPPLIER_${supplier}_BEHAVIOR`] ?? 'normal';
  if (value === 'normal' || value === 'empty' || value === 'error' || value === 'delay') {
    return value;
  }
  throw new Error(`Invalid SUPPLIER_${supplier}_BEHAVIOR: ${value}`);
}

function configuredDelay(supplier: 'A' | 'B'): number {
  const value = Number(process.env[`SUPPLIER_${supplier}_DELAY_MS`] ?? 0);
  if (!Number.isInteger(value) || value < 0) {
    throw new Error(`SUPPLIER_${supplier}_DELAY_MS must be a non-negative integer.`);
  }
  return value;
}

function delay(milliseconds: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}
