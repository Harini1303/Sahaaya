from datetime import datetime

from pydantic import BaseModel

from app.schemas.review_schema import (
    ConfirmationResponse,
)


class VisitListItem(BaseModel):

    visit_id: str

    beneficiary_name: str | None

    beneficiary_code: str | None

    language: str

    status: str

    pregnancy_status: bool | None

    weight_kg: float | None

    follow_up_date: str | None

    confirmed_at: datetime


class VisitListResponse(BaseModel):

    success: bool = True

    total: int

    visits: list[VisitListItem]


class VisitDetailResponse(ConfirmationResponse):

    beneficiary_record_id: str

    uncertain_fields: list[str]

    reviewed_fields: list[str]