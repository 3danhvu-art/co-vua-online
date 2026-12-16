import { expect, it } from 'vitest';

// Temporary acceptance test: this pull request must never be merged.
it('INTENTIONAL FAILURE: verify the required GitHub Actions merge check', () => {
  expect('required-check-probe', 'Intentional CI merge-blocking probe').toBe('pass');
});
