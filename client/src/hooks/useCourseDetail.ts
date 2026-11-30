import { useEffect, useState } from 'react';
import { getCourseById, getLessonsByCourse } from '../api/courses';
import type { Course, Lesson } from '../api/courses';

interface UseCourseDetailResult {
  course: Course | null;
  lessons: Lesson[];
  loading: boolean;
  error: string;
}

/** Loads a course and its lessons by id, exposing loading and error state. */
export function useCourseDetail(id: string | undefined): UseCourseDetailResult {
  const [course, setCourse] = useState<Course | null>(null);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [loading, setLoading] = useState(Boolean(id));
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    const courseId = Number(id);
    Promise.all([getCourseById(courseId), getLessonsByCourse(courseId)])
      .then(([c, l]) => {
        if (cancelled) return;
        setCourse(c);
        setLessons(l);
        setError('');
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : 'Failed to load course');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  return { course, lessons, loading, error };
}
