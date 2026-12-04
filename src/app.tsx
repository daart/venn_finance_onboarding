import styles from './app.module.less'
import { OnboardingForm } from './onboarding/components/onboarding-form'

export function App() {
  return (
    <main className={styles.pageShell}>
      <p className={styles.step}>Step 1 of 5</p>
      <OnboardingForm />
    </main>
  )
}
