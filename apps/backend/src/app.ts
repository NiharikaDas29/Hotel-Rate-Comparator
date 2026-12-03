import cors from 'cors';
import express, { type Request, type Response } from 'express';
import { randomUUID } from 'node:crypto';
import { Client, Connection, type WorkflowHandle } from '@temporalio/client';
import type { HotelSearchInput } from './types';
import { registerMockSupplierRoutes } from './suppliers/mockSuppliers';
import { hotelSearchWorkflow } from './workflows/hotelSearch';

const taskQueue = 'hotel-search';
let temporalClient: Promise<Client> | undefined;

export function createApp(): express.Express {
  const app = express();
  app.use(cors());
  app.use(express.json());
  registerMockSupplierRoutes(app);
  app.post('/api/search-hotels', searchHotels);
  return app;
}

async function searchHotels(req: Request, res: Response): Promise<void> {
  const input = parseSearchInput(req.body);
  if (!input) {
    res.status(400).json({
      error: 'Provide a city and valid check-in/check-out dates, with check-out after check-in.'
    });
    return;
  }

  let workflowHandle: WorkflowHandle<typeof hotelSearchWorkflow> | undefined;
  let clientDisconnected = false;
  const cancelWorkflow = (): void => {
    if (!res.writableEnded) {
      clientDisconnected = true;
      if (workflowHandle) {
        void workflowHandle.cancel().catch((error: unknown) => {
          console.error('Could not cancel hotel search workflow:', error);
        });
      }
    }
  };
  res.on('close', cancelWorkflow);

  try {
    const client = await getTemporalClient();
    workflowHandle = await client.workflow.start(hotelSearchWorkflow, {
      workflowId: `hotel-search-${randomUUID()}`,
      taskQueue,
      args: [input]
    });

    if (clientDisconnected) {
      await workflowHandle.cancel();
      return;
    }

    const result = await workflowHandle.result();
    if (res.writableEnded) {
      return;
    }
    if (result.status === 'error') {
      res.status(502).json({ error: result.message });
      return;
    }
    if (result.status === 'empty') {
      res.status(404).json({ error: 'No hotels found.' });
      return;
    }

    res.json(result.offer);
  } catch (error) {
    if (clientDisconnected) {
      return;
    }
    console.error('Hotel search failed:', error);
    res.status(500).json({ error: 'Hotel search could not be completed.' });
  } finally {
    res.off('close', cancelWorkflow);
  }
}

function parseSearchInput(value: unknown): HotelSearchInput | null {
  if (typeof value !== 'object' || value === null) {
    return null;
  }

  const body = value as Record<string, unknown>;
  if (
    typeof body.city !== 'string' ||
    typeof body.checkIn !== 'string' ||
    typeof body.checkOut !== 'string'
  ) {
    return null;
  }

  const city = body.city.trim();
  if (
    city.length === 0 ||
    !isDate(body.checkIn) ||
    !isDate(body.checkOut) ||
    body.checkOut <= body.checkIn
  ) {
    return null;
  }

  return { city, checkIn: body.checkIn, checkOut: body.checkOut };
}

function isDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

async function getTemporalClient(): Promise<Client> {
  if (!temporalClient) {
    temporalClient = Connection.connect({
      address: process.env.TEMPORAL_ADDRESS ?? 'localhost:7233'
    }).then((connection) => new Client({
      connection,
      namespace: process.env.TEMPORAL_NAMESPACE ?? 'default'
    })).catch((error: unknown) => {
      temporalClient = undefined;
      throw error;
    });
  }
  return temporalClient;
}
