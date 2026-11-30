from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field

from app.schemas.healthcare_schema import HealthcareData
from uuid import UUID


SupportedLanguage = Literal["te", "hi", "ta", "kn", "en"]


class ClarificationAnswer(BaseModel):

    field_name: str

    question: str

    answer: str = ""

    reviewed: bool = False


class ReviewRequest(BaseModel):

    language: SupportedLanguage = "te"

    healthcare_data: HealthcareData

    clarification_answers: list[ClarificationAnswer] = Field(
        default_factory=list
    )

    uncertain_fields: list[str] = Field(
        default_factory=list
    )

    reviewed_fields: list[str] = Field(
        default_factory=list
    )


class ConfirmationRequest(ReviewRequest):

    confirmed: bool = False
    submission_id: UUID


class ValidationIssue(BaseModel):

    field_name: str

    message: str


class ReviewResponse(BaseModel):

    success: bool

    valid: bool

    message: str

    healthcare_data: HealthcareData

    visit_summary: str

    validation_issues: list[ValidationIssue] = Field(
        default_factory=list
    )


class ConfirmationResponse(BaseModel):

    success: bool

    visit_id: str

    language: SupportedLanguage

    status: Literal["confirmed"]

    healthcare_data: HealthcareData

    visit_summary: str

    clarification_answers: list[ClarificationAnswer]

    confirmed_at: datetime

    confirmed_by_worker: bool

    persisted: bool = False