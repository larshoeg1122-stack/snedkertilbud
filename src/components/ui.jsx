// Små genbrugelige UI-byggesten.
import { useId } from 'react';

export function Field({ label, children, className = '' }) {
  const id = useId();
  const child = typeof children === 'function' ? children(id) : children;
  return (
    <div className={'field ' + className}>
      <label htmlFor={id}>{label}</label>
      {child}
    </div>
  );
}

export function TextField({ label, value, onChange, type = 'text', placeholder, numeric, unit, className }) {
  return (
    <Field label={label} className={className}>
      {(id) => {
        const input = (
          <input
            id={id} className={'input' + (numeric ? ' numeric' : '')} type={type} value={value ?? ''}
            placeholder={placeholder} inputMode={numeric ? 'decimal' : undefined}
            onChange={(e) => onChange(e.target.value)}
          />
        );
        return unit ? <div className="unit">{input}<span>{unit}</span></div> : input;
      }}
    </Field>
  );
}

export function SelectField({ label, value, onChange, options, className }) {
  return (
    <Field label={label} className={className}>
      {(id) => (
        <select id={id} className="select" value={value ?? ''} onChange={(e) => onChange(e.target.value)}>
          {options.map((o) => {
            const v = typeof o === 'string' ? o : o.value;
            const l = typeof o === 'string' ? o : o.label;
            return <option key={v} value={v}>{l}</option>;
          })}
        </select>
      )}
    </Field>
  );
}

export function Stepper({ value, onChange, step = 1, min = 0, label }) {
  const set = (v) => onChange(Math.max(min, Math.round(v * 10) / 10));
  return (
    <div className="stepper" role="group" aria-label={label}>
      <button type="button" aria-label="Færre" onClick={() => set(value - step)}>−</button>
      <span>{String(value).replace('.', ',')}</span>
      <button type="button" aria-label="Flere" onClick={() => set(value + step)}>+</button>
    </div>
  );
}

export function SectionHead({ del, title, lead }) {
  return (
    <div className="stack" style={{ gap: 14 }}>
      <span className="eyebrow">• Del {del}</span>
      <h1 className="display">{title}</h1>
      {lead && <p className="lead">{lead}</p>}
    </div>
  );
}

export function CardHead({ title, children }) {
  return (
    <div className="card-head">
      <h2 className="h2">{title}</h2>
      {children && <span className="muted small">{children}</span>}
    </div>
  );
}

export const TrashIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
    <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />
  </svg>
);

export const MicIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
    <rect x="9" y="3" width="6" height="12" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
  </svg>
);
