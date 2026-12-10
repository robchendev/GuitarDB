import { useState } from 'react';
import { Link } from 'react-router';

import { PasswordForm } from './password-form';
import { UsernameForm } from './username-form';
import { VerificationVisibility } from './verification-visibility';
import styles from './account-settings.module.css';

export function AccountSettings() {
  const [usernameOpen, setUsernameOpen] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  return (
    <div className={styles.settings}>
      <h1>User Settings</h1>
      <section className={styles.section}>
        <div className={styles.heading}>
          <h2>Authoritative Verification</h2>
        </div>
        <p>Ask an admin to verify your authority over an existing entry.</p>
        <Link to="/settings/authoritative-verification">
          Authoritative Verification
        </Link>
        <VerificationVisibility />
      </section>
      <section className={styles.section}>
        <div className={styles.heading}>
          <h2>Username</h2>
          <button
            type="button"
            aria-label={usernameOpen ? 'Cancel username edit' : 'Edit username'}
            aria-expanded={usernameOpen}
            onClick={() => setUsernameOpen(!usernameOpen)}
          >
            {usernameOpen ? 'Cancel' : 'Edit'}
          </button>
        </div>
        {usernameOpen && (
          <>
            <UsernameForm close={() => setUsernameOpen(false)} />
            <div className={styles.guidance}>
              <p>Username changes:</p>
              <ul>
                <li>Use 3-20 letters, digits or hyphens (-).</li>
                <li>
                  Changes have a one-week cooldown, including case-only changes.
                </li>
                <li>
                  Your old username becomes available and no longer works for
                  sign-in.
                </li>
              </ul>
            </div>
          </>
        )}
      </section>
      <section className={styles.section}>
        <div className={styles.heading}>
          <h2>Password</h2>
          <button
            type="button"
            aria-label={passwordOpen ? 'Cancel password edit' : 'Edit password'}
            aria-expanded={passwordOpen}
            onClick={() => setPasswordOpen(!passwordOpen)}
          >
            {passwordOpen ? 'Cancel' : 'Edit'}
          </button>
        </div>
        {passwordOpen && <PasswordForm close={() => setPasswordOpen(false)} />}
      </section>
    </div>
  );
}
