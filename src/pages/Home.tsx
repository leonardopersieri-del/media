import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Bot, Megaphone, Search, Sparkles, MapPinned, ShieldCheck, Send } from 'lucide-react';
import { QUICK_ACCESS } from '@/config/navigation';
import { ComuneSelector } from '@/components/layout/ComuneSelector';
import { Artwork, Callout, EmptyState, MobileMore, SectionHeader } from '@/components/ui';
import { BusinessCard, EventCard, NewsCard, NoticeCard, PlaceCard } from '@/components/cards';
import { ProvinceWeather, WeatherMini } from '@/components/WeatherWidgets';
import { activeNotices, isUpcoming, sortByStart, usePublished, weekendEvents } from '@/hooks/useContent';
import { useApp } from '@/state/AppContext';
import { useCollection } from '@/services/store';
import { getComune } from '@/data/comuni';
import { ITINERARIES } from '@/data/places';
import { REPORT_STATUS } from '@/config/categories';
import { SUGGESTIONS } from '@/services/assistant';
import { cx } from '@/lib/util';

function Hero() {
  const { comune, setAssistantOpen } = useApp();
  const nav = useNavigate();
  const [q, setQ] = useState('');
  const c = getComune(comune);
  return (
    <section className="relative isolate overflow-hidden bg-notte-950 text-white">
      <Artwork seed="tuscia-hero-civita" kind="town" className="absolute inset-0 -z-10 h-full w-full opacity-90" label="Illustrazione: borgo su sperone di tufo al tramonto" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-b from-notte-950/70 via-notte-950/55 to-notte-950" />
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top_left,rgba(31,168,255,.25),transparent_50%)]" />
      <div className="container-tc relative z-10 pb-10 pt-10 sm:pb-16 sm:pt-16 lg:pt-20">
        <div className="flex flex-wrap items-center gap-2">
          <ComuneSelector variant="hero" />
          <WeatherMini istat={comune} />
        </div>
        <h1 className="mt-6 max-w-3xl text-4xl font-extrabold leading-[1.05] sm:text-5xl lg:text-6xl animate-fade-up">
          La tua provincia.
          <br />
          <span className="bg-gradient-to-r from-elettrico-300 via-white to-oro-300 bg-clip-text text-transparent">Tutto quello che ti serve.</span>
        </h1>
        <p className="mt-4 max-w-2xl text-lg text-notte-100/85">Informazioni, eventi, servizi e opportunità. Tutta la Tuscia in un'unica piattaforma.</p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (q.trim()) nav(`/cerca?q=${encodeURIComponent(q.trim())}`);
          }}
          className="mt-7 max-w-2xl"
          role="search"
        >
          <div className="flex items-center gap-2 rounded-2xl bg-white p-2 shadow-2xl ring-1 ring-white/30">
            <Search className="ml-2 h-5 w-5 shrink-0 text-slate-400" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={c ? `Cosa cerchi a ${c.nome}?` : 'Cerca luoghi, eventi, attività, servizi…'}
              className="h-11 min-w-0 flex-1 bg-transparent text-base text-notte-900 placeholder:text-slate-400 focus:outline-none"
              aria-label="Ricerca intelligente"
            />
            <button type="submit" className="btn-primary h-11 px-5">
              Cerca
            </button>
          </div>
          <div className="no-scrollbar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4">
            <button type="button" onClick={() => setAssistantOpen(true)} className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-elettrico-500/20 px-3 py-1.5 text-sm font-semibold text-elettrico-100 ring-1 ring-elettrico-300/40 hover:bg-elettrico-500/30">
              <Sparkles className="h-4 w-4" /> Chiedi a Tuscia AI
            </button>
            {['Eventi del weekend', 'Musei', 'Borghi', 'Ristoranti', 'Via Francigena'].map((s) => (
              <Link
                key={s}
                to={s === 'Eventi del weekend' ? '/eventi?quando=weekend' : `/cerca?q=${encodeURIComponent(s)}`}
                className="shrink-0 rounded-full bg-white/10 px-3 py-1.5 text-sm text-white/90 ring-1 ring-white/15 hover:bg-white/20"
              >
                {s}
              </Link>
            ))}
          </div>
        </form>
      </div>
    </section>
  );
}

