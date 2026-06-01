"""
NDOS — Network Documentation and Organization System
Punto de entrada principal del backend FastAPI.
"""
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware

from app.api.v1.endpoints.auth import router as auth_router, users_router
from app.api.v1.endpoints.documents import router as docs_router
from app.api.v1.endpoints.fiber_ipam import fiber_router, ipam_router
from app.api.v1.endpoints.nodes import router as nodes_router
from app.api.v1.endpoints.search_audit import audit_router, search_router
from app.core.config import get_settings

settings = get_settings()

# ─── Sitios (incluye CRUD básico) ─────────────────────────────────────────────
from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.db.session import get_db
from app.models.all_models import Site, Link, AuditAction, AuditLog, User
from app.api.v1.deps import get_current_user, require_engineer
from app.schemas.schemas import SiteCreate, SiteOut, LinkCreate, LinkOut
from uuid import UUID

sites_router = APIRouter(prefix="/sites", tags=["Sites"])

@sites_router.post("/", response_model=SiteOut, status_code=201)
async def create_site(
    payload: SiteCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_engineer),
):
    site = Site(**payload.model_dump(exclude={"location"}))
    db.add(site)
    await db.commit()
    await db.refresh(site)
    return SiteOut(
        id=site.id, name=site.name, description=site.description,
        city=site.city, country=site.country,
        status=site.status.value if hasattr(site.status, "value") else site.status,
        created_at=site.created_at,
    )

@sites_router.get("/", response_model=list[SiteOut])
async def list_sites(
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
):
    result = await db.execute(select(Site).order_by(Site.name))
    return [
        SiteOut(
            id=s.id, name=s.name, description=s.description,
            city=s.city, country=s.country,
            status=s.status.value if hasattr(s.status, "value") else s.status,
            created_at=s.created_at,
        )
        for s in result.scalars().all()
    ]

links_router = APIRouter(prefix="/links", tags=["Enlaces"])

@links_router.post("/", response_model=LinkOut, status_code=201)
async def create_link(
    payload: LinkCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_engineer),
):
    link = Link(**payload.model_dump())
    db.add(link)
    db.add(AuditLog(
        user_id=current_user.id,
        action=AuditAction.create,
        entity_type="link",
        detail={"type": payload.type, "node_a": str(payload.node_a_id)},
    ))
    await db.commit()
    await db.refresh(link)
    return link

@links_router.get("/", response_model=list[LinkOut])
async def list_links(
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
):
    result = await db.execute(select(Link).order_by(Link.created_at.desc()))
    return result.scalars().all()


# ─── App principal ─────────────────────────────────────────────────────────────

@asynccontextmanager
async def lifespan(app: FastAPI):
    print(f"🚀 NDOS {settings.APP_VERSION} iniciando...")
    yield
    print("🛑 NDOS apagando...")


app = FastAPI(
    title="NDOS API",
    description="Network Documentation and Organization System — API REST",
    version=settings.APP_VERSION,
    lifespan=lifespan,
    docs_url="/api/docs",
    redoc_url="/api/redoc",
)

# ─── Middleware ────────────────────────────────────────────────────────────────

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.add_middleware(GZipMiddleware, minimum_size=1000)

# ─── Routers ──────────────────────────────────────────────────────────────────

PREFIX = "/api/v1"

app.include_router(auth_router,    prefix=PREFIX)
app.include_router(users_router,   prefix=PREFIX)
app.include_router(sites_router,   prefix=PREFIX)
app.include_router(nodes_router,   prefix=PREFIX)
app.include_router(links_router,   prefix=PREFIX)
app.include_router(docs_router,    prefix=PREFIX)
app.include_router(fiber_router,   prefix=PREFIX)
app.include_router(ipam_router,    prefix=PREFIX)
app.include_router(search_router,  prefix=PREFIX)
app.include_router(audit_router,   prefix=PREFIX)


@app.get("/health")
async def health():
    return {"status": "ok", "app": settings.APP_NAME, "version": settings.APP_VERSION}
