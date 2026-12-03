import { findCheapestOffer } from './compareHotels';

const supplierA = [
  { hotelId: 'shared', name: 'Shared Hotel', price: 150 },
  { hotelId: 'a-only', name: 'A Hotel', price: 120 }
];
const supplierB = [
  { hotelId: 'shared', name: 'Shared Hotel', price: 100 },
  { hotelId: 'b-only', name: 'B Hotel', price: 120 }
];

describe('findCheapestOffer', () => {
  it('returns the cheapest hotel across both suppliers', () => {
    expect(findCheapestOffer(supplierA, supplierB)).toEqual({
      hotelId: 'shared',
      name: 'Shared Hotel',
      price: 100,
      supplier: 'Supplier B'
    });
  });

  it('returns Supplier A when its rate is lower', () => {
    expect(findCheapestOffer(
      [supplierA[1]],
      [{ ...supplierB[0], price: 130 }]
    )).toEqual({
      ...supplierA[1],
      supplier: 'Supplier A'
    });
  });

  it('breaks equal-price ties in favor of Supplier A', () => {
    expect(findCheapestOffer([supplierA[1]], [supplierB[1]])?.supplier).toBe('Supplier A');
  });

  it('returns null when both suppliers are empty', () => {
    expect(findCheapestOffer([], [])).toBeNull();
  });
});
