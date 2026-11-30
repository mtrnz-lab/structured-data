@STANDARD.md

# DOM Metadata Monitor: regole del progetto

Valgono insieme a `STANDARD.md`, che raccoglie le regole comuni a tutti i progetti.

- Il repository è **pubblico**: niente percorsi locali, nomi utente, account ID, token o URL da monitorare scritti nel codice o nella documentazione. Le pagine da controllare si aggiungono dal pannello e restano nel database D1.
- Il progetto è nato in inglese con Codex: codice, interfaccia e README restano in inglese.
- Le due modalità (Cloudflare in `cloudflare/` e `workers/`, Node locale in `src/`) hanno logiche parallele: una correzione alla sicurezza o al confronto dei metadati va fatta in tutte e due.
- Il pannello e ogni API richiedono Basic Auth; le scritture hanno un limite di richieste e gli URL passano dalla validazione anti-SSRF (`cloudflare/shared/security.mjs`, `src/security.js`). Non togliere questi controlli.
- Ogni modifica allo schema D1 è un nuovo file in `migrations/`.
- Prima di chiudere un lavoro: `npm run lint` senza errori.
