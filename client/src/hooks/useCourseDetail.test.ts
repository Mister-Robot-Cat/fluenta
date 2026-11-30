// @vitest-environment jsdom
import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest';
import { cleanup, renderHook, waitFor } from '@testing-library/react';
import { useCourseDetail } from './useCourseDetail';
import * as api from '../api/courses';

vi.mock('../api/courses');

const course = { id: 7, title: 'B1', description: '', level: 'INTERMEDIATE' };
const lesson = { id: 1, title: 'Intro', content: 'text' };

describe('useCourseDetail', () => {
  beforeEach(() => vi.resetAllMocks());
  afterEach(cleanup);

  it('loads the course and its lessons by numeric id', async () => {
    vi.mocked(api.getCourseById).mockResolvedValue(course as never);
    vi.mocked(api.getLessonsByCourse).mockResolvedValue([lesson] as never);
    const { result } = renderHook(() => useCourseDetail('7'));
    expect(result.current.loading).toBe(true);
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(api.getCourseById).toHaveBeenCalledWith(7);
    expect(api.getLessonsByCourse).toHaveBeenCalledWith(7);
    expect(result.current.course).toEqual(course);
    expect(result.current.lessons).toEqual([lesson]);
    expect(result.current.error).toBe('');
  });

  it('exposes the error message when loading fails', async () => {
    vi.mocked(api.getCourseById).mockRejectedValue(new Error('boom'));
    vi.mocked(api.getLessonsByCourse).mockResolvedValue([]);
    const { result } = renderHook(() => useCourseDetail('7'));
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.error).toBe('boom');
    expect(result.current.course).toBeNull();
  });

  it('does not fetch or stay loading without an id', () => {
    const { result } = renderHook(() => useCourseDetail(undefined));
    expect(result.current.loading).toBe(false);
    expect(api.getCourseById).not.toHaveBeenCalled();
  });
});
