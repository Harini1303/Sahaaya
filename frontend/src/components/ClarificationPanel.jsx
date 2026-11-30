import {
  MessageCircleQuestion,
  AlertTriangle,
  CheckCircle2,
} from "lucide-react";

import {
  getFieldLabel,
} from "../utils/healthcare";

function ClarificationPanel({
  questions,
  answers,
  uncertainFields,
  reviewedFields,
  onAnswerChange,
  onFieldReview,
  disabled = false,
}) {
  if (
    questions.length === 0 &&
    uncertainFields.length === 0
  ) {
    return (
      <div className="clarification-success">
        <CheckCircle2 size={22} />

        <div>
          <strong>
            No clarification questions
          </strong>

          <p>
            Review the extracted information
            before confirming.
          </p>
        </div>
      </div>
    );
  }

  return (
    <section className="review-section">
      <div className="review-section-heading">
        <MessageCircleQuestion size={23} />

        <h3>Clarification Questions</h3>
      </div>

      <p className="review-description">
        Review unclear information and update
        the corresponding healthcare fields.
        Leave information unknown if it cannot
        be verified.
      </p>

      {questions.map((question, index) => {
        const answer = answers[index];

        return (
          <div
            className="clarification-review-card"
            key={`${question.field_name}-${index}`}
          >
            <div className="clarification-title">
              <AlertTriangle size={18} />

              {getFieldLabel(
                question.field_name
              )}
            </div>

            <strong>
              {question.question}
            </strong>

            <p className="clarification-reason">
              {question.reason}
            </p>

            <textarea
              className="review-input"
              rows={3}
              disabled={disabled}
              value={answer?.answer || ""}
              placeholder="Enter clarification or note that information is unknown..."
              onChange={(event) =>
                onAnswerChange(index, {
                  answer: event.target.value,
                  reviewed: false,
                })
              }
            />

            <label className="review-checkbox">
              <input
                type="checkbox"
                disabled={disabled}
                checked={
                  answer?.reviewed || false
                }
                onChange={(event) =>
                  onAnswerChange(index, {
                    reviewed:
                      event.target.checked,
                  })
                }
              />

              I reviewed this question and
              updated the corresponding field
              if necessary.
            </label>
          </div>
        );
      })}

      {uncertainFields.length > 0 && (
        <div className="uncertain-review-panel">
          <h4>Fields requiring verification</h4>

          {uncertainFields.map((fieldName) => (
            <label
              className="review-checkbox"
              key={fieldName}
            >
              <input
                type="checkbox"
                disabled={disabled}
                checked={reviewedFields.includes(
                  fieldName
                )}
                onChange={(event) =>
                  onFieldReview(
                    fieldName,
                    event.target.checked
                  )
                }
              />

              {getFieldLabel(fieldName)}
              {" — reviewed"}
            </label>
          ))}
        </div>
      )}
    </section>
  );
}

export default ClarificationPanel;