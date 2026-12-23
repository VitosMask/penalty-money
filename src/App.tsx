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
          <img
            className="goalkeeper"
            src="/penalty-money/Вратарь%20в%20жёлтой%20форме.png"
            alt="Вратарь в жёлтой форме"
          />
        </div>
      </section>
    </main>
  );
}