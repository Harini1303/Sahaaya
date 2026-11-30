export const FIELD_LABELS = {
  beneficiary_name: "Beneficiary Name",
  beneficiary_id: "Beneficiary ID",
  age_years: "Age",
  pregnancy_status: "Pregnancy Status",
  gestational_age_weeks: "Gestational Age",
  blood_pressure: "Blood Pressure",
  weight_kg: "Weight",
  temperature_celsius: "Temperature",
  symptoms: "Symptoms",
  vaccinations: "Vaccinations",
  medications: "Medications",
  follow_up_date: "Follow-up Date",
  follow_up_instruction: "Follow-up Instructions",
  additional_notes: "Additional Notes",
};

export function getFieldLabel(fieldName) {
  return (
    FIELD_LABELS[fieldName] ||
    fieldName.replaceAll("_", " ")
  );
}

export function toNullableText(value) {
  return value.trim() === "" ? null : value;
}

export function toNullableNumber(value) {
  if (value === "") {
    return null;
  }

  return Number(value);
}

export function createReviewDraft(extraction) {
  return {
    healthcare_data: structuredClone(
      extraction.healthcare_data
    ),

    clarification_answers: (
      extraction.clarification_questions || []
    ).map((item) => ({
      field_name: item.field_name,
      question: item.question,
      answer: "",
      reviewed: false,
    })),

    uncertain_fields: [
      ...(extraction.uncertain_fields || []),
    ],

    reviewed_fields: [],
  };
}

export function createMedication() {
  return {
    medicine_name: "",
    dosage: null,
    frequency: null,
    duration: null,
  };
}

export function createVaccination() {
  return {
    vaccine_name: "",
    status: null,
    date: null,
  };
}

// crypto.randomUUID only exists on HTTPS or localhost. Build a v4 UUID
// ourselves when the app is opened over plain HTTP on another host.
export function createSubmissionId() {
  if (typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }

  const bytes = crypto.getRandomValues(
    new Uint8Array(16)
  );

  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;

  const hex = Array.from(bytes, (byte) =>
    byte.toString(16).padStart(2, "0")
  ).join("");

  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    hex.slice(12, 16),
    hex.slice(16, 20),
    hex.slice(20),
  ].join("-");
}
