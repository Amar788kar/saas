<div align="center">

# CRM BTP

**CRM SaaS multi-tenant pour les entreprises du BTP**

<img src="https://img.shields.io/badge/Go-1.26-00ADD8?style=for-the-badge&logo=go&logoColor=white" alt="Go" />
<img src="https://img.shields.io/badge/Gin-1.12-008ECF?style=for-the-badge&logo=gin&logoColor=white" alt="Gin" />
<img src="https://img.shields.io/badge/Angular-18-DD0031?style=for-the-badge&logo=angular&logoColor=white" alt="Angular" />
<img src="https://img.shields.io/badge/PostgreSQL-16-4169E1?style=for-the-badge&logo=postgresql&logoColor=white" alt="PostgreSQL" />
<img src="https://img.shields.io/badge/Redis-7-DC382D?style=for-the-badge&logo=redis&logoColor=white" alt="Redis" />
<img src="https://img.shields.io/badge/Traefik-v3-24A1C1?style=for-the-badge&logo=traefikproxy&logoColor=white" alt="Traefik" />
<img src="https://img.shields.io/badge/Docker-Compose-2496ED?style=for-the-badge&logo=docker&logoColor=white" alt="Docker" />

</div>

> Le code se trouve sur la branche [`backend`](https://github.com/Amar788kar/saas/tree/backend), dans le dossier `crm-btp/`.

## Fonctionnalites

- **Multi-tenant** : chaque entreprise a ses propres donnees, isolees par un middleware tenant.
- **Authentification** : JWT (access + refresh), mots de passe hashes en Argon2, blacklist des tokens dans Redis.
- **Securite** : RBAC par roles (admin, manager...), rate limiting sur login et register, en-tetes de securite.
- **Modules CRM** : prospects (leads), clients, visites, timeline d'activite, journal d'audit.
- **Frontend Angular 18** : tableau de bord, projets, devis, contrats, paiements, documents, materiaux, employes, taches, rapports.

## Architecture

```
crm-btp/
├── backend/            # API REST Go (Gin)
│   ├── cmd/api/        # point d'entree
│   ├── internal/       # auth, company, user, leads, clients, visits, timeline, audit, middleware, rbac
│   ├── pkg/            # hash (argon2), token (jwt), validator, response
│   ├── migrations/     # schema SQL
│   └── tests/
├── frontend/           # application Angular 18
├── infrastructure/     # config Traefik et Postgres
└── docker-compose.yml  # traefik + postgres + redis + backend + frontend
```

## Lancer le projet

```bash
git clone -b backend https://github.com/Amar788kar/saas.git
cd saas/crm-btp
cp .env.example .env    # puis changer les secrets
docker compose up -d --build
```

- Application : http://localhost
- API : `http://localhost/api/v1/health`
- Dashboard Traefik (dev) : http://localhost:8081

## API (extrait)

| Methode | Route | Acces |
| --- | --- | --- |
| POST | `/api/v1/auth/register` | public (rate limit) |
| POST | `/api/v1/auth/login` | public (rate limit) |
| POST | `/api/v1/auth/refresh` | public |
| GET | `/api/v1/auth/me` | connecte |
| GET / PUT | `/api/v1/company` | connecte / admin |
| GET / POST | `/api/v1/users` | admin, manager / admin |

## Tests

```bash
cd crm-btp/backend
go test ./tests/...
```
