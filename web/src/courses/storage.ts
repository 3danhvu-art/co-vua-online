export type CourseProgress = {
  completedIds: string[];
};

type Store = Pick<Storage, 'getItem' | 'setItem'>;
const KEY = 'co-vua:courses';

export function loadCourseProgress(store: Store): CourseProgress {
  try {
    const raw = JSON.parse(store.getItem(KEY) ?? 'null') as Partial<CourseProgress> | null;
    if (!raw || !Array.isArray(raw.completedIds)) return { completedIds: [] };
    return {
      completedIds: raw.completedIds.filter((id): id is string => typeof id === 'string'),
    };
  } catch {
    return { completedIds: [] };
  }
}

export function saveCourseProgress(store: Store, progress: CourseProgress): void {
  try {
    store.setItem(KEY, JSON.stringify(progress));
  } catch {
    // Trình duyệt chặn lưu: vẫn học được.
  }
}
