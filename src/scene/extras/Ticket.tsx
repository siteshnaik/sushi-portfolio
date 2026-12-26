import { type FormEvent, useEffect, useId, useRef, useState } from 'react';
import { chefLines, ticket } from '@/shared/copy';
import { Sheet } from '@/shared/Sheet';
import { useSite } from '@/shared/store';
import { type Field, findErrors, type Order, required } from './order';
import { useExtras } from './state';

const empty: Order = { name: '', email: '', order: '', requests: '' };

/** The chef says goodbye once the finished ticket is put away, if he is in view to say it. */
function sayGoodbye() {
  const { panel, quick, sceneReady, stage, say } = useSite.getState();
  if (!panel && !quick && sceneReady && stage !== 'street') say(chefLines.goodbye[0]);
}

export function Ticket() {
  const [order, setOrder] = useState(empty);
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [done, setDone] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const cvLink = useRef<HTMLButtonElement>(null);
  const id = useId();
  const { setPanel } = useSite.getState();

  useEffect(() => {
    if (!done) return;
    cvLink.current?.focus(); // the button that had focus is gone
    return sayGoodbye;
  }, [done]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const found = findErrors(order);
    setErrors(found);
    const first = required.find((field) => found[field]);
    if (first) {
      form.current!.querySelector<HTMLInputElement>(`[name="${first}"]`)!.focus();
      return;
    }
    useExtras.getState().finishTicket();
    setDone(true);
  };

  const change = (field: Field | 'requests', value: string) => {
    setOrder((old) => ({ ...old, [field]: value }));
    if (field !== 'requests') setErrors((old) => ({ ...old, [field]: undefined }));
  };

  const errorId = (field: Field) => (errors[field] ? `${id}-${field}` : undefined);
  const error = (field: Field) =>
    errors[field] && (
      <p className="ticket-error" id={`${id}-${field}`}>
        {errors[field]}
      </p>
    );

  const line = (field: 'name' | 'email') => (
    <div className="ticket-line">
      <label htmlFor={`${id}-${field}-input`}>{ticket.labels[field]}</label>
      <input
        id={`${id}-${field}-input`}
        name={field}
        type={field === 'email' ? 'email' : 'text'}
        autoComplete="off" // the ticket promises that nothing is saved
        aria-required
        aria-invalid={!!errors[field]}
        aria-describedby={errorId(field)}
        value={order[field]}
        maxLength={100}
        onChange={(e) => change(field, e.target.value)}
      />
      {error(field)}
    </div>
  );

  return (
    <Sheet title={ticket.title} className="ticket" onClose={() => setPanel(null)}>
      {!done && (
        <form ref={form} onSubmit={submit} noValidate autoComplete="off">
          <p className="ticket-notice">{ticket.notice}</p>
          <div className="ticket-pair">
            {line('name')}
            {line('email')}
          </div>
          <div
            className="ticket-line"
            role="radiogroup"
            aria-labelledby={`${id}-options`}
            aria-required
            aria-invalid={!!errors.order}
            aria-describedby={errorId('order')}
          >
            <span className="ticket-label" id={`${id}-options`}>
              {ticket.labels.order}
            </span>
            <div className="ticket-options">
              {ticket.options.map((option) => (
                <label key={option}>
                  <input type="radio" name="order" value={option} checked={order.order === option} onChange={() => change('order', option)} />
                  {option}
                </label>
              ))}
            </div>
            {error('order')}
          </div>
          <div className="ticket-line">
            <label htmlFor={`${id}-requests`}>
              {ticket.labels.requests} <small>(optional)</small>
            </label>
            <textarea
              id={`${id}-requests`}
              rows={3}
              maxLength={500}
              autoComplete="off"
              value={order.requests}
              onChange={(e) => change('requests', e.target.value)}
            />
          </div>
          <button type="submit" className="button primary ticket-send">
            {ticket.button}
          </button>
        </form>
      )}
      <div role="status">{done && <p className="ticket-done">{ticket.done}</p>}</div>
      {done && (
        <>
          <dl className="ticket-receipt">
            <div>
              <dt>{ticket.labels.name}</dt>
              <dd>{order.name}</dd>
            </div>
            <div>
              <dt>{ticket.labels.order}</dt>
              <dd>{order.order}</dd>
            </div>
            {order.requests.trim() && (
              <div>
                <dt>{ticket.labels.requests}</dt>
                <dd>{order.requests}</dd>
              </div>
            )}
          </dl>
          <button ref={cvLink} type="button" className="button primary ticket-send" onClick={() => setPanel('cv')}>
            Read the CV
          </button>
        </>
      )}
    </Sheet>
  );
}
