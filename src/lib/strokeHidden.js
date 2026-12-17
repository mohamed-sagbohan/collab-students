/**
 * État de départ GSAP d'un tracé SVG « pas encore dessiné ». À animer vers
 * `strokeDashoffset: 0`. Module sans dépendance : partagé entre le récit de
 * l'accueil (lib/gsap.js) et les moments de l'espace connecté (lib/moments.js).
 */
export const STROKE_HIDDEN = {
  strokeDasharray: (i, el) => `${el.getTotalLength()} ${el.getTotalLength() * 2}`,
  // Léger dépassement : évite le point laissé par les extrémités arrondies.
  strokeDashoffset: (i, el) => el.getTotalLength() * 1.05 + 1,
}
