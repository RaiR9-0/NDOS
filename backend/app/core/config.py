"""
NDOS — Configuración Central
Carga variables de entorno y expone Settings singleton.
"""
from functools import lru_cache
from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", case_sensitive=False)

    # Base de datos
    DATABASE_URL: str = "postgresql+asyncpg://ndos_user:ndos_secret@localhost:5432/ndos"

    # Seguridad JWT
    SECRET_KEY: str = "CAMBIAR-EN-PRODUCCION-32-CHARS-MIN"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 480  # 8 horas

    # Almacenamiento local
    UPLOAD_DIR: Path = Path("/app/uploads")
    MAX_FILE_SIZE_MB: int = 100

    # CORS
    CORS_ORIGINS: str = "http://localhost:3000"

    # Aplicación
    APP_NAME: str = "NDOS"
    APP_VERSION: str = "1.0.0"
    DEBUG: bool = False

    @property
    def cors_list(self) -> list[str]:
        return [o.strip() for o in self.CORS_ORIGINS.split(",")]


@lru_cache
def get_settings() -> Settings:
    return Settings()
