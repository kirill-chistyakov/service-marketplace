from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    database_url: str = "postgresql+asyncpg://postgres:postgres@localhost:5432/marketplace"
    # Browsers keep a Secure cookie on http://localhost too, so it stays on everywhere.
    cookie_secure: bool = True


@lru_cache
def get_settings() -> Settings:
    return Settings()
