# WebCard Invites

**An Arabic-first platform for creating digital invitations for weddings, engagements, henna nights and graduations.**

Customers pick a design, fill in their details, preview the result live and place an order. After approval they get a shareable invitation link with RSVP tracking and guest wishes.

🌐 **Live site:** [webcardinvites.com](https://webcardinvites.com)

![.NET 9](https://img.shields.io/badge/.NET-9-512BD4?logo=dotnet)
![React 19](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![SQL Server](https://img.shields.io/badge/SQL%20Server-EF%20Core%209-CC2927?logo=microsoftsqlserver)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)

---

## Screenshots

| Home | Designs |
|---|---|
| ![Home](docs/screenshots/home.png) | ![Designs](docs/screenshots/designs.png) |

| Editor (live preview) | Admin dashboard |
|---|---|
| ![Editor](docs/screenshots/editor.png) | ![Admin](docs/screenshots/admin.png) |

---

## Features

### For customers
- **Design catalog** grouped by category (wedding, engagement, henna, graduation), with a watermarked live preview of every design.
- **Editor with live preview.** Only the fields a design actually uses are shown, grouped by section, and the preview updates as you type.
- **Optional add-ons** chosen per order (RSVP, guest wishes, notes), with prices calculated on the server.
- **Custom audio clip.** Upload an audio *or video* file, pick the start point, and the browser trims it to a short MP3 before upload, with no server-side processing.
- **Multi-currency pricing.** Prices are shown in the visitor's local currency, based on their country.
- **Private order page.** A secret link where the customer sees the RSVP list (names, guest counts, total attendees) and reads, hides or deletes guest wishes.

### For guests
- A personalized invitation page with countdown, venue map button, audio and RSVP form.
- **Personalized link preview.** When the link is shared on WhatsApp, Instagram or Messenger, the preview image shows the couple's names and date. It's generated per order in the browser on a `<canvas>` from each design's background and layout file (`og.json`).

### For the admin
- **Template management.** Upload a design as a `.zip`, which is validated (file types, size, entry point). Then replace its files or cover, hide it, or assign it to a category.
- **Order workflow.** Review payment proofs, approve, edit, suspend or delete orders.
- **Web push notifications** to the admin's phone when a new order arrives.
- Site settings, featured designs on the home page, categories and currencies.

---

## How the template engine works

Each invitation design is a standalone HTML page stored on the server. The renderer turns it into a personal invitation:

1. **Placeholders.** Tokens like `{{GroomName}}` or `{{EventDayName}}` are replaced with the order's values. Every value is HTML-encoded first, and dates and times are formatted in Arabic, for example `٧:٠٠ مساءً`.
2. **Feature blocks.** Elements marked with `data-feature="rsvp"` (or another feature key) are removed from the page when the order doesn't include that feature.
3. **Runtime config.** A small `window.WC` object (slug, enabled features, event date) is injected, so the design's own JavaScript can call the API for RSVPs and wishes.
4. **Preview mode.** The same renderer produces catalog and editor previews, with sample data and a watermark.

This keeps designs independent from the app: a new design is just an HTML page that follows a small set of conventions.

---

## Tech stack

| Layer | Technologies |
|---|---|
| Backend | ASP.NET Core 9 (Web API), Entity Framework Core 9, SQL Server |
| Frontend | React 19, React Router 7, Vite 8 |
| Auth | Cookie authentication for the admin (HttpOnly, SameSite=Strict) |
| Media | SixLabors.ImageSharp (image optimization), lamejs (in-browser MP3 encoding), Canvas API (link preview images) |
| Notifications | Web Push (VAPID), SMTP email |
| Background jobs | Hosted service that cleans up expired invitations |
| Hosting | IIS (MonsterASP.NET) |

---

## Project structure

```
WebCard1.Server/            ASP.NET Core API
  Controllers/              Public API (templates, orders, RSVP, wishes, pricing…)
  Controllers/Admin/        Admin API (auth, orders, templates, settings, push)
  Services/                 InvitationRenderer, OrderRules, EmailService, ImageOptimizer…
  Models/ Dtos/ Data/       EF Core entities, DTOs and DbContext
  Migrations/               EF Core migrations

webcard1.client/            React + Vite frontend
  src/pages/                Home, Designs, Editor, Order page
  src/admin/                Admin dashboard
  src/components/           Shared UI (audio picker, country picker…)
```

---

## Getting started

### Prerequisites
- [.NET 9 SDK](https://dotnet.microsoft.com/download)
- [Node.js 20+](https://nodejs.org/)
- SQL Server (Express or LocalDB)

### 1. Configure
Update the connection string in `WebCard1.Server/appsettings.json` for your SQL Server instance:

```json
"DefaultConnection": "Server=.\\SQLEXPRESS;Database=WebCard1Db;Trusted_Connection=True;TrustServerCertificate=True"
```

Email is optional. To enable it locally, create `WebCard1.Server/appsettings.Development.json` (it's ignored by git):

```json
{
  "Smtp": {
    "Host": "smtp.gmail.com",
    "Port": "587",
    "User": "you@example.com",
    "Password": "your-app-password",
    "FromName": "WebCard Invites"
  }
}
```

### 2. Create the database
```bash
cd WebCard1.Server
dotnet ef database update
```

### 3. Run
Open `WebCard1.sln` in Visual Studio and press **F5**. The React dev server starts automatically through the SPA proxy.

Or from the command line:
```bash
cd webcard1.client && npm install
cd ../WebCard1.Server && dotnet run
```

---

## Security notes
- Secrets (database passwords, SMTP credentials) are kept out of the repository, in `appsettings.Production.json` and `appsettings.Development.json`, which are git-ignored.
- All template values are HTML-encoded before rendering, and user-supplied links are restricted to `https://`.
- Uploaded files are validated by type and size, and template archives are checked before extraction.
- Public forms use a honeypot field against spam bots.

---

## Author

**Osama Abu Hadba**, .NET full-stack developer
GitHub: [@os-osama-hub](https://github.com/os-osama-hub)
