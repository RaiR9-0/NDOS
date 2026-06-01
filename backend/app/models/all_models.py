"""
NDOS — Modelos ORM (SQLAlchemy + GeoAlchemy2)
Refleja exactamente el esquema SQL definido en init.sql
"""
import uuid
from datetime import datetime, timezone

from geoalchemy2 import Geometry
from sqlalchemy import (
    BigInteger, Boolean, CheckConstraint, Column,
    Enum, Float, ForeignKey, Integer, String, Text,
    TIMESTAMP, UniqueConstraint,
)
from sqlalchemy.dialects.postgresql import INET, JSONB, MACADDR, UUID
from sqlalchemy.orm import relationship

from app.db.session import Base

# ── helpers ──────────────────────────────────────────────────────────────────

def _uuid():
    return str(uuid.uuid4())

def _now():
    return datetime.now(timezone.utc)


# ─── ENUMS ───────────────────────────────────────────────────────────────────

import enum

class UserRole(str, enum.Enum):
    admin = "admin"; engineer = "engineer"; documenter = "documenter"
    operator = "operator"; viewer = "viewer"

class NodeType(str, enum.Enum):
    site="site"; tower="tower"; switch="switch"; router="router"
    access_point="access_point"; radio="radio"; olt="olt"; onu="onu"
    server="server"; nap_box="nap_box"; odf="odf"; splitter="splitter"
    fiber_tramo="fiber_tramo"; backbone="backbone"; wireless_link="wireless_link"
    client_corp="client_corp"; camera="camera"; ups="ups"; rack="rack"; other="other"

class OpStatus(str, enum.Enum):
    active="active"; inactive="inactive"; maintenance="maintenance"
    failure="failure"; planned="planned"

class LinkType(str, enum.Enum):
    fiber="fiber"; wireless="wireless"; backbone="backbone"
    copper="copper"; secondary="secondary"

class FiberType(str, enum.Enum):
    monomodo="monomodo"; multimodo_om1="multimodo_om1"
    multimodo_om2="multimodo_om2"; multimodo_om3="multimodo_om3"
    multimodo_om4="multimodo_om4"

class IpVersion(str, enum.Enum):
    ipv4="ipv4"; ipv6="ipv6"

class DocCategory(str, enum.Enum):
    diagram="diagram"; config="config"; evidence="evidence"; photo="photo"
    plan="plan"; manual="manual"; report="report"; other="other"

class AuditAction(str, enum.Enum):
    create="create"; update="update"; delete="delete"
    upload="upload"; download="download"; login="login"; logout="logout"


# ─── MODELOS ──────────────────────────────────────────────────────────────────

class User(Base):
    __tablename__ = "users"

    id         = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    username   = Column(String(64), unique=True, nullable=False)
    email      = Column(String(128), unique=True, nullable=False)
    full_name  = Column(String(128))
    hashed_pw  = Column(Text, nullable=False)
    role       = Column(Enum(UserRole), nullable=False, default=UserRole.viewer)
    is_active  = Column(Boolean, default=True)
    created_at = Column(TIMESTAMP(timezone=True), default=_now)
    updated_at = Column(TIMESTAMP(timezone=True), default=_now, onupdate=_now)


class Site(Base):
    __tablename__ = "sites"

    id          = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name        = Column(String(128), nullable=False)
    description = Column(Text)
    address     = Column(Text)
    city        = Column(String(64))
    state       = Column(String(64))
    country     = Column(String(64), default="México")
    location    = Column(Geometry("POINT", srid=4326))
    altitude_m  = Column(Float)
    status      = Column(Enum(OpStatus), default=OpStatus.active)
    created_at  = Column(TIMESTAMP(timezone=True), default=_now)
    updated_at  = Column(TIMESTAMP(timezone=True), default=_now, onupdate=_now)

    nodes       = relationship("Node", back_populates="site")
    documents   = relationship("Document", back_populates="site")


