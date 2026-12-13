// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it } from 'vitest';
import { ABILITY_CODES, CARD_CODES, SKILLS_OF } from 'shared';
import GuidePage from './GuidePage';
import { QuickHelpButton } from './QuickHelpModal';
import { ABILITY_GUIDES, CARD_GUIDES, WEATHER_GUIDES } from './content';

afterEach(cleanup);

describe('GuidePage', () => {
  it('phủ đủ 11 ability, 12 thẻ bài và 6 kỹ năng thời tiết khớp hoàn toàn với shared/', () => {
    expect(ABILITY_GUIDES.map((a) => a.code).sort()).toEqual([...ABILITY_CODES].sort());
    expect(CARD_GUIDES.map((c) => c.code).sort()).toEqual([...CARD_CODES].sort());
    const weatherSkills = WEATHER_GUIDES.flatMap((w) => w.skills.map((s) => s.code)).sort();
    const sharedSkills = Object.values(SKILLS_OF).flat().sort();
    expect(weatherSkills).toEqual(sharedSkills);
  });

  it('hiển thị mục lục, 11 ability, 12 thẻ bài, 3 thời tiết, ký hiệu UI và 10 mức đánh giá', () => {
    render(
      <MemoryRouter>
        <GuidePage />
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { name: 'Hướng dẫn chơi WeirdChess' })).toBeTruthy();

    const toc = within(screen.getByRole('navigation', { name: 'Mục lục hướng dẫn' }));
    expect(toc.getByRole('link', { name: /Luật Weird & Ẩn thông tin/ }).getAttribute('href')).toBe('#bat-dau');
    expect(toc.getByRole('link', { name: /11 Kỹ năng \(Ability\)/ }).getAttribute('href')).toBe('#ability');
    expect(toc.getByRole('link', { name: /12 Thẻ bài & Năng lượng/ }).getAttribute('href')).toBe('#the-bai');
    expect(toc.getByRole('link', { name: /3 Thời tiết & 6 Kỹ năng/ }).getAttribute('href')).toBe('#thoi-tiet');
    expect(toc.getByRole('link', { name: /Ký hiệu UI & Đánh giá nước đi/ }).getAttribute('href')).toBe('#ky-hieu');
    expect(toc.getByRole('link', { name: /Các chế độ & Tính năng web/ }).getAttribute('href')).toBe('#tinh-nang');
    expect(toc.getByRole('link', { name: /Sắp ra mắt/ }).getAttribute('href')).toBe('#sap-ra-mat');

    // Phần 3: Các chế độ & tính năng web
    expect(screen.getByRole('heading', { name: /Đấu với Máy \(Stockfish 13 mức Elo\)/ })).toBeTruthy();
    expect(screen.getByRole('heading', { name: /Đấu cùng Huấn luyện viên/ })).toBeTruthy();
    expect(screen.getByRole('heading', { name: /Cửa hàng Skin, VFX & Wpoint/ })).toBeTruthy();

    // Ability v2 đang chạy
    expect(screen.getByRole('heading', { name: 'Shield' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Struggle Round' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Bash Push' })).toBeTruthy();

    // 12 thẻ bài đang chạy
    expect(screen.getByRole('heading', { name: 'Hạ Nhiệt' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Trợ Quân' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Lượt Ma' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Sương Mù' })).toBeTruthy();

    // 3 thời tiết × 2 kỹ năng đang chạy
    expect(screen.getByRole('heading', { name: 'Kỷ Băng Hà' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Dung Nham' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Thảm Hoạ' })).toBeTruthy();
    expect(screen.getByText('Tường Băng')).toBeTruthy();
    expect(screen.getByText('Đá Lửa')).toBeTruthy();
    expect(screen.getByText('Sụp Đổ')).toBeTruthy();

    // 10 mức phân loại nước đi
    expect(screen.getByText('Tuyệt đỉnh')).toBeTruthy();
    expect(screen.getByText('Sai nghiêm trọng')).toBeTruthy();
  });
});

describe('QuickHelpButton & QuickHelpModal', () => {
  it('mở modal hướng dẫn nhanh, chuyển đủ 5 tab và đóng bằng phím Escape', () => {
    render(
      <MemoryRouter>
        <QuickHelpButton initialTab="ability" />
      </MemoryRouter>,
    );

    expect(screen.queryByRole('dialog')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Hướng dẫn nhanh' }));

    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByRole('heading', { name: 'Shield' })).toBeTruthy();

    fireEvent.click(within(dialog).getByRole('tab', { name: '12 Thẻ bài' }));
    expect(within(dialog).getByRole('heading', { name: 'Trợ Quân' })).toBeTruthy();

    fireEvent.click(within(dialog).getByRole('tab', { name: 'Thời tiết' }));
    expect(within(dialog).getByRole('heading', { name: 'Thảm Hoạ' })).toBeTruthy();

    fireEvent.click(within(dialog).getByRole('tab', { name: 'Ký hiệu' }));
    expect(within(dialog).getByText('Cảnh báo thời tiết')).toBeTruthy();

    fireEvent.click(within(dialog).getByRole('tab', { name: 'Đánh giá nước' }));
    expect(within(dialog).getByText('Tuyệt đỉnh')).toBeTruthy();
    expect(within(dialog).getByRole('link', { name: 'Xem hướng dẫn đầy đủ' }).getAttribute('href')).toBe('/guide');

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('hoạt động an toàn khi không nằm trong Router', () => {
    render(<QuickHelpButton initialTab="weather" compact />);
    fireEvent.click(screen.getByRole('button', { name: 'Hướng dẫn nhanh' }));
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByRole('heading', { name: 'Dung Nham' })).toBeTruthy();
    expect(within(dialog).getByRole('link', { name: 'Xem hướng dẫn đầy đủ' }).getAttribute('href')).toBe('/guide');
    fireEvent.click(within(dialog).getAllByRole('button', { name: 'Đóng' })[0]);
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
