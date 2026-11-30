from datetime import UTC, datetime
from uuid import uuid4

from sqlalchemy import (
    JSON,
    Boolean,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
)
from sqlalchemy.orm import (
    Mapped,
    mapped_column,
    relationship,
)

from app.core.database import Base


def generate_uuid() -> str:
    return str(uuid4())


def utc_now() -> datetime:
    return datetime.now(UTC).replace(
        tzinfo=None
    )


# =====================================
# BENEFICIARY
# =====================================

class BeneficiaryRecord(Base):

    __tablename__ = "beneficiaries"

    id: Mapped[str] = mapped_column(
        String(36),
        primary_key=True,
        default=generate_uuid,
    )

    beneficiary_code: Mapped[str | None] = mapped_column(
        String(100),
        unique=True,
        nullable=True,
    )

    name: Mapped[str | None] = mapped_column(
        String(200),
        nullable=True,
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime,
        default=utc_now,
    )

    visits: Mapped[list["VisitRecord"]] = relationship(
        back_populates="beneficiary",
    )


# =====================================
# HEALTHCARE VISIT
# =====================================

class VisitRecord(Base):

    __tablename__ = "visits"

    id: Mapped[str] = mapped_column(
        String(36),
        primary_key=True,
        default=generate_uuid,
    )

    submission_id: Mapped[str] = mapped_column(
        String(36),
        unique=True,
        nullable=False,
    )

    request_hash: Mapped[str] = mapped_column(
        String(64),
        nullable=False,
    )

    beneficiary_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("beneficiaries.id"),
        nullable=False,
        index=True,
    )

    language: Mapped[str] = mapped_column(
        String(10),
        nullable=False,
    )

    status: Mapped[str] = mapped_column(
        String(30),
        default="confirmed",
    )

    age_years: Mapped[int | None] = mapped_column(
        Integer,
        nullable=True,
    )

    pregnancy_status: Mapped[bool | None] = mapped_column(
        Boolean,
        nullable=True,
    )

    gestational_age_weeks: Mapped[int | None] = mapped_column(
        Integer,
        nullable=True,
    )

    additional_notes: Mapped[str | None] = mapped_column(
        Text,
        nullable=True,
    )

    visit_summary: Mapped[str] = mapped_column(
        Text,
        nullable=False,
    )

    # Exact snapshot of the confirmed healthcare data.
    healthcare_snapshot: Mapped[dict] = mapped_column(
        JSON,
        nullable=False,
    )

    uncertain_fields: Mapped[list] = mapped_column(
        JSON,
        nullable=False,
    )

    reviewed_fields: Mapped[list] = mapped_column(
        JSON,
        nullable=False,
    )

    confirmed_by_worker: Mapped[bool] = mapped_column(
        Boolean,
        default=True,
    )

    confirmed_at: Mapped[datetime] = mapped_column(
        DateTime,
        default=utc_now,
        index=True,
    )

    beneficiary: Mapped["BeneficiaryRecord"] = relationship(
        back_populates="visits",
    )

    measurements: Mapped["HealthMeasurementRecord | None"] = relationship(
        back_populates="visit",
        cascade="all, delete-orphan",
        uselist=False,
    )

    symptoms: Mapped[list["SymptomRecord"]] = relationship(
        back_populates="visit",
        cascade="all, delete-orphan",
    )

    medications: Mapped[list["MedicationRecord"]] = relationship(
        back_populates="visit",
        cascade="all, delete-orphan",
    )

    vaccinations: Mapped[list["VaccinationRecord"]] = relationship(
        back_populates="visit",
        cascade="all, delete-orphan",
    )

    clarification_answers: Mapped[list["ClarificationRecord"]] = relationship(
        back_populates="visit",
        cascade="all, delete-orphan",
    )

    follow_ups: Mapped[list["FollowUpRecord"]] = relationship(
        back_populates="visit",
        cascade="all, delete-orphan",
    )


# =====================================
# HEALTH MEASUREMENTS
# =====================================

