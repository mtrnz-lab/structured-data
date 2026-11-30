# Standard dei progetti

Regole comuni a tutti i progetti di Federico (The Working Dads). Valgono dal primo giorno, qualunque sia la dimensione del sito: una landing di un libro e una piattaforma con utenti seguono le stesse basi, cambia solo quante sezioni si applicano.

**Come si usa.** Copia questo file nella radice del repository e metti `@STANDARD.md` come prima riga del `CLAUDE.md`. Sotto quella riga vanno le regole specifiche del progetto. Se una regola del progetto contraddice lo standard, vale quella del progetto, a patto che sia scritta e motivata (vedi "Decisioni").

Versione 1.1 · 27 novembre 2026 · nata dall'audit di Optogo, Back to the Adventure, The Road Goes Ever On, Capitan Blade, federicorebeschini.me e DOM Metadata Monitor.

---

## 1. Come lavora Claude in questo progetto

- Prima di scrivere codice leggi `CLAUDE.md`, `README.md` e la cartella `docs/`.
- I framework cambiano più in fretta di quello che sai. Per Next.js leggi la documentazione installata in `node_modules/next/dist/docs/`; per Expo la documentazione della versione esatta. Esempio: in Next.js 16 il middleware si chiama `proxy` e sta in `proxy.ts`.
- Non inventare funzionalità, numeri, prezzi o testi legali. Quando proponi qualcosa, distingui ciò che hai osservato nel codice da ciò che proponi.
- `main` è la produzione: ogni push pubblica il sito. Lavora su un branch e fai arrivare le modifiche su `main` solo quando Federico lo chiede.
- I testi per gli utenti sono in italiano (salvo progetti nati in inglese), scritti in modo naturale: frasi brevi, seconda persona, niente formule da brochure né giri di parole tipici delle AI.
- Chiudi ogni lavoro con la checklist della sezione 12.

## 2. Giorno uno

Prima di scrivere la prima pagina:

