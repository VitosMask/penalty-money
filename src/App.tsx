export default function App() {
  return (
    <main className="game-screen">
      <header className="game-header">
        <span className="brand-ball">⚽</span>
        <h1>PENALTY <span>MONEY</span></h1>
      </header>
      <section className="stadium" aria-label="Penalty Money stadium">
        <div className="stadium-art">
          <img
            className="stadium-background"
            src="/penalty-money/Симметричный футбольный стадион с воротами.png"
            alt="Футбольный стадион с воротами, газоном и трибунами"
          />
          <svg className="match-ball" width="100" height="100" viewBox="0 0 100 100" role="img" aria-label="Футбольный мяч">
            <defs>
              <radialGradient id="ballLight" cx="32%" cy="24%" r="78%">
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="72%" stopColor="#f1f3f5" />
                <stop offset="100%" stopColor="#aeb6bf" />
              </radialGradient>
              <filter id="ballShadow" x="-60%" y="-60%" width="220%" height="240%">
                <feGaussianBlur stdDeviation="3" />
              </filter>
            </defs>
            <ellipse cx="51" cy="91" rx="29" ry="6" fill="#061322" opacity=".38" filter="url(#ballShadow)" />
            <circle cx="50" cy="47" r="39" fill="url(#ballLight)" stroke="#202832" strokeWidth="3" />
            <path d="M50 25 64 35 59 51 41 51 36 35Z" fill="#202832" />
            <path d="m50 8 13 4 1 11-14 2-14-2 1-11Z" fill="#202832" />
            <path d="m13 31 12-10 12 7-1 16-14 6-12-8Z" fill="#202832" />
            <path d="m75 28 12 11-3 15-15-3-7-16Z" fill="#202832" />
            <path d="m23 68 18-17 18 0 15 18-9 16-29 1Z" fill="#202832" />
            <path d="m36 12 14-4 14 4-1 11-13 2-14-2Z" fill="none" stroke="#202832" strokeWidth="2" opacity=".5" />
          </svg>
          <img
            className="goalkeeper"
            src="/penalty-money/Jalkapallomaalivahti%20valmis%20torjuntaan.png"
            alt="Вратарь в жёлтой форме"
          />
        </div>
      </section>
    </main>
  );
}