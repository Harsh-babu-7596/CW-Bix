import { get } from '../api';
import { useLoad } from '../lib/hooks';
import { Loading } from '../ui/Loading';
import './SlotPicker.css';

interface Slot { time: string; available: boolean; booked: number; capacity: number; past: boolean }

/** Times for one day at one centre, with how full each is (booked/capacity). Full slots are shown in red. */
export function SlotPicker({ centre, date, value, onChange }: { centre: string; date: string; value: string; onChange: (t: string) => void }) {
  const { data, error } = useLoad(() => get<{ closed: boolean; slots: Slot[] }>(`/availability?centre=${centre}&date=${date}`), [centre, date]);
  if (!date) return null;
  if (!data) return <Loading error={error} />;
  if (data.closed) return <p className="admin-muted">Closed on this day.</p>;
  return (
    <div className="slot-picker" role="radiogroup" aria-label="Time">
      {data.slots.map((s) => (
        <button type="button" key={s.time} role="radio" aria-checked={value === s.time} onClick={() => onChange(s.time)}
          className={`slot-picker__slot${s.booked >= s.capacity ? ' is-full' : ''}`}>
          {s.time} <span className="slot-picker__count">{s.booked}/{s.capacity}</span>
        </button>
      ))}
    </div>
  );
}
