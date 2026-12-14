// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, describe, expect, it } from 'vitest';
import LegalPage from './LegalPage';

afterEach(() => {
  cleanup();
});

function renderLegal(initialEntry = '/terms') {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route path="/terms" element={<LegalPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('LegalPage (/terms — Điều khoản, Quy tắc công bằng, Bảo mật & Giấy phép)', () => {
  it('mặc định mở Điều khoản sử dụng và chuyển qua lại được 4 tab pháp lý', () => {
    renderLegal();

    expect(
      screen.getByRole('heading', { name: 'Điều khoản sử dụng & Thỏa thuận người dùng' }),
    ).toBeTruthy();
    expect(screen.getByText(/Điều 1\. Phạm vi áp dụng/)).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: 'Quy tắc công bằng' }));
    expect(
      screen.getByRole('heading', { name: /Quy tắc cộng đồng & Luật chơi công bằng/ }),
    ).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: 'Chính sách bảo mật' }));
    expect(
      screen.getByRole('heading', { name: /Chính sách bảo mật & Quyền riêng tư/ }),
    ).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: 'Giấy phép & Bản quyền' }));
    expect(
      screen.getByRole('heading', { name: /Hợp đồng cấp phép & Thành phần mã nguồn mở/ }),
    ).toBeTruthy();
  });

  it('mở thẳng đúng tab khi truy cập với ?tab=rules', () => {
    renderLegal('/terms?tab=rules');

    const rulesTab = screen.getByRole('tab', { name: 'Quy tắc công bằng' });
    expect(rulesTab.getAttribute('aria-selected')).toBe('true');
    expect(
      screen.getByRole('heading', { name: /Quy tắc cộng đồng & Luật chơi công bằng/ }),
    ).toBeTruthy();
  });
});
