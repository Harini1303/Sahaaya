import {
  CheckCircle2,
  ClipboardCheck,
  CalendarDays,
  User,
  Plus,
  Database,
} from "lucide-react";

function VisitConfirmation({
  visit,
  onNewVisit,
}) {
  const data = visit.healthcare_data;

  const confirmedDate = new Date(
    visit.confirmed_at
  ).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
  });

  return (
    <section className="visit-confirmation">
      <div className="confirmation-success-icon">
        <CheckCircle2 size={48} />
      </div>

      <h2>Visit Saved Successfully!</h2>

      <p className="confirmation-subtitle">
        The healthcare information has been
        reviewed, confirmed and saved.
      </p>

      <div className="confirmation-details">
        <div className="confirmation-detail">
          <User size={21} />

          <div>
            <span>Beneficiary</span>

            <strong>
              {data.beneficiary_name ||
                data.beneficiary_id ||
                "Not provided"}
            </strong>
          </div>
        </div>

        <div className="confirmation-detail">
          <ClipboardCheck size={21} />

          <div>
            <span>Visit ID</span>

            <strong className="visit-id">
              {visit.visit_id}
            </strong>
          </div>
        </div>

        <div className="confirmation-detail">
          <CalendarDays size={21} />

          <div>
            <span>Confirmed At (IST)</span>

            <strong>{confirmedDate}</strong>
          </div>
        </div>

        {data.follow_up_date && (
          <div className="confirmation-detail">
            <CalendarDays size={21} />

            <div>
              <span>Next Follow-up</span>

              <strong>
                {data.follow_up_date}
              </strong>
            </div>
          </div>
        )}
      </div>

      <div className="confirmed-summary">
        <h3>Confirmed Visit Summary</h3>

        <pre className="final-summary">
          {visit.visit_summary}
        </pre>
      </div>

      <div className="database-success">
        <Database size={23} />

        <div>
          <strong>Saved to database</strong>

          <p>
            You can retrieve this record
            from Visit History.
          </p>
        </div>
      </div>

      <button
        type="button"
        className="extract-button"
        onClick={onNewVisit}
      >
        <Plus size={21} />

        Start New Visit
      </button>
    </section>
  );
}

export default VisitConfirmation;