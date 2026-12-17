// Traduit les erreurs Supabase Auth les plus courantes en messages clairs en français.
export function translateAuthError(error, fallback = 'Une erreur est survenue. Veuillez réessayer.') {
  const msg = error?.message?.toLowerCase() ?? ''

  if (msg.includes('captcha')) {
    return 'La vérification anti-robot a échoué. Rechargez la page et réessayez.'
  }
  if (msg.includes('rate limit') && msg.includes('email')) {
    return "Trop de tentatives d'envoi d'email en peu de temps. Merci de patienter quelques minutes avant de réessayer."
  }
  if (msg.includes('rate limit') || msg.includes('too many requests')) {
    return 'Trop de tentatives en peu de temps. Patientez quelques minutes avant de réessayer.'
  }
  if (msg.includes('email not confirmed')) {
    return "Votre adresse email n'a pas encore été confirmée. Vérifiez votre boîte de réception."
  }
  if (msg.includes('already registered') || msg.includes('user already exists')) {
    return 'Un compte existe déjà avec cette adresse email.'
  }
  if (msg.includes('email address') && msg.includes('invalid')) {
    return "Cette adresse email est invalide ou ne peut pas recevoir d'emails."
  }
  if (msg.includes('invalid login credentials')) {
    return 'Email ou mot de passe incorrect.'
  }

  if (/failed to fetch|networkerror|load failed|network request failed/.test(msg)) {
    return 'Connexion au serveur impossible. Vérifiez votre connexion internet et réessayez.'
  }
  if (msg.includes('different from the old password')) {
    return "Le nouveau mot de passe doit être différent de l'ancien."
  }
  if (msg.includes('password should be at least') || msg.includes('weak')) {
    return 'Ce mot de passe est trop simple. Choisissez-en un plus long.'
  }
  if (msg.includes('session missing')) {
    return 'Votre session a expiré. Reconnectez-vous, puis réessayez.'
  }

  // Message inconnu, en anglais : utile au diagnostic, pas à la personne.
  if (msg) console.warn('Auth :', error.message)
  return fallback
}
