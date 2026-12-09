// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { type Loadout, presetFor, PRESETS } from 'shared';
import LoadoutEditor from './LoadoutEditor';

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
});
