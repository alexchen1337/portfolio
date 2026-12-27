'use client';

import { useEffect, useRef, useState } from 'react';
import ElasticArrow from './ElasticArrow';

const EMAIL = 'chen.alex603@gmail.com';

type Props = { show: boolean; onClose: () => void };

export default function EmailPopup({ show, onClose }: Props) {
  return show ? <EmailDialog onClose={onClose} /> : null;
}

function EmailDialog({ onClose }: Pick<Props, 'onClose'>) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const copyRef = useRef<HTMLButtonElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const mountedRef = useRef(false);
  const [status, setStatus] = useState<'idle' | 'folding' | 'copied' | 'error'>('idle');
  const [closing, setClosing] = useState(false);

  useEffect(() => {
    mountedRef.current = true;
    dialogRef.current?.showModal();
    copyRef.current?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      mountedRef.current = false;
      clearTimeout(timerRef.current);
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  useEffect(() => {
    if (!closing) return;
    const timer = setTimeout(() => {
      dialogRef.current?.close();
      onClose();
    }, window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 200);
    return () => clearTimeout(timer);
  }, [closing, onClose]);

  const copy = async () => {
    if (status === 'folding') return;
    clearTimeout(timerRef.current);
    setStatus('folding');
    try {
      await navigator.clipboard.writeText(EMAIL);
      if (!mountedRef.current) return;
      timerRef.current = setTimeout(() => {
        setStatus('copied');
        timerRef.current = setTimeout(() => setStatus('idle'), 2200);
      }, window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 360);
    } catch {
      if (mountedRef.current) setStatus('error');
    }
  };

  return (
    <dialog ref={dialogRef} className={`email-popup${closing ? ' email-popup--closing' : ''}`}
      aria-label="Email Alex" onCancel={(event) => { event.preventDefault(); setClosing(true); }}
      onClick={(event) => { if (event.target === event.currentTarget) setClosing(true); }}>
      <div className="email-popup__card">
        <div className="email-header">
          <span className="section-label">email</span>
          <button type="button" className="email-close" aria-label="Close email dialog" onClick={() => setClosing(true)}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" aria-hidden="true">
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </div>
        <p className="email-address">{EMAIL}</p>
        <div className="email-actions">
          <button ref={copyRef} type="button" className="email-action email-action--primary" onClick={copy} aria-disabled={status === 'folding'} data-status={status}>
            <span className="email-copy-icon" aria-hidden="true">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                {status === 'copied' ? <path className="email-check" d="m4 12 5 5L20 6" /> : <>
                  <rect x="3" y="5" width="18" height="14" rx="2" />
                  <path className="email-flap" d="m3 6 9 7 9-7" />
                </>}
              </svg>
            </span>
            {status === 'copied' ? 'copied' : 'copy email'}
          </button>
          <a className="email-action" href={`mailto:${EMAIL}`}>
            open mail <ElasticArrow />
          </a>
        </div>
        <p className="email-feedback" role="status" data-status={status}>
          {status === 'error' ? 'Copy unavailable. Select the address above to copy it.' : status === 'copied' ? 'Email address copied.' : ''}
        </p>
      </div>
    </dialog>
  );
}
