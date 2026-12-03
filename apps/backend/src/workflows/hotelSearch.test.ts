import { TestWorkflowEnvironment } from '@temporalio/testing';
import { Worker } from '@temporalio/worker';
import type { HotelSearchInput, HotelSearchResult, SupplierHotel } from '../types';
import { hotelSearchWorkflow } from './hotelSearch';

const input: HotelSearchInput = {
  city: 'Toronto',
  checkIn: '2026-07-01',
  checkOut: '2026-07-03'
};
const hotelA: SupplierHotel = { hotelId: 'a', name: 'Hotel A', price: 120 };
const hotelB: SupplierHotel = { hotelId: 'b', name: 'Hotel B', price: 100 };
let testEnv: TestWorkflowEnvironment;
let sequence = 0;

async function runWorkflow(
  fetchSupplierA: () => Promise<SupplierHotel[]>,
  fetchSupplierB: () => Promise<SupplierHotel[]>
): Promise<HotelSearchResult> {
  const taskQueue = `hotel-search-test-${sequence++}`;
  const worker = await Worker.create({
    connection: testEnv.nativeConnection,
    taskQueue,
    workflowsPath: require.resolve('./index'),
    activities: { fetchSupplierA, fetchSupplierB }
  });

  return worker.runUntil(
    testEnv.client.workflow.execute(hotelSearchWorkflow, {
      workflowId: `hotel-search-test-${sequence}`,
      taskQueue,
      args: [input]
    })
  );
}

beforeAll(async () => {
  testEnv = await TestWorkflowEnvironment.createTimeSkipping();
});

afterAll(async () => {
  await testEnv.teardown();
});

describe('hotelSearchWorkflow', () => {
  it('uses the available supplier when the other fails', async () => {
    const result = await runWorkflow(
      async () => {
        throw new Error('Supplier A unavailable');
      },
      async () => [hotelB]
    );

    expect(result).toEqual({
      status: 'found',
      offer: { ...hotelB, supplier: 'Supplier B' }
    });
  });

  it('returns an error when both suppliers fail', async () => {
    await expect(runWorkflow(
        async () => {
          throw new Error('Supplier A unavailable');
        },
        async () => {
          throw new Error('Supplier B unavailable');
        }
      )).resolves.toEqual({
      status: 'error',
      message: 'All hotel suppliers failed.'
    });
  });

  it('returns an empty result when both suppliers return no hotels', async () => {
    await expect(runWorkflow(async () => [], async () => [])).resolves.toEqual({
      status: 'empty'
    });
  });

  it('retries a supplier activity and succeeds on its third attempt', async () => {
    let attempts = 0;
    const result = await runWorkflow(
      async () => {
        attempts += 1;
        if (attempts < 3) {
          throw new Error('Temporary supplier error');
        }
        return [hotelA];
      },
      async () => []
    );

    expect(attempts).toBe(3);
    expect(result).toEqual({
      status: 'found',
      offer: { ...hotelA, supplier: 'Supplier A' }
    });
  });

  it('keeps the available result when the other supplier times out', async () => {
    const result = await runWorkflow(
      async () => {
        throw new Error('Supplier A timed out');
      },
      async () => [hotelB]
    );

    expect(result).toEqual({
      status: 'found',
      offer: { ...hotelB, supplier: 'Supplier B' }
    });
  });

  it('cancels the workflow when the client requests cancellation', async () => {
    const taskQueue = `hotel-search-cancel-${sequence++}`;
    const worker = await Worker.create({
      connection: testEnv.nativeConnection,
      taskQueue,
      workflowsPath: require.resolve('./index'),
      activities: {
        fetchSupplierA: async () => [hotelA],
        fetchSupplierB: async () => [hotelB]
      }
    });
    const workerRun = worker.run();

    try {
      const handle = await testEnv.client.workflow.start(hotelSearchWorkflow, {
        workflowId: `hotel-search-cancel-${sequence}`,
        taskQueue,
        args: [input]
      });
      await handle.cancel();
      await expect(handle.result()).rejects.toThrow();
    } finally {
      await worker.shutdown();
      await workerRun;
    }
  });
});
