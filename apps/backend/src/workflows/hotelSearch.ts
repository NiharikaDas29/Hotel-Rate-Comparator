import {
  CancellationScope,
  proxyActivities
} from '@temporalio/workflow';
import type * as activities from '../activities/suppliers';
import { findCheapestOffer } from '../domain/compareHotels';
import type {
  HotelSearchInput,
  HotelSearchResult,
  SupplierHotel
} from '../types';

const { fetchSupplierA, fetchSupplierB } = proxyActivities<typeof activities>({
  startToCloseTimeout: '5 seconds',
  scheduleToCloseTimeout: '6 seconds',
  retry: {
    initialInterval: '100 milliseconds',
    backoffCoefficient: 1,
    maximumInterval: '1 second',
    maximumAttempts: 3
  }
});

export async function hotelSearchWorkflow(
  input: HotelSearchInput
): Promise<HotelSearchResult> {
  const supplierResults = await Promise.race([
    Promise.allSettled([
      fetchSupplierA(input),
      fetchSupplierB(input)
    ]),
    CancellationScope.current().cancelRequested
  ]);

  const [supplierAResult, supplierBResult] = supplierResults;
  if (supplierAResult.status === 'rejected' && supplierBResult.status === 'rejected') {
    return { status: 'error', message: 'All hotel suppliers failed.' };
  }

  const supplierAHotels = fulfilledValue(supplierAResult);
  const supplierBHotels = fulfilledValue(supplierBResult);
  const offer = findCheapestOffer(supplierAHotels, supplierBHotels);

  return offer ? { status: 'found', offer } : { status: 'empty' };
}

function fulfilledValue(
  result: PromiseSettledResult<SupplierHotel[]>
): SupplierHotel[] {
  return result.status === 'fulfilled' ? result.value : [];
}
