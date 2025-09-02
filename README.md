# Income Tax Calculator (Angular + .NET 8)

This project is a full-stack **Income Tax Calculator** with:

- A **public calculator** where users enter gross annual salary and see results (gross/net, monthly, tax breakdown).
- An **admin portal** (JWT-authenticated) where admins can **replace or archive all tax bands** atomically.

---

## Tech Stack

- **Frontend**
  - Angular 18 (standalone components, Angular Material)
  - RxJS, Reactive Forms, Signals
  - JWT-based authentication & route guards

- **Backend**
  - .NET 8 Web API
  - Entity Framework Core 8
  - JWT
  - SQL Server (localdb or any SQL Server)

---

## Features

### Public (no login)
- Enter gross annual salary
- Calculate income tax, net income, gross/net monthly equivalents
- See per-band tax breakdown (Band, Range, Rate, Portion, Tax)

### Admin (JWT-authenticated)
- Login via `/auth/login`
- View and edit all tax bands in a single table
- **Replace All**: atomically update the full set of tax bands
- **Archive All**: mark all bands inactive at once
- Server validation ensures:
  - Exactly one open-ended band
  - Bands are contiguous and non-overlapping
  - Integer values for limits and rates

---

### Prerequisites
- .NET 8 SDK
- SQL Server (localdb, Docker, or Azure SQL)
- EF Core tools (`dotnet tool install --global dotnet-ef`)

### Configuration
In `appsettings.json`:

```json
"ConnectionStrings": {
  "TaxDb": "Server=.;Database=TaxCalcDb;Trusted_Connection=True;TrustServerCertificate=True",
  "IdentityDb": "Server=.;Database=TaxIdentityDb;Trusted_Connection=True;TrustServerCertificate=True"
},
"Jwt": {
  "Key": "YOUR_SECRET_KEY",
  "Issuer": "TaxCalc",
  "Audience": "TaxCalcUsers"
}

