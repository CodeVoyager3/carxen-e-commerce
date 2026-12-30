'use client';

import React, { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

export interface PasswordInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  error?: string;
  showStrength?: boolean;
  inputClassName?: string;
}

function getPasswordStrength(pw: string): { score: number; label: string; color: string } {
  if (!pw) return { score: 0, label: '', color: 'var(--cx-ink-100)' };
  let score = 0;
  if (pw.length >= 6) score++;
  if (pw.length >= 8 && (/[0-9]/.test(pw) || /[^a-zA-Z0-9]/.test(pw))) score++;
  if (pw.length >= 10 && /[A-Z]/.test(pw) && /[0-9]/.test(pw)) score++;

  if (score <= 1) return { score: 1, label: 'Weak', color: 'var(--cx-text-brand)' };
  if (score === 2) return { score: 2, label: 'Good', color: 'var(--cx-amber-400)' };
  return { score: 3, label: 'Strong', color: 'var(--cx-text-success)' };
}

export function PasswordInput({
  error,
  showStrength = false,
  inputClassName = '',
  value,
  style,
  id,
  onKeyUp,
  ...rest
}: PasswordInputProps) {
  const [visible, setVisible] = useState(false);
  const [capsLock, setCapsLock] = useState(false);

  const strValue = typeof value === 'string' ? value : '';
  const strength = showStrength ? getPasswordStrength(strValue) : null;
  const errorId = id ? `${id}-error` : undefined;

  return (
    <div style={{ width: '100%' }}>
      <div style={{ position: 'relative', display: 'flex', alignItems: 'center', width: '100%' }}>
        <input
          {...rest}
          id={id}
          type={visible ? 'text' : 'password'}
          value={value}
          className={inputClassName}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={error && errorId ? errorId : undefined}
          style={{
            paddingRight: '40px',
            ...(error ? { borderColor: 'var(--cx-red-500)' } : {}),
            ...style,
          }}
          onKeyUp={(e) => {
            setCapsLock(Boolean(e.getModifierState && e.getModifierState('CapsLock')));
            onKeyUp?.(e);
          }}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? 'Hide password' : 'Show password'}
          aria-pressed={visible}
          title={visible ? 'Hide password' : 'Show password'}
          style={{
            position: 'absolute',
            right: '10px',
            top: '50%',
            transform: 'translateY(-50%)',
            background: 'transparent',
            border: 'none',
            padding: '4px',
            cursor: 'pointer',
            color: 'var(--cx-text-muted)',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: 'var(--cx-radius-sm)',
          }}
        >
          {visible ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      </div>

      {capsLock && (
        <div style={{ marginTop: '4px', fontSize: '12px', color: 'var(--cx-text-warning)', fontWeight: 600 }}>
          Caps Lock is on
        </div>
      )}

      {showStrength && strValue.length > 0 && strength && (
        <div style={{ marginTop: '6px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div style={{ display: 'flex', flex: 1, gap: '4px' }}>
            {[1, 2, 3].map((lvl) => (
              <div
                key={lvl}
                style={{
                  height: '3px',
                  flex: 1,
                  borderRadius: 'var(--cx-radius-pill)',
                  backgroundColor: strength.score >= lvl ? strength.color : 'var(--cx-ink-100)',
                  transition: 'background-color 0.2s ease',
                }}
              />
            ))}
          </div>
          <span style={{ fontSize: '12px', fontWeight: 600, color: strength.color }}>
            {strength.label}
          </span>
        </div>
      )}

      {error && (
        <p
          id={errorId}
          role="alert"
          style={{ margin: '4px 0 0', fontSize: '12px', color: 'var(--cx-text-brand)', fontWeight: 500 }}
        >
          {error}
        </p>
      )}
    </div>
  );
}
