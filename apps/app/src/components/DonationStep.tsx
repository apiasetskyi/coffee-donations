import { useRef } from 'react';
import { toast } from 'sonner';
import { useUpload } from 'zitejs/upload';
import { ExternalLink, FileCheck2, Loader2, Upload, X } from 'lucide-react';
import { Button } from '@project/components/ui/button';
import { DONATION_URL, formatUAH } from '../lib/products';
import type { FormState } from '../lib/draft';
import { StepHeading } from './ui-bits';

type Props = { state: FormState; update: (p: Partial<FormState>) => void; total: number; error?: string };

export function DonationStep({ state, update, total, error }: Props) {
  const { upload, isUploading } = useUpload();
  const input = useRef<HTMLInputElement>(null);

  const onFile = async (file?: File) => {
    if (!file) return;
    if (!/^image\/|application\/pdf/.test(file.type)) {
      toast.error('Дозволені лише зображення або PDF');
      return;
    }
    try {
      const { url } = await upload(file);
      update({ proofUrl: url, proofName: file.name });
    } catch {
      toast.error('Не вдалося завантажити файл. Спробуйте ще раз.');
    }
  };

  return (
    <div className="space-y-6">
      <StepHeading title="Підтримайте підрозділ" />
      <div className="rounded-2xl bg-primary p-6 text-primary-foreground">
        <p className="text-sm opacity-80">Мінімальна сума донату</p>
        <p className="font-display text-3xl font-bold">{formatUAH(total)}</p>
      </div>
      <p className="text-sm leading-relaxed text-muted-foreground">
        Зробіть донат на суму не меншу за зазначену та завантажте підтвердження.
      </p>
      <Button asChild size="lg" className="w-full bg-accent text-accent-foreground hover:bg-accent/90">
        <a href={DONATION_URL} target="_blank" rel="noopener noreferrer">
          Зробити донат <ExternalLink className="ml-2 h-4 w-4" />
        </a>
      </Button>
      <div className="space-y-2">
        <p className="text-sm font-semibold">Підтвердження донату <span className="text-accent">*</span></p>
        {state.proofUrl ? (
          <div className="flex items-center gap-3 rounded-xl border border-primary/50 bg-secondary p-4">
            <FileCheck2 className="h-5 w-5 shrink-0 text-primary" />
            <span className="min-w-0 flex-1 truncate text-sm">{state.proofName}</span>
            <button type="button" aria-label="Видалити файл" onClick={() => update({ proofUrl: '', proofName: '' })} className="rounded-full p-1 hover:bg-muted"><X className="h-4 w-4" /></button>
          </div>
        ) : (
          <button type="button" disabled={isUploading} onClick={() => input.current?.click()}
            onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); void onFile(e.dataTransfer.files[0]); }}
            className="flex w-full flex-col items-center gap-2 rounded-xl border-2 border-dashed border-border bg-card p-8 text-sm text-muted-foreground hover:border-primary/50">
            {isUploading ? <Loader2 className="h-6 w-6 animate-spin" /> : <Upload className="h-6 w-6" />}
            <span>{isUploading ? 'Завантаження…' : <>Перетягніть файл або <span className="font-semibold text-primary underline">оберіть</span></>}</span>
            <span className="text-xs">Скріншот квитанції або PDF</span>
          </button>
        )}
        <input ref={input} type="file" accept="image/*,application/pdf" className="hidden" onChange={e => { void onFile(e.target.files?.[0]); e.target.value = ''; }} />
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      </div>
    </div>
  );
}
