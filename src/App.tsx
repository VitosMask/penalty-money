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
            className="match-ball"
            src="/penalty-money/%D0%A0%D0%B5%D0%B0%D0%BB%D0%B8%D1%81%D1%82%D0%B8%D1%87%D0%BD%D1%8B%D0%B9%20%D1%84%D1%83%D1%82%D0%B1%D0%BE%D0%BB%D1%8C%D0%BD%D1%8B%D0%B9%20%D0%BC%D1%8F%D1%87%20%D0%BD%D0%B0%20%D0%BF%D1%80%D0%BE%D0%B7%D1%80%D0%B0%D1%87%D0%BD%D0%BE%D0%BC%20%D1%84%D0%BE%D0%BD%D0%B5.png"
            alt="Футбольный мяч"
          />
          <img
            className="goalkeeper"
            src="/penalty-money/Jalkapallomaalivahti%20valmis%20torjuntaan.png"
            alt="Вратарь в жёлтой форме"
          />
          <img
            className="shooter"
            src="/penalty-money/Футболист%20в%20бело-зелёной%20форме%20%E2%84%9610.png"
            alt="Бьющий игрок номер 10"
          />
        </div>
      </section>
    </main>
  );
}
