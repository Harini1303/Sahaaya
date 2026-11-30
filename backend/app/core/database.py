from pathlib import Path

from sqlalchemy import create_engine, event
from sqlalchemy.engine import make_url
from sqlalchemy.orm import (
    DeclarativeBase,
    Session,
    sessionmaker,
)

from app.core.config import settings


BASE_DIR = Path(__file__).resolve().parents[2]

database_url = make_url(settings.DATABASE_URL)


# Resolve SQLite file paths relative to backend.
if database_url.get_backend_name() == "sqlite":

    database_path = database_url.database

    if database_path and database_path != ":memory:":

        path = Path(database_path)

        if not path.is_absolute():
            path = BASE_DIR / path

        database_url = database_url.set(
            database=str(path)
        )


connect_args = (
    {"check_same_thread": False}
    if database_url.get_backend_name() == "sqlite"
    else {}
)


engine = create_engine(
    database_url,
    connect_args=connect_args,
    echo=False,
)


# Enable SQLite foreign-key enforcement.
if database_url.get_backend_name() == "sqlite":

    @event.listens_for(engine, "connect")
    def enable_foreign_keys(
        dbapi_connection,
        connection_record,
    ):

        cursor = dbapi_connection.cursor()

        cursor.execute("PRAGMA foreign_keys=ON")

        cursor.close()


SessionLocal = sessionmaker(
    bind=engine,
    autoflush=False,
    expire_on_commit=False,
)


class Base(DeclarativeBase):
    pass


def get_db():

    db: Session = SessionLocal()

    try:
        yield db

    finally:
        db.close()