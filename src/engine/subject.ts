import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { subjectById, subjects, type Subject } from '../content';

const KEY = 'pp:subject';

function stored(): Subject {
  try {
    return subjectById(localStorage.getItem(KEY) ?? '') ?? subjects[0];
  } catch {
    return subjects[0];
  }
}

/** The subject in the URL (/networking/…, /os/…), else the last one the learner used. */
export function useCurrentSubject(): { subject: Subject; inUrl: boolean } {
  const loc = useLocation();
  const seg = loc.pathname.split('/')[1];
  const fromUrl = subjectById(seg);
  useEffect(() => {
    if (fromUrl) {
      try {
        localStorage.setItem(KEY, fromUrl.id);
      } catch {
        /* ignore */
      }
    }
  }, [fromUrl]);
  return { subject: fromUrl ?? stored(), inUrl: !!fromUrl };
}
