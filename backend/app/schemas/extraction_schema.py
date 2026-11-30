from typing import Literal

from pydantic import (
    BaseModel,
    Field,
    field_validator,
)

from app.schemas.healthcare_schema import (
    HealthcareExtraction,
)

SupportedLanguage = Literal[
    "te",
    "hi",
    "ta",
    "kn",
    "en",
]


class ExtractionRequest(BaseModel):

    transcript: str = Field(
        min_length=1,
        max_length=20000,
        description="Healthcare visit transcript",
    )

    language: SupportedLanguage = "te"

    @field_validator("transcript")
    @classmethod
    def validate_transcript(
        cls,
        value: str,
    ) -> str:

        value = value.strip()

        if not value:
            raise ValueError(
                "Transcript cannot be empty"
            )

        return value


class ExtractionResponse(BaseModel):

    success: bool

    message: str

    language: SupportedLanguage

    character_count: int

    extraction_status: Literal[
        "pending",
        "completed",
        "failed",
    ]

    data: HealthcareExtraction | None = None

    requires_review: bool = True