- [ ] Repository privato su GitHub in `mtrnz-lab`, anche per un sito di una pagina sola. Niente deploy da CLI senza Git.
- [ ] Progetto Vercel collegato al repository. Funzioni nella regione del database (`regions` in `vercel.json`).
- [ ] Deployment Protection attiva sulle anteprime (Vercel Authentication).
- [ ] Dominio proprio con redirect unico (scegli tra `www` e senza, l'altro fa 301).
- [ ] `.gitignore` con `.env*` (tranne `.env.example`), `.vercel`, `node_modules`, `supabase/.temp`, `.neon`.
- [ ] `.env.example` con tutte le variabili, vuote, e una riga di commento su dove si prendono.
- [ ] `README.md` con la struttura della sezione 11.
- [ ] `CLAUDE.md` con `@STANDARD.md` e le regole del progetto.
- [ ] `docs/design.md` con il brief di design (sezione 9).
- [ ] CI su GitHub Actions (sezione 11).
- [ ] Header di sicurezza (sezione 4).
- [ ] Vercel Speed Insights e, se serve contare visite, Vercel Web Analytics (non usano cookie).

## 3. Stack predefinito

| Tipo di progetto | Scelta |
|---|---|
| Vetrina, libro, landing, pagina personale | HTML e CSS statici, JavaScript solo dove serve, `vercel.json` per header e redirect. Se le pagine sono molte, un piccolo `build.js` che le genera da JSON. |
| Sito con utenti, login, database | Next.js (ultima versione stabile), TypeScript `strict`, Tailwind, Supabase o Neon |
| App mobile | Expo con la versione indicata in `package.json` |
| Strumenti e job pianificati | Node, oppure Cloudflare Workers se servono cron e browser |

Dipendenze a versione esatta (niente `^`), aggiornate da Dependabot una volta a settimana.

## 4. Sicurezza

### Header

Tutti i siti mandano questi header. CSP stretta di default, allargata solo per i domini che servono davvero.

Siti statici, in `vercel.json`:

```json
{
  "cleanUrls": true,
  "trailingSlash": false,
  "headers": [
    {
      "source": "/(.*)",
      "headers": [
        { "key": "Content-Security-Policy", "value": "default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'" },
        { "key": "X-Content-Type-Options", "value": "nosniff" },
        { "key": "X-Frame-Options", "value": "DENY" },
        { "key": "Referrer-Policy", "value": "strict-origin-when-cross-origin" },
        { "key": "Permissions-Policy", "value": "geolocation=(), camera=(), microphone=(), interest-cohort=()" }
      ]
    },
    { "source": "/fonts/(.*)", "headers": [{ "key": "Cache-Control", "value": "public, max-age=31536000, immutable" }] },
    { "source": "/img/(.*)", "headers": [{ "key": "Cache-Control", "value": "public, max-age=2592000, stale-while-revalidate=86400" }] }
  ]
}
```

Con `script-src 'self'` gli script inline non girano: metti il JavaScript in file `.js`.

Next.js: gli header fissi in `next.config` con `headers()`, la CSP con nonce generata in `proxy.ts` (vedi la guida CSP nella documentazione installata). Elenca nella CSP solo i servizi usati: Supabase, Turnstile, Google Analytics e così via.

### Dati e permessi

- Il browser legge, il server scrive. Nel database: RLS attiva su ogni tabella, ai ruoli `anon` e `authenticated` solo lettura filtrata. Ogni scrittura passa da una server action o da una route che usa la chiave secret. Riferimento: `supabase/migrations/v15_security_hardening.sql` di Optogo.
- Ogni azione che scrive fa, in quest'ordine: controllo della sessione, controllo che la risorsa appartenga all'utente, validazione di ogni campo contro una lista di campi ammessi (tipo, lunghezza, formato). Un campo non previsto è un errore. Riferimenti: `lib/auth.js` di Optogo, `src/lib/editor-actions.ts` di Back to the Adventure.
- I moduli che segreti e chiavi li toccano importano `server-only`.
- Le variabili `NEXT_PUBLIC_` contengono solo valori pubblici.

### Moduli pubblici

Registrazione, recensioni, contatti, prenotazioni: limite di richieste per IP (si salva solo un'impronta HMAC dell'IP, mai l'IP in chiaro) più Cloudflare Turnstile. Riferimento: `lib/antispam.js` di Optogo.

### File caricati dagli utenti

Dimensione massima, controllo dei primi byte del file (non dell'estensione), ricodifica dell'immagine (che elimina i metadati EXIF, compresa la posizione GPS), nome casuale, cartella per proprietario. Vedi sezione 5.

### URL inseriti dagli utenti

Se il server scarica un URL fornito da un utente, blocca indirizzi privati e locali e URL con credenziali. Riferimento: `src/security.js` di DOM Metadata Monitor.

### Test e ambienti

- I test non usano mai la chiave `service_role` di produzione. Girano in locale, su un branch del database o su un progetto di test.
- Le anteprime Vercel sono protette.
- I segreti stanno solo nelle variabili d'ambiente di Vercel.

## 5. Immagini

**Formati.** AVIF o WebP con fallback JPEG per le foto. PNG solo per pixel art e trasparenze. SVG per loghi e icone.

**Dimensioni dichiarate.** Ogni `<img>` ha `width` e `height` (oppure un contenitore con `aspect-ratio`), così la pagina non salta mentre carica.

**L'immagine principale** (quella che decide il LCP):
- è nell'HTML, non inserita da JavaScript;
- non ha `loading="lazy"`;
- ha `fetchpriority="high"`.

**Tutte le altre**: `loading="lazy"` e `decoding="async"`.

**Misure giuste.** `srcset` e `sizes` nei siti statici, generati al build con `sharp`. In Next.js `next/image` con `remotePatterns` per lo storage esterno. Con Supabase si possono usare anche le trasformazioni dello Storage. Non mostrare a 96 px un file da 820 px.

**Caricamenti degli utenti.** Prima dell'upload, riduzione nel browser a 1600 px sul lato lungo, JPEG qualità 0,82: il file passa da 2–12 MB a 200–400 KB e perde l'EXIF. Riferimento: `lib/resize-photo.js` di Optogo. Il server rifiuta comunque i file troppo grandi o che non sono immagini.

**Budget.** Immagine principale sotto i 200 KB, miniature sotto i 40 KB, peso iniziale della pagina sotto 1 MB.

**Testo alternativo.** Descrive cosa si vede quando l'immagine porta contenuto, `alt=""` quando è decorativa. Mai il nome del file.

**Open Graph.** Un'immagine 1200 × 630 per il sito e, dove ha senso, una per pagina (in Next.js `opengraph-image.tsx`).

**Niente hotlink** di immagini da servizi esterni (foto LinkedIn, CDN di terzi): si scaricano e si servono dal sito.

## 6. Velocità

Obiettivi al 75° percentile da telefono, letti su Speed Insights: **LCP sotto 2,5 s, INP sotto 200 ms, CLS sotto 0,1**.

- **Pagine pubbliche statiche o in cache** (generazione statica o ISR). Il database si interroga a ogni richiesta solo dove serve davvero.
- **Proxy leggero.** Nessuna chiamata al database nel `proxy` per le pagine pubbliche più visitate. Se serve un controllo (redirect, 410), va nel ramo "pagina non trovata" o in cache.
- **Font.** Self-hosted in `woff2`, al massimo due famiglie, `font-display: swap`, `preload` del font usato in alto nella pagina. In Next.js `next/font`.
- **JavaScript.** Nei siti di contenuto pochi KB scritti a mano, niente framework.
- **Servizi di terzi.** Nessun embed (LinkedIn, YouTube, mappe) caricato all'apertura della pagina: si mostra un'anteprima statica e l'iframe parte al clic.
- **Cache.** File con hash nel nome: `immutable` per un anno. Immagini senza hash: 30 giorni.
- **Regione delle funzioni = regione del database.** Supabase a Parigi (`eu-west-3`) → `cdg1`; Neon a Francoforte (`eu-central-1`) → `fra1`. Senza `regions` in `vercel.json` le funzioni girano a Washington (`iad1`) e ogni query attraversa l'Atlantico: su Optogo succedeva così.

## 7. SEO, GEO e interoperabilità

### Ogni pagina

- `<html lang>` corretto.
- `title` unico, sotto i 60 caratteri, prima l'argomento e poi il marchio.
- `meta description` sotto i 155 caratteri.
- `canonical` assoluto, su **tutte** le pagine.
- Open Graph (`og:title`, `og:description`, `og:image`, `og:url`, `og:type`) e `twitter:card`.

### Ogni sito

- `robots.txt` e `sitemap.xml` con `lastmod`. Sopra le 50 pagine anche una sitemap HTML.
- `noindex` per pagine di servizio: login, admin, conferme, 404.
- URL cambiati: 301 verso il nuovo. Contenuti eliminati: 410. Riferimento: `proxy.js` e le tabelle `shop_slug_redirects` e `deleted_shop_slugs` di Optogo.
- Pagina 404 curata.
- `llms.txt` per i siti con contenuti propri da far capire agli assistenti AI. Riferimento: `app/llms.txt` di Optogo.

### Dati strutturati (JSON-LD)

| Sito | Tipi |
|---|---|
| Tutti | `WebSite` + `Organization` o `Person` |
| Libro | `Book` con `author`, `illustrator`, `numberOfPages`, `bookFormat`, `offers`, `isbn` quando c'è |
| App | `MobileApplication` con link allo store, `operatingSystem`, `offers` |
| Directory di negozi | `LocalBusiness` / `Optician`, `AggregateRating`, `BreadcrumbList` |
| Contenuti degli utenti | `CreativeWork` con autore |

### I siti si parlano

- Ogni progetto dichiara l'autore come `Person` "Federico Rebeschini" con `sameAs` verso `https://federicorebeschini.me/` e `https://www.linkedin.com/in/federicorebeschini/`. Dove c'è un editore, è `The Working Dads`.
- Il footer di ogni sito porta a federicorebeschini.me.
- Quando un progetto cambia stato, si aggiorna la sua pagina su federicorebeschini.me (`src/data/projects.json`).
- Le pagine chiave di ogni sito si aggiungono a DOM Metadata Monitor, che avvisa se un deploy rompe titoli, canonical o JSON-LD.

## 8. Accessibilità

Obiettivo WCAG 2.2 AA.

- Contrasto almeno 4,5:1 per il testo normale, 3:1 per testo grande e icone.
- Aree cliccabili di almeno 44 × 44 px (meglio 48).
- Focus sempre visibile (`:focus-visible` con un contorno evidente). Mai `outline: none` senza alternativa.
- Link "Salta al contenuto" come primo elemento.
- Landmark (`header`, `nav`, `main`, `footer`), un solo `h1`, titoli in ordine.
- Ogni campo ha la sua `label`. Gli errori sono collegati al campo con `aria-describedby`. I messaggi che compaiono dopo un'azione stanno in un elemento `role="status"`.
- Finestre modali con `<dialog>` nativo, chiudibili con Esc. Caroselli usabili con le frecce della tastiera.
- `aria-label` specifici: "Avanzamento di Optogo", non "Progress".
- `prefers-reduced-motion` rispettato per animazioni e scroll.
- Mai bloccare lo zoom.
- Prova finale con VoiceOver su iPhone e con la sola tastiera.

## 9. Design

- `docs/design.md` si apre con un brief di sei righe (formato nato su Capitan Blade):

  ```
  VOICE    a chi parla e con che tono
  IDEA     l'immagine guida del sito
  PICTURE  cosa si vede per primo
  COLOUR   i colori principali con i valori
  TYPE     font per titoli e testo
  LAYOUT   come si dispone su computer e su telefono
  ```

- I valori (colori, spaziature, raggi, font) vivono in un solo posto: `design-tokens.json`, oppure variabili CSS / `@theme` di Tailwind. Niente colori scritti a mano fuori dai token. Riferimento: `docs/design-system/` di The Road Goes Ever On.
- I colori del marchio si usano anche nell'interfaccia, non solo nel logo.
- Una sola azione principale per schermata.
- Le scelte che cambiano lo stile si registrano come decisione (sezione 11).

## 10. Esperienza d'uso

- Si progetta prima per il telefono. Le voci essenziali della navigazione restano visibili anche su schermo piccolo.
- Ogni lista e ogni modulo ha i suoi stati: vuoto, in caricamento, errore, completato. Lo stato vuoto dice cosa fare ("Ancora nessuna storia pubblicata. Scrivi la prima").
- Funzioni non ancora pronte: il pulsante resta, con `aria-disabled="true"` e un messaggio che spiega quando arriva.
- Messaggi d'errore in italiano, che dicono cosa è successo e cosa fare. Mai dettagli tecnici.
- Pagine legali dove servono: privacy sempre, cookie se ci sono cookie non tecnici, condizioni di vendita se si vende. Un contatto visibile.
- Banner dei cookie solo se ci sono cookie non necessari. Se si può, si fa a meno di quei cookie (analytics senza cookie).

## 11. Gestione

### Git e rilasci

- `main` è la produzione. Ogni modifica passa da un branch con la sua anteprima.
- Migrazioni del database versionate in `supabase/migrations/` o `db/`. Mai modifiche a mano in produzione senza la migrazione corrispondente.
- Il database di produzione ha un backup automatico, e il ripristino è stato provato almeno una volta.

### CI

`.github/workflows/ci.yml`, uguale in tutti i repository con Node:

```yaml
name: CI
on:
  push:
    branches: [main]
  pull_request:
jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version-file: package.json
          cache: npm
      - run: npm ci
      - run: npm run lint --if-present
      - run: npm run typecheck --if-present
      - run: npm test --if-present
      - run: npm run build --if-present
```

Script in `package.json`: `dev`, `build`, `lint`, `typecheck`, `test`. Il campo `engines.node` indica la versione di Node.

### README

Sempre con queste sezioni, in quest'ordine:

1. Cos'è, in due righe.
2. Tecnologie e servizi usati.
3. Come è organizzato il codice (tabella cartella → contenuto).
4. Come si avvia in locale.
5. Variabili d'ambiente (rimando a `.env.example`).
6. Come si pubblica.

Il modello è il README di Back to the Adventure.

### Decisioni

Le scelte che cambiano architettura, stile o regole si scrivono in `docs/decisioni/NNN-titolo.md`: contesto, decisione, conseguenze. Brevi, una per file.

### Errori in produzione

Gli errori runtime si controllano dai log di Vercel. Sui progetti con utenti registrati, un avviso automatico quando compaiono errori.

## 12. Checklist di chiusura

Da ripassare alla fine di ogni lavoro, saltando le voci che non riguardano la modifica.

- [ ] Lint, type check e build passano.
- [ ] Le azioni che scrivono controllano sessione, proprietà e campi.
- [ ] Gli header di sicurezza sono ancora tutti presenti e la CSP copre i servizi nuovi.
- [ ] Le immagini nuove hanno formato giusto, dimensioni dichiarate, `alt` e peso nel budget.
- [ ] Le pagine nuove hanno title, description, canonical, OG e JSON-LD, e sono nella sitemap.
- [ ] Si usa con la tastiera, il focus si vede, i testi sono leggibili, le aree cliccabili sono grandi abbastanza.
- [ ] Su telefono la pagina funziona e non salta mentre carica.
- [ ] Nessun segreto nel codice, `.env.example` aggiornato.
- [ ] README, `docs/` e pagina del progetto su federicorebeschini.me aggiornati se è cambiato qualcosa di rilevante.

## 13. Dove guardare gli esempi

| Cosa | Dove |
|---|---|
| Regole per Claude e design system con token e decisioni | `the-road-goes-ever-on`: `AGENTS.md`, `docs/design-system/` |
| Header di sicurezza di un sito statico | `the-road-goes-ever-on/website/vercel.json` |
| Scritture solo dal server, RLS | `otticareview`: `supabase/migrations/v15_security_hardening.sql`, `lib/auth.js` |
| Anti-abuso | `otticareview/lib/antispam.js` |
| Riduzione foto prima dell'upload | `otticareview/lib/resize-photo.js` |
| JSON-LD, llms.txt, knowledge graph | `otticareview`: `lib/structured-data.js`, `lib/llms-txt.js`, `lib/knowledge-graph.js` |
| Redirect 301 e 410 | `otticareview/proxy.js` |
| README completo | `back-to-the-adventure/README.md` |
| Validazione dei campi con lista dei consentiti | `back-to-the-adventure/src/lib/editor-actions.ts` |
| Controllo dei byte di un upload | `back-to-the-adventure/src/app/api/immagini/route.ts` |
| Sito statico semplice e accessibile | capitanblade.it |
| Protezione SSRF, Basic Auth, rate limit | `structured-data/src/security.js` |
