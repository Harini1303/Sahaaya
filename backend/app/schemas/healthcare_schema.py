from pydantic import BaseModel, ConfigDict


class HealthcareBaseModel(BaseModel):

    model_config = ConfigDict(extra="forbid")


class BloodPressure(HealthcareBaseModel):

    systolic: int | None

    diastolic: int | None


class Vaccination(HealthcareBaseModel):

    vaccine_name: str

    status: str | None

    date: str | None


class Medication(HealthcareBaseModel):

    medicine_name: str

    dosage: str | None

    frequency: str | None

    duration: str | None


class HealthcareData(HealthcareBaseModel):

    beneficiary_name: str | None

    beneficiary_id: str | None

    age_years: int | None

    pregnancy_status: bool | None

    gestational_age_weeks: int | None

    blood_pressure: BloodPressure | None

    weight_kg: float | None

    temperature_celsius: float | None

    symptoms: list[str] | None

    vaccinations: list[Vaccination] | None

    medications: list[Medication] | None

    follow_up_date: str | None

    follow_up_instruction: str | None

    additional_notes: str | None


class ClarificationQuestion(HealthcareBaseModel):

    field_name: str

    reason: str

    question: str


class HealthcareExtraction(HealthcareBaseModel):

    healthcare_data: HealthcareData

    visit_summary: str

    clarification_questions: list[
        ClarificationQuestion
    ]

    uncertain_fields: list[str]