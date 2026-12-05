import { ProfileDetails } from './profile-details';
import vennLogo from './venn-logo.svg';

import styles from './onboarding.module.less';

const STEP_LABEL = 'Step 1 of 5';

export const Onboarding = () => {
  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <img className={styles.logo} src={vennLogo} alt="Venn" width={396} height={97} />
      </header>

      <main className={styles.content}>
        <span className={styles.progress}>{STEP_LABEL}</span>
        <ProfileDetails />
      </main>
    </div>
  );
};
