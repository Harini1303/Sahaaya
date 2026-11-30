from fastapi import APIRouter

from app.schemas.extraction_schema import (
    ExtractionRequest,
    ExtractionResponse,
)
from app.services.extraction_service import (
    extraction_service,
)

router = APIRouter(
    prefix="/api/extraction",
    tags=["Healthcare Extraction"],
)


@router.post(
    "/process",
    response_model=ExtractionResponse,
    responses={
        429: {
            "description": "AI usage limit reached"
        },
        502: {
            "description": "AI extraction failed"
        },
        503: {
            "description": "AI service unavailable"
        },
        504: {
            "description": "AI extraction timed out"
        },
    },
)
def process_transcript(
    request: ExtractionRequest,
) -> ExtractionResponse:

    return extraction_service.process_transcript(
        request
    )