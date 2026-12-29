let contratActuel = null;
let contratSigne = null;
let signatureB64 = null;
let cles = null;
let journal = JSON.parse(localStorage.getItem('journalSignature') || '[]');

const $ = id => document.getElementById(id);
const format = n => Math.round(n).toLocaleString('fr-FR') + ' FCFA';
['nom','telephone','montant','duree','taux'].forEach(id => $(id).addEventListener('input', calculer));

function journaliser(action){
  journal.unshift(new Date().toLocaleString('fr-FR') + ' - ' + action);
  localStorage.setItem('journalSignature', JSON.stringify(journal));
  $('journal').textContent = journal.join('\n');
}

function calculer(){
  const montant = Number($('montant').value), duree = Number($('duree').value), taux = Number($('taux').value);
  let msg = '';
  if(!$('nom').value.trim()) msg = 'Nom du client obligatoire.';
  else if(montant < 100000) msg = 'Montant minimum : 100 000 FCFA.';
  else if(duree < 3 || duree > 60) msg = 'Durée entre 3 et 60 mois.';
  else if(taux < 0 || taux > 30) msg = 'Taux libre entre 0 % et 30 %.';
  $('erreur').textContent = msg;
  if(msg){ contratActuel = null; return; }

  const tm = taux / 100 / 12;
  const mensualite = tm === 0 ? montant / duree : montant * tm / (1 - Math.pow(1 + tm, -duree));
  let restant = montant, tableau = [], html = '';
  for(let mois = 1; mois <= duree; mois++){
    const interets = restant * tm, capital = mensualite - interets;
    restant = Math.max(0, restant - capital);
    const ligne = {mois, mensualite: Math.round(mensualite), interets: Math.round(interets), capital: Math.round(capital), restantDu: Math.round(restant)};
    tableau.push(ligne);
    html += `<tr><td>${mois}</td><td>${format(ligne.mensualite)}</td><td>${format(ligne.interets)}</td><td>${format(ligne.capital)}</td><td>${format(ligne.restantDu)}</td></tr>`;
  }
  contratActuel = {
    id: 'CTR-' + Date.now(), client: $('nom').value.trim(), telephone: $('telephone').value.trim(),
    montant, duree, tauxAnnuel: taux, mensualite: Math.round(mensualite),
    total: Math.round(mensualite * duree), totalInterets: Math.round(mensualite * duree - montant),
    tableauAmortissement: tableau
  };
  $('mensualite').textContent = format(mensualite);
  $('total').textContent = format(mensualite * duree);
  $('interets').textContent = format(mensualite * duree - montant);
  $('lignes').innerHTML = html;
}

async function empreinte(texte){
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(texte));
  return [...new Uint8Array(hash)].map(b => b.toString(16).padStart(2,'0')).join('');
}
const versB64 = buffer => btoa(String.fromCharCode(...new Uint8Array(buffer)));

async function signer(){
  calculer();
  if(!contratActuel) return alert('Contrat invalide, corrige le formulaire.');
  if($('pin').value.length < 4) return alert('Entre un code PIN de démo de 4 chiffres minimum.');
  cles = await crypto.subtle.generateKey({name:'ECDSA', namedCurve:'P-256'}, true, ['sign','verify']);
  contratSigne = {...contratActuel, dateSignature: new Date().toISOString()};
  const texte = JSON.stringify(contratSigne);
  const sig = await crypto.subtle.sign({name:'ECDSA', hash:'SHA-256'}, cles.privateKey, new TextEncoder().encode(texte));
  signatureB64 = versB64(sig);
  $('preuve').textContent = 'Contrat : ' + contratSigne.id + '\nClient : ' + contratSigne.client +
    '\nMontant : ' + format(contratSigne.montant) + '\nTaux : ' + contratSigne.tauxAnnuel + ' %' +
    '\nEmpreinte SHA-256 :\n' + await empreinte(texte) + '\nSignature ECDSA :\n' + signatureB64;
  $('resultat').innerHTML = '<span class="ok">Contrat signé avec succès</span>';
  journaliser('Signature du contrat ' + contratSigne.id + ' pour ' + format(contratSigne.montant));
}

async function verifier(fraude){
  if(!contratSigne || !cles) return alert('Signe d’abord le contrat.');
  const copie = JSON.parse(JSON.stringify(contratSigne));
  if(fraude) copie.montant = 5000000;
  const texte = JSON.stringify(copie);
  const sig = Uint8Array.from(atob(signatureB64), c => c.charCodeAt(0));
  const valide = await crypto.subtle.verify({name:'ECDSA', hash:'SHA-256'}, cles.publicKey, sig, new TextEncoder().encode(texte));
  $('resultat').innerHTML = valide
    ? '<span class="ok">Signature valide : contrat intact</span>'
    : '<span class="ko">Signature invalide : modification détectée</span>';
  journaliser((valide ? 'Vérification réussie' : 'ALERTE modification détectée') + ' sur ' + contratSigne.id);
}

function exporter(){
  if(!contratSigne) return alert('Signe d’abord le contrat.');
  const fichier = new Blob([JSON.stringify({contrat: contratSigne, signature: signatureB64, algorithme:'ECDSA P-256 + SHA-256'}, null, 2)], {type:'application/json'});
  const a = document.createElement('a');
  a.href = URL.createObjectURL(fichier);
  a.download = contratSigne.id + '-signe.json';
  a.click();
  journaliser('Export du contrat signé ' + contratSigne.id);
}

/* ===== Icônes SVG du bouton œil ===== */
const oeilBarre = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>`;

const oeilOuvert = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`;

function voirPin(){
  const pin = document.getElementById('pin');
  const oeil = document.getElementById('oeil');
  if(pin.type === 'password'){
    pin.type = 'text';
    oeil.innerHTML = oeilOuvert;
  } else {
    pin.type = 'password';
    oeil.innerHTML = oeilBarre;
  }
  pin.focus();
}

/* Affichage initial : PIN masqué => œil barré */
document.getElementById('oeil').innerHTML = oeilBarre;

/* Initialisation au chargement */
calculer();
$('journal').textContent = journal.join('\n');