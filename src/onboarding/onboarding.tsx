import { ProfileDetails } from './profile-details';

import styles from './onboarding.module.less';

const STEP_LABEL = 'Step 1 of 5';

export const Onboarding = () => {
  return (
    <main className={styles.container}>
      <span className={styles.progress}>{STEP_LABEL}</span>

      <div className={styles.content}>
        <ProfileDetails />
      </div>
    </main>
  );
};
