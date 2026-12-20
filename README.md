# MiniJobs

Platformă web pentru **joburi scurte** (misiuni de câteva ore sau câteva zile) postate de **persoane fizice** și **companii** — gândită în special pentru studenți, optimizată atât pentru desktop cât și pentru mobil.

## Funcționalități
- **Bază de date reală (Supabase PostgreSQL) + Row Level Security (RLS)** pentru `profiles`, `jobs`, `applications` și `saved_jobs`.
- **Autentificare email & parolă** (înregistrare, autentificare, delogare, reluare automată a acțiunii dorite).
- **Căutare, filtrare și sortare** după cuvânt cheie, tip angajator, durată, categorie și oraș (`Remote` inclus).
- **Flux complet candidat:** salvare favorite, aplicare reală cu mesaj și contact, urmărire status (`În așteptare` / `Acceptată` / `Respinsă`) și retragere aplicație.
- **Inbox angajator (`Anunțurile mele`):** vizualizare candidați înscriși, **Acceptă / Respinge**, și ștergere anunț.
- **Interfață mobile-first:** hero cu filtre rapide (`Urgente`, `Câteva ore`, `Remote`, `Companii`, `Persoane fizice`), filtre pliabile pe mobil și modale tip bottom-sheet.
- **Mod demo local automat:** dacă variabilele `VITE_SUPABASE_URL` și `VITE_SUPABASE_ANON_KEY` lipsesc, aplicația rulează fără erori folosind `localStorage`.

## Rulare locală
```bash
npm ci
npm test
npm run dev
```

Build de producție:
```bash
npm run build
```

## Conectare la Supabase (gratuit)
1. Creează un proiect nou pe [supabase.com](https://supabase.com).
2. Deschide **SQL Editor → New query** și rulează integral [supabase/schema.sql](supabase/schema.sql).
3. Copiază **Project URL** și **anon public key** din **Project Settings → API**.
4. Pentru rulare locală, copiază `.env.example` în `.env.local` și completează valorile:
   ```env
   VITE_SUPABASE_URL=https://xxxx.supabase.co
   VITE_SUPABASE_ANON_KEY=eyJ...
   ```
5. Pentru site-ul live, adaugă aceleași două variabile în **Vercel → Project Settings → Environment Variables**, apoi rulează din nou workflow-ul **Deploy pe Vercel** din GitHub Actions.
