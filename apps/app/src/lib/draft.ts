import { useEffect, useState } from 'react';
import { GRIND_OPTIONS, POSTCARD_OPTIONS, DELIVERY_OPTIONS } from './products';

export type FormState = {
  submissionId: string;
  quantities: Record<string, number>;
  grinds: Record<string, { option: (typeof GRIND_OPTIONS)[number]; other?: string }>;
  grindWanted: Record<string, boolean>;
  postcard: (typeof POSTCARD_OPTIONS)[number] | '';
  postcardText: string;
  orderComment: string;
  proofUrl: string;
  proofName: string;
  fullName: string;
  phone: string;
  city: string;
  deliveryMethod: (typeof DELIVERY_OPTIONS)[number] | '';
  branchNumber: string;
  deliveryComment: string;
  website: string;
};

const KEY = 'praktyka-kava-za-donat-draft-v1';

export const emptyState = (): FormState => ({
  submissionId: crypto.randomUUID(),
  quantities: {},
  grinds: {},
  grindWanted: {},
  postcard: 'Ні',
  postcardText: '',
  orderComment: '',
  proofUrl: '',
  proofName: '',
  fullName: '',
  phone: '',
  city: '',
  deliveryMethod: '',
  branchNumber: '',
  deliveryComment: '',
  website: '',
});

export function useDraft() {
  const [state, setState] = useState<FormState>(emptyState);
  const [step, setStep] = useState(0);
  const [restored, setRestored] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const saved = JSON.parse(raw) as { state: FormState; step: number };
        setState({ ...emptyState(), ...saved.state, postcard: saved.state.postcard || 'Ні' });
        setStep(saved.step ?? 0);
        if (saved.step > 0 || Object.values(saved.state.quantities ?? {}).some(Boolean)) setRestored(true);
      }
    } catch {
      /* ignore broken drafts */
    }
  }, []);

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify({ state, step }));
  }, [state, step]);

  const reset = () => {
    localStorage.removeItem(KEY);
    setState(emptyState());
    setStep(0);
    setRestored(false);
  };

  return { state, setState, step, setStep, restored, setRestored, reset };
}

export const effectiveGrind = (s: FormState, id: string): FormState['grinds'][string] =>
  ({ option: s.grindWanted[id] ? 'Так, змолоти' : 'Ні, залишити в зернах' });
