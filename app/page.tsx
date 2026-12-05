import Link from "next/link";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

const types = [
  ["", "✦", "All"],
  ["movie", "◉", "Movies"],
  ["series", "▣", "Series"],
  ["anime", "✧", "Anime"],
  ["drama", "▤", "Drama"],
  ["documentary", "◎", "Documentary"],
  ["short_film", "▶", "Short Films"],
];

export default async function Home({ searchParams }: { searchParams: Promise<{ q?: string; type?: string; category?: string }> }) {
  const p = await searchParams;
  const q = (p.q || "").trim();
  const type = p.type || "";
  const category = p.category || "";
  let items: any[] = [];
  let cats: any[] = [];

  try {
    const [m, c] = await Promise.all([
      db.query(
        `SELECT m.id,m.title,m.slug,m.media_type,m.release_year,m.poster_url,m.rating,m.is_pinned,c.name AS category_name
         FROM media m LEFT JOIN categories c ON c.id=m.category_id
         WHERE m.status='published'
         AND ($1='' OR m.title ILIKE '%'||$1||'%' OR m.synopsis ILIKE '%'||$1||'%')
         AND ($2='' OR m.media_type=$2)
         AND ($3='' OR m.category_id::text=$3)
         ORDER BY m.is_pinned DESC,m.is_featured DESC,m.published_at DESC NULLS LAST,m.created_at DESC LIMIT 100`,
        [q, type, category]
      ),
      db.query("SELECT id,name FROM categories WHERE is_active=true ORDER BY sort_order,name")
    ]);
    items = m.rows;
    cats = c.rows;
  } catch {}

  const featured = items[0];
  const featuredStyle = featured?.poster_url ? { backgroundImage: `linear-gradient(90deg,rgba(7,8,17,.98) 0%,rgba(7,8,17,.82) 42%,rgba(7,8,17,.18) 100%),linear-gradient(0deg,#080912 0%,transparent 45%),url("${featured.poster_url}")` } : undefined;
  const catalog = items.slice(featured && !q && !type && !category ? 1 : 0);

  return (
    <div className="cv-app">
      <header className="cv-header">
        <Link href="/" className="cv-brand"><span className="cv-brand-mark">▶</span><span>Cine<span>Vault</span></span></Link>
        <nav className="cv-nav">
          <Link className="active" href="/">⌂ <span>Home</span></Link>
          <Link href="/?type=movie">◉ <span>Movies</span></Link>
          <Link href="/?type=series">▣ <span>Series</span></Link>
          <Link href="/?type=anime">✧ <span>Anime</span></Link>
          <Link href="/?type=drama">▤ <span>Drama</span></Link>
          <Link href="/?type=documentary">◎ <span>Documentary</span></Link>
        </nav>
        <form className="cv-search" action="/"><span>⌕</span><input name="q" placeholder="Search movies, series..." defaultValue={q}/><button aria-label="Search">→</button></form>
        <Link className="cv-login" href="/login">♙ <span>Admin</span></Link>
      </header>

      <main>
        <section className="cv-hero" style={featuredStyle}>
          <div className="cv-hero-copy">
            <div className="cv-kicker"><i/> WATCH · DISCOVER · ENJOY</div>
            <h1>{featured ? <>Your next<br/><em>favorite story.</em></> : <>Your ultimate<br/><em>entertainment hub.</em></>}</h1>
            <p>{featured ? `Explore ${featured.title} and discover more movies, series, drama and anime.` : "Movies, series, anime and more — discover your next favorite, all in one place."}</p>
            <div className="cv-hero-actions">
              {featured ? <Link className="cv-primary" href={`/title/${featured.slug}`}>▶ Explore title</Link> : <a className="cv-primary" href="#catalog">Browse library</a>}
              <a className="cv-secondary" href="#catalog">⌄ Explore collection</a>
            </div>
            {featured && <div className="cv-feature-meta"><span>★ {featured.rating ?? "—"}</span><span>{featured.release_year || "New release"}</span><span>{featured.category_name || featured.media_type}</span></div>}
          </div>
          {featured?.poster_url && <div className="cv-hero-poster"><img src={featured.poster_url} alt={featured.title}/><span>FEATURED</span></div>}
          <div className="cv-hero-glow"/>
        </section>

        <section className="cv-categories" aria-label="Browse categories">
          {types.map(([value, icon, label]) => <Link key={value} className={type === value ? "cv-chip selected" : "cv-chip"} href={value ? `/?type=${value}` : "/"}><b>{icon}</b>{label}</Link>)}
          {cats.slice(0, 4).map((c: any) => <Link key={c.id} className={category === c.id ? "cv-chip selected" : "cv-chip"} href={`/?category=${c.id}`}>{c.name}</Link>)}
        </section>

        <section className="cv-catalog" id="catalog">
          <div className="cv-section-head"><div><div className="cv-kicker">HANDPICKED FOR YOU</div><h2>{q ? "Search results" : type ? `${type.replace("_", " ")} collection` : "Trending & popular"}</h2></div><span className="cv-result-count">{items.length} TITLES</span></div>
          {items.length === 0 ? <div className="cv-empty"><div>✦</div><h3>{q ? "No titles found" : "Your library is getting ready"}</h3><p>{q ? "Try a different title or clear your filters." : "Published movies, series and shows will appear here when your team adds them in the dashboard."}</p><Link className="cv-secondary" href="/">Explore all titles</Link></div> :
            <div className="cv-grid">{catalog.map((x: any, i: number) => <Link href={`/title/${x.slug}`} className="cv-card" key={x.id}>
              <div className="cv-poster">{x.poster_url ? <img src={x.poster_url} alt={x.title} loading="lazy"/> : <div className="cv-poster-fallback">CINE<br/>VAULT</div>}<span className="cv-quality">{x.media_type?.replace("_", " ")}</span><span className="cv-play">▶</span></div>
              <div className="cv-card-info"><div className="cv-card-title">{x.title}</div><div className="cv-card-meta"><span>★ {x.rating ?? "—"}</span><span>{x.release_year || "—"}</span><span>{x.category_name || x.media_type}</span></div></div>
            </Link>)}</div>
          }
        </section>
      </main>
      <footer className="cv-footer"><Link href="/" className="cv-brand"><span className="cv-brand-mark">▶</span><span>Cine<span>Vault</span></span></Link><p>Discover stories worth watching.</p><small>© {new Date().getFullYear()} CineVault. Content availability depends on authorized sources.</small></footer>
    </div>
  );
}
