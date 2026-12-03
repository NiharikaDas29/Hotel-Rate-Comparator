import type { HotelOffer, SupplierHotel, SupplierName } from '../types';

export function findCheapestOffer(
  supplierAHotels: SupplierHotel[],
  supplierBHotels: SupplierHotel[]
): HotelOffer | null {
  const offers: HotelOffer[] = [
    ...supplierAHotels.map((hotel) => ({ ...hotel, supplier: 'Supplier A' as const })),
    ...supplierBHotels.map((hotel) => ({ ...hotel, supplier: 'Supplier B' as const }))
  ];

  if (offers.length === 0) {
    return null;
  }

  return offers.reduce((cheapest, offer) => {
    if (offer.price < cheapest.price) {
      return offer;
    }

    if (
      offer.price === cheapest.price &&
      supplierOrder(offer.supplier) < supplierOrder(cheapest.supplier)
    ) {
      return offer;
    }

    return cheapest;
  });
}

function supplierOrder(supplier: SupplierName): number {
  return supplier === 'Supplier A' ? 0 : 1;
}
