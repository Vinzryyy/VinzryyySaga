import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PetaRestorationIndicator } from '../PetaRestorationIndicator';

describe('PetaRestorationIndicator', () => {
  it('shows only a real count, and "+N" only for waterings after it', () => {
    const { container, rerender } = render(<PetaRestorationIndicator count={27_900} loaded={false} />);
    expect(container.textContent).toBe('');
    rerender(<PetaRestorationIndicator count={27_924} loaded />);
    expect(container.textContent).toContain('27.924 siraman');
    expect(container.textContent).not.toContain('+');
    rerender(<PetaRestorationIndicator count={27_926} loaded />);
    expect(screen.getByText('+2')).toBeTruthy();
  });
});
