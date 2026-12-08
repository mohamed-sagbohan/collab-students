/**
 * Comptes de test dédiés — créés / rotationnés par
 * supabase/create_test_users.sql.
 *
 * Aucun mot de passe n'est versionné : renseignez .env.e2e à partir de
 * .env.e2e.example, puis lancez `npm run test:e2e`.
 */
function account(prefix, name) {
  return {
    name,
    get email() {
      const value = process.env[`E2E_${prefix}_EMAIL`]
      if (!value) {
        throw new Error(
          `E2E_${prefix}_EMAIL manquant. Copiez .env.e2e.example vers .env.e2e.`,
        )
      }
      return value
    },
    get password() {
      const value = process.env[`E2E_${prefix}_PASSWORD`]
      if (!value) {
        throw new Error(
          `E2E_${prefix}_PASSWORD manquant. Copiez .env.e2e.example vers .env.e2e.`,
        )
      }
      return value
    },
  }
}

export const STUDENT = account('STUDENT', 'Marie Dupont')
export const STAFF = account('STAFF', 'Jean Martin')

export const STUDENT_STATE = 'e2e/.auth/student.json'
export const STAFF_STATE = 'e2e/.auth/staff.json'

/** Remplit et soumet le formulaire de connexion. */
export async function login(page, { email, password }) {
  await page.goto('/login')
  await page.getByLabel('Adresse email').fill(email)
  await page.getByLabel('Mot de passe', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Se connecter' }).click()
}
