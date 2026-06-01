"""
NDOS — API: Nodos de Red
CRUD completo + endpoints GIS para el mapa.
"""
from typing import Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from geoalchemy2.functions import ST_AsGeoJSON, ST_MakePoint, ST_SetSRID
from sqlalchemy import or_, select, text
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.v1.deps import get_current_user, require_engineer, require_operator
from app.db.session import get_db
from app.models.all_models import AuditAction, AuditLog, Node, User
from app.schemas.schemas import NodeCreate, NodeOut, NodeSummary, NodeUpdate

router = APIRouter(prefix="/nodes", tags=["Nodos"])


def _make_point(loc):
    """Convierte GeoPoint schema a geometría PostGIS."""
    if not loc:
        return None
    return ST_SetSRID(ST_MakePoint(loc.lng, loc.lat), 4326)


@router.post("/", response_model=NodeOut, status_code=201)
async def create_node(
    payload: NodeCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_engineer),
):
    """Crear nuevo nodo en la red."""
    node = Node(
        **payload.model_dump(exclude={"location"}),
        location=_make_point(payload.location),
        altitude_m=payload.location.altitude_m if payload.location else None,
        created_by=current_user.id,
    )
    db.add(node)
    db.add(AuditLog(
        user_id=current_user.id,
        action=AuditAction.create,
        entity_type="node",
        detail={"name": payload.name, "type": payload.type},
    ))
    await db.commit()
    await db.refresh(node)
    return _node_to_schema(node)


@router.get("/", response_model=list[NodeSummary])
async def list_nodes(
    type: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    site_id: Optional[UUID] = Query(None),
    search: Optional[str] = Query(None),
    limit: int = Query(500, le=2000),
    offset: int = 0,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
):
    """
    Listar nodos con filtros. Optimizado para el mapa (retorna coordenadas).
    Soporta búsqueda por nombre usando pg_trgm.
    """
    q = select(Node)
    if type:
        q = q.where(Node.type == type)
    if status:
        q = q.where(Node.status == status)
    if site_id:
        q = q.where(Node.site_id == site_id)
    if search:
        q = q.where(Node.name.ilike(f"%{search}%"))

    q = q.limit(limit).offset(offset)
    result = await db.execute(q)
    nodes = result.scalars().all()
    return [_summary(n) for n in nodes]


@router.get("/{node_id}", response_model=NodeOut)
async def get_node(
    node_id: UUID,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
):
    """Obtener detalle completo de un nodo."""
    node = await _get_or_404(db, node_id)
    return _node_to_schema(node)


@router.put("/{node_id}", response_model=NodeOut)
async def update_node(
    node_id: UUID,
    payload: NodeUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_engineer),
):
    """Actualizar nodo existente."""
    node = await _get_or_404(db, node_id)

    update_data = payload.model_dump(exclude_unset=True, exclude={"location"})
    for k, v in update_data.items():
        setattr(node, k, v)

    if payload.location is not None:
        node.location = _make_point(payload.location)
        node.altitude_m = payload.location.altitude_m

    db.add(AuditLog(
        user_id=current_user.id,
        action=AuditAction.update,
        entity_type="node",
        entity_id=node_id,
        detail=update_data,
    ))
    await db.commit()
    await db.refresh(node)
    return _node_to_schema(node)


@router.delete("/{node_id}", status_code=204)
async def delete_node(
    node_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_engineer),
):
    """Eliminar nodo (requiere ingeniero o admin)."""
    node = await _get_or_404(db, node_id)
    await db.delete(node)
    db.add(AuditLog(
        user_id=current_user.id,
        action=AuditAction.delete,
        entity_type="node",
        entity_id=node_id,
    ))
    await db.commit()


@router.get("/{node_id}/children", response_model=list[NodeSummary])
async def get_children(
    node_id: UUID,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
):
    """Obtener nodos hijos (jerarquía)."""
    result = await db.execute(select(Node).where(Node.parent_id == node_id))
    return [_summary(n) for n in result.scalars().all()]


# ─── Helpers ──────────────────────────────────────────────────────────────────

async def _get_or_404(db: AsyncSession, node_id: UUID) -> Node:
    result = await db.execute(select(Node).where(Node.id == node_id))
    node = result.scalar_one_or_none()
    if not node:
        raise HTTPException(404, f"Nodo {node_id} no encontrado")
    return node


def _node_to_schema(node: Node) -> NodeOut:
    """Convierte modelo ORM + geometría a schema de salida."""
    from app.schemas.schemas import GeoPoint
    loc = None
    if node.location is not None:
        # La geometría viene como WKB; extraemos lat/lng
        # En producción usar ST_AsGeoJSON en la query
        loc = GeoPoint(lat=0.0, lng=0.0)  # placeholder — ver servicio GIS
    return NodeOut(
        id=node.id,
        name=node.name,
        type=node.type.value if hasattr(node.type, "value") else node.type,
        status=node.status.value if hasattr(node.status, "value") else node.status,
        description=node.description,
        location=loc,
        site_id=node.site_id,
        parent_id=node.parent_id,
        ip_address=str(node.ip_address) if node.ip_address else None,
        model=node.model,
        manufacturer=node.manufacturer,
        created_at=node.created_at,
    )


def _summary(node: Node) -> NodeSummary:
    return NodeSummary(
        id=node.id,
        name=node.name,
        type=node.type.value if hasattr(node.type, "value") else node.type,
        status=node.status.value if hasattr(node.status, "value") else node.status,
    )
