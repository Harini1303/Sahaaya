import {
  User,
  HeartPulse,
  ClipboardList,
  CalendarDays,
  Syringe,
  Pill,
  AlertTriangle,
  MessageCircleQuestion,
  FileText,
  ShieldCheck,
} from "lucide-react";


function formatValue(value) {

  if (
    value === null ||
    value === undefined ||
    value === ""
  ) {
    return "Not provided";
  }

  if (typeof value === "boolean") {
    return value ? "Yes" : "No";
  }

  if (Array.isArray(value)) {
    return value.length
      ? value.join(", ")
      : "None reported";
  }

  return value;
}


function DataField({
  label,
  value,
  uncertain = false,
}) {
  return (
    <div className="health-data-field">

      <span className="health-field-label">
        {label}
      </span>

      <strong className="health-field-value">
        {formatValue(value)}
      </strong>

      {uncertain && (
        <span className="uncertainty-label">
          <AlertTriangle size={13} />
          Please verify
        </span>
      )}

    </div>
  );
}


function ResultSection({
  title,
  icon: Icon,
  children,
}) {
  return (
    <section className="result-section">

      <div className="result-section-heading">
        <Icon size={21} />
        <h3>{title}</h3>
      </div>

      {children}

    </section>
  );
}


function ExtractionResult({ response }) {

  if (!response?.data) {
    return null;
  }

  const extraction = response.data;

  const data = extraction.healthcare_data;

  const uncertainFields =
    extraction.uncertain_fields ?? [];

  const questions =
    extraction.clarification_questions ?? [];

  const isUncertain = (fieldName) =>
    uncertainFields.includes(fieldName);


  const bloodPressure = data.blood_pressure
    ? `${
        data.blood_pressure.systolic ?? "?"
      }/${
        data.blood_pressure.diastolic ?? "?"
      } mmHg`
    : null;


  return (

    <div className="extraction-result">

      <div className="extraction-result-header">

        <ClipboardList size={26} />

        <div>
          <h2>Extracted Health Information</h2>

          <p>
            AI-generated draft — verification required
          </p>
        </div>

      </div>


      {/* Review warning */}

      <div className="review-warning">

        <ShieldCheck size={24} />

        <div>

          <strong>Review required</strong>

          <p>
            Verify all information against the
            original visit details before using
            this record.
          </p>

        </div>

      </div>


      {/* Beneficiary details */}

      <ResultSection
        title="Beneficiary Information"
        icon={User}
      >

        <div className="health-data-grid">

          <DataField
            label="Beneficiary Name"
            value={data.beneficiary_name}
            uncertain={isUncertain(
              "beneficiary_name"
            )}
          />

          <DataField
            label="Beneficiary ID"
            value={data.beneficiary_id}
            uncertain={isUncertain(
              "beneficiary_id"
            )}
          />

          <DataField
            label="Age"
            value={
              data.age_years != null
                ? `${data.age_years} years`
                : null
            }
            uncertain={isUncertain("age_years")}
          />

          <DataField
            label="Pregnancy Status"
            value={
              data.pregnancy_status === null
                ? null
                : data.pregnancy_status
                  ? "Pregnant"
                  : "Not pregnant"
            }
            uncertain={isUncertain(
              "pregnancy_status"
            )}
          />

          <DataField
            label="Gestational Age"
            value={
              data.gestational_age_weeks != null
                ? `${data.gestational_age_weeks} weeks`
                : null
            }
            uncertain={isUncertain(
              "gestational_age_weeks"
            )}
          />

        </div>

      </ResultSection>


      {/* Health measurements */}

      <ResultSection
        title="Health Measurements"
        icon={HeartPulse}
      >

        <div className="health-data-grid">

          <DataField
            label="Blood Pressure"
            value={bloodPressure}
            uncertain={isUncertain(
              "blood_pressure"
            )}
          />

          <DataField
            label="Weight"
            value={
              data.weight_kg != null
                ? `${data.weight_kg} kg`
                : null
            }
            uncertain={isUncertain("weight_kg")}
          />

          <DataField
            label="Temperature"
            value={
              data.temperature_celsius != null
                ? `${data.temperature_celsius} °C`
                : null
            }
            uncertain={isUncertain(
              "temperature_celsius"
            )}
          />

        </div>

      </ResultSection>


      {/* Symptoms */}

      <ResultSection
        title="Reported Symptoms"
        icon={ClipboardList}
      >

        {data.symptoms === null ? (

          <p className="empty-health-data">
            Not provided
          </p>

        ) : data.symptoms.length === 0 ? (

          <p className="empty-health-data">
            No symptoms reported
          </p>

        ) : (

          <div className="symptom-list">

            {data.symptoms.map((symptom, index) => (
              <span
                className="symptom-chip"
                key={index}
              >
                {symptom}
              </span>
            ))}

          </div>

        )}

      </ResultSection>


      {/* Vaccinations */}

      <ResultSection
        title="Vaccinations"
        icon={Syringe}
      >

        {data.vaccinations?.length ? (

          data.vaccinations.map((vaccine, index) => (

            <div
              className="health-list-card"
              key={index}
            >

              <strong>
                {vaccine.vaccine_name}
              </strong>

              <p>
                Status: {formatValue(vaccine.status)}
              </p>

              <p>
                Date: {formatValue(vaccine.date)}
              </p>

            </div>

          ))

        ) : (

          <p className="empty-health-data">

            {data.vaccinations === null
              ? "Not provided"
              : "None reported"}

          </p>

        )}

      </ResultSection>


      {/* Medication */}

      <ResultSection
        title="Recorded Medications"
        icon={Pill}
      >

        {data.medications?.length ? (

          data.medications.map((medicine, index) => (

            <div
              className="health-list-card"
              key={index}
            >

              <strong>
                {medicine.medicine_name}
              </strong>

              <p>
                Dosage: {formatValue(medicine.dosage)}
              </p>

              <p>
                Frequency: {
                  formatValue(medicine.frequency)
                }
              </p>

              <p>
                Duration: {
                  formatValue(medicine.duration)
                }
              </p>

            </div>

          ))

        ) : (

          <p className="empty-health-data">

            {data.medications === null
              ? "Not provided"
              : "None reported"}

          </p>

        )}

      </ResultSection>


      {/* Follow-up */}

      <ResultSection
        title="Follow-up Details"
        icon={CalendarDays}
      >

        <div className="health-data-grid">

          <DataField
            label="Follow-up Date"
            value={data.follow_up_date}
            uncertain={isUncertain(
              "follow_up_date"
            )}
          />

          <DataField
            label="Follow-up Instruction"
            value={data.follow_up_instruction}
            uncertain={isUncertain(
              "follow_up_instruction"
            )}
          />

          <DataField
            label="Additional Notes"
            value={data.additional_notes}
          />

        </div>

      </ResultSection>


      {/* AI summary */}

      <ResultSection
        title="Visit Summary"
        icon={FileText}
      >

        <div
          className="visit-summary"
          lang={response.language}
        >
          {extraction.visit_summary}
        </div>

      </ResultSection>


      {/* Uncertain fields */}

      {uncertainFields.length > 0 && (

        <div className="uncertain-fields-card">

          <h3>
            <AlertTriangle size={20} />
            Fields requiring verification
          </h3>

          <ul>
            {uncertainFields.map((field) => (
              <li key={field}>
                {field.replaceAll("_", " ")}
              </li>
            ))}
          </ul>

        </div>

      )}


      {/* Clarification questions */}

      {questions.length > 0 && (

        <ResultSection
          title="Clarification Required"
          icon={MessageCircleQuestion}
        >

          <div className="clarification-list">

            {questions.map((item, index) => (

              <div
                className="clarification-card"
                key={index}
              >

                <span className="clarification-field">
                  {item.field_name.replaceAll(
                    "_",
                    " "
                  )}
                </span>

                <strong>{item.question}</strong>

                <p>{item.reason}</p>

              </div>

            ))}

          </div>

        </ResultSection>

      )}


      <div className="review-footer">

        <ShieldCheck size={18} />

        This information has not been saved.
        Review and confirmation will be added
        in Phase 5.

      </div>

    </div>
  );
}


export default ExtractionResult;