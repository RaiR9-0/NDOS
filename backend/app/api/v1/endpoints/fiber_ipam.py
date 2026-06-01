"""
NDOS — API: Fibra Óptica + IPAM
Módulos especializados para administración de fibra e IP.
"""
from typing import Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.v1.deps import get_current_user, require_engineer
from app.db.session import get_db
from app.models.all_models import (
    FiberCable, FiberStrand, IpAddress, IpSegment, User
)
from app.schemas.schemas import (
    FiberCableCreate, FiberCableOut, FiberStrandUpdate,
    IpAddressCreate, IpAddressOut, IpSegmentCreate,
)

# ─── FIBRA ÓPTICA ─────────────────────────────────────────────────────────────

fiber_router = APIRouter(prefix="/fiber", tags=["Fibra Óptica"])


@fiber_router.post("/cables", response_model=FiberCableOut, status_code=201)
async def create_cable(
    payload: FiberCableCreate,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_engineer),
):
    """Registrar nuevo cable de fibra óptica."""
    cable = FiberCable(**payload.model_dump())
    db.add(cable)
    await db.flush()  # Obtener ID antes de crear hilos

    # Crear todos los hilos automáticamente
    colors = [
        "azul","naranja","verde","café","gris",
        "blanco","rojo","negro","amarillo","violeta",
        "rosa","aguamarina"
    ]
    for i in range(1, payload.total_strands + 1):
        color = colors[(i - 1) % len(colors)]
        strand = FiberStrand(
            cable_id=cable.id,
            strand_number=i,
            color=color,
        )
        db.add(strand)

    await db.commit()
    await db.refresh(cable)
    return cable


@fiber_router.get("/cables", response_model=list[FiberCableOut])
async def list_cables(
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
):
    result = await db.execute(select(FiberCable).order_by(FiberCable.name))
    return result.scalars().all()


@fiber_router.get("/cables/{cable_id}/strands")
async def get_strands(
    cable_id: UUID,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
):
    """Obtener todos los hilos de un cable con su estado."""
    result = await db.execute(
        select(FiberStrand)
        .where(FiberStrand.cable_id == cable_id)
        .order_by(FiberStrand.strand_number)
    )
    strands = result.scalars().all()
    return [
        {
            "id": str(s.id),
            "strand_number": s.strand_number,
            "color": s.color,
            "status": s.status.value if hasattr(s.status, "value") else s.status,
            "origin_node": str(s.origin_node) if s.origin_node else None,
            "dest_node": str(s.dest_node) if s.dest_node else None,
            "description": s.description,
        }
        for s in strands
    ]


@fiber_router.patch("/strands/{strand_id}")
async def update_strand(
    strand_id: UUID,
    payload: FiberStrandUpdate,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_engineer),
):
    """Actualizar hilo individual (asignar uso, color, estado)."""
    result = await db.execute(select(FiberStrand).where(FiberStrand.id == strand_id))
    strand = result.scalar_one_or_none()
    if not strand:
        raise HTTPException(404, "Hilo no encontrado")

    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(strand, k, v)
    await db.commit()
    return {"ok": True}


# ─── IPAM ─────────────────────────────────────────────────────────────────────

ipam_router = APIRouter(prefix="/ipam", tags=["IPAM"])


@ipam_router.post("/segments", status_code=201)
async def create_segment(
    payload: IpSegmentCreate,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_engineer),
):
    """Crear segmento de red (CIDR)."""
    seg = IpSegment(**payload.model_dump())
    db.add(seg)
    await db.commit()
    await db.refresh(seg)
    return {
        "id": str(seg.id),
        "network": seg.network,
        "version": seg.version.value if hasattr(seg.version, "value") else seg.version,
        "name": seg.name,
        "gateway": str(seg.gateway) if seg.gateway else None,
    }


@ipam_router.get("/segments")
async def list_segments(
    site_id: Optional[UUID] = None,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
):
    q = select(IpSegment)
    if site_id:
        q = q.where(IpSegment.site_id == site_id)
    result = await db.execute(q)
    segs = result.scalars().all()
    return [
        {
            "id": str(s.id),
            "network": s.network,
            "name": s.name,
            "gateway": str(s.gateway) if s.gateway else None,
        }
        for s in segs
    ]


@ipam_router.post("/addresses", response_model=IpAddressOut, status_code=201)
async def register_ip(
    payload: IpAddressCreate,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_engineer),
):
    """Registrar dirección IP y asociarla a nodo/segmento."""
    ip = IpAddress(**payload.model_dump())
    db.add(ip)
    await db.commit()
    await db.refresh(ip)
    return ip


@ipam_router.get("/addresses", response_model=list[IpAddressOut])
async def list_ips(
    segment_id: Optional[UUID] = None,
    node_id: Optional[UUID] = None,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
):
    q = select(IpAddress)
    if segment_id:
        q = q.where(IpAddress.segment_id == segment_id)
    if node_id:
        q = q.where(IpAddress.node_id == node_id)
    result = await db.execute(q)
    return result.scalars().all()


@ipam_router.get("/segments/{segment_id}/usage")
async def segment_usage(
    segment_id: UUID,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
):
    """Estadísticas de uso de un segmento CIDR."""
    result = await db.execute(
        select(IpAddress).where(IpAddress.segment_id == segment_id)
    )
    addresses = result.scalars().all()
    return {
        "total_registered": len(addresses),
        "dhcp": sum(1 for a in addresses if a.is_dhcp),
        "reserved": sum(1 for a in addresses if a.is_reserved),
        "assigned": sum(1 for a in addresses if a.node_id),
    }
