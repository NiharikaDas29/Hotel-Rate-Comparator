import { Context } from '@temporalio/activity';
import type { HotelSearchInput, SupplierHotel } from '../types';

interface SupplierConfig {
  name: string;
  url: string;
}

const supplierA: SupplierConfig = {
  name: 'Supplier A',
  url: process.env.SUPPLIER_A_URL ?? 'http://localhost:3001/supplierA/hotels'
};

const supplierB: SupplierConfig = {
  name: 'Supplier B',
  url: process.env.SUPPLIER_B_URL ?? 'http://localhost:3001/supplierB/hotels'
};

export async function fetchSupplierA(
  input: HotelSearchInput
): Promise<SupplierHotel[]> {
  return fetchHotels(supplierA, input);
}

export async function fetchSupplierB(
  input: HotelSearchInput
): Promise<SupplierHotel[]> {
  return fetchHotels(supplierB, input);
}

async function fetchHotels(
  supplier: SupplierConfig,
  input: HotelSearchInput
): Promise<SupplierHotel[]> {
  const url = new URL(supplier.url);
  url.searchParams.set('city', input.city);
  url.searchParams.set('checkIn', input.checkIn);
  url.searchParams.set('checkOut', input.checkOut);

  const response = await fetch(url, {
    signal: Context.current().cancellationSignal
  });

  if (!response.ok) {
    throw new Error(`${supplier.name} returned HTTP ${response.status}.`);
  }

  const hotels: unknown = await response.json();
  if (!Array.isArray(hotels) || !hotels.every(isSupplierHotel)) {
    throw new Error(`${supplier.name} returned an invalid hotel list.`);
  }

  return hotels;
}

function isSupplierHotel(value: unknown): value is SupplierHotel {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const hotel = value as Record<string, unknown>;
  return (
    typeof hotel.hotelId === 'string' &&
    typeof hotel.name === 'string' &&
    typeof hotel.price === 'number' &&
    Number.isFinite(hotel.price) &&
    hotel.price >= 0
  );
}
