# Dagens blanding

Bygget efter specen og skitsen, som Frank godkendte 30. december 2026. Én knap på sitets forside samler et kort pas på
tværs af trænerne, fejlede opgaver først. Den står i stedet for "Start med …" og "Fortsæt: …".

## Sammensætningen

10 opgaver på højst 3 stop. Kilderne: Konventionstræneren (Dine fejl, forfaldne typer for den valgte profil, højst 4),
Modspil (forfaldne øvelser med forkert seneste svar, højst 4), Spilplan (forfaldne poster, højst 2), Håndevaluering og
Pointregnskab (opvarmningskort, forfaldne med forkert seneste svar, højst 4). Stoppene med fejlede kommer først, flest
først. Derefter fyldes op med Håndevaluering, Pointregnskab og Modspil (først dem med forfaldne, så de længst ubrugte).
En ny bruger får 4 + 4 + 2. Fordeling, Farvebehandling og BridgeMentor er ikke med.

Håndevaluering og Pointregnskab husker kun fejl på opvarmningskort, ikke på niveauopgaver.

## Lagring og sider

- Planen ligger i `localStorage` under `blanding:v1`: `{v:1, dag, stop:[{id, n, fejl, ok?, total?}]}`. Dagen skifter
  kl. 04. Planen gemmes først, når knappen trykkes. Ulæselige data tæller som ingen plan. Intet sendes nogen steder.
- Forsiden (`assets/blanding.js`) lægger og viser planen. `traener.html?k=fejl&blanding=1` er konventionsstoppet, og
  appen har stoppene på `#blanding` (`src/blanding/`). Mellem stoppene vises et kort med resultatet og "Videre til …".
  Afbrydes passet, fortsætter forsiden samme dag, hvor det slap.

## Regler for et stop

Et stop tæller dagen med i trænerens stime, men er ikke en session: ingen sessionspost, og niveauet flyttes ikke.
Svarene flytter Leitner-bunken og giver XP som ellers. Modspils øvelse 8 og Spilplans "bogens spil" er ikke med.
