import { business } from '../../config/business';
import './Logo.css';

/** Screen-and-stand mark with the shop name, used in the header and footer. */
export function Logo() {
  return (
    <span className="logo">
      <svg viewBox="0 0 34 28" className="logo__mark" fill="none" aria-hidden="true">
        <rect x="5" y="2" width="24" height="17" rx="3" stroke="#fff" strokeWidth="2.600" />
        <path d="M1.500 25h31" stroke="#6ea8ff" strokeWidth="3" strokeLinecap="round" />
      </svg>
      {business.name}
    </span>
  );
}
