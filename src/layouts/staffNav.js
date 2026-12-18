import { LayoutDashboard, BookOpen, Users, Activity, BarChart3, PenSquare, MessageCircle, Phone, HandCoins } from 'lucide-react'

/* Menus de l'équipe : le premier groupe (suivi quotidien) n'a pas de titre. */
const NAV = {
  formateur: {
    root: '/formateur',
    label: 'Espace formateur',
    groups: [
      { links: [
        { to: '/formateur', icon: LayoutDashboard, label: 'Tableau de bord' },
        { to: '/formateur/suivi', icon: Activity, label: 'Suivi en direct', badge: 'live' },
        { to: '/formateur/editeur', icon: PenSquare, label: 'Mes cours' },
      ] },
      { title: 'Échanges', links: [
        { to: '/formateur/messagerie', icon: MessageCircle, label: 'Messagerie', badge: 'chat' },
        { to: '/formateur/appels', icon: Phone, label: 'Historique des appels', badge: 'calls' },
      ] },
    ],
  },
  admin: {
    root: '/admin',
    label: 'Administration',
    groups: [
      { links: [
        { to: '/admin', icon: LayoutDashboard, label: 'Tableau de bord' },
        { to: '/admin/suivi', icon: Activity, label: 'Suivi en direct', badge: 'live' },
        { to: '/admin/analytics', icon: BarChart3, label: 'Statistiques' },
        { to: '/admin/dons', icon: HandCoins, label: 'Dons' },
      ] },
      { title: 'Contenu', links: [
        { to: '/admin/cours', icon: BookOpen, label: 'Cours' },
        { to: '/admin/editeur', icon: PenSquare, label: 'Éditeur' },
      ] },
      { title: 'Personnes', links: [
        { to: '/admin/utilisateurs', icon: Users, label: 'Utilisateurs' },
        { to: '/admin/messagerie', icon: MessageCircle, label: 'Messagerie', badge: 'chat' },
        { to: '/admin/appels', icon: Phone, label: 'Historique des appels', badge: 'calls' },
      ] },
    ],
  },
}

export const navFor = (role) => NAV[role] ?? NAV.formateur
