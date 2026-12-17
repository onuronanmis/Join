/** A contact that tasks can be assigned to. */
export interface Contact {
  id: number;
  name: string;
  email: string;
  phone: string;
  /** The background color of the avatar. */
  color: string;
  /** The id of the account the contact belongs to. Empty for contacts without an account. */
  user_id?: string | null;
}
