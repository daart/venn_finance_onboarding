import { Button } from '@/components/button';
import { ArrowRightIcon } from '@/components/icons/arrow-right-icon';
import { TextField } from '@/components/text-field';

import { FIELDS, FORM_HEADING, SUBMIT_BTN_TEXT } from './constants';
import { useProfileDetailsForm } from './use-profile-details-form';

import styles from './profile-details.module.less';

export const ProfileDetails = () => {
  const {
    register,
    corporationField,
    corporationError,
    corporationStatus,
    onFormChange,
    onSubmit,
    errors,
    isSubmitting,
    isSubmitDisabled,
    isValidatingCorporation,
    isSubmittedSuccessfully,
    submissionStatus,
    submissionError,
  } = useProfileDetailsForm();

  return (
    <form className={styles.form} onChange={onFormChange} onSubmit={onSubmit} noValidate>
      <h1 className={styles.title}>{FORM_HEADING}</h1>

      <div className={styles.nameRow}>
        <TextField
          {...FIELDS.FIRST_NAME}
          {...register(FIELDS.FIRST_NAME.name)}
          error={errors.firstName?.message}
          autoComplete="given-name"
          required
          readOnly={isSubmitting}
        />

        <TextField
          {...FIELDS.LAST_NAME}
          {...register(FIELDS.LAST_NAME.name)}
          error={errors.lastName?.message}
          autoComplete="family-name"
          required
          readOnly={isSubmitting}
        />
      </div>

      <TextField
        {...FIELDS.PHONE}
        {...register(FIELDS.PHONE.name)}
        error={errors.phone?.message}
        type="tel"
        autoComplete="tel"
        required
        readOnly={isSubmitting}
      />

      <TextField
        {...FIELDS.CORPORATION_NUMBER}
        {...corporationField}
        error={corporationError}
        status={corporationStatus}
        announceFeedback
        aria-busy={isValidatingCorporation}
        required
        readOnly={isSubmitting}
      />

      <div className={styles.actions}>
        <Button type="submit" disabled={isSubmitDisabled}>
          {SUBMIT_BTN_TEXT}
          <ArrowRightIcon />
        </Button>

        <p
          className={isSubmittedSuccessfully ? styles.submissionSuccess : styles.submissionStatus}
          role="status"
        >
          {isSubmitting && !isSubmittedSuccessfully && (
            <span className={styles.submissionSpinner} aria-hidden="true" />
          )}
          {submissionStatus}
        </p>

        <p className={styles.submissionError} role="alert">
          {submissionError}
        </p>
      </div>
    </form>
  );
};
