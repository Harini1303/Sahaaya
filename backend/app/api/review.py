import logging

from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
)

from sqlalchemy.orm import Session

from sqlalchemy.exc import SQLAlchemyError

from app.core.database import get_db

from app.schemas.review_schema import (
    ReviewRequest,
    ReviewResponse,
    ConfirmationRequest,
    ConfirmationResponse,
)

from app.services.review_service import (
    review_service,
)

from app.repositories.visit_repository import (
    VisitRepository,
)


logger = logging.getLogger(__name__)


router = APIRouter(
    prefix="/api/review",
    tags=["Healthcare Review"],
)


@router.post(
    "/validate",
    response_model=ReviewResponse,
)
def validate_visit(
    request: ReviewRequest,
) -> ReviewResponse:

    return review_service.review_visit(
        request
    )


@router.post(
    "/confirm",
    response_model=ConfirmationResponse,
    responses={
        400: {
            "description": "Confirmation required"
        },
        409: {
            "description": "Conflicting database record"
        },
        422: {
            "description": "Validation failed"
        },
        503: {
            "description": "Database unavailable"
        },
    },
)
def confirm_visit(

    request: ConfirmationRequest,

    db: Session = Depends(get_db),

) -> ConfirmationResponse:

    # Reuse the existing Phase 5 validation.
    confirmation = review_service.confirm_visit(
        request
    )

    repository = VisitRepository(db)

    try:

        return repository.save_confirmed_visit(
            request=request,
            confirmation=confirmation,
        )

    except SQLAlchemyError:

        db.rollback()

        logger.error(
            "Database error while saving visit."
        )

        raise HTTPException(
            status_code=503,
            detail=(
                "Unable to save the visit. "
                "Please retry."
            ),
        )