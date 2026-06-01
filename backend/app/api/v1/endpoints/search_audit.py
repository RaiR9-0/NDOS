"""
NDOS — API: Búsqueda Global + Auditoría
Búsqueda unificada en nodos, sites y documentos.
"""
from uuid import UUID
from fastapi import APIRouter, Depends, Query
from sqlalchemy import select, or_
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.v1.deps import get_current_user, require_admin
from app.db.session import get_db
from app.models.all_models import AuditLog, Document, Node, Site, User
from app.schemas.schemas import AuditLogOut

search_router = APIRouter(prefix="/search", tags=["Búsqueda"])
audit_router  = APIRouter(prefix="/audit",  tags=["Auditoría"])


@search_router.get("/")
async def global_search(
    q: str = Query(..., min_length=2),
    limit: int = Query(30, le=100),
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
):
    """
    Búsqueda global en nodos, sites y documentos.
    Retorna resultados unificados con tipo de entidad.
    """
    pattern = f"%{q}%"
    results = []

    # Nodos
    nodes = await db.execute(
        select(Node)
        .where(or_(Node.name.ilike(pattern), Node.description.ilike(pattern)))
        .limit(limit // 3)
    )
    for n in nodes.scalars():
        results.append({
            "entity_type": "node",
            "id": str(n.id),
            "name": n.name,
            "type": n.type.value if hasattr(n.type, "value") else n.type,
            "status": n.status.value if hasattr(n.status, "value") else n.status,
        })

    # Sites
    sites = await db.execute(
        select(Site)
        .where(or_(Site.name.ilike(pattern), Site.city.ilike(pattern)))
        .limit(limit // 3)
    )
    for s in sites.scalars():
        results.append({
            "entity_type": "site",
            "id": str(s.id),
            "name": s.name,
            "type": "site",
            "status": s.status.value if hasattr(s.status, "value") else s.status,
        })

    # Documentos
    docs = await db.execute(
        select(Document)
        .where(or_(Document.title.ilike(pattern), Document.description.ilike(pattern)))
        .where(Document.is_latest == True)
        .limit(limit // 3)
    )
    for d in docs.scalars():
        results.append({
            "entity_type": "document",
            "id": str(d.id),
            "name": d.title,
            "type": d.category.value if hasattr(d.category, "value") else d.category,
            "status": None,
        })

    return {"query": q, "count": len(results), "results": results}


@audit_router.get("/", response_model=list[AuditLogOut])
async def list_audit(
    entity_type: str | None = None,
    user_id: UUID | None = None,
    limit: int = Query(100, le=500),
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_admin),
):
    """Historial de auditoría completo (solo admin)."""
    q = select(AuditLog).order_by(AuditLog.created_at.desc())
    if entity_type:
        q = q.where(AuditLog.entity_type == entity_type)
    if user_id:
        q = q.where(AuditLog.user_id == user_id)
    q = q.limit(limit)
    result = await db.execute(q)
    return result.scalars().all()
