# Solitär

Klondike als installierbare Web-App (PWA) für Handy und Tablet, offline spielbar.

```bash
npm install
npm run dev      # Entwicklung, auch im WLAN erreichbar
npm test         # Spiellogik
npm run build    # Produktion nach dist/
npm run preview  # Build lokal testen
npm run icons    # PNG-Icons aus public/icon.svg erzeugen
```

Installieren und Offline-Modus funktionieren nur über HTTPS (oder localhost).
`dist/` kann auf jedem statischen Hoster liegen (im Wurzelverzeichnis der Domain).
