import { useState } from "react";

import {
  PlusCircle,
  History,
} from "lucide-react";

import Header from "./components/Header";

import NewVisit from "./pages/NewVisit";

import VisitHistory from "./pages/VisitHistory";

import "./App.css";


function App() {
  const [activePage, setActivePage] =
    useState("new-visit");

  const navigate = (page) => {
    if (page === activePage) {
      return;
    }

    if (activePage === "new-visit") {
      const proceed = window.confirm(
        "Any unconfirmed visit information " +
          "will be discarded. Continue?"
      );

      if (!proceed) {
        return;
      }
    }

    setActivePage(page);
  };

  return (
    <>
      <Header />

      <nav
        className="app-navigation"
        aria-label="Main navigation"
      >
        <button
          type="button"
          className={`navigation-button ${
            activePage === "new-visit"
              ? "active"
              : ""
          }`}
          onClick={() =>
            navigate("new-visit")
          }
        >
          <PlusCircle size={20} />

          New Visit
        </button>

        <button
          type="button"
          className={`navigation-button ${
            activePage === "history"
              ? "active"
              : ""
          }`}
          onClick={() =>
            navigate("history")
          }
        >
          <History size={20} />

          Visit History
        </button>
      </nav>

      {activePage === "new-visit" && (
        <NewVisit />
      )}

      {activePage === "history" && (
        <VisitHistory />
      )}

      <footer className="footer">
        Sahaaya — Empowering frontline
        healthcare workers
      </footer>
    </>
  );
}

export default App;