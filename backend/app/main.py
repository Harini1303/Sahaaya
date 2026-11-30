from fastapi import FastAPI

from fastapi.middleware.cors import (
    CORSMiddleware,
)

from app.core.config import settings

from app.api.extraction import (
    router as extraction_router,
)

from app.api.review import (
    router as review_router,
)

from app.api.visits import (
    router as visits_router,
)


app = FastAPI(

    title=settings.APP_NAME,

    version=settings.APP_VERSION,

    description=(
        "Multilingual voice-first healthcare "
        "documentation assistant."
    ),
)


app.add_middleware(

    CORSMiddleware,

    allow_origins=[
        settings.FRONTEND_URL
    ],

    allow_credentials=False,

    allow_methods=[
        "GET",
        "POST",
    ],

    allow_headers=[
        "Content-Type"
    ],
)


app.include_router(extraction_router)

app.include_router(review_router)

app.include_router(visits_router)


@app.get("/")
def home():

    return {
        "message": "Welcome to Sahaaya API!",
        "version": settings.APP_VERSION,
    }


@app.get("/health")
def health_check():

    return {
        "status": "healthy",
        "application": settings.APP_NAME,
        "environment": settings.APP_ENV,
    }