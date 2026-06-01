"""
NDOS — Schemas Pydantic v2
Validación de entrada/salida para la API REST.
"""
from __future__ import annotations
from datetime import datetime
from typing import Any, Optional
from uuid import UUID

from pydantic import BaseModel, EmailStr, Field, field_validator


# ─── BASE ─────────────────────────────────────────────────────────────────────

class GeoPoint(BaseModel):
    """Punto geográfico WGS-84."""
    lat: float = Field(..., ge=-90, le=90)
    lng: float = Field(..., ge=-180, le=180)
    altitude_m: float | None = None


# ─── USUARIOS ─────────────────────────────────────────────────────────────────

class UserCreate(BaseModel):
    username: str = Field(..., min_length=3, max_length=64)
    email: EmailStr
    full_name: str | None = None
    password: str = Field(..., min_length=8)
    role: str = "viewer"

class UserOut(BaseModel):
    id: UUID
    username: str
    email: str
    full_name: str | None
    role: str
    is_active: bool
    created_at: datetime
    model_config = {"from_attributes": True}

class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


# ─── SITES ────────────────────────────────────────────────────────────────────

class SiteCreate(BaseModel):
    name: str = Field(..., max_length=128)
    description: str | None = None
    address: str | None = None
    city: str | None = None
    state: str | None = None
    country: str = "México"
    location: GeoPoint | None = None
    status: str = "active"

class SiteUpdate(SiteCreate):
    name: str | None = None

class SiteOut(BaseModel):
    id: UUID
    name: str
    description: str | None
    city: str | None
    country: str
    status: str
    location: GeoPoint | None = None
    created_at: datetime
    model_config = {"from_attributes": True}


# ─── NODOS ────────────────────────────────────────────────────────────────────

class NodeCreate(BaseModel):
    name: str = Field(..., max_length=128)
    type: str
    status: str = "active"
    description: str | None = None
    location: GeoPoint | None = None
    address: str | None = None
    site_id: UUID | None = None
    parent_id: UUID | None = None

    # Técnico
    ip_address: str | None = None
    subnet_mask: str | None = None
    gateway: str | None = None
    mac_address: str | None = None
    firmware: str | None = None
    model: str | None = None
    serial_number: str | None = None
    manufacturer: str | None = None
    power_watts: float | None = None

class NodeUpdate(NodeCreate):
    name: str | None = None
    type: str | None = None

class NodeOut(BaseModel):
    id: UUID
    name: str
    type: str
    status: str
    description: str | None
    location: GeoPoint | None = None
    site_id: UUID | None
    parent_id: UUID | None
    ip_address: str | None
    model: str | None
    manufacturer: str | None
    created_at: datetime
    model_config = {"from_attributes": True}

class NodeSummary(BaseModel):
    """Versión ligera para el mapa."""
    id: UUID
    name: str
    type: str
    status: str
    lat: float | None = None
    lng: float | None = None
    altitude_m: float | None = None
    model_config = {"from_attributes": True}


# ─── LINKS ────────────────────────────────────────────────────────────────────

class LinkCreate(BaseModel):
    name: str | None = None
    type: str
    node_a_id: UUID
    node_b_id: UUID
    bandwidth_mbps: float | None = None
    latency_ms: float | None = None
    description: str | None = None
    status: str = "active"

class LinkOut(BaseModel):
    id: UUID
    name: str | None
    type: str
    node_a_id: UUID
    node_b_id: UUID
    bandwidth_mbps: float | None
    status: str
    created_at: datetime
    model_config = {"from_attributes": True}


# ─── FIBRA ────────────────────────────────────────────────────────────────────

class FiberCableCreate(BaseModel):
    name: str = Field(..., max_length=128)
    fiber_type: str
    total_strands: int = Field(..., gt=0)
    description: str | None = None
    length_m: float | None = None
    status: str = "active"

class FiberStrandUpdate(BaseModel):
    color: str | None = None
    status: str | None = None
    origin_node: UUID | None = None
    dest_node: UUID | None = None
    description: str | None = None

class FiberCableOut(BaseModel):
    id: UUID
    name: str
    fiber_type: str
    total_strands: int
    status: str
    length_m: float | None
    created_at: datetime
    model_config = {"from_attributes": True}


# ─── IPAM ─────────────────────────────────────────────────────────────────────

class IpSegmentCreate(BaseModel):
    network: str  # CIDR e.g. "192.168.1.0/24"
    version: str = "ipv4"
    name: str | None = None
    description: str | None = None
    gateway: str | None = None
    site_id: UUID | None = None

class IpAddressCreate(BaseModel):
    address: str
    segment_id: UUID | None = None
    node_id: UUID | None = None
    description: str | None = None
    is_dhcp: bool = False
    is_reserved: bool = False

class IpAddressOut(BaseModel):
    id: UUID
    address: str
    segment_id: UUID | None
    node_id: UUID | None
    description: str | None
    is_dhcp: bool
    is_reserved: bool
    model_config = {"from_attributes": True}


# ─── DOCUMENTOS ───────────────────────────────────────────────────────────────

class DocumentOut(BaseModel):
    id: UUID
    title: str
    category: str
    description: str | None
    file_name: str
    file_size: int | None
    mime_type: str | None
    version: int
    is_latest: bool
    node_id: UUID | None
    site_id: UUID | None
    created_at: datetime
    model_config = {"from_attributes": True}


# ─── AUDITORÍA ────────────────────────────────────────────────────────────────

class AuditLogOut(BaseModel):
    id: UUID
    user_id: UUID | None
    action: str
    entity_type: str | None
    entity_id: UUID | None
    detail: dict | None
    created_at: datetime
    model_config = {"from_attributes": True}


# ─── BÚSQUEDA ─────────────────────────────────────────────────────────────────

class SearchResult(BaseModel):
    entity_type: str
    id: UUID
    name: str
    type: str | None = None
    status: str | None = None
    location: GeoPoint | None = None
