from datetime import UTC, date, datetime
from math import isfinite
from uuid import uuid4

from fastapi import HTTPException

from app.schemas.healthcare_schema import HealthcareData
from app.schemas.review_schema import (
    ConfirmationRequest,
    ConfirmationResponse,
    ReviewRequest,
    ReviewResponse,
    ValidationIssue,
)


class ReviewService:

    def validate_healthcare_data(
        self,
        data: HealthcareData,
    ) -> list[ValidationIssue]:

        issues: list[ValidationIssue] = []

        def add_issue(
            field_name: str,
            message: str,
        ) -> None:

            issues.append(
                ValidationIssue(
                    field_name=field_name,
                    message=message,
                )
            )

        # Beneficiary identification

        if not (
            data.beneficiary_name
            and data.beneficiary_name.strip()
        ) and not (
            data.beneficiary_id
            and data.beneficiary_id.strip()
        ):

            add_issue(
                "beneficiary_name",
                "Provide a beneficiary name or ID.",
            )

        # Age validation

        if (
            data.age_years is not None
            and data.age_years < 0
        ):

            add_issue(
                "age_years",
                "Age cannot be negative.",
            )

        # Weight validation

        if data.weight_kg is not None and (
            not isfinite(data.weight_kg)
            or data.weight_kg <= 0
        ):

            add_issue(
                "weight_kg",
                "Weight must be a positive number.",
            )

        # Temperature validation

        if (
            data.temperature_celsius is not None
            and not isfinite(data.temperature_celsius)
        ):

            add_issue(
                "temperature_celsius",
                "Enter a valid temperature.",
            )

        # Gestational age validation

        if (
            data.gestational_age_weeks is not None
            and data.gestational_age_weeks < 0
        ):

            add_issue(
                "gestational_age_weeks",
                "Gestational age cannot be negative.",
            )

        # Conflicting pregnancy information

        if (
            data.pregnancy_status is False
            and data.gestational_age_weeks is not None
        ):

            add_issue(
                "pregnancy_status",
                "Pregnancy status conflicts with "
                "the recorded gestational age.",
            )

        # Blood pressure validation

        if data.blood_pressure is not None:

            bp = data.blood_pressure

            if (
                bp.systolic is not None
                and bp.systolic <= 0
            ):

                add_issue(
                    "blood_pressure",
                    "Systolic BP must be positive.",
                )

            if (
                bp.diastolic is not None
                and bp.diastolic <= 0
            ):

                add_issue(
                    "blood_pressure",
                    "Diastolic BP must be positive.",
                )

            if (
                bp.systolic is not None
                and bp.diastolic is not None
                and bp.systolic <= bp.diastolic
            ):

                add_issue(
                    "blood_pressure",
                    "Verify the recorded systolic "
                    "and diastolic values.",
                )

        # Follow-up date validation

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

                add_issue(
                    "follow_up_date",
                    "Enter a valid date in YYYY-MM-DD format.",
                )

        # Medication validation

        for index, medication in enumerate(
            data.medications or []
        ):

            if not medication.medicine_name.strip():

                add_issue(
                    f"medications.{index}.medicine_name",
                    "Medicine name is required.",
                )

        # Vaccination validation

        for index, vaccination in enumerate(
            data.vaccinations or []
        ):

            if not vaccination.vaccine_name.strip():

                add_issue(
                    f"vaccinations.{index}.vaccine_name",
                    "Vaccine name is required.",
                )

            if vaccination.date is not None:

                try:

                    parsed_date = date.fromisoformat(
                        vaccination.date
                    )

                    if (
                        parsed_date.isoformat()
                        != vaccination.date
                    ):

                        raise ValueError()

                except ValueError:

                    add_issue(
                        f"vaccinations.{index}.date",
                        "Enter a valid vaccination date.",
                    )

        return issues

    def generate_visit_summary(
        self,
        data: HealthcareData,
    ) -> str:

        lines: list[str] = []

        def add_line(
            label: str,
            value,
            unit: str = "",
        ) -> None:

            if value is not None and value != "":

                lines.append(
                    f"{label}: {value}{unit}"
                )

        add_line(
            "Beneficiary",
            data.beneficiary_name,
        )

        add_line(
            "Beneficiary ID",
            data.beneficiary_id,
        )

        add_line(
            "Age",
            data.age_years,
            " years",
        )

        if data.pregnancy_status is not None:

            add_line(
                "Pregnancy status",
                (
                    "Pregnant"
                    if data.pregnancy_status
                    else "Not pregnant"
                ),
            )

        add_line(
            "Gestational age",
            data.gestational_age_weeks,
            " weeks",
        )

        if data.blood_pressure is not None:

            systolic = data.blood_pressure.systolic

            diastolic = data.blood_pressure.diastolic

            if (
                systolic is not None
                or diastolic is not None
            ):

                add_line(
                    "Blood pressure",
                    f"{systolic if systolic is not None else '?'}/"
                    f"{diastolic if diastolic is not None else '?'}",
                    " mmHg",
                )

        add_line(
            "Weight",
            data.weight_kg,
            " kg",
        )

        add_line(
            "Temperature",
            data.temperature_celsius,
            " °C",
        )

        if data.symptoms is not None:

            add_line(
                "Reported symptoms",
                (
                    ", ".join(data.symptoms)
                    if data.symptoms
                    else "None reported"
                ),
            )

        if data.vaccinations is not None:

            if not data.vaccinations:

                add_line(
                    "Vaccinations",
                    "None reported",
                )

            for vaccination in data.vaccinations:

                details = [
                    vaccination.vaccine_name,
                    vaccination.status,
                    vaccination.date,
                ]

                add_line(
                    "Vaccination",
                    " | ".join(
                        value
                        for value in details
                        if value
                    ),
                )

        if data.medications is not None:

            if not data.medications:

                add_line(
                    "Medications",
                    "None reported",
                )

            for medication in data.medications:

                details = [
                    medication.medicine_name,
                    medication.dosage,
                    medication.frequency,
                    medication.duration,
                ]

                add_line(
                    "Recorded medication",
                    " | ".join(
                        value
                        for value in details
                        if value
                    ),
                )

        add_line(
            "Follow-up date",
            data.follow_up_date,
        )

        add_line(
            "Follow-up instructions",
            data.follow_up_instruction,
        )

        add_line(
            "Additional notes",
            data.additional_notes,
        )

        return "\n".join(lines) or "No visit details provided."

    def review_visit(
        self,
        request: ReviewRequest,
    ) -> ReviewResponse:

        issues = self.validate_healthcare_data(
            request.healthcare_data
        )

        # Check uncertain fields

        unresolved_fields = (
            set(request.uncertain_fields)
            - set(request.reviewed_fields)
        )

        for field_name in sorted(unresolved_fields):

            issues.append(
                ValidationIssue(
                    field_name=field_name,
                    message=(
                        "Review this uncertain field "
                        "before confirming."
                    ),
                )
            )

        # Check clarification questions

        for clarification in request.clarification_answers:

            if not clarification.reviewed:

                issues.append(
                    ValidationIssue(
                        field_name=clarification.field_name,
                        message=(
                            "Review the clarification question."
                        ),
                    )
                )

        summary = self.generate_visit_summary(
            request.healthcare_data
        )

        return ReviewResponse(
            success=True,
            valid=len(issues) == 0,
            message=(
                "Visit is ready for confirmation."
                if not issues
                else "Resolve the validation issues."
            ),
            healthcare_data=request.healthcare_data,
            visit_summary=summary,
            validation_issues=issues,
        )

    def confirm_visit(
        self,
        request: ConfirmationRequest,
    ) -> ConfirmationResponse:

        if not request.confirmed:

            raise HTTPException(
                status_code=400,
                detail=(
                    "Healthcare worker confirmation "
                    "is required."
                ),
            )

        review_result = self.review_visit(request)

        if not review_result.valid:

            raise HTTPException(
                status_code=422,
                detail={
                    "message": (
                        "Resolve all validation issues "
                        "before confirmation."
                    ),
                    "issues": [
                        issue.model_dump()
                        for issue in
                        review_result.validation_issues
                    ],
                },
            )

        return ConfirmationResponse(
            success=True,
            visit_id=str(uuid4()),
            language=request.language,
            status="confirmed",
            healthcare_data=request.healthcare_data,
            visit_summary=review_result.visit_summary,
            clarification_answers=(
                request.clarification_answers
            ),
            confirmed_at=datetime.now(UTC),
            confirmed_by_worker=True,
            persisted=False,
        )


review_service = ReviewService()