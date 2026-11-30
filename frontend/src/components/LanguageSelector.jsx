import { Globe } from "lucide-react";
import { languages } from "../constants/languages";

function LanguageSelector({
  language,
  setLanguage,
  translation,
}) {
  return (
    <div className="language-section">
      <label
        className="field-label"
        htmlFor="language"
      >
        <Globe size={18} />
        {translation.language}
      </label>

      <select
        id="language"
        className="language-select"
        value={language}
        onChange={(event) =>
          setLanguage(event.target.value)
        }
      >
        {languages.map((item) => (
          <option
            key={item.code}
            value={item.code}
          >
            {item.nativeName} — {item.name}
          </option>
        ))}
      </select>
    </div>
  );
}

export default LanguageSelector;