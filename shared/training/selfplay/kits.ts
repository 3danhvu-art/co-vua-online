import type { Preset } from '../../src/weird/loadout';

// Giữ nguyên trang bị đợt 4 kể cả khi bộ mẫu trong game thay đổi.
export const kits: readonly Preset[] = [
  {
    "id": "balanced",
    "name": "Cân bằng",
    "white": {
      "c2": ["boom"],
      "d2": ["zombie"],
      "e2": ["bash"],
      "f2": ["break"],
      "e1": ["quick"],
      "d1": ["shield"],
      "a1": ["castle"],
      "b1": ["jump"]
    }
  },
  {
    "id": "attack",
    "name": "Tấn công",
    "white": {
      "c2": ["bash"],
      "d2": ["break"],
      "e2": ["boom", "confident"],
      "f2": ["zombie"],
      "e1": ["quick"],
      "b1": ["jump"],
      "a1": ["castle"]
    }
  },
  {
    "id": "defense",
    "name": "Phòng thủ",
    "white": {
      "c2": ["shield"],
      "d2": ["zombie"],
      "e2": ["boom"],
      "f2": ["fear"],
      "e1": ["confident"],
      "d1": ["struggle"],
      "a1": ["castle"],
      "c1": ["break"]
    }
  },
  {
    "id": "bishop-jump",
    "name": "Tượng nhảy",
    "white": {
      "c2": ["boom"],
      "d2": ["zombie"],
      "e2": ["bash"],
      "f2": ["break"],
      "c1": ["jump"],
      "b1": ["quick"],
      "d1": ["shield"],
      "a1": ["castle"]
    }
  },
  {
    "id": "rook-jump",
    "name": "Xe nhảy",
    "white": {
      "c2": ["shield"],
      "d2": ["fear"],
      "e2": ["confident"],
      "f2": ["boom"],
      "a1": ["jump"],
      "f1": ["quick"],
      "d1": ["struggle"],
      "h1": ["castle"]
    }
  }
];
