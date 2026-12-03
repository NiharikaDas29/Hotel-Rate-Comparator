import { useState, type FormEvent } from 'react';

interface HotelOffer {
  hotelId: string;
  name: string;
  price: number;
  supplier: 'Supplier A' | 'Supplier B';
}

interface SearchError {
  error?: string;
}

function App() {
  const [city, setCity] = useState('');
  const [checkIn, setCheckIn] = useState('');
  const [checkOut, setCheckOut] = useState('');
  const [offer, setOffer] = useState<HotelOffer | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function searchHotels(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setOffer(null);
    setError('');

    try {
      const response = await fetch('/api/search-hotels', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ city, checkIn, checkOut })
      });
      const result = (await response.json()) as HotelOffer | SearchError;

      if (!response.ok) {
        setError('error' in result && result.error ? result.error : 'Search failed. Please try again.');
        return;
      }

      if (!('hotelId' in result)) {
        setError(result.error ?? 'Search failed. Please try again.');
        return;
      }
      setOffer(result);
    } catch {
      setError('Could not reach the hotel search service. Check that the backend is running.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="page-shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="StayCompare home">
          <span className="brand-mark" aria-hidden="true">S</span>
          <span>staycompare</span>
        </a>
        <span className="topbar-note">Find a better stay</span>
      </header>

      <section className="hero">
        <p className="eyebrow">A good trip starts here</p>
        <h1>Find your stay.<br /><span>Keep more for the trip.</span></h1>
        <p className="intro">Compare rates from trusted booking partners and find the best price for your next getaway.</p>
      </section>

      <section className="search-card" aria-labelledby="search-title">
        <div className="card-heading">
          <div>
            <p className="eyebrow">Hotel search</p>
            <h2 id="search-title">Where are you headed?</h2>
          </div>
          <span className="partner-count"><span /> 2 partners</span>
        </div>

        <form onSubmit={searchHotels}>
          <label className="field city-field">
            <span>Destination</span>
            <span className="input-wrap">
              <span className="field-icon" aria-hidden="true">⌖</span>
              <input
                autoComplete="address-level2"
                placeholder="City, e.g. Lisbon"
                required
                value={city}
                onChange={(event) => setCity(event.target.value)}
              />
            </span>
          </label>
          <label className="field">
            <span>Check in</span>
            <input
              type="date"
              required
              value={checkIn}
              onChange={(event) => setCheckIn(event.target.value)}
            />
          </label>
          <label className="field">
            <span>Check out</span>
            <input
              type="date"
              min={checkIn || undefined}
              required
              value={checkOut}
              onChange={(event) => setCheckOut(event.target.value)}
            />
          </label>
          <button type="submit" disabled={loading}>
            {loading ? <><span className="spinner" /> Comparing</> : <>Search stays <span aria-hidden="true">→</span></>}
          </button>
        </form>

        {loading && (
          <p className="status-message" role="status">Checking both partners for their best available rates…</p>
        )}
        {error && (
          <p className="status-message error-message" role="alert">{error}</p>
        )}
        {offer && (
          <section className="result-card" aria-live="polite">
            <div className="result-topline">
              <span className="best-rate"><span aria-hidden="true">✓</span> Best available rate</span>
              <span className="supplier-tag">{offer.supplier}</span>
            </div>
            <div className="result-details">
              <div>
                <h3>{offer.name}</h3>
                <p>{city} <span aria-hidden="true">·</span> {checkIn} to {checkOut}</p>
              </div>
              <p className="price"><span>$</span>{offer.price}<small> / night</small></p>
            </div>
          </section>
        )}
      </section>

      <footer>
        <span>Simple search. Smarter stays.</span>
        <span>Rates shown in USD</span>
      </footer>
    </main>
  );
}

export default App;
