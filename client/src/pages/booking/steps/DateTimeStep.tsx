import type { CentreId } from '../../../config/business';
import { useLang } from '../../../i18n';
import { formatDate } from '../../../lib/util';
import { Slots } from '../Slots';
import './DateTimeStep.css';

/** Step 3: a strip of days, then the free times on the chosen day. */
export function DateTimeStep({ centre, days, date, time, dateError, timeError, refresh, onDate, onTime }: {
  centre: CentreId | null;
  /** The days that can be booked, as YYYY-MM-DD in India time. */
  days: string[];
  date: string;
  time: string;
  dateError: boolean;
  timeError: boolean;
  refresh: number;
  onDate: (date: string) => void;
  onTime: (time: string) => void;
}) {
  const { t, lang } = useLang();
  const part = (d: string, o: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(lang === 'hi' ? 'hi-IN' : 'en-IN', { ...o, timeZone: 'UTC' }).format(new Date(`${d}T00:00:00Z`));
  return (
    <div className="date-step">
      <fieldset>
        <legend className="date-step__label">{t.booking.date}</legend>
        <div className="date-step__days">
          {days.map((d) => (
            <button type="button" key={d} aria-pressed={d === date} aria-label={formatDate(d, lang)} onClick={() => onDate(d)} className="choice choice--day">
              <span className="date-step__weekday">{part(d, { weekday: 'short' })}</span>
              <span className="date-step__day">{part(d, { day: 'numeric' })}</span>
              <span className="date-step__month">{part(d, { month: 'short' })}</span>
            </button>
          ))}
        </div>
        {dateError && <p role="alert" className="date-step__error">{t.errors.choose}</p>}
      </fieldset>
      <div aria-live="polite">
        <p className="date-step__label">
          {t.booking.slots}{date && <span className="date-step__chosen">: {formatDate(date, lang)}</span>}
        </p>
        {centre && <Slots centre={centre} date={date} time={time} refresh={refresh} onPick={onTime} />}
        {timeError && date && <p role="alert" className="date-step__error date-step__error--time">{t.errors.choose}</p>}
      </div>
    </div>
  );
}