function QuickAccessGrid() {
  return (
    <section className="container-tc relative z-10 -mt-2 sm:-mt-6" aria-label="Accessi rapidi">
      <div className="grid grid-cols-3 gap-2.5 sm:gap-3 lg:grid-cols-9">
        {QUICK_ACCESS.map((q, i) => (
          <Link
            key={q.to}
            to={q.to}
            className="card card-hover group flex flex-col items-center gap-2 px-2 py-4 text-center animate-fade-up sm:py-5"
            style={{ animationDelay: `${i * 35}ms` }}
          >
            <span className={cx('grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br text-white shadow-md transition group-hover:scale-105', q.tone)}>
              <q.icon className="h-6 w-6" strokeWidth={1.8} />
            </span>
            <span className="text-[13px] font-bold leading-tight text-notte-900">{q.label}</span>
            <span className="hidden text-[11px] leading-tight text-slate-500 sm:block">{q.description}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}

export default function Home() {
  const { comune, setAssistantOpen } = useApp();
  const c = getComune(comune);
  const news = usePublished('news', comune).sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
  const events = usePublished('events', comune);
  const upcoming = events.filter((e) => isUpcoming(e) && !e.recurring).sort(sortByStart);
  const weekend = weekendEvents(events);
  const places = usePublished('places', comune);
  const businesses = usePublished('businesses', comune);
  const notices = activeNotices(usePublished('notices', comune)).slice(0, 3);
  const reports = useCollection('reports').filter((r) => r.publicVisible);
  const sortedBiz = [...businesses].sort((a, b) => Number(b.sponsored) - Number(a.sponsored));

  return (
    <>
      <Hero />
      <QuickAccessGrid />

      {c && (
        <div className="container-tc mt-6">
          <Callout tone="info">
            Contenuti personalizzati per <strong>{c.nome}</strong>: i risultati del Comune sono mostrati per primi.{' '}
            <Link to={`/comuni/${c.slug}`} className="font-semibold underline">
              Apri la pagina del Comune
            </Link>
          </Callout>
        </div>
      )}

      {notices.length > 0 && (
        <section className="container-tc mt-10">
          <SectionHeader eyebrow="Istituzioni" title="Avvisi e comunicazioni" to="/avvisi" />
          <div className="grid gap-3 md:grid-cols-3">
            {notices.map((n) => (
              <NoticeCard key={n.id} n={n} />
            ))}
          </div>
        </section>
      )}

      <section className="container-tc mt-12">
        <SectionHeader eyebrow="Attualità" title="Ultime notizie dalla provincia" to="/notizie" />
        {news.length ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {news.slice(0, 4).map((a) => (
              <NewsCard key={a.id} a={a} />
            ))}
          </div>
        ) : (
          <EmptyState title="Nessuna notizia pubblicata" />
        )}
        <MobileMore to="/notizie" label="Tutte le notizie" />
      </section>

      <section className="mt-14 bg-gradient-to-b from-white to-slate-50 py-12">
        <div className="container-tc">
          <SectionHeader eyebrow="Agenda del territorio" title="Eventi in programma" to="/eventi" cta="Calendario completo" />
          {upcoming.length ? (
            <div className="no-scrollbar -mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-4">
              {upcoming.slice(0, 4).map((e) => (
                <div key={e.id} className="w-[78%] shrink-0 snap-start sm:w-auto">
                  <EventCard e={e} />
                </div>
              ))}
            </div>
          ) : (
            <EmptyState title="Nessun evento in programma" />
          )}
          <MobileMore to="/eventi" label="Calendario completo" />
        </div>
      </section>

      <section className="container-tc mt-12">
        <div className="overflow-hidden rounded-4xl bg-notte-950 text-white">
          <div className="grid gap-8 p-6 sm:p-10 lg:grid-cols-[1fr_1.4fr]">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-oro-300">Weekend</p>
              <h2 className="mt-2 text-3xl font-extrabold">Cosa fare questo fine settimana</h2>
              <p className="mt-3 text-notte-100/80">Eventi da venerdì a domenica{c ? ` a ${c.nome} e dintorni` : ' in tutta la provincia'}, più un itinerario per scoprire il territorio.</p>
              <div className="mt-6 flex flex-wrap gap-2">
                <Link to="/eventi?quando=weekend" className="btn bg-white text-notte-900 hover:bg-notte-50">
                  Tutti gli eventi del weekend <ArrowRight className="h-4 w-4" />
                </Link>
                <Link to={`/turismo/itinerari/${ITINERARIES[2].id}`} className="btn bg-white/10 text-white hover:bg-white/20">
                  Itinerario: {ITINERARIES[2].title}
                </Link>
              </div>
            </div>
            <div className="grid gap-3">
              {weekend.length ? (
                weekend.slice(0, 3).map((e) => (
                  <div key={e.id} className="text-notte-900">
                    <EventCard e={e} horizontal />
                  </div>
                ))
              ) : (
                <p className="rounded-2xl bg-white/5 p-6 text-sm text-notte-100/80">Nessun evento pubblicato per questo fine settimana. Scopri i luoghi da visitare o le tradizioni del territorio.</p>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="container-tc mt-14">
        <SectionHeader eyebrow="Turismo" title="Luoghi da scoprire" to="/turismo" cta="Tutti i luoghi" />
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {places.slice(0, 8).map((p, i) => (
            <div key={p.id} className={cx(i === 0 && 'col-span-2 row-span-2 lg:col-span-2')}>
              <PlaceCard p={p} size={i === 0 ? 'lg' : 'md'} />
            </div>
          ))}
        </div>
        <div className="no-scrollbar -mx-4 mt-6 flex gap-3 overflow-x-auto px-4 pb-1">
          {ITINERARIES.map((it) => (
            <Link key={it.id} to={`/turismo/itinerari/${it.id}`} className="card card-hover flex shrink-0 items-center gap-3 p-3 pr-5">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-oro-100 text-oro-700">
                <MapPinned className="h-5 w-5" />
              </span>
              <span>
                <span className="block text-sm font-bold">{it.title}</span>
                <span className="block text-xs text-slate-500">{it.duration}</span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="container-tc mt-14">
        <SectionHeader eyebrow="Economia locale" title="Attività commerciali consigliate" to="/attivita" cta="Directory completa" />
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {sortedBiz.slice(0, 6).map((b) => (
            <BusinessCard key={b.id} b={b} />
          ))}
        </div>
        <div className="mt-4 flex flex-col items-start justify-between gap-3 rounded-2xl bg-emerald-50 p-4 ring-1 ring-emerald-200 sm:flex-row sm:items-center">
          <p className="text-sm text-emerald-900">
            <strong>Hai un'attività nella Tuscia?</strong> Richiedi la tua scheda gratuita, aggiorna i dati e pubblica offerte.
          </p>
          <Link to="/attivita/registra" className="btn bg-emerald-700 text-white hover:bg-emerald-800">
            Registra la tua attività
          </Link>
        </div>
      </section>

      <section className="container-tc mt-14">
        <SectionHeader eyebrow="Meteo" title="Meteo provinciale" to="/meteo" cta="Previsioni e allerte" />
        <ProvinceWeather />
        <p className="mt-2 text-xs text-slate-500">
          Dati: <a className="underline" href="https://open-meteo.com" target="_blank" rel="noopener noreferrer">Open-Meteo</a> (CC BY 4.0). Allerte ufficiali: vedi sezione Meteo.
        </p>
      </section>

      <section className="container-tc mt-14 grid gap-4 lg:grid-cols-2">
        <div className="card flex flex-col p-6 sm:p-8">
          <div className="flex items-center gap-3">
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-rose-100 text-rose-600">
              <Megaphone className="h-6 w-6" />
            </span>
            <div>
              <p className="eyebrow !text-rose-600">Partecipazione</p>
              <h2 className="text-2xl font-extrabold">Segnalazioni dei cittadini</h2>
            </div>
          </div>
          <p className="mt-4 text-slate-600">Buche, illuminazione, rifiuti, verde pubblico, barriere architettoniche: segnala un problema e segui lo stato con il codice di tracciamento.</p>
          <ul className="mt-5 divide-y divide-slate-100">
            {reports.slice(0, 3).map((r) => (
              <li key={r.id}>
                <Link to={`/segnalazioni/${r.code}`} className="flex items-center justify-between gap-3 py-3 text-sm hover:text-notte-700">
                  <span className="min-w-0 truncate">
                    <span className="font-mono text-xs text-slate-400">{r.code}</span> · {r.description}
                  </span>
                  <span className={cx('shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold', REPORT_STATUS[r.status].tone)}>{REPORT_STATUS[r.status].label}</span>
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-auto flex flex-wrap gap-2 pt-5">
            <Link to="/segnalazioni/nuova" className="btn-primary">
              <Send className="h-4 w-4" /> Invia una segnalazione
            </Link>
            <Link to="/segnalazioni" className="btn-outline">
              Segnalazioni pubbliche
            </Link>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-notte-900 via-notte-800 to-elettrico-700 p-6 text-white shadow-card sm:p-8">
          <div className="absolute -right-10 -top-10 h-48 w-48 rounded-full bg-elettrico-400/30 blur-3xl" />
          <div className="relative flex items-center gap-3">
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-white/15 ring-1 ring-white/25">
              <Bot className="h-6 w-6" />
            </span>
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-elettrico-200">Assistente virtuale</p>
              <h2 className="text-2xl font-extrabold">Chiedi a Tuscia AI</h2>
            </div>
          </div>
          <p className="relative mt-4 text-notte-100/85">Domande in linguaggio naturale su luoghi, eventi, attività e servizi. Risponde con i contenuti della piattaforma e dichiara quando non sa.</p>
          <div className="relative mt-5 grid gap-2 sm:grid-cols-2">
            {SUGGESTIONS.slice(0, 4).map((s) => (
              <Link key={s} to={`/assistente?q=${encodeURIComponent(s)}`} className="rounded-xl bg-white/10 px-3 py-2.5 text-sm ring-1 ring-white/15 hover:bg-white/20">
                {s}
              </Link>
            ))}
          </div>
          <button onClick={() => setAssistantOpen(true)} className="btn relative mt-5 bg-white text-notte-900 hover:bg-notte-50">
            <Sparkles className="h-4 w-4" /> Avvia una conversazione
          </button>
        </div>
      </section>

      <section className="container-tc mt-14">
        <div className="card flex flex-col gap-4 p-6 sm:flex-row sm:items-center">
          <ShieldCheck className="h-10 w-10 shrink-0 text-notte-700" />
          <div className="flex-1">
            <h2 className="text-lg font-extrabold">Informazioni affidabili, fonti dichiarate</h2>
            <p className="text-sm text-slate-600">
              Ogni contenuto indica la propria fonte: comunicazioni istituzionali verificate, testate giornalistiche, associazioni, contenuti sponsorizzati. I dati dimostrativi sono sempre etichettati <strong>DEMO</strong>.
            </p>
          </div>
          <Link to="/integrazioni" className="btn-outline shrink-0">
            Stato delle integrazioni
          </Link>
        </div>
      </section>
    </>
  );
}
