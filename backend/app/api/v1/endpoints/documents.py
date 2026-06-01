"""
NDOS — API: Gestión Documental
Upload, versionado, descarga y eliminación de archivos por nodo/site.
"""
import mimetypes
import shutil
import uuid
from pathlib import Path
from typing import Optional
from uuid import UUID

import aiofiles
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from fastapi.responses import FileResponse
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.v1.deps import get_current_user, require_operator
from app.core.config import get_settings
from app.db.session import get_db
from app.models.all_models import AuditAction, AuditLog, Document, DocCategory, User
from app.schemas.schemas import DocumentOut

router = APIRouter(prefix="/documents", tags=["Documentos"])
settings = get_settings()


def _upload_path(entity_type: str, entity_id: UUID) -> Path:
    """Retorna directorio de uploads estructurado por entidad."""
    p = settings.UPLOAD_DIR / entity_type / str(entity_id)
    p.mkdir(parents=True, exist_ok=True)
    return p


@router.post("/upload", response_model=DocumentOut, status_code=201)
async def upload_document(
    title: str = Form(...),
    category: str = Form(...),
    description: str = Form(None),
    node_id: Optional[UUID] = Form(None),
    site_id: Optional[UUID] = Form(None),
    link_id: Optional[UUID] = Form(None),
    file: UploadFile = File(...),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_operator),
):
    """
    Subir documento y asociarlo a nodo, site o enlace.
    Soporta versionado automático (si ya existe doc con mismo nombre en entidad).
    """
    # Validación de tamaño
    contents = await file.read()
    size_mb = len(contents) / (1024 * 1024)
    if size_mb > settings.MAX_FILE_SIZE_MB:
        raise HTTPException(413, f"Archivo supera el límite de {settings.MAX_FILE_SIZE_MB} MB")

    # Detectar versión existente
    entity_id = node_id or site_id or link_id
    entity_type = "node" if node_id else ("site" if site_id else "link")
    version = 1

    if entity_id:
        existing = await db.execute(
            select(Document)
            .where(Document.title == title)
            .where(Document.is_latest == True)
            .where(
                (Document.node_id == node_id) |
                (Document.site_id == site_id) |
                (Document.link_id == link_id)
            )
        )
        prev_doc = existing.scalar_one_or_none()
        if prev_doc:
            version = prev_doc.version + 1
            prev_doc.is_latest = False  # marcar versión anterior

    # Guardar archivo
    upload_dir = _upload_path(entity_type, entity_id or uuid.uuid4())
    unique_name = f"{uuid.uuid4().hex}_{file.filename}"
    file_path = upload_dir / unique_name

    async with aiofiles.open(file_path, "wb") as f:
        await f.write(contents)

    doc = Document(
        title=title,
        category=category,
        description=description,
        file_path=str(file_path),
        file_name=file.filename,
        file_size=len(contents),
        mime_type=file.content_type or mimetypes.guess_type(file.filename)[0],
        version=version,
        node_id=node_id,
        site_id=site_id,
        link_id=link_id,
        uploaded_by=current_user.id,
    )
    db.add(doc)
    db.add(AuditLog(
        user_id=current_user.id,
        action=AuditAction.upload,
        entity_type="document",
        detail={"title": title, "file": file.filename, "version": version},
    ))
    await db.commit()
    await db.refresh(doc)
    return doc


@router.get("/", response_model=list[DocumentOut])
async def list_documents(
    node_id: Optional[UUID] = None,
    site_id: Optional[UUID] = None,
    category: Optional[str] = None,
    only_latest: bool = True,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
):
    """Listar documentos con filtros por entidad y categoría."""
    q = select(Document)
    if node_id:
        q = q.where(Document.node_id == node_id)
    if site_id:
        q = q.where(Document.site_id == site_id)
    if category:
        q = q.where(Document.category == category)
    if only_latest:
        q = q.where(Document.is_latest == True)
    q = q.order_by(Document.created_at.desc())

    result = await db.execute(q)
    return result.scalars().all()


@router.get("/{doc_id}/download")
async def download_document(
    doc_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Descargar archivo original del documento."""
    result = await db.execute(select(Document).where(Document.id == doc_id))
    doc = result.scalar_one_or_none()
    if not doc:
        raise HTTPException(404, "Documento no encontrado")

    file_path = Path(doc.file_path)
    if not file_path.exists():
        raise HTTPException(404, "Archivo físico no encontrado")

    db.add(AuditLog(
        user_id=current_user.id,
        action=AuditAction.download,
        entity_type="document",
        entity_id=doc_id,
    ))
    await db.commit()

    return FileResponse(
        path=file_path,
        filename=doc.file_name,
        media_type=doc.mime_type or "application/octet-stream",
    )


@router.delete("/{doc_id}", status_code=204)
async def delete_document(
    doc_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_operator),
):
    """Eliminar documento y archivo físico."""
    result = await db.execute(select(Document).where(Document.id == doc_id))
    doc = result.scalar_one_or_none()
    if not doc:
        raise HTTPException(404, "Documento no encontrado")

    file_path = Path(doc.file_path)
    if file_path.exists():
        file_path.unlink()

    await db.delete(doc)
    db.add(AuditLog(
        user_id=current_user.id,
        action=AuditAction.delete,
        entity_type="document",
        entity_id=doc_id,
    ))
    await db.commit()


@router.get("/{doc_id}/versions", response_model=list[DocumentOut])
async def get_versions(
    doc_id: UUID,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
):
    """Obtener historial de versiones de un documento."""
    result = await db.execute(select(Document).where(Document.id == doc_id))
    doc = result.scalar_one_or_none()
    if not doc:
        raise HTTPException(404, "Documento no encontrado")

    versions = await db.execute(
        select(Document)
        .where(Document.title == doc.title)
        .where(
            (Document.node_id == doc.node_id) |
            (Document.site_id == doc.site_id)
        )
        .order_by(Document.version.desc())
    )
    return versions.scalars().all()
