// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { BoardWait, BusyDots, LoadingStatus, PawnLoading, RowsSkeleton, ShopSkeleton } from './Loading';

afterEach(cleanup);

it('chỉ báo trạng thái khi chưa biết tổng khối lượng công việc', () => {
  const { rerender } = render(<LoadingStatus label="Đang tải hồ sơ…" />);
  expect(document.querySelector<HTMLImageElement>('.wc-load-path img')?.src).toContain('/art/pieces/wn.png');
  expect(screen.getByRole('status').textContent).toBe('Đang tải hồ sơ…');
  expect(screen.queryByRole('progressbar')).toBeNull();
  rerender(<LoadingStatus board label="Đang kết nối…" />);
  expect(screen.getByRole('status').textContent).toBe('Đang kết nối…');
  expect(document.querySelectorAll('.wc-load-flip i')).toHaveLength(4);
});

it('giữ chỗ cho một bộ và sáu món mà không tạo nút mua giả', () => {
  const { rerender } = render(<ShopSkeleton label="Đang tải…" />);
  expect(screen.getByRole('status').textContent).toBe('Đang tải…');
  expect(document.querySelectorAll('.wcsv-bundle')).toHaveLength(1);
  expect(document.querySelectorAll('.wcsv-item')).toHaveLength(6);
  expect(screen.queryByRole('button')).toBeNull();
  rerender(<RowsSkeleton label="Đang tải bạn bè…" />);
  expect(screen.getByRole('status').textContent).toBe('Đang tải bạn bè…');
  expect(document.querySelector('.wcsv-item')).toBeNull();
});

it('ba quân tốt trong hộp thoại không làm trình đọc màn hình đọc lặp', () => {
  render(<PawnLoading label="Đang tải…" />);
  expect(screen.getAllByRole('status')).toHaveLength(1);
  expect(screen.queryByRole('img')).toBeNull();
  expect(document.querySelectorAll('img[alt=""]')).toHaveLength(3);
});

it('chấm và ô lật không lấy tên hay focus của điều khiển', () => {
  render(<><button disabled>Đang gửi…<BusyDots /></button><BoardWait /></>);
  expect(screen.getByRole('button', { name: 'Đang gửi…' })).toBeTruthy();
  expect(document.querySelectorAll('[aria-hidden="true"]')).toHaveLength(2);
  expect(screen.queryByRole('status')).toBeNull();
});
