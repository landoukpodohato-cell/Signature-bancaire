# Signature électronique de contrat de crédit bancaire

Démonstration pédagogique réalisée à Lomé : création d'un contrat
de crédit, calcul du tableau d'amortissement, signature électronique
et détection de toute modification après signature.

## Exemple de démonstration
- Client : Ama Mensah
- Montant : 3 000 000 FCFA, durée 24 mois, taux libre saisi par le conseiller
- À 12 % : mensualité 141 220 FCFA, total des intérêts 389 290 FCFA

## Fonctionnalités
- Taux d'intérêt libre, tableau d'amortissement recalculé en direct
- Empreinte SHA-256 du contrat complet, tableau inclus
- Signature ECDSA P-256 via Web Crypto API, PIN de démonstration
- Vérification : contrat intact ou modification détectée
- Test de fraude intégré, journal d'audit, export du contrat signé en JSON

## Limites assumées
Démonstration sans certificat qualifié ni autorité de certification :
pas encore une signature à valeur juridique complète.

## Technologies
HTML, CSS, JavaScript, Web Crypto API. Déployé sur Vercel.