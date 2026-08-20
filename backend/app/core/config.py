from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict


BACKEND_DIRECTORY = Path(__file__).resolve().parents[2]
ENV_FILE = BACKEND_DIRECTORY / ".env"


class Settings(BaseSettings):
    supabase_url: str
    supabase_publishable_key: str
    supabase_secret_key: str | None = None
    supabase_service_role_key: str | None = None

    frontend_url: str = "http://localhost:5173"

    gemini_api_key: str
    gemini_model: str = "gemini-3.5-flash"

    n8n_webhook_secret: str

    model_config = SettingsConfigDict(
        env_file=ENV_FILE,
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def supabase_issuer(self) -> str:
        return f"{self.supabase_url.rstrip('/')}/auth/v1"

    @property
    def supabase_jwks_url(self) -> str:
        return (
            f"{self.supabase_url.rstrip('/')}"
            "/auth/v1/.well-known/jwks.json"
        )

    @property
    def supabase_admin_key(self) -> str | None:
        return self.supabase_secret_key or self.supabase_service_role_key


settings = Settings()