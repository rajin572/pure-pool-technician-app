# PurePool Technician (React Native)

1:1 React Native port of `../purepool_technician_flutter` (design only, no API yet), started from `../purepool_main_app` (built on `app-template`)
(Expo SDK 57 · Expo Router · twrnc · RTK Query).

```bash
npm install
npx expo start          # Expo Go works
npm run typecheck
```

- Conversion rules, route table and known deviations: [docs/CONVERSION.md](docs/CONVERSION.md)
- Conventions: [AGENTS.md](AGENTS.md)
- Design tokens: `tailwind.config.js` (brand gradient #21B8E0 → #1668D6, Onest font)
- Screens: `src/features/<feature>/`, thin route files in `src/app/`
