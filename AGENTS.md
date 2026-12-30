# DOM Metadata Monitor: regole del progetto

Leggi `STANDARD.md` prima di lavorare, se ne hai la copia locale: raccoglie le regole comuni a tutti i progetti e qui non c'è, perché il repository è pubblico (vedi `docs/decisioni/001-standard-fuori-dal-repository.md`). È già in `.gitignore`.

Queste regole valgono per ogni agente. Dove contraddicono lo standard, valgono queste.

- Il repository è **pubblico**: niente percorsi locali, nomi utente, account ID, token o URL da monitorare scritti nel codice o nella documentazione. Le pagine da controllare si aggiungono dal pannello e restano nel database D1.
- Il progetto è nato in inglese con Codex: codice, interfaccia e README restano in inglese.
- Le due modalità (Cloudflare in `cloudflare/` e `workers/`, Node locale in `src/`) hanno logiche parallele: una correzione alla sicurezza o al confronto dei metadati va fatta in tutte e due.
- Il pannello e ogni API richiedono Basic Auth; le scritture hanno un limite di richieste e gli URL passano dalla validazione anti-SSRF (`cloudflare/shared/security.mjs`, `src/security.js`). Non togliere questi controlli.
- Ogni modifica allo schema D1 è un nuovo file in `migrations/`.
- Gli avvisi via email (`cloudflare/shared/notify.mjs`) e la pausa tra un controllo e l'altro esistono solo nella modalità Cloudflare. Indirizzi e chiavi stanno nei secret del worker, mai nel codice.
- Il worker del controllo giornaliero non si pubblica da GitHub: dopo una modifica a `workers/` o `cloudflare/shared/` serve `npm run cf:cron:deploy`.
- Prima di chiudere un lavoro: `npm run lint` e `npm test` senza errori.
