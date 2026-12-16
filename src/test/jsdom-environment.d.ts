// jsdom publishes no types for its internals, and src/test/setup.ts resizes
// the virtual screen through this one.
declare module 'jsdom/lib/jsdom/living/window/environment.js' {
  const environment: {
    getScreenSize(window: Window): { width: number; height: number };
  };
  export default environment;
}
