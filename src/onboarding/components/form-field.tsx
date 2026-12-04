import type { ComponentPropsWithRef } from 'react'
import styles from './form-field.module.less'

type FormFieldProps = ComponentPropsWithRef<'input'> & {
  id: string
  label: string
  error?: string
  status?: string
}

export function FormField({ id, label, type = 'text', error, status, ...inputProps }: FormFieldProps) {
  const descriptionId = `${id}-${error ? 'error' : 'status'}`

  return (
    <div className={styles.field}>
      <label className={styles.label} htmlFor={id}>
        {label}
      </label>
      <input
        {...inputProps}
        className={styles.input}
        id={id}
        type={type}
        required
        aria-invalid={error ? true : undefined}
        aria-describedby={error || status ? descriptionId : undefined}
        data-lpignore="true"
      />
      {error && (
        <p className={styles.fieldError} id={descriptionId}>
          {error}
        </p>
      )}
      {!error && status && (
        <p className={styles.fieldStatus} id={descriptionId} role="status">
          {status}
        </p>
      )}
    </div>
  )
}
