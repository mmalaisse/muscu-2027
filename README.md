# Muscu

Application de musculation : https://mmalaisse.github.io/muscu-2027/

- **Trouver** : écris ce que tu veux améliorer (« un dos plus large »), ou touche un muscle sur le corps en 3D.
- **101 exercices** animés en 3D : bâtons, silhouette, puis muscles travaillés en rouge.
- **48 séances** et **8 programmes** de prise de masse. Chaque séance s'adapte en une phrase (« plus d'épaules aujourd'hui », « le squat je veux le changer », « j'ai que 30 minutes »).
- **Coach caméra** : points sur le corps, répétitions comptées, corrections à voix haute, bilan de la série.
- **Carnet** : charges, progrès, muscles travaillés sur 7 jours.

## Vie privée
Aucun compte, aucun serveur. La caméra est analysée dans l'appareil : aucune image n'est enregistrée ni envoyée. Les séances restent dans le navigateur (`vie:muscu:*`) et suivent la sauvegarde de Ma vie. Si une clé Gemini est réglée dans Ma vie, elle sert seulement à traduire une demande que l'appli ne comprend pas (le texte de la demande est alors envoyé à Google).
Ce dépôt est public : aucune donnée personnelle, aucune clé.

## Comment c'est fait
Site statique, sans compilation. `js/rig.js` squelette et poses, `js/mouvements.js` les 101 gestes, `outils/sculpter.mjs` fabrique le corps (`data/corps.bin`), `js/demande.js` comprend les phrases, `js/coach/` le coach (moteur sans dépendance), `data/coach.js` les modèles de chaque geste.

## Vérifier
```
node outils/essai-demande.mjs                       # phrases, séances, programmes
python outils/essai-app.py <dossier>                # parcours complet, téléphone et ordinateur
python outils/filmer.py <dossier> 400               # filme chaque geste joué par le corps 3D devant le détecteur
node outils/rejouer.mjs <dossier>                   # le coach compte-t-il juste ?
python outils/bande.py squat 10 f.mjpeg             # film pour servir de fausse caméra
python outils/essai-page.py f.mjpeg squat 5         # la vraie page du coach avec ce film
```
Après un ajout de fichier dans `js/` ou un changement de `vendor/`, mets à jour la liste ou la version dans `sw.js`.

Les tests du coach utilisent un corps en 3D, pas de vraies personnes. Sur des angles jamais utilisés pour les réglages (`outils/filmer-neuf.py`, un film par exercice), il compte juste 87 exercices sur 92. Les ratés : développé décliné à la barre, développé épaules aux haltères, hip thrust, élévation latérale à la poulie, leg curl couché. `outils/fautes.py` ajoute une faute au geste et vérifie que le coach la dit. Six exercices ne sont pas suivis à la caméra (mouvement trop petit ou trop caché) : l'appli le dit.

## Licences
three.js (MIT), MediaPipe Pose (Apache 2.0), Archivo (OFL 1.1). Voir `vendor/LICENCES.md`.
