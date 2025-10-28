# SmartMail - Privacy First Email Assistant

Ein intelligenter E-Mail-Assistent mit KI-Klassifikation und automatischer Antwortentwurf-Erstellung, der Datenschutz an erste Stelle stellt.

## 🎯 Features

- **E-Mail-Klassifikation**: Automatische Kategorisierung eingehender E-Mails mit KI
- **Antwortentwürfe**: Intelligente Draft-Erstellung für Support, Bewerbungen und private E-Mails
- **Multi-Provider**: Unterstützung für Gmail, Outlook, iCloud Mail und Hostpoint Mail
- **Privacy-First**: Keine dauerhafte Speicherung von E-Mail-Inhalten
- **Verschlüsselung**: Sichere Speicherung von Zugangsdaten

## 🛠️ Tech Stack

- **Frontend**: Next.js 14, React, TypeScript, Tailwind CSS, shadcn/ui
- **Backend**: Node.js, BullMQ, Redis
- **Datenbank**: PostgreSQL (Neon)
- **ORM**: Prisma
- **KI**: OpenAI GPT-4o-mini & GPT-4.1, LangChain
- **Auth**: NextAuth.js
- **E-Mail**: Gmail API, Microsoft Graph, IMAP/SMTP

## 🚀 Quick Start

### 1. Repository klonen und Dependencies installieren

```bash
git clone <repository-url>
cd smartmail
npm install
```

### 2. Umgebungsvariablen konfigurieren

```bash
cp env.example .env.local
```

Fülle die `.env.local` mit deinen API-Keys und Konfigurationen aus.

### 3. Datenbank einrichten

```bash
npm run db:push
npm run db:generate
```

### 4. Entwicklungsserver starten

```bash
# Web-App starten
npm run dev

# Worker starten (in separatem Terminal)
npm run worker
```

## 📁 Projektstruktur

```
smartmail/
├── apps/
│   ├── web/           # Next.js Web-App
│   └── worker/        # BullMQ Worker für E-Mail-Verarbeitung
├── packages/
│   ├── core/          # Shared utilities, LLM config, types
│   └── db/            # Prisma schema und client
└── README.md
```

## 🔧 Konfiguration

### Umgebungsvariablen

Siehe `env.example` für alle erforderlichen Variablen:

- `DATABASE_URL`: PostgreSQL Verbindungsstring
- `REDIS_URL`: Redis Verbindungsstring
- `OPENAI_API_KEY`: OpenAI API Key
- `NEXTAUTH_SECRET`: NextAuth Secret
- OAuth Credentials für Gmail und Outlook
- IMAP/SMTP Konfiguration für iCloud und Hostpoint

### E-Mail-Provider Setup

#### Gmail
1. Google Cloud Console Projekt erstellen
2. Gmail API aktivieren
3. OAuth 2.0 Credentials erstellen
4. Redirect URI: `http://localhost:3000/api/oauth/google/callback`

#### Outlook
1. Azure App Registration erstellen
2. Microsoft Graph API Berechtigungen hinzufügen
3. Client Secret generieren
4. Redirect URI: `http://localhost:3000/api/oauth/ms/callback`

#### iCloud Mail
- App-spezifisches Passwort verwenden
- IMAP: `imap.mail.me.com:993` (SSL)
- SMTP: `smtp.mail.me.com:587` (STARTTLS)

#### Hostpoint Mail
- IMAP: `imap.mail.hostpoint.ch:993` (SSL)
- SMTP: `asmtp.mail.hostpoint.ch:465` (SSL)

## 🧠 KI-Klassifikation

### Kategorien
- **Rechnung**: Rechnungen, Zahlungsaufforderungen
- **Bewerbung**: Bewerbungsschreiben, Jobangebote
- **Newsletter**: Marketing-E-Mails, Newsletter
- **Support**: Kundensupport, technische Hilfe
- **Privat**: Persönliche E-Mails
- **Spam**: Unerwünschte E-Mails
- **Sonstiges**: Andere geschäftliche E-Mails
- **Unklar**: Nicht eindeutig klassifizierbar

### Draft-Erstellung
Automatische Antwortentwürfe werden nur für folgende Kategorien erstellt:
- Support
- Bewerbung
- Privat

## 🔐 Datenschutz & Sicherheit

- **Datensparsamkeit**: Keine E-Mail-Bodies dauerhaft gespeichert
- **Verschlüsselung**: Alle sensiblen Daten verschlüsselt gespeichert
- **Least Privilege**: Minimale API-Berechtigungen
- **EU/CH-Regionen**: Alle Services in europäischen Regionen
- **Kein Auto-Send**: Antworten werden nur als Entwürfe erstellt

## 📱 UI-Seiten

- `/`: Landing Page
- `/inbox`: E-Mail-Übersicht mit Klassifikation
- `/message/[id]`: E-Mail-Detailansicht mit Draft
- `/connect`: Provider-Verbindung
- `/settings`: Konten-Verwaltung

## 🚀 Deployment

### Vercel (Web-App)
```bash
npm run build
# Deploy zu Vercel
```

### Railway/Render (Worker)
```bash
npm run build
# Deploy Worker-Service
```

### Umgebungsvariablen für Production
Alle Variablen aus `env.example` müssen in der Production-Umgebung gesetzt werden.

## 🤝 Contributing

1. Fork das Repository
2. Feature Branch erstellen (`git checkout -b feature/amazing-feature`)
3. Commits erstellen (`git commit -m 'Add amazing feature'`)
4. Branch pushen (`git push origin feature/amazing-feature`)
5. Pull Request erstellen

## 📄 Lizenz

Dieses Projekt ist unter der MIT-Lizenz lizenziert.

## 🆘 Support

Bei Fragen oder Problemen:
1. Issues im Repository erstellen
2. Dokumentation durchsuchen
3. Community-Diskussionen nutzen

---

**SmartMail** - Intelligente E-Mail-Verwaltung mit Datenschutz im Fokus 🚀

