# NDOS — Network Documentation and Organization System

Sistema integral **On-Premise** para documentación, localización y organización visual de infraestructura de redes empresariales, ISP y WISP.

---

## Stack Tecnológico

| Capa         | Tecnología                           |
|--------------|--------------------------------------|
| Backend      | Python 3.12 + FastAPI + SQLAlchemy   |
| Base de datos| PostgreSQL 15 + PostGIS              |
| Frontend     | Next.js 14 + React 18 + TypeScript   |
| Mapa 3D      | CesiumJS + Resium                    |
| Estado       | Zustand + TanStack Query             |
| Estilos      | TailwindCSS (tema oscuro)            |
| Contenedores | Docker + Docker Compose              |

---

## Inicio Rápido

### Prerrequisitos

- Docker Desktop (o Docker + Docker Compose)
- Token de Cesium Ion (gratuito en https://cesium.com/ion/)

### 1. Clonar y configurar

```bash
git clone <repo> ndos
cd ndos

# Editar token de Cesium en docker-compose.yml
# NEXT_PUBLIC_CESIUM_TOKEN: "tu-token-aqui"
```

### 2. Levantar todos los servicios

```bash
docker compose up --build -d
```

### 3. Acceder

| Servicio       | URL                        |
|----------------|----------------------------|
| Frontend       | http://localhost:3000      |
| API REST       | http://localhost:8000      |
| Documentación  | http://localhost:8000/api/docs |

**Credenciales iniciales:** `admin` / `admin123`
*(Cambiar inmediatamente en producción)*

---

## Estructura del Proyecto

```
ndos/
├── docker-compose.yml          # Orquestación de servicios
├── docker/
│   └── init.sql                # Esquema PostgreSQL + PostGIS
│
├── backend/                    # API FastAPI
│   ├── Dockerfile
│   ├── requirements.txt
│   └── app/
│       ├── main.py             # Punto de entrada + routers
│       ├── core/
│       │   ├── config.py       # Settings (env vars)
│       │   └── security.py     # JWT + bcrypt
│       ├── db/
│       │   └── session.py      # Motor async SQLAlchemy
│       ├── models/
│       │   └── all_models.py   # ORM + GeoAlchemy2
│       ├── schemas/
│       │   └── schemas.py      # Pydantic v2
│       └── api/v1/
│           ├── deps.py         # Auth dependencies
│           └── endpoints/
│               ├── auth.py           # Login + usuarios
│               ├── nodes.py          # CRUD nodos + GIS
│               ├── documents.py      # Upload/versionado
│               ├── fiber_ipam.py     # Fibra + IPAM
│               └── search_audit.py   # Búsqueda + auditoría
│
└── frontend/                   # App Next.js
    ├── Dockerfile
    ├── next.config.js
    ├── tailwind.config.js
    └── src/
        ├── app/
        │   ├── layout.tsx      # Root layout + providers
        │   ├── page.tsx        # Mapa principal (fullscreen)
        │   ├── login/          # Autenticación
        │   ├── nodes/          # Gestión de nodos
        │   ├── fiber/          # Módulo fibra óptica
        │   ├── ipam/           # Gestión de IPs
        │   └── audit/          # Auditoría
        ├── components/
        │   ├── map/NdosMap.tsx       # Mapa CesiumJS 3D
        │   ├── nodes/NodePanel.tsx   # Panel lateral de nodo
        │   └── layout/Sidebar.tsx    # Navegación + capas
        ├── store/ndos.store.ts  # Zustand (auth + mapa)
        └── lib/api.ts           # Cliente Axios + ndosApi
```

---

## API REST — Endpoints Principales

### Autenticación
| Método | Ruta              | Descripción             |
|--------|-------------------|-------------------------|
| POST   | /api/v1/auth/login | Login → JWT             |
| GET    | /api/v1/auth/me    | Usuario actual          |

### Nodos
| Método | Ruta                   | Descripción              |
|--------|------------------------|--------------------------|
| GET    | /api/v1/nodes          | Listar (filtros + búsqueda) |
| POST   | /api/v1/nodes          | Crear nodo               |
| GET    | /api/v1/nodes/{id}     | Detalle completo         |
| PUT    | /api/v1/nodes/{id}     | Actualizar               |
| DELETE | /api/v1/nodes/{id}     | Eliminar                 |
| GET    | /api/v1/nodes/{id}/children | Nodos hijos         |

### Documentos
| Método | Ruta                        | Descripción              |
|--------|-----------------------------|--------------------------|
| POST   | /api/v1/documents/upload    | Subir archivo            |
| GET    | /api/v1/documents           | Listar (por nodo/site)   |
| GET    | /api/v1/documents/{id}/download | Descargar            |
| GET    | /api/v1/documents/{id}/versions | Historial de versiones|

### Fibra Óptica
| Método | Ruta                               | Descripción           |
|--------|------------------------------------|-----------------------|
| POST   | /api/v1/fiber/cables               | Crear cable           |
| GET    | /api/v1/fiber/cables/{id}/strands  | Ver hilos del cable   |
| PATCH  | /api/v1/fiber/strands/{id}         | Editar hilo           |

### IPAM
| Método | Ruta                           | Descripción              |
|--------|--------------------------------|--------------------------|
| POST   | /api/v1/ipam/segments          | Crear segmento CIDR      |
| GET    | /api/v1/ipam/segments          | Listar segmentos         |
| GET    | /api/v1/ipam/segments/{id}/usage | Estadísticas de uso   |
| POST   | /api/v1/ipam/addresses         | Registrar IP             |

---

## Roles y Permisos

| Rol          | Crear | Editar | Eliminar | Ver | Auditoría |
|--------------|:-----:|:------:|:--------:|:---:|:---------:|
| admin        | ✓     | ✓      | ✓        | ✓   | ✓         |
| engineer     | ✓     | ✓      | ✓        | ✓   | —         |
| documenter   | —     | —      | —        | ✓   | —         |
| operator     | —     | —      | —        | ✓   | —         |
| viewer       | —     | —      | —        | ✓   | —         |

---

## Tipos de Nodos Soportados

`site` `tower` `switch` `router` `access_point` `radio`
`olt` `onu` `server` `nap_box` `odf` `splitter`
`backbone` `wireless_link` `client_corp` `camera` `ups` `rack`

---

## Variables de Entorno

### Backend
```env
DATABASE_URL=postgresql+asyncpg://ndos_user:ndos_secret@db:5432/ndos
SECRET_KEY=cambiar-en-produccion-minimo-32-caracteres
ACCESS_TOKEN_EXPIRE_MINUTES=480
UPLOAD_DIR=/app/uploads
MAX_FILE_SIZE_MB=100
```

### Frontend
```env
NEXT_PUBLIC_API_URL=http://localhost:8000
NEXT_PUBLIC_CESIUM_TOKEN=tu-token-cesium-ion
```

---

## Integraciones Futuras Previstas

La arquitectura está preparada para:

- **SNMP** — Polling de estado de dispositivos
- **MikroTik RouterOS API** — Sincronización de configuraciones
- **UISP** — Integración con Ubiquiti
- **SSH** — Extracción automática de configuraciones
- **NetFlow / sFlow** — Análisis de tráfico
- **Syslog** — Ingesta de logs de red
- **IA** — Análisis predictivo de fallos

---

## Producción

```bash
# Cambiar contraseñas y secret key
# Configurar SSL con nginx reverse proxy
# Habilitar backups de PostgreSQL
docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d
```

---

*NDOS — Desarrollado para entornos On-Premise. Sin dependencias de servicios cloud.*
