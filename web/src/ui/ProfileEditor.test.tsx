// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { AccountPanelBody, type ProfileActions, type ProfileLook } from './ProfileEditor';

afterEach(cleanup);
beforeAll(() => {
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) { this.setAttribute('open', ''); };
  HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) { this.removeAttribute('open'); };
});

const look: ProfileLook = { avatar: 'auto', frame: 'none', nameChangedAt: null };

function setup(extra: Partial<ProfileActions> = {}, current: ProfileLook = look) {
  const actions: ProfileActions = {
    onSaveLook: vi.fn(async () => ({ ok: true as const, value: null })),
    onRename: vi.fn(async (n: string) => ({ ok: true as const, value: n.trim() })),
    ...extra,
  };
  const onSignOut = vi.fn();
  render(<AccountPanelBody name="An Bình" look={current} actions={actions} onSignOut={onSignOut} />);
  return { actions, onSignOut };
}

describe('Cài đặt > Tài khoản', () => {
  it('giữ tên và nút đăng xuất, thêm nút Chỉnh hồ sơ', () => {
    const { onSignOut } = setup();
    expect(screen.getByText('An Bình')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Đăng xuất' }));
    expect(onSignOut).toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Chỉnh hồ sơ' })).toBeTruthy();
  });

  it('không có hành động hồ sơ thì không hiện nút Chỉnh hồ sơ', () => {
    render(<AccountPanelBody name="An" onSignOut={() => {}} />);
    expect(screen.queryByRole('button', { name: 'Chỉnh hồ sơ' })).toBeNull();
  });

  it('chọn avatar, khung, đổi tên rồi lưu', async () => {
    const { actions } = setup();
    fireEvent.click(screen.getByRole('button', { name: 'Chỉnh hồ sơ' }));
    fireEvent.click(screen.getByRole('radio', { name: 'Mã' }));
    fireEvent.click(screen.getByRole('radio', { name: 'Vàng' }));
    fireEvent.change(screen.getByLabelText('Tên hiển thị'), { target: { value: '  Kỳ Thủ  ' } });
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Lưu' })); });
    expect(actions.onSaveLook).toHaveBeenCalledWith('knight', 'gold');
    expect(actions.onRename).toHaveBeenCalledWith('  Kỳ Thủ  ');
    expect(screen.queryByRole('button', { name: 'Lưu' })).toBeNull();
  });

  it('chỉ đổi khung thì không gọi đổi tên', async () => {
    const { actions } = setup();
    fireEvent.click(screen.getByRole('button', { name: 'Chỉnh hồ sơ' }));
    fireEvent.click(screen.getByRole('radio', { name: 'Neon' }));
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Lưu' })); });
    expect(actions.onSaveLook).toHaveBeenCalledWith('auto', 'neon');
    expect(actions.onRename).not.toHaveBeenCalled();
  });

  it('tên quá ngắn thì khoá nút Lưu', () => {
    setup();
    fireEvent.click(screen.getByRole('button', { name: 'Chỉnh hồ sơ' }));
    fireEvent.change(screen.getByLabelText('Tên hiển thị'), { target: { value: 'ab' } });
    expect((screen.getByRole('button', { name: 'Lưu' }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('tên trùng thì báo lỗi và giữ hộp thoại mở', async () => {
    setup({ onRename: vi.fn(async () => ({ ok: false as const, error: 'profile.error.taken' as const })) });
    fireEvent.click(screen.getByRole('button', { name: 'Chỉnh hồ sơ' }));
    fireEvent.change(screen.getByLabelText('Tên hiển thị'), { target: { value: 'Người Khác' } });
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Lưu' })); });
    expect(screen.getByRole('alert').textContent).toBe('Tên này đã có người dùng.');
    expect(screen.getByRole('button', { name: 'Lưu' })).toBeTruthy();
  });

  it('vừa đổi tên trong 7 ngày thì khoá ô tên và báo ngày đổi lại', () => {
    setup({}, { ...look, nameChangedAt: new Date(Date.now() - 86_400_000).toISOString() });
    fireEvent.click(screen.getByRole('button', { name: 'Chỉnh hồ sơ' }));
    expect((screen.getByLabelText('Tên hiển thị') as HTMLInputElement).disabled).toBe(true);
    expect(screen.getByText(/Đổi lại được từ ngày/)).toBeTruthy();
  });
});
