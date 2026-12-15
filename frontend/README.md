# Frontend (Client)

React + TypeScript + Vite + Tailwind CSS. Pokretanje je opisano u [glavnom README-ju](../README.md#frontend).

```bash
npm run dev      # razvojni server na http://localhost:3000
npm run build    # provera tipova i produkcijski build u dist/
npm run lint     # oxlint
```

U kodu su dostupne samo promenljive iz `.env` sa prefiksom `VITE_` (`import.meta.env.VITE_API_URL`).
