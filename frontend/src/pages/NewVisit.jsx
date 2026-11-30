import { useState, useEffect } from "react";

import {
  ShieldCheck,
  AlertCircle,
  LoaderCircle,
  ArrowLeft,
} from "lucide-react";

import LanguageSelector from "../components/LanguageSelector";

import VoiceInput from "../components/VoiceInput";

import HealthcareReview from "../components/HealthcareReview";

import VisitConfirmation from "../components/VisitConfirmation";

import { translations } from "../constants/languages";

import { processTranscript } from "../services/api";


const LANGUAGE_KEY = "sahaaya_language";


function getSavedLanguage() {
  try {
    const saved = localStorage.getItem(
      LANGUAGE_KEY
    );

    return translations[saved]
      ? saved
      : "te";
  } catch {
    return "te";
  }
}


function NewVisit() {
  const [language, setLanguage] = useState(
    getSavedLanguage
  );

  const [transcript, setTranscript] =
    useState("");

  const [stage, setStage] =
    useState("dictation");

  const [apiResponse, setApiResponse] =
    useState(null);

  const [confirmedVisit, setConfirmedVisit] =
    useState(null);

  const [isLoading, setIsLoading] =
    useState(false);

  const [error, setError] = useState("");

  const translation = translations[language];

  useEffect(() => {
    try {
      localStorage.setItem(
        LANGUAGE_KEY,
        language
      );

      // Remove the older prototype's
      // unencrypted healthcare draft.
      localStorage.removeItem(
        "sahaaya_visit_draft"
      );
    } catch {
      // Continue without local storage.
    }
  }, [language]);

  const handleTranscriptChange = (value) => {
    if (isLoading) return;

    setTranscript(value);
    setApiResponse(null);
    setError("");
  };

  const handleLanguageChange = (value) => {
    if (isLoading) return;

    setLanguage(value);
    setApiResponse(null);
    setError("");
  };

  const handleExtract = async () => {
    if (
      !transcript.trim() ||
      isLoading
    ) {
      return;
    }

    setIsLoading(true);
    setError("");
    setApiResponse(null);

    try {
      const response = await processTranscript(
        transcript,
        language
      );

      setApiResponse(response);

      setStage("review");
    } catch (error) {
      setError(
        error.message ||
          "Unable to extract healthcare information."
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleBackToTranscript = () => {
    const proceed = window.confirm(
      "Returning to the transcript will discard " +
        "your healthcare form edits. Continue?"
    );

    if (!proceed) return;

    setApiResponse(null);
    setError("");
    setStage("dictation");
  };

  const handleConfirmed = (visit) => {
    setConfirmedVisit(visit);

    setStage("confirmed");

    setApiResponse(null);

    setTranscript("");
  };

  const handleNewVisit = () => {
  setTranscript("");

  setApiResponse(null);

  setConfirmedVisit(null);

  setError("");

  setStage("dictation");
};

  const stages = [
    {
      id: "dictation",
      label: "Dictate",
    },
    {
      id: "review",
      label: "Review",
    },
    {
      id: "confirmed",
      label: "Confirm",
    },
  ];

  const currentStageIndex =
    stages.findIndex(
      (item) => item.id === stage
    );

  return (
    <main className="main-container">
      <div className="visit-card">
        <div className="page-heading">
          <h2>{translation.title}</h2>

          <p>{translation.subtitle}</p>
        </div>

        {/* Workflow Progress */}

        <div className="visit-progress">
          {stages.map((item, index) => (
            <div
              key={item.id}
              className={`progress-step ${
                index === currentStageIndex
                  ? "active"
                  : index < currentStageIndex
                    ? "completed"
                    : ""
              }`}
            >
              <div className="progress-number">
                {index < currentStageIndex
                  ? "✓"
                  : index + 1}
              </div>

              <span>{item.label}</span>
            </div>
          ))}
        </div>

        {/* Stage 1: Dictation */}

        {stage === "dictation" && (
          <>
            <LanguageSelector
              language={language}
              setLanguage={
                handleLanguageChange
              }
              translation={translation}
            />

            <VoiceInput
              transcript={transcript}
              setTranscript={
                handleTranscriptChange
              }
              translation={translation}
              language={language}
              onExtract={handleExtract}
              isLoading={isLoading}
            />

            {isLoading && (
              <div
                className="ai-processing-card"
                role="status"
              >
                <LoaderCircle
                  size={30}
                  className="spinner"
                />

                <div>
                  <strong>
                    AI is analysing your
                    transcript...
                  </strong>

                  <p>
                    Extracting healthcare
                    information using Groq.
                  </p>
                </div>
              </div>
            )}

            {error && (
              <div
                className="error-message"
                role="alert"
              >
                <AlertCircle size={22} />

                <span>{error}</span>
              </div>
            )}
          </>
        )}

        {/* Stage 2: Review */}

        {stage === "review" && apiResponse && (
          <>
            <button
              type="button"
              className="back-button"
              onClick={handleBackToTranscript}
            >
              <ArrowLeft size={18} />

              Back to Transcript
            </button>

            <details className="original-transcript">
              <summary>
                View Original Transcript
              </summary>

              <p lang={language}>
                {transcript}
              </p>
            </details>

            <HealthcareReview
              extraction={apiResponse.data}
              language={language}
              onConfirmed={handleConfirmed}
            />
          </>
        )}

        {/* Stage 3: Confirmation */}

        {stage === "confirmed" &&
          confirmedVisit && (
            <VisitConfirmation
              visit={confirmedVisit}
              onNewVisit={handleNewVisit}
            />
          )}

        <div className="safety-note">
          <ShieldCheck size={22} />

          <p>
            Sahaaya assists with documentation.
            It does not provide medical diagnoses
            or treatment recommendations.
          </p>
        </div>

        <p className="prototype-note">
          Prototype only. Use fictional
          patient information.
        </p>
      </div>
    </main>
  );
}

export default NewVisit;