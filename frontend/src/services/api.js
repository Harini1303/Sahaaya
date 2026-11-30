const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  // Production builds call the same origin; nginx proxies to the backend.
  (import.meta.env.DEV
    ? "http://127.0.0.1:8000"
    : "");

async function postRequest(endpoint, payload) {
  let response;

  try {
    response = await fetch(
      `${API_BASE_URL}${endpoint}`,
      {
        method: "POST",

        headers: {
          "Content-Type": "application/json",
        },

        body: JSON.stringify(payload),

        signal: AbortSignal.timeout(150000),
      }
    );
  } catch (error) {
    if (
      error.name === "TimeoutError" ||
      error.name === "AbortError"
    ) {
      throw new Error(
        "Request timed out. Please retry."
      );
    }

    throw new Error(
      "Unable to connect to the Sahaaya backend."
    );
  }

  const result = await response
    .json()
    .catch(() => null);

  if (!response.ok) {
    let message = `Request failed: ${response.status}`;

    if (typeof result?.detail === "string") {
      message = result.detail;
    } else if (result?.detail?.message) {
      message = result.detail.message;
    } else if (response.status === 422) {
      message = "Invalid healthcare information.";
    }

    const error = new Error(message);

    error.issues = result?.detail?.issues || [];

    throw error;
  }

  if (!result?.success) {
    throw new Error(
      "Backend did not return a successful response."
    );
  }

  return result;
}

export async function processTranscript(
  transcript,
  language
) {
  const result = await postRequest(
    "/api/extraction/process",
    {
      transcript,
      language,
    }
  );

  if (!result.data) {
    throw new Error(
      "Backend did not return extracted data."
    );
  }

  return result;
}

export async function validateVisit(payload) {
  return postRequest(
    "/api/review/validate",
    payload
  );
}

export async function confirmVisit(payload) {
  return postRequest(
    "/api/review/confirm",
    payload
  );
}

export async function checkBackendHealth() {
  const response = await fetch(
    `${API_BASE_URL}/health`
  );

  if (!response.ok) {
    throw new Error(
      "Backend health check failed."
    );
  }

  return response.json();
}
async function getRequest(endpoint) {
  let response;

  try {
    response = await fetch(
      `${API_BASE_URL}${endpoint}`,
      {
        method: "GET",

        signal: AbortSignal.timeout(30000),
      }
    );
  } catch {
    throw new Error(
      "Unable to connect to the Sahaaya backend."
    );
  }

  const result = await response
    .json()
    .catch(() => null);

  if (!response.ok) {
    throw new Error(
      typeof result?.detail === "string"
        ? result.detail
        : `Request failed: ${response.status}`
    );
  }

  if (!result?.success) {
    throw new Error(
      "Unable to retrieve healthcare records."
    );
  }

  return result;
}


export async function getVisits(
  skip = 0,
  limit = 20
) {
  const params = new URLSearchParams({
    skip: String(skip),
    limit: String(limit),
  });

  return getRequest(
    `/api/visits?${params.toString()}`
  );
}


export async function getVisit(visitId) {
  return getRequest(
    `/api/visits/${encodeURIComponent(visitId)}`
  );
}