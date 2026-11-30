import { useState, useRef } from "react";

import {
  User,
  HeartPulse,
  ClipboardList,
  Pill,
  Syringe,
  CalendarDays,
  AlertTriangle,
  Plus,
  Trash2,
  CheckCircle2,
  LoaderCircle,
  FileCheck2,
} from "lucide-react";

import ClarificationPanel from "./ClarificationPanel";

import {
  createReviewDraft,
  createMedication,
  createVaccination,
  createSubmissionId,
  getFieldLabel,
  toNullableText,
  toNullableNumber,
} from "../utils/healthcare";

import {
  validateVisit,
  confirmVisit,
} from "../services/api";


function ReviewSection({
  title,
  icon: Icon,
  children,
}) {
  return (
    <section className="review-section">
      <div className="review-section-heading">
        <Icon size={22} />

        <h3>{title}</h3>
      </div>

      {children}
    </section>
  );
}


function ReviewField({
  label,
  value,
  onChange,
  type = "text",
  step,
  uncertain = false,
  disabled = false,
}) {
  return (
    <label className="review-field">
      <span className="review-field-label">
        {label}

        {uncertain && (
          <span className="review-uncertain">
            <AlertTriangle size={14} />
            Verify
          </span>
        )}
      </span>

      <input
        className={
          uncertain
            ? "review-input uncertain-input"
            : "review-input"
        }
        type={type}
        step={step}
        value={value ?? ""}
        disabled={disabled}
        onChange={(event) =>
          onChange(event.target.value)
        }
      />
    </label>
  );
}


function CollectionEditor({
  title,
  singular,
  items,
  fields,
  createItem,
  onChange,
  disabled,
}) {
  const updateItem = (
    index,
    fieldName,
    value
  ) => {
    const updated = (items || []).map(
      (item, itemIndex) =>
        itemIndex === index
          ? {
              ...item,
              [fieldName]: value,
            }
          : item
    );

    onChange(updated);
  };

  const removeItem = (index) => {
    onChange(
      (items || []).filter(
        (_, itemIndex) =>
          itemIndex !== index
      )
    );
  };

  return (
    <div className="collection-editor">
      {items === null && (
        <p className="review-description">
          {title} information was not provided.
        </p>
      )}

      {items?.length === 0 && (
        <p className="review-description">
          No {title.toLowerCase()} reported.
        </p>
      )}

      {(items || []).map((item, index) => (
        <div
          className="review-list-card"
          key={index}
        >
          <div className="review-list-heading">
            <strong>
              {singular} {index + 1}
            </strong>

            <button
              type="button"
              className="review-delete-button"
              disabled={disabled}
              onClick={() => removeItem(index)}
              aria-label={`Remove ${singular} ${index + 1}`}
            >
              <Trash2 size={18} />
            </button>
          </div>

          <div className="review-grid">
            {fields.map((field) => (
              <ReviewField
                key={field.name}
                label={field.label}
                type={field.type || "text"}
                value={item[field.name]}
                disabled={disabled}
                onChange={(value) =>
                  updateItem(
                    index,
                    field.name,
                    field.required
                      ? value
                      : toNullableText(value)
                  )
                }
              />
            ))}
          </div>
        </div>
      ))}

      <div className="collection-actions">
        <button
          type="button"
          className="review-add-button"
          disabled={disabled}
          onClick={() =>
            onChange([
              ...(items || []),
              createItem(),
            ])
          }
        >
          <Plus size={18} />

          Add {singular}
        </button>

        <button
          type="button"
          className="secondary-button"
          disabled={disabled}
          onClick={() => onChange(null)}
        >
          Not provided
        </button>

        <button
          type="button"
          className="secondary-button"
          disabled={disabled}
          onClick={() => onChange([])}
        >
          None reported
        </button>
      </div>
    </div>
  );
}


