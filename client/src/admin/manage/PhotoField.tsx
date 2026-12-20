import { useState, type ChangeEvent } from 'react';
import { ImagePlus } from 'lucide-react';
import { post } from '../api';
import { shrinkPhoto } from '../lib/photo';
import { useAction } from '../lib/hooks';
import { LabeledField } from '../ui/LabeledField';
import { Message } from '../ui/Message';
import './PhotoField.css';

/** Product photo: choose one (or take it, on a phone), see it, remove it. It is uploaded at once, and used when the product is saved. */
export function PhotoField({ value, onChange, onBusy }: { value: string; onChange: (url: string) => void; onBusy: (busy: boolean) => void }) {
  const act = useAction();
  const [broken, setBroken] = useState(false);
  const choose = async (e: ChangeEvent<HTMLInputElement>) => {
    const input = e.currentTarget, file = input.files?.[0];
    if (!file) return;
    onBusy(true);
    const done = await act.run(async () => {
      const small = await shrinkPhoto(file).catch(() => { throw new Error('This file could not be opened as a photo. Please use a JPG, PNG or WebP picture.'); });
      return post<{ url: string }>('/products/photo', small);
    }, 'Photo ready. Save the product to use it.');
    onBusy(false);
    input.value = ''; // so the same file can be chosen again
    if (done) { setBroken(false); onChange(done.url); }
  };
  return (
    <div className="photo-field admin-span-all">
      {value && !broken
        ? <img src={value} alt="Product photo" className="photo-field__picture" onError={() => setBroken(true)} />
        : <span className="photo-field__picture photo-field__picture--empty"><ImagePlus size={28} aria-hidden /></span>}
      <div className="photo-field__controls">
        <LabeledField label="Photo"><input type="file" accept="image/*" disabled={act.busy} onChange={choose} className="admin-input" /></LabeledField>
        {act.busy && <p role="status" className="admin-muted">Uploading…</p>}
        {value && !act.busy && <button type="button" className="link" onClick={() => { onChange(''); act.clear(); }}>Remove photo</button>}
        <Message msg={act.msg} />
      </div>
    </div>
  );
}
