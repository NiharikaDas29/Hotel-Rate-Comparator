import { NativeConnection, Worker } from '@temporalio/worker';
import * as activities from './activities/suppliers';

async function runWorker(): Promise<void> {
  const connection = await NativeConnection.connect({
    address: process.env.TEMPORAL_ADDRESS ?? 'localhost:7233'
  });
  const worker = await Worker.create({
    connection,
    namespace: process.env.TEMPORAL_NAMESPACE ?? 'default',
    taskQueue: 'hotel-search',
    workflowsPath: require.resolve('./workflows'),
    activities
  });

  console.log('Temporal worker listening on task queue "hotel-search".');
  await worker.run();
}

runWorker().catch((error: unknown) => {
  console.error('Temporal worker failed:', error);
  process.exitCode = 1;
});
