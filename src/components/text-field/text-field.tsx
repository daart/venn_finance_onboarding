import type { ComponentPropsWithRef } from 'react';
import { useId } from 'react';

import styles from './text-field.module.less';

type TextFieldProps = ComponentPropsWithRef<'input'> & {
  label: string;
  error?: string;
  status?: string;
  announceFeedback?: boolean;
};

export const TextField = ({
  id,
  label,
  error,
  status,
  announceFeedback,
  className,
  ...inputProps
}: TextFieldProps) => {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const feedbackId = `${inputId}-feedback`;
  const feedback = error || status;
  const describedBy =
    [inputProps['aria-describedby'], feedback ? feedbackId : undefined].filter(Boolean).join(' ') ||
    undefined;

  return (
    <div className={styles.field}>
      <label className={styles.label} htmlFor={inputId}>
        {label}
      </label>
      <input
        {...inputProps}
        id={inputId}
        className={[styles.input, className].filter(Boolean).join(' ')}
        aria-invalid={error ? true : inputProps['aria-invalid']}
        aria-describedby={describedBy}
      />
      {(feedback || announceFeedback) && (
        <span
          id={feedbackId}
          className={error ? styles.error : styles.status}
          aria-live={announceFeedback ? 'polite' : undefined}
        >
          {feedback}
        </span>
      )}
    </div>
  );
};
