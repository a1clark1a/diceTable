import '@testing-library/jest-dom/vitest';
import { configure } from '@testing-library/react';
import jsdomEnvironment from 'jsdom/lib/jsdom/living/window/environment.js';

// Three components sit behind React.lazy, and the heaviest of them pulls in
// recharts. A cold dynamic import of that chunk inside a worker competing with
// 97 other test files routinely outlasts Testing Library's one-second default,
// so a findBy* across a lazy boundary reports import latency as a missing
// element. This raises only the ceiling on waiting: a query that resolves
// immediately still resolves immediately, so passing tests are not slowed.
configure({ asyncUtilTimeout: 5000 });

// jsdom ships no ResizeObserver, and every floating Chakra surface (Menu,
// Popover, Tooltip) reaches for one through @floating-ui the moment it opens.
// Without this the observer throws inside a rAF callback, which surfaces as an
// unhandled rejection rather than a test failure.
if (!('ResizeObserver' in globalThis)) {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}

// The suite was written against jsdom 30, which matched none of Chakra's
// `@media screen and (min-width: …)` rules, so style props applied at their
// base (phone-first) values only, and which had no window.matchMedia, so the
// breakpoint hooks fall back to true unless a test mocks a viewport. jsdom 31
// evaluates those rules against a fixed 1024 px screen, which hides the
// phone-only controls those tests query by role. Narrowing the screen below
// Chakra's smallest breakpoint and removing matchMedia restores both halves.
Object.assign(jsdomEnvironment.getScreenSize(window), { width: 375, height: 812 });
Reflect.deleteProperty(window, 'matchMedia');

// The patch only lands when this file shares jsdom's module instance with the
// test environment. A vm pool loads a second copy, and the suite would then
// fail with a scatter of missing buttons instead of saying why.
if (window.innerWidth !== 375) {
  throw new Error(
    'jsdom screen patch missed the test environment: a vm pool loads its own jsdom copy',
  );
}

// jsdom 31 also applies the recipe CSS that sits in cascade layers, which
// jsdom 30 skipped, so a closing dialog, popover or menu now reports its exit
// animation, and Ark's presence waits for an animationend that jsdom never
// fires. An adopted sheet rather than a <style> because RouteHead.test.tsx
// empties document.head before each of its tests.
const noMotion = new CSSStyleSheet();
noMotion.replaceSync('*, *::before, *::after { animation: none !important; }');
document.adoptedStyleSheets = [...document.adoptedStyleSheets, noMotion];
