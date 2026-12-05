import { Button } from '@/components/button';
import { ArrowRightIcon } from '@/components/icons/arrow-right-icon';
import { TextField } from '@/components/text-field';

import {
  CORPORATION_VALIDATION_PENDING_TEXT,
  FIELDS,
  FORM_HEADING,
  SUBMISSION_PENDING_TEXT,
  SUBMISSION_SUCCESS_TEXT,
  SUBMIT_BTN_TEXT,
} from './constants';
import { useProfileDetailsForm } from './use-profile-details-form';

import styles from './profile-details.module.less';

export const ProfileDetails = () => {
  const {
    register,
    corporationField,
    corporationError,
    onSubmit,
    errors,
    isSubmitting,
    isValidatingCorporation,
    isSubmittedSuccessfully,
    submissionError,
  } = useProfileDetailsForm();

  const corporationStatus =
    isValidatingCorporation && !isSubmitting ? CORPORATION_VALIDATION_PENDING_TEXT : undefined;
  const isFormLocked = isSubmitting || isSubmittedSuccessfully;
  const submissionStatus = isSubmittedSuccessfully
    ? SUBMISSION_SUCCESS_TEXT
    : isSubmitting
      ? SUBMISSION_PENDING_TEXT
      : null;

  return (
    <form className={styles.form} onSubmit={onSubmit} noValidate>
      <h1 className={styles.title}>{FORM_HEADING}</h1>

      <div className={styles.nameRow}>
        <TextField
          {...FIELDS.FIRST_NAME}
          {...register(FIELDS.FIRST_NAME.name)}
          error={errors.firstName?.message}
          autoComplete="given-name"
          required
          readOnly={isFormLocked}
        />

        <TextField
          {...FIELDS.LAST_NAME}
          {...register(FIELDS.LAST_NAME.name)}
          error={errors.lastName?.message}
          autoComplete="family-name"
          required
          readOnly={isFormLocked}
        />
      </div>

      <TextField
        {...FIELDS.PHONE}
        {...register(FIELDS.PHONE.name)}
        error={errors.phone?.message}
        type="tel"
        autoComplete="tel"
        required
        readOnly={isFormLocked}
      />

      <TextField
        {...FIELDS.CORPORATION_NUMBER}
        {...corporationField}
        error={corporationError}
        status={corporationStatus}
        announceFeedback
        aria-busy={isValidatingCorporation}
        required
        readOnly={isFormLocked}
      />

      <div className={styles.actions}>
        <Button type="submit" disabled={isFormLocked}>
          {SUBMIT_BTN_TEXT}
          <ArrowRightIcon />
        </Button>
        <p className={styles.submissionStatus} role="status">
          {submissionStatus}
        </p>
        <p className={styles.submissionError} role="alert">
          {!isSubmitting && submissionError}
        </p>
      </div>
    </form>
  );
};
