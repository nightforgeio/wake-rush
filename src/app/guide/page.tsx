import Script from "next/script";
export default function Guide() {
  const slot = process.env.ADSENSE_SLOT;
  return (
    <main className="guide">
      <article>
        <a href="/">← Back to Wake Rush</a>
        <h1>Racing guide</h1>
        <h2>Read the water</h2>
        <p>
          Your powerboat accelerates automatically. Use A and D, the arrow keys,
          or hold the steering buttons to follow the course. Keep the boat
          between the striped buoys. Watch the next bend rather than the bow,
          and start turning before you reach it.
        </p>
        <h2>Beat the clock</h2>
        <p>
          Red crates and the edges slow you down. Aim for cyan boost pads to
          recover speed. Boosts can carry you into the next bend fast, so line
          up your exit before hitting a pad. Pause with Escape if you need a
          break.
        </p>
        <h2>Collect all 300 stars</h2>
        <p>
          Finish before time runs out for one star. Collect at least half the
          coins for another and avoid all collisions for a clean run bonus star.
          Replay courses from the map to improve your rating. Only your best
          star count per course contributes to the leaderboard.
        </p>
        <h2>Build your boat</h2>
        <p>
          Earn coins even on practice runs. Spend them on handling for tighter
          turns or engine speed to shave seconds off your finish. Visit Missions
          to claim gems, then unlock new paint in the garage.
        </p>
        <h2>Privacy</h2>
        <p>
          Progress stays in your browser. Your racer name, stars and completed
          level count are shared on the public scoreboard using a browser
          cookie. Avoid using your real name. When ads are enabled Google may
          use cookies and device information to deliver and measure ads.{" "}
          <a href="https://policies.google.com/technologies/partner-sites">
            Google data practices
          </a>
          .
        </p>
        {slot && /^\d+$/.test(slot) && (
          <aside>
            Advertisements
            <ins
              className="adsbygoogle"
              style={{ display: "block" }}
              data-ad-client="ca-pub-7346141027210206"
              data-ad-slot={slot}
              data-ad-format="auto"
              data-full-width-responsive="true"
            />
            <Script
              crossOrigin="anonymous"
              src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-7346141027210206"
            />
            <Script id="guide-ad">{`(window.adsbygoogle=window.adsbygoogle||[]).push({});`}</Script>
          </aside>
        )}
      </article>
    </main>
  );
}
