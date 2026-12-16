import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

const EMAIL_PATTERN = /^[^\s@.]+(\.[^\s@.]+)*@([^\s@.]+\.)+[a-z]{2,}$/i;
const UPPERCASE_PATTERN = /\p{Lu}/u;
const DIGIT_PATTERN = /\d/;

/**
 * Reads the value of a form control as text.
 * @param control The form control to read.
 * @returns The text, or an empty string if the value is not a string.
 */
function getText(control: AbstractControl): string {
  return typeof control.value === 'string' ? control.value : '';
}

/**
 * Checks that a field contains more than spaces.
 * @param control The form control to check.
 * @returns `{ required: true }` if the field is empty, otherwise `null`.
 */
export function requiredTrimmed(control: AbstractControl): ValidationErrors | null {
  return getText(control).trim() ? null : { required: true };
}

/**
 * Checks that a name has a first and last name and no digits.
 * @param control The form control to check.
 * @returns `{ nameFormat: true }` if the name is invalid, otherwise `null`.
 */
export function fullNameValidator(control: AbstractControl): ValidationErrors | null {
  const name = getText(control).trim();

  if (!name) return null;

  const words = name.split(/\s+/);
  const hasNumber = /\d/.test(name);

  return words.length >= 2 && !hasNumber ? null : { nameFormat: true };
}

/**
 * Checks that a phone number has only digits and an optional leading plus sign.
 * @param control The form control to check.
 * @returns `{ phoneFormat: true }` if the number is invalid, otherwise `null`.
 */
export function contactPhoneValidator(control: AbstractControl): ValidationErrors | null {
  const phone = getText(control);

  if (!phone) return null;

  const digits = phone.startsWith('+') ? phone.slice(1) : phone;
  return /^\d+$/.test(digits) ? null : { phoneFormat: true };
}

/**
 * Checks the format of an email address.
 * @param control The form control to check.
 * @returns `{ emailFormat: true }` if the email is invalid, otherwise `null`.
 */
export function contactEmailValidator(control: AbstractControl): ValidationErrors | null {
  const email = getText(control);

  return !email || EMAIL_PATTERN.test(email) ? null : { emailFormat: true };
}

/**
 * Creates a validator that rejects emails of existing contacts.
 * @param getTakenEmails Returns the emails that are already in use, in lowercase.
 * @returns A validator that returns `{ emailTaken: true }` for a used email, otherwise `null`.
 */
export function uniqueEmailValidator(getTakenEmails: () => string[]): ValidatorFn {
  return (control) => {
    const email = getText(control).trim().toLowerCase();

    return getTakenEmails().includes(email) ? { emailTaken: true } : null;
  };
}

/**
 * Checks that a password contains at least one uppercase letter and one digit.
 * @param control The form control to check.
 * @returns `{ passwordStrength: true }` if one of them is missing, otherwise `null`.
 */
export function passwordStrengthValidator(control: AbstractControl): ValidationErrors | null {
  const password = getText(control);

  if (!password) return null;

  const isStrong = UPPERCASE_PATTERN.test(password) && DIGIT_PATTERN.test(password);
  return isStrong ? null : { passwordStrength: true };
}
