import { AbstractControl, ValidationErrors } from '@angular/forms';
import { LanguageCode } from '../models/language.model';

const DUE_DATE_PATTERN = /^(\d{2})([./])(\d{2})\2(\d{4})$/;

/**
 * Converts a text in the format dd/mm/yyyy or dd.mm.yyyy into a date.
 * @param text The entered text.
 * @returns The date, or `null` if the text is no real date.
 */
export function parseDueDate(text: string): Date | null {
  const match = DUE_DATE_PATTERN.exec(text.trim());
  if (!match) return null;
  const [, day, , month, year] = match.map(Number);
  const date = new Date(year, month - 1, day);
  const isRealDate = date.getDate() === day && date.getMonth() === month - 1;
  return isRealDate ? date : null;
}

/**
 * Formats a date as yyyy-mm-dd in local time.
 * @param date The date to format.
 * @returns The formatted date.
 */
export function toIsoDate(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

/**
 * Checks that the due date has the format dd/mm/yyyy or dd.mm.yyyy and exists.
 * @param control The form control to check.
 * @returns `{ dateFormat: true }` if the date is invalid, otherwise `null`.
 */
export function dueDateFormatValidator(control: AbstractControl): ValidationErrors | null {
  const text = String(control.value ?? '').trim();
  if (!text) return null;
  return parseDueDate(text) ? null : { dateFormat: true };
}

/**
 * Checks that the due date is not in the past.
 * @param control The form control to check.
 * @returns `{ pastDate: true }` if the date lies before today, otherwise `null`.
 */
export function notPastDateValidator(control: AbstractControl): ValidationErrors | null {
  const date = parseDueDate(String(control.value ?? ''));
  if (!date) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return date < today ? { pastDate: true } : null;
}

/**
 * Formats a date from yyyy-mm-dd as dd/mm/yyyy, in German as dd.mm.yyyy.
 * @param isoDate The date as yyyy-mm-dd.
 * @param language The language of the page.
 * @returns The formatted date.
 */
export function toDisplayDate(isoDate: string, language: LanguageCode): string {
  const separator = language === 'de' ? '.' : '/';
  return isoDate.split('-').reverse().join(separator);
}
