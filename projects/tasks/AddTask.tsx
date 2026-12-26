import { useState } from 'react';
import { cleanTitle, type ColumnId, TITLE_MAX } from './board';

export function AddTask({ column, name, onAdd }: { column: ColumnId; name: string; onAdd: (title: string) => void }) {
  const [text, setText] = useState('');
  const [refused, setRefused] = useState(false);
  const error = `add-error-${column}`;
  return (
    <form
      className="add"
      onSubmit={(e) => {
        e.preventDefault();
        if (!cleanTitle(text)) return setRefused(true);
        onAdd(text);
        setText('');
      }}
    >
      <input
        className="field"
        data-focus={`add:${column}`}
        aria-label={`New task in ${name}`}
        aria-invalid={refused}
        aria-describedby={refused ? error : undefined}
        placeholder="Add a task"
        value={text}
        maxLength={TITLE_MAX}
        enterKeyHint="done"
        onChange={(e) => {
          setText(e.target.value);
          setRefused(false);
        }}
      />
      <button type="submit" className="button primary" aria-label={`Add to ${name}`}>
        Add
      </button>
      {refused && (
        <p className="error" id={error} role="alert">
          Write a few words first, then add it.
        </p>
      )}
      {text.length >= TITLE_MAX - 20 && (
        <p className="hint">
          {text.length} of {TITLE_MAX} characters
        </p>
      )}
    </form>
  );
}
