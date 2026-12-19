// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { LEGACY_ABILITY_CODES, ABILITY_INFO, type Loadout, presetFor, PRESETS } from 'shared';
import LoadoutEditor, { abilityNames } from './LoadoutEditor';

afterEach(cleanup);

function Harness({ initial = {} }: { initial?: Loadout }) {
  const [v, setV] = useState<Loadout>(initial);
  return <LoadoutEditor side="w" value={v} onChange={setV} />;
}

describe('LoadoutEditor', () => {
  it('khoá ability đã lắp ở quân khác', () => {
    render(<Harness initial={{ e2: ['bash'] }} />);
    fireEvent.click(screen.getByRole('button', { name: /^Tốt d2/ }));
    expect((screen.getByRole('checkbox', { name: 'Bash Push' }) as HTMLInputElement).disabled).toBe(true);
    expect((screen.getByRole('checkbox', { name: 'Shield' }) as HTMLInputElement).disabled).toBe(false);
  });

  it('khoá ability thứ 3 trên một quân', () => {
    render(<Harness initial={{ d2: ['bash', 'shield'] }} />);
    fireEvent.click(screen.getByRole('button', { name: /^Tốt d2/ }));
    expect((screen.getByRole('checkbox', { name: 'Jump' }) as HTMLInputElement).disabled).toBe(true);
    expect((screen.getByRole('checkbox', { name: 'Shield' }) as HTMLInputElement).disabled).toBe(false);
  });

  it('Vua chỉ nhận nhóm Buff và Range', () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole('button', { name: /^Vua e1/ }));
    const enabled = screen.getAllByRole('checkbox').filter((c) => !(c as HTMLInputElement).disabled).map((c) => c.parentElement!.textContent!.trim());
    expect(enabled.sort()).toEqual(['Fear Sacrifice', 'Jump', 'Pushing Confident', 'Quick Feet']);
  });

  it('chọn bộ mẫu hợp lệ thì không còn lỗi và đếm 8/8', () => {
    render(<Harness />);
    expect(screen.getByText('Đã lắp 0/8')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: PRESETS[0].name }));
    expect(screen.getByText('Đã lắp 8/8')).toBeTruthy();
    expect(screen.queryAllByRole('alert')).toHaveLength(0);
    expect(presetFor('w', PRESETS[0]).e2).toEqual(['bash']);
  });

  it('chạm để chuyển kỹ năng và chặn sai nhóm Vua', () => {
    render(<Harness initial={{ d1: ['shield'] }} />);
    const piece = (name: RegExp) => screen.getByRole('button', { name });
    fireEvent.click(screen.getByRole('button', { name: 'Shield' }));
    fireEvent.click(piece(/^Vua e1/));
    expect(piece(/^Hậu d1: Shield/)).toBeTruthy();
    fireEvent.click(piece(/^Tốt a2/));
    expect(piece(/^Tốt a2: Shield/)).toBeTruthy();
    expect(screen.getByText('Đã lắp 1/8')).toBeTruthy();
  });

  it('abilityNames không phụ thuộc vị trí, theo thứ tự LEGACY_ABILITY_CODES', () => {
    const a = abilityNames({ e2: ['bash'], d2: ['shield'], e1: ['quick'] });
    const b = abilityNames({ a2: ['quick'], b2: ['bash'], c2: ['shield'] });
    expect(a).toEqual(b);
    expect(a).toEqual(['Shield', 'Bash Push', 'Quick Feet'].sort((x, y) => {
      const idx = (n: string) => LEGACY_ABILITY_CODES.findIndex((c) => ABILITY_INFO[c].name === n);
      return idx(x) - idx(y);
    }));
  });

  it('bên Đen thấy tên ability của Trắng theo thứ tự LEGACY_ABILITY_CODES', () => {
    const white = presetFor('w', PRESETS[0]);
    render(<LoadoutEditor side="b" value={presetFor('b', PRESETS[0])} onChange={() => {}} opponentNames={abilityNames(white)} />);
    const items = screen.getAllByRole('listitem').map((li) => li.textContent);
    expect(items).toHaveLength(8);
    expect(items).toEqual(LEGACY_ABILITY_CODES.map((c) => ABILITY_INFO[c].name).filter((n) => items.includes(n)));
  });
});

