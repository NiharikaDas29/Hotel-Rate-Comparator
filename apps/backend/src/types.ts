export interface HotelSearchInput {
  city: string;
  checkIn: string;
  checkOut: string;
}

export interface SupplierHotel {
  hotelId: string;
  name: string;
  price: number;
}

export type SupplierName = 'Supplier A' | 'Supplier B';

export interface HotelOffer extends SupplierHotel {
  supplier: SupplierName;
}

export type HotelSearchResult =
  | { status: 'found'; offer: HotelOffer }
  | { status: 'empty' }
  | { status: 'error'; message: string };
