import { act, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { identity } from '@/shared/identity';
import { projects } from '@/shared/projects';
import { useSite } from '@/shared/store';
import { Bar } from './Bar';
import { Landing } from './Landing';
import { ProjectCard } from './ProjectCard';

vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);

const original = { ...identity };
let root: Root;
let box: HTMLElement;
const show = (node: ReactNode) => act(() => root.render(node));

beforeEach(() => {
  box = document.createElement('div');
  root = createRoot(box);
  useSite.setState({ scene: true });
});
afterEach(() => {
  act(() => root.unmount());
  Object.assign(identity, original);
});

test('the code link shows only once there is an address', () => {
  const code = () => [...box.querySelectorAll('a')].find((a) => a.textContent === 'View the code');
  identity.codeUrl = '';
  show(<ProjectCard key="without" project={projects[0]} />);
  expect(code()).toBeUndefined();
  identity.codeUrl = 'https://example.com/code';
  show(<ProjectCard key="with" project={projects[0]} />);
  expect(code()?.href).toBe('https://example.com/code');
});

test('the sample notice goes away with the sample content', () => {
  identity.sample = true;
  show(<Landing key="sample" />);
  expect(box.textContent).toContain('sample identity');
  identity.sample = false;
  show(<Landing key="real" />);
  expect(box.textContent).not.toContain('sample identity');
});

test('the card speaks of the plate only while there is one', () => {
  show(<ProjectCard project={projects[0]} />);
  expect(box.textContent).toContain('lift it off the plate');
  act(() => useSite.setState({ scene: false }));
  expect(box.textContent).not.toContain('lift it off the plate');
});

test('the motion button follows the store, and needs the 3D', () => {
  const label = () => box.querySelector('.flap-motion')?.getAttribute('aria-label');
  show(<Bar />);
  expect(label()).toBe('Pause motion');
  act(() => useSite.getState().toggleStill());
  expect(label()).toBe('Resume motion');
  act(() => box.querySelector<HTMLButtonElement>('.flap-motion')!.click());
  expect(useSite.getState().still).toBe(false);
  expect(label()).toBe('Pause motion');
  act(() => useSite.setState({ scene: false }));
  expect(label()).toBeUndefined();
});
