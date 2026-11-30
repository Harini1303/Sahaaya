import { useRef, useState } from "react";

import {
  Mic,
  Trash2,
  Copy,
  Check,
  Sparkles,
  Info,
  LoaderCircle,
} from "lucide-react";

function VoiceInput({
  transcript,
  setTranscript,
  translation,
  language,
  onExtract,
isLoading = false,
}) {
  const textareaRef = useRef(null);

  const [copied, setCopied] = useState(false);
  const [message, setMessage] = useState("");

  // Focus the text area for Wispr Flow dictation.
  const handleVoiceInput = () => {
    textareaRef.current?.focus();

    setMessage(
      "Use your configured Wispr Flow shortcut to start dictating."
    );
  };

  // Clear the transcript.
  const handleClear = () => {
    if (
      transcript.trim() &&
      !window.confirm("Clear the current transcript?")
    ) {
      return;
    }

    setTranscript("");
    setMessage("");
    setCopied(false);

    textareaRef.current?.focus();
  };

  // Copy the transcript to the clipboard.
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(transcript);

      setCopied(true);
      setMessage("Transcript copied.");

    } catch {
      setMessage("Unable to copy the transcript.");
    }
  };

  return (
    <section className="voice-section">

      {/* Wispr Flow input card */}

      <div className="dictation-card">
        <button
          type="button"
          className="microphone-button"
          disabled={isLoading}
          onClick={handleVoiceInput}
          aria-label="Focus transcript for voice dictation"
        >
          <Mic size={34} />
        </button>

        <h3>{translation.dictate}</h3>

        <p>
          Click the microphone to focus the transcript
          field, then activate Wispr Flow using your
          configured keyboard shortcut.
        </p>

        <span className="wispr-label">
          External dictation by Wispr Flow
        </span>
      </div>

      {/* Transcript header */}

      <div className="transcript-header">
        <label
          htmlFor="transcript"
          className="field-label"
        >
          {translation.transcript}
        </label>

        <span className="character-count">
          {transcript.length} characters
        </span>
      </div>

      {/* Wispr Flow inserts dictated text here */}

      <textarea
        ref={textareaRef}
        id="transcript"
        className="transcript-input"
        lang={language}
        value={transcript}
        placeholder={translation.placeholder}
        readOnly={isLoading}
        onChange={(event) => {
          setTranscript(event.target.value);
          setCopied(false);
        }}
        rows={7}
      />

      {/* Transcript actions */}

      <div className="transcript-actions">
        <button
          type="button"
          className="secondary-button"
          onClick={handleClear}
          disabled={!transcript || isLoading}        >
          <Trash2 size={18} />
          {translation.clear}
        </button>

        <button
          type="button"
          className="secondary-button"
          onClick={handleCopy}
          disabled={!transcript.trim()}
        >
          {copied ? (
            <Check size={18} />
          ) : (
            <Copy size={18} />
          )}

          {copied ? "Copied" : translation.copy}
        </button>
      </div>

      {/* Status message */}

      {message && (
        <div
          className="info-message"
          role="status"
        >
          <Info size={18} />
          <span>{message}</span>
        </div>
      )}

      {/* AI extraction button */}

      <button
    type="button"
    className="extract-button"
    disabled={
        !transcript.trim() || isLoading
    }
    onClick={onExtract}
    >
    {isLoading ? (
        <>
        <LoaderCircle
            size={20}
            className="spinner"
        />

        Processing...
        </>
    ) : (
        <>
        <Sparkles size={20} />

        {translation.extract}
        </>
    )}
    </button>

    </section>
  );
}

export default VoiceInput;