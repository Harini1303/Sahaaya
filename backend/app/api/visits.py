import logging

from fastapi import (
    APIRouter,
    Depends,
    Query,
    HTTPException,
)

from sqlalchemy.orm import Session

from sqlalchemy.exc import SQLAlchemyError

from app.core.database import get_db

from app.repositories.visit_repository import (
    VisitRepository,
)

from app.schemas.visit_schema import (
    VisitListResponse,
    VisitDetailResponse,
)


logger = logging.getLogger(__name__)


router = APIRouter(
    prefix="/api/visits",
    tags=["Healthcare Visits"],
)


@router.get(
    "",
    response_model=VisitListResponse,
)
def list_visits(

    skip: int = Query(
        default=0,
        ge=0,
    ),

    limit: int = Query(
        default=20,
        ge=1,
        le=100,
    ),

    db: Session = Depends(get_db),

) -> VisitListResponse:

    try:

        repository = VisitRepository(db)

        return repository.list_visits(
            skip=skip,
            limit=limit,
        )

    except SQLAlchemyError:

        logger.error(
            "Unable to retrieve visit history."
        )

        raise HTTPException(
            status_code=503,
            detail="Database unavailable.",
        )


@router.get(
    "/{visit_id}",
    response_model=VisitDetailResponse,
)
def get_visit(

    visit_id: str,

    db: Session = Depends(get_db),

) -> VisitDetailResponse:

    try:

        repository = VisitRepository(db)

        return repository.get_visit(
            visit_id
        )

    except SQLAlchemyError:

        logger.error(
            "Unable to retrieve visit."
        )

        raise HTTPException(
            status_code=503,
            detail="Database unavailable.",
        )