describe('LoadoutEditor luật mới (ruleset 4)', () => {
  function V4({ initial = {} }: { initial?: Loadout }) {
    const [v, setV] = useState<Loadout>(initial);
    return <LoadoutEditor side="w" value={v} onChange={setV} ruleset={4} />;
  }
  const names = ['Shield', 'Break', 'Jump', 'Pawn Boom', 'Pushing Confident', 'Zombie', 'Force Castle', 'Struggle Round', 'Quick Feet', 'Fear Sacrifice', 'Bash Push',
    'Phản Chấn', 'Dịch Chuyển', 'Ban Phước', 'Nghỉ Cái Đã', 'Trinh Thám', 'Con Bạc'];

  it('mặc định ván cũ hiện 11 kỹ năng, ruleset 4 hiện đủ 17 với tên theo spec', () => {
    const legacy = render(<Harness />);
    expect(legacy.container.querySelectorAll('.wcw-skill')).toHaveLength(11);
    cleanup();
    const { container } = render(<V4 />);
    const shown = [...container.querySelectorAll('.wcw-skill-picker')].map((b) => b.textContent);
    expect(shown).toEqual(names);
  });

  it('mô tả Khiên theo luật mới và mô tả kỹ năng mới theo spec', () => {
    const { container } = render(<V4 />);
    const preview = () => container.querySelector('.wcw-preview p')!.textContent!;
    fireEvent.click(screen.getByRole('button', { name: 'Shield' }));
    expect(preview()).toContain('dấu cộng');
    fireEvent.click(screen.getByRole('button', { name: 'Ban Phước' }));
    expect(preview()).toContain('không tốn lượt');
    fireEvent.click(screen.getByRole('button', { name: 'Con Bạc' }));
    expect(preview()).toContain('xúc xắc');
  });

  it('khoá cặp loại trừ và kỹ năng không lắp lên Vua', () => {
    render(<V4 initial={{ d2: ['zombie'], c2: ['scout'] }} />);
    fireEvent.click(screen.getByRole('button', { name: /^Tốt d2/ }));
    expect((screen.getByRole('checkbox', { name: 'Nghỉ Cái Đã' }) as HTMLInputElement).disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: /^Tốt c2/ }));
    expect((screen.getByRole('checkbox', { name: 'Con Bạc' }) as HTMLInputElement).disabled).toBe(true);
    expect((screen.getByRole('checkbox', { name: 'Jump' }) as HTMLInputElement).disabled).toBe(true);
    expect((screen.getByRole('checkbox', { name: 'Ban Phước' }) as HTMLInputElement).disabled).toBe(false);
    fireEvent.click(screen.getByRole('button', { name: /^Vua e1/ }));
    const enabled = screen.getAllByRole('checkbox').filter((c) => !(c as HTMLInputElement).disabled).map((c) => c.parentElement!.textContent!.trim());
    expect(enabled.sort()).toEqual(['Ban Phước', 'Fear Sacrifice', 'Jump', 'Pushing Confident', 'Quick Feet']);
  });

  it('ván cũ không có kỹ năng luật mới trong danh sách (vd. Ban Phước)', () => {
    render(<Harness />);
    expect(screen.queryByRole('button', { name: 'Ban Phước' })).toBeNull();
  });

  it('ván cũ: mô tả Khiên giữ nguyên chữ luật cũ', () => {
    const { container } = render(<Harness />);
    fireEvent.click(screen.getByRole('button', { name: 'Shield' }));
    const text = container.querySelector('.wcw-preview p')!.textContent!;
    expect(text).toBe(ABILITY_INFO.shield.text);
    expect(text).not.toContain('dấu cộng');
  });
});
