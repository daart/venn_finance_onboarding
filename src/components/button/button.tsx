import type { ComponentPropsWithRef } from 'react';

import styles from './button.module.less';

type ButtonProps = ComponentPropsWithRef<'button'>;

export const Button = ({ children, type = 'button', ...buttonProps }: ButtonProps) => {
  return (
    <button {...buttonProps} type={type} className={styles.button}>
      {children}
    </button>
  );
};
