import { useEffect, useState } from "react";
import { fetchRecommendations } from "./api";
import { prepareItem } from "./planner";
import { PiecePhoto } from "./shared";
import { sentence } from "./util";

const MAX_THUMBS = 5;

function Needs({ items, styling }) {
  const { styleId, style } = styling;
  const [result, setResult] = useState({ key: null, picks: [], failed: false });
  const [attempt, setAttempt] = useState(0);
  const key = `${attempt}:${styleId || ""}:${items.map((i) => i.id).join()}`;

  useEffect(() => {
    const ctrl = new AbortController();
    fetchRecommendations(styleId, ctrl.signal)
      .then((picks) => setResult({ key, picks, failed: false }))
      .catch(() => {
        if (!ctrl.signal.aborted) setResult({ key, picks: [], failed: true });
      });
    return () => ctrl.abort();
  }, [key, styleId]);

  const loading = result.key !== key;
  return (
    <section className="needs" aria-labelledby="needs-title" aria-busy={loading}>
      <div>
        <h2 id="needs-title" className="home-h2">
          What your closet needs
        </h2>
        <p className="home-status">
          {style ? `Colors that would make your closet more ${style.label.toLowerCase()}` : "Colors that go with the most of what you own"}
        </p>
      </div>
      {result.failed && !loading ? (
        <div className="home-notice" role="alert">
          <p>Couldn’t work out your colors. Try again in a minute.</p>
          <button type="button" className="home-btn outline" onClick={() => setAttempt((n) => n + 1)}>
            Try again
          </button>
        </div>
      ) : loading && !result.picks.length ? (
        <div className="needs-list" aria-hidden>
          {[0, 1, 2, 3].map((i) => (
            <span key={i} className="needs-card skeleton" />
          ))}
        </div>
      ) : (
        <ul className={`needs-list ${loading ? "stale" : ""}`}>
          {result.picks.map((p) => {
            const matches = p.works_with
              .map((id) => items.find((i) => String(i.id) === String(id)))
              .filter(Boolean);
            const extra = matches.length - MAX_THUMBS;
            return (
              <li key={p.color} className="needs-card">
                <span className="needs-swatch" style={{ background: p.hex }} aria-hidden />
                <div className="needs-text">
                  <h3 className="needs-name">{sentence(`${p.color_name} ${p.piece}`)}</h3>
                  <p className="needs-reason">{p.reason}</p>
                  <div className="needs-thumbs" aria-hidden>
                    {matches.slice(0, MAX_THUMBS).map((item) => (
                      <span key={item.id} className="needs-thumb">
                        <PiecePhoto piece={prepareItem(item)} />
                      </span>
                    ))}
                    {extra > 0 && <span className="needs-more">+{extra}</span>}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

/** Style picker, and the colours to buy next. */
export default function StyleAdvisor({ items, styling }) {
  const { styles, status, styleId, style, setStyleId, reload } = styling;
  return (
    <div className="advisor">
      <section className="style-pick" aria-labelledby="style-title">
        <div>
          <h2 id="style-title" className="home-h2">
            Your style
          </h2>
          <p className="home-status">Outfits and plans lean towards the style you pick</p>
        </div>
        {status === "error" ? (
          <div className="home-notice" role="alert">
            <p>Couldn’t load the styles. Try again in a minute.</p>
            <button type="button" className="home-btn outline" onClick={reload}>
              Try again
            </button>
          </div>
        ) : status === "loading" && !styles.length ? (
          <p className="home-status" role="status">
            Matching your closet to styles…
          </p>
        ) : (
          <>
            <div className="style-chips" role="group" aria-label="Style">
              <button type="button" aria-pressed={!style} onClick={() => setStyleId(null)}>
                No set style
              </button>
              {styles.map((s) => (
                <button key={s.id} type="button" aria-pressed={styleId === s.id} onClick={() => setStyleId(s.id)}>
                  {s.label} <span className="style-match">{s.match}% match</span>
                </button>
              ))}
            </div>
            {style ? (
              <div className="style-about">
                <p>{style.description}</p>
                <ul className="style-palette" aria-label={`${style.label} colors`}>
                  {style.palette.map((c) => (
                    <li key={c.name}>
                      <span style={{ background: c.hex }} aria-hidden />
                      {sentence(c.name)}
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <p className="style-about">
                Your closet is closest to <strong>{styles[0]?.label.toLowerCase()}</strong> right now.
              </p>
            )}
          </>
        )}
      </section>
      <Needs items={items} styling={styling} />
    </div>
  );
}
