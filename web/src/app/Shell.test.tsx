// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it } from 'vitest';
import Shell from './Shell';

afterEach(cleanup);

function renderShell(back?: string) {
  return render(
    <MemoryRouter>
      <Shell theme="dark" onToggleTheme={() => {}} back={back}>x</Shell>
    </MemoryRouter>,
  );
}

describe('Shell', () => {
  it('đặt nút về trong vùng actions để không bị ẩn trên điện thoại', () => {
    const { container } = renderShell('/menu');
    const link = screen.getByRole('link', { name: '← Về' });
    expect(link.getAttribute('href')).toBe('/menu');
    expect(container.querySelector('.wc-top-actions')?.contains(link)).toBe(true);
    expect(container.querySelector('.wc-top-mid')?.contains(link)).toBe(false);
  });

  it('không có nút về khi back bỏ trống', () => {
    renderShell();
    expect(screen.queryByRole('link', { name: '← Về' })).toBeNull();
  });
});
