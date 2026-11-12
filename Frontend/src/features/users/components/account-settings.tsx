import { useState } from 'react';

import { PasswordForm } from './password-form';
import { UsernameForm } from './username-form';
import styles from './account-settings.module.css';

export function AccountSettings() {
  const [usernameOpen, setUsernameOpen] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  return (
    <>
      <h2>User Settings</h2>
      <div className={styles.heading}>
        <h3>Username</h3>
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
          <p>Username requirements:</p>
          <ul>
            <li>Between 3 and 20 characters long.</li>
            <li>Must only contain alphanumeric characters or hyphens (-).</li>
          </ul>
          <p>Keep in mind:</p>
          <ul>
            <li>Changing usernames have a cooldown of one week.</li>
            <li>
              Changing the casing of your username (eg. from 'john' to 'joHN')
              still activates the cooldown.
            </li>
            <li>
              Your old username will be available for other people to claim.
            </li>
            <li>You will not be able to login with your old username.</li>
          </ul>
        </>
      )}
      <div className={styles.heading}>
        <h3>Password</h3>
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
    </>
  );
}
