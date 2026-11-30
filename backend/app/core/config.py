from pathlib import Path

from pydantic import SecretStr
from pydantic_settings import (
    BaseSettings,
    SettingsConfigDict,
)

BASE_DIR = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):

    APP_NAME: str = "Sahaaya API"

    APP_VERSION: str = "1.0.0"

    APP_ENV: str = "development"

    FRONTEND_URL: str = "http://localhost:5173"

    # Groq configuration

    GROQ_API_KEY: SecretStr | None = None

    GROQ_MODEL: str = "openai/gpt-oss-20b"

    GROQ_BASE_URL: str = (
        "https://api.groq.com/openai/v1"
    )

    GROQ_TIMEOUT: float = 60.0

    DATABASE_URL: str = "sqlite:///./sahaaya.db"

    model_config = SettingsConfigDict(
        env_file=BASE_DIR / ".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )


settings = Settings()