class HealthMeasurementRecord(Base):

    __tablename__ = "health_measurements"

    id: Mapped[str] = mapped_column(
        String(36),
        primary_key=True,
        default=generate_uuid,
    )

    visit_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("visits.id", ondelete="CASCADE"),
        unique=True,
        nullable=False,
    )

    systolic_bp: Mapped[int | None] = mapped_column(
        Integer,
        nullable=True,
    )

    diastolic_bp: Mapped[int | None] = mapped_column(
        Integer,
        nullable=True,
    )

    weight_kg: Mapped[float | None] = mapped_column(
        Float,
        nullable=True,
    )

    temperature_celsius: Mapped[float | None] = mapped_column(
        Float,
        nullable=True,
    )

    visit: Mapped["VisitRecord"] = relationship(
        back_populates="measurements",
    )


# =====================================
# SYMPTOMS
# =====================================

class SymptomRecord(Base):

    __tablename__ = "symptoms"

    id: Mapped[str] = mapped_column(
        String(36),
        primary_key=True,
        default=generate_uuid,
    )

    visit_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("visits.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    symptom_name: Mapped[str] = mapped_column(
        Text,
        nullable=False,
    )

    visit: Mapped["VisitRecord"] = relationship(
        back_populates="symptoms",
    )


# =====================================
# MEDICATIONS
# =====================================

class MedicationRecord(Base):

    __tablename__ = "medications"

    id: Mapped[str] = mapped_column(
        String(36),
        primary_key=True,
        default=generate_uuid,
    )

    visit_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("visits.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    medicine_name: Mapped[str] = mapped_column(
        Text,
        nullable=False,
    )

    dosage: Mapped[str | None] = mapped_column(
        Text,
        nullable=True,
    )

    frequency: Mapped[str | None] = mapped_column(
        Text,
        nullable=True,
    )

    duration: Mapped[str | None] = mapped_column(
        Text,
        nullable=True,
    )

    visit: Mapped["VisitRecord"] = relationship(
        back_populates="medications",
    )


# =====================================
# VACCINATIONS
# =====================================

class VaccinationRecord(Base):

    __tablename__ = "vaccinations"

    id: Mapped[str] = mapped_column(
        String(36),
        primary_key=True,
        default=generate_uuid,
    )

    visit_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("visits.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    vaccine_name: Mapped[str] = mapped_column(
        Text,
        nullable=False,
    )

    status: Mapped[str | None] = mapped_column(
        String(100),
        nullable=True,
    )

    vaccination_date: Mapped[str | None] = mapped_column(
        String(10),
        nullable=True,
    )

    visit: Mapped["VisitRecord"] = relationship(
        back_populates="vaccinations",
    )


# =====================================
# CLARIFICATION ANSWERS
# =====================================

class ClarificationRecord(Base):

    __tablename__ = "clarification_answers"

    id: Mapped[str] = mapped_column(
        String(36),
        primary_key=True,
        default=generate_uuid,
    )

    visit_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("visits.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    position: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
    )

    field_name: Mapped[str] = mapped_column(
        String(200),
        nullable=False,
    )

    question: Mapped[str] = mapped_column(
        Text,
        nullable=False,
    )

    answer: Mapped[str] = mapped_column(
        Text,
        default="",
    )

    reviewed: Mapped[bool] = mapped_column(
        Boolean,
        default=False,
    )

    visit: Mapped["VisitRecord"] = relationship(
        back_populates="clarification_answers",
    )


# =====================================
# FOLLOW-UPS
# =====================================

class FollowUpRecord(Base):

    __tablename__ = "follow_ups"

    id: Mapped[str] = mapped_column(
        String(36),
        primary_key=True,
        default=generate_uuid,
    )

    visit_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("visits.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    follow_up_date: Mapped[str | None] = mapped_column(
        String(10),
        nullable=True,
        index=True,
    )

    instructions: Mapped[str | None] = mapped_column(
        Text,
        nullable=True,
    )

    status: Mapped[str] = mapped_column(
        String(30),
        default="pending",
        index=True,
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime,
        default=utc_now,
    )

    visit: Mapped["VisitRecord"] = relationship(
        back_populates="follow_ups",
    )