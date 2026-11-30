import hashlib
import json

from datetime import timezone

from fastapi import HTTPException

from sqlalchemy import select, func

from sqlalchemy.exc import IntegrityError

from sqlalchemy.orm import Session

from app.models.healthcare import (
    BeneficiaryRecord,
    VisitRecord,
    HealthMeasurementRecord,
    SymptomRecord,
    MedicationRecord,
    VaccinationRecord,
    ClarificationRecord,
    FollowUpRecord,
)

from app.schemas.healthcare_schema import (
    HealthcareData,
)

from app.schemas.review_schema import (
    ConfirmationRequest,
    ConfirmationResponse,
    ClarificationAnswer,
)

from app.schemas.visit_schema import (
    VisitListItem,
    VisitListResponse,
    VisitDetailResponse,
)


class VisitRepository:

    def __init__(self, db: Session):

        self.db = db

    def _request_hash(
        self,
        request: ConfirmationRequest,
    ) -> str:

        payload = request.model_dump(
            mode="json"
        )

        serialized = json.dumps(
            payload,
            sort_keys=True,
            ensure_ascii=False,
            separators=(",", ":"),
        )

        return hashlib.sha256(
            serialized.encode("utf-8")
        ).hexdigest()

    def _find_submission(
        self,
        submission_id: str,
    ) -> VisitRecord | None:

        return self.db.scalar(
            select(VisitRecord).where(
                VisitRecord.submission_id
                == submission_id
            )
        )

    def _check_existing_submission(
        self,
        existing: VisitRecord,
        request_hash: str,
    ) -> ConfirmationResponse:

        if existing.request_hash != request_hash:

            raise HTTPException(
                status_code=409,
                detail=(
                    "This submission ID was already "
                    "used for different visit information."
                ),
            )

        return self._to_confirmation_response(
            existing
        )

    def _get_or_create_beneficiary(
        self,
        data: HealthcareData,
    ) -> BeneficiaryRecord:

        code = (
            data.beneficiary_id.strip()
            if data.beneficiary_id
            else None
        ) or None

        name = (
            data.beneficiary_name.strip()
            if data.beneficiary_name
            else None
        ) or None

        # Match beneficiaries only by explicit ID.
        if code:

            existing = self.db.scalar(
                select(BeneficiaryRecord).where(
                    BeneficiaryRecord.beneficiary_code
                    == code
                )
            )

            if existing:

                if (
                    name
                    and existing.name
                    and name.casefold()
                    != existing.name.casefold()
                ):

                    raise HTTPException(
                        status_code=409,
                        detail=(
                            "The beneficiary ID is already "
                            "associated with a different name. "
                            "Verify the beneficiary identity."
                        ),
                    )

                if name and not existing.name:
                    existing.name = name

                return existing

        # Without an explicit ID, create a new beneficiary.
        beneficiary = BeneficiaryRecord(
            beneficiary_code=code,
            name=name,
        )

        self.db.add(beneficiary)

        self.db.flush()

        return beneficiary

    def save_confirmed_visit(
        self,
        request: ConfirmationRequest,
        confirmation: ConfirmationResponse,
    ) -> ConfirmationResponse:

        submission_id = str(
            request.submission_id
        )

        request_hash = self._request_hash(
            request
        )

        existing = self._find_submission(
            submission_id
        )

        if existing:

            return self._check_existing_submission(
                existing,
                request_hash,
            )

        data = confirmation.healthcare_data

        try:

            beneficiary = (
                self._get_or_create_beneficiary(
                    data
                )
            )

            visit = VisitRecord(

                id=confirmation.visit_id,

                submission_id=submission_id,

                request_hash=request_hash,

                beneficiary_id=beneficiary.id,

                language=confirmation.language,

                status="confirmed",

                age_years=data.age_years,

                pregnancy_status=(
                    data.pregnancy_status
                ),

                gestational_age_weeks=(
                    data.gestational_age_weeks
                ),

                additional_notes=(
                    data.additional_notes
                ),

                visit_summary=(
                    confirmation.visit_summary
                ),

                healthcare_snapshot=data.model_dump(
                    mode="json"
                ),

                uncertain_fields=(
                    request.uncertain_fields
                ),

                reviewed_fields=(
                    request.reviewed_fields
                ),

                confirmed_by_worker=True,

                confirmed_at=(
                    confirmation.confirmed_at
                    .astimezone(timezone.utc)
                    .replace(tzinfo=None)
                ),
            )

            self.db.add(visit)

            # Health measurements

            bp = data.blood_pressure

            visit.measurements = (
                HealthMeasurementRecord(

                    systolic_bp=(
                        bp.systolic if bp else None
                    ),

                    diastolic_bp=(
                        bp.diastolic if bp else None
                    ),

                    weight_kg=data.weight_kg,

                    temperature_celsius=(
                        data.temperature_celsius
                    ),
                )
            )

            # Symptoms

            visit.symptoms = [

                SymptomRecord(
                    symptom_name=symptom
                )

                for symptom in data.symptoms or []
            ]

            # Medications

            visit.medications = [

                MedicationRecord(

                    medicine_name=(
                        medication.medicine_name
                    ),

                    dosage=medication.dosage,

                    frequency=medication.frequency,

                    duration=medication.duration,
                )

                for medication
                in data.medications or []
            ]

            # Vaccinations

            visit.vaccinations = [

                VaccinationRecord(

                    vaccine_name=(
                        vaccination.vaccine_name
                    ),

                    status=vaccination.status,

                    vaccination_date=(
                        vaccination.date
                    ),
                )

                for vaccination
                in data.vaccinations or []
            ]

            # Clarification answers

            visit.clarification_answers = [

                ClarificationRecord(

                    position=index,

                    field_name=answer.field_name,

                    question=answer.question,

                    answer=answer.answer,

                    reviewed=answer.reviewed,
                )

                for index, answer in enumerate(
                    request.clarification_answers
                )
            ]

            # Follow-up record

            if (
                data.follow_up_date
                or data.follow_up_instruction
            ):

                visit.follow_ups = [

                    FollowUpRecord(

                        follow_up_date=(
                            data.follow_up_date
                        ),

                        instructions=(
                            data.follow_up_instruction
                        ),

                        status="pending",
                    )
                ]

            # Save all records in one transaction.

            self.db.commit()

        except IntegrityError:

            self.db.rollback()

            # Handle simultaneous duplicate submissions.
            existing = self._find_submission(
                submission_id
            )

            if existing:

                return self._check_existing_submission(
                    existing,
                    request_hash,
                )

            raise HTTPException(
                status_code=409,
                detail=(
                    "A conflicting database record "
                    "already exists. Verify the "
                    "beneficiary and retry."
                ),
            )

        except Exception:

            self.db.rollback()

            raise

        return self._to_confirmation_response(
            visit
        )

    def _to_confirmation_response(
        self,
        visit: VisitRecord,
    ) -> ConfirmationResponse:

        answers = sorted(
            visit.clarification_answers,
            key=lambda item: item.position,
        )

        return ConfirmationResponse(

            success=True,

            visit_id=visit.id,

            language=visit.language,

            status="confirmed",

            healthcare_data=(
                HealthcareData.model_validate(
                    visit.healthcare_snapshot
                )
            ),

            visit_summary=visit.visit_summary,

            clarification_answers=[

                ClarificationAnswer(

                    field_name=answer.field_name,

                    question=answer.question,

                    answer=answer.answer,

                    reviewed=answer.reviewed,
                )

                for answer in answers
            ],

            confirmed_at=(
                visit.confirmed_at.replace(
                    tzinfo=timezone.utc
                )
            ),

            confirmed_by_worker=(
                visit.confirmed_by_worker
            ),

            persisted=True,
        )

    def get_visit(
        self,
        visit_id: str,
    ) -> VisitDetailResponse:

        visit = self.db.get(
            VisitRecord,
            visit_id,
        )

        if visit is None:

            raise HTTPException(
                status_code=404,
                detail="Visit not found.",
            )

        confirmation = (
            self._to_confirmation_response(
                visit
            )
        )

        return VisitDetailResponse(

            **confirmation.model_dump(),

            beneficiary_record_id=(
                visit.beneficiary_id
            ),

            uncertain_fields=(
                visit.uncertain_fields
            ),

            reviewed_fields=(
                visit.reviewed_fields
            ),
        )

    def list_visits(
        self,
        skip: int = 0,
        limit: int = 20,
    ) -> VisitListResponse:

        total = self.db.scalar(
            select(func.count())
            .select_from(VisitRecord)
        ) or 0

        visits = self.db.scalars(

            select(VisitRecord)

            .order_by(
                VisitRecord.confirmed_at.desc(),
                VisitRecord.id.desc(),
            )

            .offset(skip)

            .limit(limit)

        ).all()

        items = []

        for visit in visits:

            data = visit.healthcare_snapshot

            items.append(

                VisitListItem(

                    visit_id=visit.id,

                    beneficiary_name=data.get(
                        "beneficiary_name"
                    ),

                    beneficiary_code=data.get(
                        "beneficiary_id"
                    ),

                    language=visit.language,

                    status=visit.status,

                    pregnancy_status=data.get(
                        "pregnancy_status"
                    ),

                    weight_kg=data.get(
                        "weight_kg"
                    ),

                    follow_up_date=data.get(
                        "follow_up_date"
                    ),

                    confirmed_at=(
                        visit.confirmed_at.replace(
                            tzinfo=timezone.utc
                        )
                    ),
                )
            )

        return VisitListResponse(

            total=total,

            visits=items,
        )