function HealthcareReview({
  extraction,
  language,
  onConfirmed,
}) {
  const submissionIdRef = useRef(null);
  const [draft, setDraft] = useState(
    () => createReviewDraft(extraction)
  );

  const [preview, setPreview] = useState(null);

  const [issues, setIssues] = useState([]);

  const [error, setError] = useState("");

  const [isBusy, setIsBusy] = useState(false);

  const [confirmed, setConfirmed] =
    useState(false);

  const data = draft.healthcare_data;

  const questions =
    extraction.clarification_questions || [];

  const isUncertain = (fieldName) =>
    draft.uncertain_fields.includes(fieldName) &&
    !draft.reviewed_fields.includes(fieldName);

  const invalidatePreview = () => {
  submissionIdRef.current = null;

  setPreview(null);

  setConfirmed(false);

  setIssues([]);

  setError("");
};

  const updateField = (fieldName, value) => {
    invalidatePreview();

    setDraft((previous) => ({
      ...previous,

      healthcare_data: {
        ...previous.healthcare_data,
        [fieldName]: value,
      },

      reviewed_fields:
        previous.reviewed_fields.filter(
          (field) =>
            field !== fieldName &&
            !field.startsWith(`${fieldName}.`)
        ),

      clarification_answers:
        previous.clarification_answers.map(
          (item) =>
            item.field_name === fieldName ||
            item.field_name.startsWith(
              `${fieldName}.`
            )
              ? {
                  ...item,
                  reviewed: false,
                }
              : item
        ),
    }));
  };

  const updateBloodPressure = (
    fieldName,
    value
  ) => {
    const updated = {
      systolic:
        data.blood_pressure?.systolic ?? null,

      diastolic:
        data.blood_pressure?.diastolic ?? null,

      [fieldName]: toNullableNumber(value),
    };

    updateField(
      "blood_pressure",
      updated.systolic === null &&
        updated.diastolic === null
        ? null
        : updated
    );
  };

  const updateAnswer = (index, changes) => {
    invalidatePreview();

    setDraft((previous) => ({
      ...previous,

      clarification_answers:
        previous.clarification_answers.map(
          (item, itemIndex) =>
            itemIndex === index
              ? {
                  ...item,
                  ...changes,
                }
              : item
        ),
    }));
  };

  const reviewField = (
    fieldName,
    checked
  ) => {
    invalidatePreview();

    setDraft((previous) => ({
      ...previous,

      reviewed_fields: checked
        ? [
            ...new Set([
              ...previous.reviewed_fields,
              fieldName,
            ]),
          ]
        : previous.reviewed_fields.filter(
            (field) => field !== fieldName
          ),
    }));
  };

  const handleValidate = async (event) => {
    event.preventDefault();

    setIsBusy(true);
    setError("");
    setIssues([]);
    setPreview(null);
    setConfirmed(false);

    try {
      const result = await validateVisit({
        ...draft,
        language,
      });

      setIssues(
        result.validation_issues || []
      );

      if (result.valid) {
        setPreview(result);
      }
    } catch (error) {
      setError(error.message);

      setIssues(error.issues || []);
    } finally {
      setIsBusy(false);
    }
  };

  const handleConfirm = async () => {
  if (!preview || !confirmed || isBusy) {
    return;
  }

  if (!submissionIdRef.current) {
    submissionIdRef.current =
      createSubmissionId();
  }

  setIsBusy(true);
  setError("");

  try {
    const result = await confirmVisit({
      ...draft,

      language,

      confirmed: true,

      submission_id:
        submissionIdRef.current,
    });

    if (!result.persisted) {
      throw new Error(
        "The visit was not saved to the database."
      );
    }

    onConfirmed(result);
  } catch (error) {
    setError(error.message);

    setIssues(error.issues || []);

    // Keep the submission ID for a retry.
    // This prevents duplicate records if the
    // previous request saved successfully but
    // its response was lost.
  } finally {
    setIsBusy(false);
  }
};

  const textField = (fieldName, label) => (
    <ReviewField
      label={label}
      value={data[fieldName]}
      uncertain={isUncertain(fieldName)}
      disabled={isBusy}
      onChange={(value) =>
        updateField(
          fieldName,
          toNullableText(value)
        )
      }
    />
  );

  const numberField = (
    fieldName,
    label,
    step = "1"
  ) => (
    <ReviewField
      label={label}
      type="number"
      step={step}
      value={data[fieldName]}
      uncertain={isUncertain(fieldName)}
      disabled={isBusy}
      onChange={(value) =>
        updateField(
          fieldName,
          toNullableNumber(value)
        )
      }
    />
  );

  return (
    <form
      className="healthcare-review"
      onSubmit={handleValidate}
    >
      <div className="review-main-heading">
        <FileCheck2 size={28} />

        <div>
          <h2>Review Healthcare Information</h2>

          <p>
            Correct AI-generated information
            before confirming the visit.
          </p>
        </div>
      </div>

      <div className="review-warning">
        <AlertTriangle size={22} />

        <p>
          AI-generated information may contain
          errors. Verify all details against
          the original visit.
        </p>
      </div>

      {/* Beneficiary Information */}

      <ReviewSection
        title="Beneficiary Information"
        icon={User}
      >
        <div className="review-grid">
          {textField(
            "beneficiary_name",
            "Beneficiary Name"
          )}

          {textField(
            "beneficiary_id",
            "Beneficiary ID"
          )}

          {numberField(
            "age_years",
            "Age (years)"
          )}

          <label className="review-field">
            <span className="review-field-label">
              Pregnancy Status
            </span>

            <select
              className="review-input"
              disabled={isBusy}
              value={
                data.pregnancy_status === null
                  ? "unknown"
                  : String(
                      data.pregnancy_status
                    )
              }
              onChange={(event) =>
                updateField(
                  "pregnancy_status",
                  event.target.value === "unknown"
                    ? null
                    : event.target.value === "true"
                )
              }
            >
              <option value="unknown">
                Unknown / Not provided
              </option>

              <option value="true">
                Pregnant
              </option>

              <option value="false">
                Not pregnant
              </option>
            </select>
          </label>

          {numberField(
            "gestational_age_weeks",
            "Gestational Age (weeks)"
          )}
        </div>
      </ReviewSection>

      {/* Health Measurements */}

      <ReviewSection
        title="Health Measurements"
        icon={HeartPulse}
      >
        <div className="review-grid">
          <ReviewField
            label="Systolic BP (mmHg)"
            type="number"
            value={
              data.blood_pressure?.systolic
            }
            uncertain={
              isUncertain("blood_pressure") ||
              isUncertain(
                "blood_pressure.systolic"
              )
            }
            disabled={isBusy}
            onChange={(value) =>
              updateBloodPressure(
                "systolic",
                value
              )
            }
          />

          <ReviewField
            label="Diastolic BP (mmHg)"
            type="number"
            value={
              data.blood_pressure?.diastolic
            }
            uncertain={
              isUncertain("blood_pressure") ||
              isUncertain(
                "blood_pressure.diastolic"
              )
            }
            disabled={isBusy}
            onChange={(value) =>
              updateBloodPressure(
                "diastolic",
                value
              )
            }
          />

          {numberField(
            "weight_kg",
            "Weight (kg)",
            "any"
          )}

          {numberField(
            "temperature_celsius",
            "Temperature (°C)",
            "any"
          )}
        </div>
      </ReviewSection>

      {/* Symptoms */}

      <ReviewSection
        title="Reported Symptoms"
        icon={ClipboardList}
      >
        {data.symptoms === null && (
          <p className="review-description">
            Symptoms were not provided.
          </p>
        )}

        {data.symptoms?.length === 0 && (
          <p className="review-description">
            No symptoms reported.
          </p>
        )}

        {(data.symptoms || []).map(
          (symptom, index) => (
            <div
              className="symptom-edit-row"
              key={index}
            >
              <input
                className="review-input"
                value={symptom}
                required
                disabled={isBusy}
                placeholder="Reported symptom"
                aria-label={`Symptom ${index + 1}`}
                onChange={(event) =>
                  updateField(
                    "symptoms",
                    data.symptoms.map(
                      (item, itemIndex) =>
                        itemIndex === index
                          ? event.target.value
                          : item
                    )
                  )
                }
              />

              <button
                type="button"
                className="review-delete-button"
                disabled={isBusy}
                aria-label={`Remove symptom ${index + 1}`}
                onClick={() =>
                  updateField(
                    "symptoms",
                    data.symptoms.filter(
                      (_, itemIndex) =>
                        itemIndex !== index
                    )
                  )
                }
              >
                <Trash2 size={18} />
              </button>
            </div>
          )
        )}

        <div className="collection-actions">
          <button
            type="button"
            className="review-add-button"
            disabled={isBusy}
            onClick={() =>
              updateField("symptoms", [
                ...(data.symptoms || []),
                "",
              ])
            }
          >
            <Plus size={18} />

            Add Symptom
          </button>

          <button
            type="button"
            className="secondary-button"
            disabled={isBusy}
            onClick={() =>
              updateField("symptoms", [])
            }
          >
            None reported
          </button>

          <button
            type="button"
            className="secondary-button"
            disabled={isBusy}
            onClick={() =>
              updateField("symptoms", null)
            }
          >
            Not provided
          </button>
        </div>
      </ReviewSection>

      {/* Medications */}

      <ReviewSection
        title="Recorded Medications"
        icon={Pill}
      >
        <CollectionEditor
          title="Medications"
          singular="Medication"
          items={data.medications}
          createItem={createMedication}
          disabled={isBusy}
          onChange={(items) =>
            updateField("medications", items)
          }
          fields={[
            {
              name: "medicine_name",
              label: "Medicine Name",
              required: true,
            },
            {
              name: "dosage",
              label: "Recorded Dosage",
            },
            {
              name: "frequency",
              label: "Frequency",
            },
            {
              name: "duration",
              label: "Duration",
            },
          ]}
        />
      </ReviewSection>

      {/* Vaccinations */}

      <ReviewSection
        title="Vaccinations"
        icon={Syringe}
      >
        <CollectionEditor
          title="Vaccinations"
          singular="Vaccination"
          items={data.vaccinations}
          createItem={createVaccination}
          disabled={isBusy}
          onChange={(items) =>
            updateField("vaccinations", items)
          }
          fields={[
            {
              name: "vaccine_name",
              label: "Vaccine Name",
              required: true,
            },
            {
              name: "status",
              label: "Recorded Status",
            },
            {
              name: "date",
              label: "Vaccination Date",
              type: "date",
            },
          ]}
        />
      </ReviewSection>

      {/* Follow-up Details */}

      <ReviewSection
        title="Follow-up Details"
        icon={CalendarDays}
      >
        <ReviewField
          label="Follow-up Date"
          type="date"
          value={data.follow_up_date}
          uncertain={isUncertain(
            "follow_up_date"
          )}
          disabled={isBusy}
          onChange={(value) =>
            updateField(
              "follow_up_date",
              toNullableText(value)
            )
          }
        />

        <label className="review-field">
          <span className="review-field-label">
            Follow-up Instructions
          </span>

          <textarea
            className="review-input"
            rows={3}
            disabled={isBusy}
            value={
              data.follow_up_instruction ?? ""
            }
            onChange={(event) =>
              updateField(
                "follow_up_instruction",
                toNullableText(
                  event.target.value
                )
              )
            }
          />
        </label>

        <label className="review-field">
          <span className="review-field-label">
            Additional Notes
          </span>

          <textarea
            className="review-input"
            rows={4}
            disabled={isBusy}
            value={
              data.additional_notes ?? ""
            }
            onChange={(event) =>
              updateField(
                "additional_notes",
                toNullableText(
                  event.target.value
                )
              )
            }
          />
        </label>
      </ReviewSection>

      {/* Clarification Questions */}

      <ClarificationPanel
        questions={questions}
        answers={draft.clarification_answers}
        uncertainFields={draft.uncertain_fields}
        reviewedFields={draft.reviewed_fields}
        onAnswerChange={updateAnswer}
        onFieldReview={reviewField}
        disabled={isBusy}
      />

      {/* Validation Errors */}

      {issues.length > 0 && (
        <div className="validation-issues">
          <h3>
            <AlertTriangle size={20} />

            Please review the following
          </h3>

          <ul>
            {issues.map((issue, index) => (
              <li key={index}>
                <strong>
                  {getFieldLabel(
                    issue.field_name
                  )}
                  :
                </strong>{" "}

                {issue.message}
              </li>
            ))}
          </ul>
        </div>
      )}

      {error && (
        <div
          className="error-message"
          role="alert"
        >
          {error}
        </div>
      )}

      <button
        type="submit"
        className="extract-button"
        disabled={isBusy}
      >
        {isBusy ? (
          <LoaderCircle
            size={20}
            className="spinner"
          />
        ) : (
          <CheckCircle2 size={20} />
        )}

        Validate and Preview Visit
      </button>

      {/* Final Preview */}

      {preview && (
        <section className="final-preview">
          <div className="review-section-heading">
            <CheckCircle2 size={24} />

            <h3>Final Visit Preview</h3>
          </div>

          <p className="review-description">
            The documentation validation
            checks have passed.
          </p>

          <pre className="final-summary">
            {preview.visit_summary}
          </pre>

          <label className="review-checkbox confirmation-checkbox">
            <input
              type="checkbox"
              checked={confirmed}
              disabled={isBusy}
              onChange={(event) =>
                setConfirmed(
                  event.target.checked
                )
              }
            />

            I confirm that I have reviewed
            the healthcare information and
            verified it against the visit.
          </label>

          <button
            type="button"
            className="confirm-visit-button"
            disabled={!confirmed || isBusy}
            onClick={handleConfirm}
          >
            {isBusy ? (
              <LoaderCircle
                size={20}
                className="spinner"
              />
            ) : (
              <CheckCircle2 size={20} />
            )}

            {isBusy
  ? "Saving Visit..."
  : "Confirm and Save Visit"}
          </button>
        </section>
      )}
    </form>
  );
}

export default HealthcareReview;