import logging  # noqa: I001

from datetime import date

from fastapi import HTTPException

from openai import (
    AuthenticationError,
    PermissionDeniedError,
    RateLimitError,
    APIConnectionError,
    APITimeoutError,
    APIStatusError,
    OpenAIError,
)

from pydantic import ValidationError

from app.schemas.extraction_schema import (
    ExtractionRequest,
    ExtractionResponse,
)

from app.schemas.healthcare_schema import (
    HealthcareExtraction,
    ClarificationQuestion,
)

from app.services.groq_service import (
    groq_service,
    AIConfigurationError,
    AIExtractionError,
)

from app.prompts.extraction_prompt import (
    RESPONSE_MESSAGES,
)


logger = logging.getLogger(__name__)


class ExtractionService:

    def process_transcript(
        self,
        request: ExtractionRequest,
    ) -> ExtractionResponse:

        try:

            # Extract healthcare information using Groq

            extracted_data = (
                groq_service.extract_healthcare_data(
                    transcript=request.transcript,
                    language=request.language,
                )
            )

            # Perform business-level validation

            extracted_data = self._validate_extraction(
                extracted_data
            )

            # Return structured response

            return ExtractionResponse(

                success=True,

                message=RESPONSE_MESSAGES[
                    request.language
                ],

                language=request.language,

                character_count=len(
                    request.transcript
                ),

                extraction_status="completed",

                data=extracted_data,

                requires_review=True,
            )

        except AIConfigurationError:

            raise HTTPException(
                status_code=503,
                detail=(
                    "Groq API key is not configured."
                ),
            )

        except (
            AuthenticationError,
            PermissionDeniedError,
        ):

            logger.error(
                "Groq authentication or permission error."
            )

            raise HTTPException(
                status_code=503,
                detail=(
                    "Groq authentication failed. "
                    "Check the API key and permissions."
                ),
            )

        except RateLimitError as exc:

            retry_after = exc.response.headers.get(
                "retry-after"
            )

            logger.warning(
                "Groq rate limit reached. Retry after: %s",
                retry_after,
            )

            headers = (
                {"Retry-After": retry_after}
                if retry_after
                else None
            )

            raise HTTPException(
                status_code=429,
                detail=(
                    "Groq usage limit reached. "
                    f"Retry after {retry_after} seconds."
                    if retry_after
                    else
                    "Groq usage limit reached. "
                    "Check account limits or retry later."
                ),
                headers=headers,
            )

        except APITimeoutError:

            raise HTTPException(
                status_code=504,
                detail=(
                    "Groq extraction timed out. "
                    "Please retry."
                ),
            )

        except APIConnectionError:

            raise HTTPException(
                status_code=503,
                detail=(
                    "Unable to connect to Groq. "
                    "Check your internet connection."
                ),
            )

        except APIStatusError as exc:

            logger.error(
                "Groq API failed with status: %s",
                exc.status_code,
            )

            if exc.status_code == 400:

                raise HTTPException(
                    status_code=502,
                    detail=(
                        "Groq rejected the request. "
                        "Check model and JSON schema."
                    ),
                )

            if exc.status_code == 404:

                raise HTTPException(
                    status_code=502,
                    detail=(
                        "Groq model not found. "
                        "Check GROQ_MODEL in .env."
                    ),
                )

            raise HTTPException(
                status_code=502,
                detail="Groq API request failed.",
            )

        except (
            AIExtractionError,
            ValidationError,
            OpenAIError,
        ):

            logger.error(
                "Invalid Groq extraction response."
            )

            raise HTTPException(
                status_code=502,
                detail=(
                    "Groq could not generate valid "
                    "healthcare information."
                ),
            )

    def _validate_extraction(
        self,
        result: HealthcareExtraction,
    ) -> HealthcareExtraction:

        data = result.healthcare_data

        def flag_field(
            field_name: str,
            reason: str,
            question: str,
        ) -> None:

            if field_name not in result.uncertain_fields:

                result.uncertain_fields.append(
                    field_name
                )

            if not any(
                item.field_name == field_name
                for item in
                result.clarification_questions
            ):

                result.clarification_questions.append(
                    ClarificationQuestion(
                        field_name=field_name,
                        reason=reason,
                        question=question,
                    )
                )

        # Validate age

        if (
            data.age_years is not None
            and data.age_years < 0
        ):

            data.age_years = None

            flag_field(
                "age_years",
                "Invalid negative age.",
                "Please confirm the beneficiary's age.",
            )

        # Validate weight

        if (
            data.weight_kg is not None
            and data.weight_kg <= 0
        ):

            data.weight_kg = None

            flag_field(
                "weight_kg",
                "Invalid weight.",
                "Please confirm the weight in kg.",
            )

        # Validate gestational age

        if (
            data.gestational_age_weeks is not None
            and not 0 <= data.gestational_age_weeks <= 45
        ):

            flag_field(
                "gestational_age_weeks",
                "Gestational age requires verification.",
                "Please confirm the gestational age.",
            )

        # Check conflicting pregnancy information

        if (
            data.pregnancy_status is False
            and data.gestational_age_weeks is not None
        ):

            flag_field(
                "pregnancy_status",
                "Conflicting pregnancy information.",
                "Please confirm the pregnancy status.",
            )

        # Validate blood pressure

        if data.blood_pressure is not None:

            bp = data.blood_pressure

            if (
                (
                    bp.systolic is not None
                    and bp.systolic <= 0
                )
                or (
                    bp.diastolic is not None
                    and bp.diastolic <= 0
                )
                or (
                    bp.systolic is not None
                    and bp.diastolic is not None
                    and bp.systolic <= bp.diastolic
                )
            ):

                flag_field(
                    "blood_pressure",
                    "Blood pressure requires verification.",
                    "Please confirm the recorded BP.",
                )

        # Validate follow-up date

        if data.follow_up_date is not None:

            try:

                parsed_date = date.fromisoformat(
                    data.follow_up_date
                )

                if (
                    parsed_date.isoformat()
                    != data.follow_up_date
                ):

                    raise ValueError()

            except ValueError:

                data.follow_up_date = None

                flag_field(
                    "follow_up_date",
                    "Invalid follow-up date.",
                    "Please confirm the follow-up date.",
                )

        return result


extraction_service = ExtractionService()