class Node(Base):
    __tablename__ = "nodes"

    id            = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name          = Column(String(128), nullable=False)
    type          = Column(Enum(NodeType), nullable=False)
    status        = Column(Enum(OpStatus), default=OpStatus.active)
    description   = Column(Text)

    # Ubicación
    location      = Column(Geometry("POINT", srid=4326))
    altitude_m    = Column(Float)
    address       = Column(Text)
    site_id       = Column(UUID(as_uuid=True), ForeignKey("sites.id"))

    # Técnico
    ip_address    = Column(INET)
    subnet_mask   = Column(String(18))
    gateway       = Column(INET)
    mac_address   = Column(MACADDR)
    firmware      = Column(String(64))
    model         = Column(String(128))
    serial_number = Column(String(128))
    manufacturer  = Column(String(128))
    power_watts   = Column(Float)

    # Jerarquía
    parent_id     = Column(UUID(as_uuid=True), ForeignKey("nodes.id"))
    created_by    = Column(UUID(as_uuid=True), ForeignKey("users.id"))
    created_at    = Column(TIMESTAMP(timezone=True), default=_now)
    updated_at    = Column(TIMESTAMP(timezone=True), default=_now, onupdate=_now)

    site        = relationship("Site", back_populates="nodes")
    interfaces  = relationship("Interface", back_populates="node", cascade="all, delete")
    documents   = relationship("Document", back_populates="node")
    children    = relationship("Node", backref="parent", remote_side="Node.id", foreign_keys="Node.parent_id")


class Interface(Base):
    __tablename__ = "interfaces"

    id          = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    node_id     = Column(UUID(as_uuid=True), ForeignKey("nodes.id", ondelete="CASCADE"), nullable=False)
    name        = Column(String(64), nullable=False)
    description = Column(Text)
    mac_address = Column(MACADDR)
    speed_mbps  = Column(Integer)
    is_trunk    = Column(Boolean, default=False)
    is_active   = Column(Boolean, default=True)
    created_at  = Column(TIMESTAMP(timezone=True), default=_now)

    node = relationship("Node", back_populates="interfaces")


class VLAN(Base):
    __tablename__ = "vlans"

    id          = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    vlan_id     = Column(Integer, nullable=False)
    name        = Column(String(64), nullable=False)
    description = Column(Text)
    site_id     = Column(UUID(as_uuid=True), ForeignKey("sites.id"))
    created_at  = Column(TIMESTAMP(timezone=True), default=_now)

    __table_args__ = (CheckConstraint("vlan_id BETWEEN 1 AND 4094"),)


class IpSegment(Base):
    __tablename__ = "ip_segments"

    id          = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    network     = Column(String(50), nullable=False)  # CIDR
    version     = Column(Enum(IpVersion), default=IpVersion.ipv4)
    name        = Column(String(128))
    description = Column(Text)
    vlan_id     = Column(UUID(as_uuid=True), ForeignKey("vlans.id"))
    gateway     = Column(INET)
    site_id     = Column(UUID(as_uuid=True), ForeignKey("sites.id"))
    created_at  = Column(TIMESTAMP(timezone=True), default=_now)

    addresses   = relationship("IpAddress", back_populates="segment")


class IpAddress(Base):
    __tablename__ = "ip_addresses"

    id           = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    address      = Column(INET, unique=True, nullable=False)
    segment_id   = Column(UUID(as_uuid=True), ForeignKey("ip_segments.id"))
    node_id      = Column(UUID(as_uuid=True), ForeignKey("nodes.id"))
    interface_id = Column(UUID(as_uuid=True), ForeignKey("interfaces.id"))
    vlan_id      = Column(UUID(as_uuid=True), ForeignKey("vlans.id"))
    description  = Column(Text)
    is_dhcp      = Column(Boolean, default=False)
    is_reserved  = Column(Boolean, default=False)
    created_at   = Column(TIMESTAMP(timezone=True), default=_now)

    segment = relationship("IpSegment", back_populates="addresses")


