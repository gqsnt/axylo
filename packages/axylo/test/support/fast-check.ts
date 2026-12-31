import fc from "fast-check";

/**
 * Bounds every property, shrinking included, so one that hangs fails with its seed and path instead of running for
 * ever: a property is synchronous, so Vitest's own testTimeout cannot stop it. Below that timeout (10 s in the unit
 * suite), or the timeout would be reported in place of the seed.
 */
fc.configureGlobal({ ...fc.readConfigureGlobal(), interruptAfterTimeLimit: 8_000, markInterruptAsFailure: true });
