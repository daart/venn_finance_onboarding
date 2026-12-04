import { useOnboardingForm } from '../hooks/use-onboarding-form'
import { FormField } from './form-field'
import styles from './onboarding-form.module.less'

const corporationStatuses = {
  idle: undefined,
  checking: 'Verifying corporation number…',
  valid: 'Corporation number verified.',
  invalid: undefined,
  unavailable: 'Could not verify the corporation number. Please try again.',
}

export function OnboardingForm() {
  const { fields, errors, check, feedback, isSubmitting, readOnly, onSubmit } =
    useOnboardingForm()
  const corporationError =
    errors.corporationNumber?.message ?? (check.status === 'invalid' ? check.message : undefined)

  return (
    <form
      className={styles.card}
      aria-labelledby="onboarding-form-title"
      noValidate
      onSubmit={onSubmit}
    >
      <h1 className={styles.title} id="onboarding-form-title">
        Onboarding Form
      </h1>
      <div className={styles.nameRow}>
        <FormField
          id="first-name"
          label="First Name"
          autoComplete="given-name"
          error={errors.firstName?.message}
          readOnly={readOnly}
          {...fields.firstName}
        />
        <FormField
          id="last-name"
          label="Last Name"
          autoComplete="family-name"
          error={errors.lastName?.message}
          readOnly={readOnly}
          {...fields.lastName}
        />
      </div>
      <FormField
        id="phone"
        label="Phone Number"
        type="tel"
        autoComplete="tel"
        error={errors.phone?.message}
        readOnly={readOnly}
        {...fields.phone}
      />
      <FormField
        id="corporation-number"
        label="Corporation Number"
        error={corporationError}
        status={corporationStatuses[check.status]}
        readOnly={readOnly}
        {...fields.corporationNumber}
      />
      <button className={styles.submit} type="submit" disabled={readOnly}>
        {isSubmitting ? 'Submitting…' : 'Submit'}
        {/* Font Awesome Free 6.7.2 by Fonticons, Inc. (CC BY 4.0).
            https://fontawesome.com/license/free */}
        <svg
          aria-hidden="true"
          focusable="false"
          width="18"
          height="18"
          viewBox="0 0 448 512"
          fill="currentColor"
        >
          <path d="M438.6 278.6c12.5-12.5 12.5-32.8 0-45.3l-160-160c-12.5-12.5-32.8-12.5-45.3 0s-12.5 32.8 0 45.3L338.8 224 32 224c-17.7 0-32 14.3-32 32s14.3 32 32 32l306.7 0L233.4 393.4c-12.5 12.5-12.5 32.8 0 45.3s32.8 12.5 45.3 0l160-160z" />
        </svg>
      </button>
      {feedback.status === 'error' && (
        <p className={styles.formError} role="alert">
          {feedback.message}
        </p>
      )}
      {feedback.status === 'success' && (
        <p className={styles.formStatus} role="status">
          Profile details submitted successfully.
        </p>
      )}
    </form>
  )
}
