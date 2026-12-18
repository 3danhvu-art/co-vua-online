// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it } from 'vitest';
import { LEGACY_ABILITY_CODES, CARD_CODES, SKILLS_OF } from 'shared';
import GuidePage from './GuidePage';
import { QuickHelpButton } from './QuickHelpModal';
import { ABILITY_GUIDES, CARD_GUIDES, WEATHER_GUIDES } from './content';

afterEach(cleanup);

describe('GuidePage', () => {
  it('phủ đủ 11 ability, 11 thẻ bài và 6 kỹ năng thời tiết khớp hoàn toàn với shared/', () => {
    expect(ABILITY_GUIDES.map((a) => a.code).sort()).toEqual([...LEGACY_ABILITY_CODES].sort());
    expect(CARD_GUIDES.map((c) => c.code).sort()).toEqual([...CARD_CODES].sort());
    const weatherSkills = WEATHER_GUIDES.flatMap((w) => w.skills.map((s) => s.code)).sort();
    // 'snow' (Mưa Tuyết) chỉ bật khi Weather.snowWave được đặt, hiện chưa có gì đặt; hướng dẫn chưa liệt kê cho tới khi bật.
    const sharedSkills = Object.values(SKILLS_OF).flat().filter((s) => s !== 'snow').sort();
    expect(weatherSkills).toEqual(sharedSkills);
  });

  it('mặc định mở bản Đơn giản hóa (ít chữ, dễ hiểu) và chuyển sang bản Đầy đủ được', () => {
    render(
      <MemoryRouter>
        <GuidePage />
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { name: 'Hướng dẫn chơi WeirdChess' })).toBeTruthy();

    // Mặc định đang ở tab Đơn giản hóa
    const simpleTab = screen.getByRole('tab', { name: /Đơn giản hóa/ });
    const fullTab = screen.getByRole('tab', { name: /Đầy đủ/ });
    expect(simpleTab.getAttribute('aria-selected')).toBe('true');
    expect(fullTab.getAttribute('aria-selected')).toBe('false');
    expect(screen.getByRole('heading', { name: 'Chơi Weird trong 3 bước' })).toBeTruthy();
    expect(screen.getByText('Shield')).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Kỷ Băng Hà' })).toBeTruthy();
    expect(screen.queryByRole('navigation', { name: 'Mục lục hướng dẫn' })).toBeNull();

    // Chuyển sang bản Đầy đủ
    fireEvent.click(fullTab);
    expect(fullTab.getAttribute('aria-selected')).toBe('true');

    const toc = within(screen.getByRole('navigation', { name: 'Mục lục hướng dẫn' }));
    expect(toc.getByRole('link', { name: /Luật Weird & Ẩn thông tin/ }).getAttribute('href')).toBe('#bat-dau');
    expect(toc.getByRole('link', { name: /11 Kỹ năng \(Ability\)/ }).getAttribute('href')).toBe('#ability');
    expect(toc.getByRole('link', { name: /11 Thẻ bài & Năng lượng/ }).getAttribute('href')).toBe('#the-bai');
    expect(toc.getByRole('link', { name: /3 Thời tiết & 6 Kỹ năng/ }).getAttribute('href')).toBe('#thoi-tiet');
    expect(toc.getByRole('link', { name: /Ký hiệu UI & Đánh giá nước đi/ }).getAttribute('href')).toBe('#ky-hieu');
    expect(toc.getByRole('link', { name: /Các chế độ & Tính năng web/ }).getAttribute('href')).toBe('#tinh-nang');
    expect(toc.getByRole('link', { name: /Sắp ra mắt/ }).getAttribute('href')).toBe('#sap-ra-mat');

    expect(screen.getByRole('heading', { name: 'Shield' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Trợ Quân' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Phục Sinh' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Thảm Hoạ' })).toBeTruthy();
    expect(screen.getByText('Tuyệt đỉnh')).toBeTruthy();
    expect(screen.getByRole('heading', { name: /Đấu với Máy \(Stockfish 13 mức Elo\)/ })).toBeTruthy();
  });

  it('mở thẳng bản Đầy đủ khi URL có ?view=full', () => {
    render(
      <MemoryRouter initialEntries={['/guide?view=full']}>
        <GuidePage />
      </MemoryRouter>,
    );
    expect(screen.getByRole('tab', { name: /Đầy đủ/ }).getAttribute('aria-selected')).toBe('true');
    expect(screen.getByRole('navigation', { name: 'Mục lục hướng dẫn' })).toBeTruthy();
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
    expect(within(dialog).getByText('Shield')).toBeTruthy();

    fireEvent.click(within(dialog).getByRole('tab', { name: '11 Thẻ bài' }));
    expect(within(dialog).getByRole('heading', { name: 'Trợ Quân' })).toBeTruthy();
    expect(within(dialog).getByRole('heading', { name: 'Phục Sinh' })).toBeTruthy();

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
