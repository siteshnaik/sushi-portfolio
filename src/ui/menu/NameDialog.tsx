import { useState } from 'react';
import { site, withName } from '@/shared/copy';
import { identity } from '@/shared/identity';
import { Sheet } from '@/shared/Sheet';
import { cleanName, NAME_MAX, useSite } from '@/shared/store';
import { Icon } from './art';

/** Shown while `panel` is 'name', over the 3D and the Quick Menu. */
export function NameDialog() {
  return useSite((s) => s.panel) === 'name' ? <Dialog /> : null;
}

function Dialog() {
  const name = useSite((s) => s.name);
  const { setName, setPanel } = useSite.getState();
  const [draft, setDraft] = useState(name);
  const close = () => setPanel(null);
  const preview = cleanName(draft);

  return (
    <Sheet title="Whose restaurant is it?" onClose={close} className="name-sheet">
      <p>Change the sign, and the chef will use the new name too. Only you will see it.</p>
      <p className="name-preview">{withName(site.restaurant, preview)}</p>
      <div className="name-choices" role="group" aria-label="Quick choices">
        {[identity.name, identity.altName].map((choice) => (
          <button
            key={choice}
            type="button"
            className="button"
            aria-pressed={preview === choice}
            onClick={() => setDraft(choice)}
          >
            {preview === choice && <Icon name="check" />}
            {choice}
          </button>
        ))}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setName(draft);
          close();
        }}
      >
        <label htmlFor="name-field">Or type any name</label>
        <input
          id="name-field"
          value={draft}
          autoComplete="off"
          aria-describedby="name-hint"
          onChange={(e) => setDraft(e.target.value)}
        />
        <p id="name-hint" className="menu-small">
          Up to {NAME_MAX} characters. It is kept in this browser.
        </p>
        <div className="name-choices">
          <button type="submit" className="button primary">
            Hang the new sign
          </button>
          <button
            type="button"
            className="button"
            onClick={() => {
              setName('');
              close();
            }}
          >
            Reset the name
          </button>
        </div>
      </form>
    </Sheet>
  );
}
