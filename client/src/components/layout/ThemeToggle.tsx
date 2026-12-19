import { Moon, Sun } from 'lucide-react';
import { useLang } from '../../i18n';
import { useTheme } from '../../lib/theme';
import './ThemeToggle.css';

/**
 * Dark mode on/off. A toggle button: its name stays "Dark mode" and aria-pressed says whether it is on.
 * `withLabel` shows the words next to the icon (used in the phone menu); otherwise it is an icon button.
 */
export function ThemeToggle({ className = '', withLabel = false }: { className?: string; withLabel?: boolean }) {
  const { t } = useLang();
  const { theme, toggle } = useTheme();
  const dark = theme === 'dark';
  return (
    <button type="button" onClick={toggle} aria-pressed={dark} aria-label={withLabel ? undefined : t.common.darkMode}
      title={withLabel ? undefined : t.common.darkMode} className={`theme-toggle${withLabel ? ' theme-toggle--labelled' : ''} ${className}`}>
      {dark ? <Sun size={20} aria-hidden /> : <Moon size={20} aria-hidden />}
      {withLabel && <span>{t.common.darkMode}</span>}
      {withLabel && <span className="theme-toggle__switch" aria-hidden />}
    </button>
  );
}