class Link(Base):
    __tablename__ = "links"

    id             = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name           = Column(String(128))
    type           = Column(Enum(LinkType), nullable=False)
    node_a_id      = Column(UUID(as_uuid=True), ForeignKey("nodes.id", ondelete="CASCADE"), nullable=False)
    node_b_id      = Column(UUID(as_uuid=True), ForeignKey("nodes.id", ondelete="CASCADE"), nullable=False)
    bandwidth_mbps = Column(Float)
    latency_ms     = Column(Float)
    description    = Column(Text)
    status         = Column(Enum(OpStatus), default=OpStatus.active)
    route          = Column(Geometry("LINESTRING", srid=4326))
    created_at     = Column(TIMESTAMP(timezone=True), default=_now)
    updated_at     = Column(TIMESTAMP(timezone=True), default=_now, onupdate=_now)

    node_a    = relationship("Node", foreign_keys=[node_a_id])
    node_b    = relationship("Node", foreign_keys=[node_b_id])
    documents = relationship("Document", back_populates="link")


class FiberCable(Base):
    __tablename__ = "fiber_cables"

    id            = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name          = Column(String(128), nullable=False)
    fiber_type    = Column(Enum(FiberType), nullable=False)
    total_strands = Column(Integer, nullable=False)
    description   = Column(Text)
    status        = Column(Enum(OpStatus), default=OpStatus.active)
    route         = Column(Geometry("LINESTRING", srid=4326))
    length_m      = Column(Float)
    created_at    = Column(TIMESTAMP(timezone=True), default=_now)

    strands = relationship("FiberStrand", back_populates="cable", cascade="all, delete")


class FiberStrand(Base):
    __tablename__ = "fiber_strands"

    id            = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    cable_id      = Column(UUID(as_uuid=True), ForeignKey("fiber_cables.id", ondelete="CASCADE"), nullable=False)
    strand_number = Column(Integer, nullable=False)
    color         = Column(String(32))
    status        = Column(Enum(OpStatus), default=OpStatus.active)
    origin_node   = Column(UUID(as_uuid=True), ForeignKey("nodes.id"))
    dest_node     = Column(UUID(as_uuid=True), ForeignKey("nodes.id"))
    description   = Column(Text)

    cable = relationship("FiberCable", back_populates="strands")
    __table_args__ = (UniqueConstraint("cable_id", "strand_number"),)


class Document(Base):
    __tablename__ = "documents"

    id            = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    title         = Column(String(256), nullable=False)
    category      = Column(Enum(DocCategory), nullable=False)
    description   = Column(Text)
    file_path     = Column(Text, nullable=False)
    file_name     = Column(Text, nullable=False)
    file_size     = Column(BigInteger)
    mime_type     = Column(String(128))
    version       = Column(Integer, default=1)
    is_latest     = Column(Boolean, default=True)
    parent_doc_id = Column(UUID(as_uuid=True), ForeignKey("documents.id"))

    node_id       = Column(UUID(as_uuid=True), ForeignKey("nodes.id"))
    site_id       = Column(UUID(as_uuid=True), ForeignKey("sites.id"))
    link_id       = Column(UUID(as_uuid=True), ForeignKey("links.id"))
    uploaded_by   = Column(UUID(as_uuid=True), ForeignKey("users.id"))
    created_at    = Column(TIMESTAMP(timezone=True), default=_now)

    node = relationship("Node", back_populates="documents")
    site = relationship("Site", back_populates="documents")
    link = relationship("Link", back_populates="documents")


class AuditLog(Base):
    __tablename__ = "audit_log"

    id          = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id     = Column(UUID(as_uuid=True), ForeignKey("users.id"))
    action      = Column(Enum(AuditAction), nullable=False)
    entity_type = Column(String(64))
    entity_id   = Column(UUID(as_uuid=True))
    detail      = Column(JSONB)
    ip_address  = Column(INET)
    created_at  = Column(TIMESTAMP(timezone=True), default=_now)
