# 001 · STANDARD.md non si pubblica in questo repository

**Contesto.** Lo standard comune dei progetti va copiato nella radice di ogni repository e richiamato dal `CLAUDE.md`. Questo repository però è pubblico, e `STANDARD.md` nomina i repository privati, i loro file e il modo in cui sono protetti (limiti, controlli, chiavi usate). Non contiene segreti, ma racconta a chiunque com'è fatto il resto.

**Decisione.** `STANDARD.md` resta fuori dal repository: è in `.gitignore`. Chi lavora qui ne tiene una copia locale nella radice, così `@STANDARD.md` nel `CLAUDE.md` continua a funzionare. Le regole che contano per questo progetto sono scritte direttamente nel `CLAUDE.md`.

**Conseguenze.** Su un clone nuovo lo standard manca finché non lo si copia da un altro progetto. La versione pubblicata per errore il 30 novembre 2026 resta nello storico Git.
