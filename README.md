# Money Tracker

Osobisty śledzik pieniędzy w stylu liquid glass (monochromatyczny). Działa jako aplikacja w przeglądarce i jako PWA — można ją dodać do ekranu głównego telefonu.

## Funkcje

- Saldo konta = saldo startowe + dochody − wydatki − opłacone upcoming.
- Wydatki (kategorie: clothes, Shopping, Housing, Transportation, Entertainment, Others; typ Fixed / Flexible).
- Dochody (źródła: Wynagrodzenie, Freelance, Inwestycje, Prezent, Zwrot, Inne).
- Upcoming expenses z checkboxem **Paid** (od razu zmienia saldo).
- Filtry okresu: Dzień / Tydzień / Miesiąc / Rok / Całość, podsumowania i 3 wykresy.
- Zapis w przeglądarce (localStorage) oraz w chmurze (Supabase) — logowanie frazą z kilku słów.
- Offline: pliki aplikacji są w pamięci podręcznej (service worker).

## Pliki

| Plik | Rola |
| --- | --- |
| `index.html`, `styles.css`, `app.js` | aplikacja (statyczne pliki, bez budowania) |
| `cloud.js` | chmura: logowanie frazą i synchronizacja z Supabase |
| `manifest.webmanifest`, `sw.js`, `icons/` | PWA: instalacja na telefonie i tryb offline |
| `supabase.sql` | tabela `vaults` + zabezpieczenia RLS (uruchom raz w SQL Editor) |
| `server.mjs` | lokalny serwer podglądu (`npm start`, port 3001) |

## Uruchomienie lokalnie

```bash
npm start
# http://localhost:3001
```

## Chmura (Supabase)

1. W Supabase uruchom `supabase.sql` w SQL Editor.
2. W Authentication → Sign In / Providers → Email wyłącz **Confirm email**.
3. W aplikacji kliknij „Zapis lokalny”, wpisz frazę (min. 2 słowa, 10 znaków) i połącz.
4. Na innym urządzeniu wpisz tę samą frazę — dane się pobiorą.

Fraza nie jest nigdzie zapisywana: z niej (SHA-256) powstają login i hasło konta. Klucz `publishable` w `cloud.js` jest publiczny — dane chroni RLS (każdy widzi tylko swój wiersz).

## Publikacja

Strona jest publikowana przez GitHub Pages z gałęzi `main` (katalog główny).
