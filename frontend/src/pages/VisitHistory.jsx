import {
  useState,
  useEffect,
} from "react";

import {
  History,
  User,
  CalendarDays,
  Eye,
  ArrowLeft,
  LoaderCircle,
  RefreshCw,
  ClipboardList,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import {
  getVisits,
  getVisit,
} from "../services/api";


const PAGE_SIZE = 10;


function formatDate(value) {
  if (!value) {
    return "Not provided";
  }

  return new Date(value).toLocaleString(
    "en-IN",
    {
      timeZone: "Asia/Kolkata",
    }
  );
}


function VisitHistory() {
  const [visits, setVisits] =
    useState([]);

  const [total, setTotal] =
    useState(0);

  const [page, setPage] =
    useState(0);

  const [refreshKey, setRefreshKey] =
    useState(0);

  const [selectedVisit, setSelectedVisit] =
    useState(null);

  const [isLoading, setIsLoading] =
    useState(true);

  const [isDetailLoading, setIsDetailLoading] =
    useState(false);

  const [error, setError] =
    useState("");


  useEffect(() => {
    let active = true;

    async function loadVisits() {
      setIsLoading(true);

      setError("");

      try {
        const response = await getVisits(
          page * PAGE_SIZE,
          PAGE_SIZE
        );

        if (active) {
          setVisits(response.visits);

          setTotal(response.total);
        }
      } catch (error) {
        if (active) {
          setError(error.message);
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    loadVisits();

    return () => {
      active = false;
    };
  }, [page, refreshKey]);


  const handleViewVisit = async (
    visitId
  ) => {
    setIsDetailLoading(true);

    setError("");

    try {
      const response = await getVisit(
        visitId
      );

      setSelectedVisit(response);
    } catch (error) {
      setError(error.message);
    } finally {
      setIsDetailLoading(false);
    }
  };


  if (selectedVisit) {
    const data =
      selectedVisit.healthcare_data;

    return (
      <main className="main-container">
        <div className="visit-card">
          <button
            type="button"
            className="back-button"
            onClick={() =>
              setSelectedVisit(null)
            }
          >
            <ArrowLeft size={18} />

            Back to Visit History
          </button>

          <div className="history-heading">
            <ClipboardList size={28} />

            <div>
              <h2>Healthcare Visit Details</h2>

              <p>
                Confirmed healthcare record
              </p>
            </div>
          </div>

          <div className="history-status">
            <CheckCircle2 size={18} />

            Confirmed and saved
          </div>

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
              <CalendarDays size={21} />

              <div>
                <span>Visit Confirmed</span>

                <strong>
                  {formatDate(
                    selectedVisit.confirmed_at
                  )}
                </strong>
              </div>
            </div>

            <div className="confirmation-detail">
              <ClipboardList size={21} />

              <div>
                <span>Visit ID</span>

                <strong className="visit-id">
                  {selectedVisit.visit_id}
                </strong>
              </div>
            </div>
          </div>

          <h3>Visit Summary</h3>

          <pre className="final-summary">
            {selectedVisit.visit_summary}
          </pre>

          {selectedVisit.clarification_answers
            ?.length > 0 && (
            <section className="review-section">
              <h3>Clarification History</h3>

              {selectedVisit.clarification_answers.map(
                (item, index) => (
                  <div
                    className="review-list-card"
                    key={index}
                  >
                    <strong>
                      {item.question}
                    </strong>

                    <p>
                      {item.answer ||
                        "No answer recorded"}
                    </p>

                    <small>
                      {item.reviewed
                        ? "Reviewed"
                        : "Not reviewed"}
                    </small>
                  </div>
                )
              )}
            </section>
          )}

          <p className="prototype-note">
            Prototype only. Fictional
            healthcare records.
          </p>
        </div>
      </main>
    );
  }


  return (
    <main className="main-container">
      <div className="visit-card">
        <div className="history-heading">
          <History size={28} />

          <div>
            <h2>Visit History</h2>

            <p>
              View previously confirmed
              healthcare visits.
            </p>
          </div>
        </div>

        <div className="history-toolbar">
          <div className="history-count">
            <span>Total Saved Visits</span>

            <strong>{total}</strong>
          </div>

          <button
            type="button"
            className="secondary-button"
            disabled={
              isLoading || isDetailLoading
            }
            onClick={() =>
              setRefreshKey(
                (previous) => previous + 1
              )
            }
          >
            <RefreshCw size={17} />

            Refresh
          </button>
        </div>

        {error && (
          <div
            className="error-message"
            role="alert"
          >
            {error}
          </div>
        )}

        {isLoading ? (
          <div className="history-loading">
            <LoaderCircle
              size={30}
              className="spinner"
            />

            Loading visit history...
          </div>
        ) : visits.length === 0 ? (
          <div className="history-empty">
            <ClipboardList size={48} />

            <h3>No saved visits</h3>

            <p>
              Confirm a healthcare visit
              to see it here.
            </p>
          </div>
        ) : (
          <>
            <div className="history-list">
              {visits.map((visit) => (
                <article
                  className="history-card"
                  key={visit.visit_id}
                >
                  <div className="history-card-header">
                    <div className="history-avatar">
                      <User size={24} />
                    </div>

                    <div className="history-identity">
                      <h3>
                        {visit.beneficiary_name ||
                          visit.beneficiary_code ||
                          "Unnamed beneficiary"}
                      </h3>

                      <p>
                        {visit.beneficiary_code ||
                          "No beneficiary ID"}
                      </p>
                    </div>

                    <span className="history-status">
                      Confirmed
                    </span>
                  </div>

                  <div className="history-card-details">
                    <div>
                      <span>Confirmed At</span>

                      <strong>
                        {formatDate(
                          visit.confirmed_at
                        )}
                      </strong>
                    </div>

                    <div>
                      <span>Weight</span>

                      <strong>
                        {visit.weight_kg != null
                          ? `${visit.weight_kg} kg`
                          : "Not provided"}
                      </strong>
                    </div>

                    <div>
                      <span>Pregnancy Status</span>

                      <strong>
                        {visit.pregnancy_status == null
                          ? "Unknown"
                          : visit.pregnancy_status
                            ? "Pregnant"
                            : "Not pregnant"}
                      </strong>
                    </div>

                    <div>
                      <span>Next Follow-up</span>

                      <strong>
                        {visit.follow_up_date ||
                          "Not scheduled"}
                      </strong>
                    </div>
                  </div>

                  <button
                    type="button"
                    className="history-view-button"
                    disabled={isDetailLoading}
                    onClick={() =>
                      handleViewVisit(
                        visit.visit_id
                      )
                    }
                  >
                    <Eye size={18} />

                    View Visit
                  </button>
                </article>
              ))}
            </div>

            <div className="history-pagination">
              <button
                type="button"
                className="secondary-button"
                disabled={
                  page === 0 ||
                  isDetailLoading
                }
                onClick={() =>
                  setPage(
                    (previous) => previous - 1
                  )
                }
              >
                <ChevronLeft size={18} />

                Previous
              </button>

              <span>
                Page {page + 1} of{" "}
                {Math.max(
                  1,
                  Math.ceil(total / PAGE_SIZE)
                )}
              </span>

              <button
                type="button"
                className="secondary-button"
                disabled={
                  (page + 1) * PAGE_SIZE >= total ||
                  isDetailLoading
                }
                onClick={() =>
                  setPage(
                    (previous) => previous + 1
                  )
                }
              >
                Next

                <ChevronRight size={18} />
              </button>
            </div>
          </>
        )}

        <p className="prototype-note">
          Prototype only. Use fictional
          healthcare information.
        </p>
      </div>
    </main>
  );
}

export default VisitHistory;