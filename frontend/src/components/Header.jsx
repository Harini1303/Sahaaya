import { HeartPulse } from "lucide-react";

function Header() {
  return (
    <header className="header">
      <div className="brand">
        <div className="brand-icon">
          <HeartPulse size={30} />
        </div>

        <div>
          <h1>Sahaaya</h1>
          <p>Your voice. Better care.</p>
        </div>
      </div>

      <span className="prototype-badge">
        Prototype
      </span>
    </header>
  );
}

export default Header;