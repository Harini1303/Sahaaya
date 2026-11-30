FROM python:3.13-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY alembic.ini .
COPY alembic ./alembic
COPY app ./app

# /data holds the SQLite database (mounted as a volume in docker-compose.yml).
RUN useradd --create-home sahaaya \
    && mkdir /data \
    && chown sahaaya:sahaaya /data

USER sahaaya

EXPOSE 8000

# Create or update the database tables, then start the API.
CMD ["sh", "-c", "alembic upgrade head && exec uvicorn app.main:app --host 0.0.0.0 --port 8000"]
