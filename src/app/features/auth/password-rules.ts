import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

/** Même politique que le serveur : 8 caractères, majuscule, minuscule, chiffre, caractère spécial. */
export function robustesse(c: AbstractControl): ValidationErrors | null {
  const v = String(c.value ?? '');
  if (!v) { return null; }
  const ok = v.length >= 8 && /[A-Z]/.test(v) && /[a-z]/.test(v) && /\d/.test(v) && /[^A-Za-z0-9]/.test(v);
  return ok ? null : { faible: true };
}

export function egaliteValidator(a: string, b: string): ValidatorFn {
  return (g: AbstractControl): ValidationErrors | null => g.get(a)?.value === g.get(b)?.value ? null : { different: true };
}
