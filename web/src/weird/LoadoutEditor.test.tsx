// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { ABILITY_CODES, ABILITY_INFO, type Loadout, presetFor, PRESETS } from 'shared';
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

  it('chạm để chuyển kỹ năng, chặn sai nhóm Vua và kéo thả mà không nhân đôi', () => {
    render(<Harness initial={{ d1: ['shield'] }} />);
    const piece = (name: RegExp) => screen.getByRole('button', { name });
    fireEvent.click(screen.getByRole('button', { name: 'Shield' }));
    fireEvent.click(piece(/^Vua e1/));
    expect(piece(/^Hậu d1: Shield/)).toBeTruthy();
    fireEvent.click(piece(/^Tốt a2/));
    expect(piece(/^Tốt a2: Shield/)).toBeTruthy();
    fireEvent.drop(piece(/^Tốt b2/), { dataTransfer: { getData: () => 'shield' } });
    expect(piece(/^Tốt b2: Shield/)).toBeTruthy();
    expect(piece(/^Tốt a2$/)).toBeTruthy();
    expect(screen.getByText('Đã lắp 1/8')).toBeTruthy();
  });

  it('abilityNames không phụ thuộc vị trí, theo thứ tự ABILITY_CODES', () => {
    const a = abilityNames({ e2: ['bash'], d2: ['shield'], e1: ['quick'] });
    const b = abilityNames({ a2: ['quick'], b2: ['bash'], c2: ['shield'] });
    expect(a).toEqual(b);
    expect(a).toEqual(['Shield', 'Bash Push', 'Quick Feet'].sort((x, y) => {
      const idx = (n: string) => ABILITY_CODES.findIndex((c) => ABILITY_INFO[c].name === n);
      return idx(x) - idx(y);
    }));
  });

  it('bên Đen thấy tên ability của Trắng theo thứ tự ABILITY_CODES', () => {
    const white = presetFor('w', PRESETS[0]);
    render(<LoadoutEditor side="b" value={presetFor('b', PRESETS[0])} onChange={() => {}} opponentNames={abilityNames(white)} />);
    const items = screen.getAllByRole('listitem').map((li) => li.textContent);
    expect(items).toHaveLength(8);
    expect(items).toEqual(ABILITY_CODES.map((c) => ABILITY_INFO[c].name).filter((n) => items.includes(n)));
  });
});
