/**
 * Remplit un canevas du classeur CEFORE-RUSI (public/canevas/canevas-cefore-rusi.xlsx) avec les données de l'ERP,
 * en gardant exactement la mise en forme du modèle : titres, en-têtes, couleurs, totaux et signatures.
 * Fichier sans dépendance Angular (testable avec Node).
 */

export interface DonneesCanevas {
  code: string;
  module: string;
  intitule: string;
  entete: { exercice?: string; periode?: string; etablePar?: string; date?: string; entite?: string };
  precisions?: string;
  lignes: unknown[][];
  /** Valeurs à écrire dans des cellules précises du modèle (ex. { C22: solde théorique }). */
  cellules?: Record<string, unknown>;
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}(:\d{2}(\.\d+)?)?)?$/;

function versDate(v: unknown): Date | null {
  if (typeof v !== 'string' || !ISO_DATE.test(v)) { return null; }
  const [d, t] = v.split('T');
  const [y, m, j] = d.split('-').map(Number);
  const [h, mi, s] = (t ?? '00:00:00').split(':').map(x => Math.floor(Number(x) || 0));
  return new Date(Date.UTC(y, m - 1, j, h, mi, s));
}

function texteCellule(v: any): string {
  if (v === null || v === undefined) { return ''; }
  if (typeof v === 'object' && 'richText' in v) { return (v.richText as { text: string }[]).map(x => x.text).join(''); }
  if (typeof v === 'object' && 'formula' in v) { return ''; }
  return String(v);
}

/** Change le format d'une seule cellule (ExcelJS partage les objets de style entre cellules copiées). */
function format(cell: any, numFmt: string): void {
  cell.style = { ...(cell.style ?? {}), numFmt };
}

/** Décale les références de ligne ≥ seuil d'un nombre de lignes (formules des totaux sous le tableau). */
function decalerFormule(f: string, seuil: number, n: number): string {
  return f.replace(/(\$?)([A-Z]{1,3})(\$?)(\d+)(?![\d(])/g, (m, d1, col, d2, row) => {
    const r = Number(row);
    return r >= seuil ? `${d1}${col}${d2}${r + n}` : m;
  });
}

export async function remplirCanevas(ExcelJS: any, modele: ArrayBuffer | Uint8Array, d: DonneesCanevas): Promise<ArrayBuffer> {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(modele);
  const ws = wb.getWorksheet(d.code);
  if (!ws) { throw new Error(`Le canevas ${d.code} est absent du modèle.`); }
  for (const autre of [...wb.worksheets]) {
    if (autre.id !== ws.id) { wb.removeWorksheet(autre.id); }
  }
  wb.calcProperties = { ...(wb.calcProperties ?? {}), fullCalcOnLoad: true };

  // ---- zone du tableau : lignes numérotées 1, 2, 3… en colonne A
  let premiere = 0;
  for (let r = 4; r <= Math.min(ws.rowCount, 15); r++) {
    if (Number(texteCellule(ws.getCell(r, 1).value)) === 1) { premiere = r; break; }
  }
  if (!premiere) { throw new Error(`Tableau introuvable dans le canevas ${d.code}.`); }
  // ligne n° 1 qui porte en fait les sous-titres de colonnes (ex. TRE-04 : Encaissement / Décaissement / Solde par mois)
  const sousTitres = ['encaissement', 'décaissement', 'début', 'crédit', 'débit'];
  if ([2, 3, 4, 5].some(c => sousTitres.includes(texteCellule(ws.getCell(premiere, c).value).trim().toLowerCase()))) {
    ws.getCell(premiere, 1).value = null;
    premiere++;
  }
  let derniere = premiere;
  while (derniere + 1 <= ws.rowCount && /^\d+$/.test(texteCellule(ws.getCell(derniere + 1, 1).value).trim())) { derniere++; }
  const enTete = ws.getRow(premiere - 1);
  let nbCol = 1;
  for (let c = 1; c <= Math.max(ws.columnCount, 1); c++) {
    if (texteCellule(enTete.getCell(c).value) || texteCellule(ws.getCell(premiere - 2, c).value)) { nbCol = Math.max(nbCol, c); }
  }
  for (const l of d.lignes) { nbCol = Math.max(nbCol, l.length + 1); }

  // ---- lignes supplémentaires si les données dépassent le modèle (on copie la mise en forme de la dernière ligne)
  const capacite = derniere - premiere + 1;
  const ajout = Math.max(0, d.lignes.length - capacite);
  if (ajout > 0) {
    ws.duplicateRow(derniere, ajout, true);
    // formules sous le tableau (totaux, contrôles) : plages et renvois décalés
    for (let r = derniere + ajout + 1; r <= ws.rowCount; r++) {
      ws.getRow(r).eachCell({ includeEmpty: false }, (cell: any) => {
        const v = cell.value;
        if (v && typeof v === 'object' && 'formula' in v) {
          cell.value = { formula: decalerFormule(v.formula, derniere, ajout) };
        } else if (v && typeof v === 'object' && 'sharedFormula' in v) {
          cell.value = null;
        }
      });
    }
  }

  // ---- données
  const total = Math.max(capacite, d.lignes.length);
  let numero = 0;
  for (let i = 0; i < total; i++) {
    const row = ws.getRow(premiere + i);
    const brut = d.lignes[i];
    // ligne « §Titre » : titre de section (rapports de la cantine), non numérotée, en gras
    const section = !!brut && typeof brut[0] === 'string' && (brut[0] as string).startsWith('§');
    const valeurs = section ? [(brut[0] as string).substring(1), ...brut.slice(1)] : brut;
    if (valeurs && !section) { numero++; }
    for (let c = 1; c <= nbCol; c++) {
      const cell = row.getCell(c);
      if (!valeurs) { cell.value = null; continue; }
      if (c === 1) { cell.value = section ? null : numero; continue; }
      const v = valeurs[c - 2];
      const dt = versDate(v);
      if (dt) {
        cell.value = dt;
        format(cell, /T\d/.test(String(v)) && !/T00:00(:00)?$/.test(String(v)) ? 'dd/mm/yyyy hh:mm' : 'dd/mm/yyyy');
      } else if (typeof v === 'number') {
        cell.value = v;
        const enTeteCol = texteCellule(enTete.getCell(c).value).toLowerCase();
        // « Indemnité logement 60 % », « Cotisation 8 % SB » : taux dans l'intitulé, la colonne contient des montants
        const tauxDansIntitule = /\d\s?%/.test(enTeteCol) && !enTeteCol.startsWith('contrôle');
        if ((enTeteCol.includes('%') && !tauxDansIntitule) || enTeteCol.startsWith('taux d')) {
          format(cell, '0.0%');
        } else if (!cell.numFmt || cell.numFmt === 'General' || cell.numFmt === '@') {
          format(cell, Number.isInteger(v) && Math.abs(v) < 1000 && !/montant|solde|débit|crédit|entrée|sortie|encaissement|décaissement|total|budget|réalisé|valeur|taux/.test(enTeteCol)
            ? '0' : '#,##0;[Red]-#,##0');
        }
      } else if (v === null || v === undefined || v === '') {
        cell.value = null;
      } else {
        cell.value = String(v);
        if (cell.numFmt && cell.numFmt !== 'General' && cell.numFmt !== '@') { format(cell, 'General'); }
      }
    }
    // lignes de titre de section (texte seul, aucun montant) en gras
    if (section) {
      for (let c = 1; c <= nbCol; c++) {
        const cell = row.getCell(c);
        cell.style = { ...(cell.style ?? {}), font: { ...(cell.font ?? {}), bold: true },
          fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD9E1F2' } } };
      }
    } else if (valeurs && valeurs.length > 1 && valeurs.slice(1).every(x => x === null || x === undefined || x === '')
        && typeof valeurs[0] === 'string' && /^(BILAN|COMPTE|Total)/.test(valeurs[0])) {
      for (let c = 1; c <= nbCol; c++) { const cell = row.getCell(c); cell.style = { ...(cell.style ?? {}), font: { ...(cell.font ?? {}), bold: true } }; }
    }
    row.commit?.();
  }

  // ---- paramètres du modèle (cellules jaunes) : décalés si des lignes ont été ajoutées au-dessus
  for (const [adresse, v] of Object.entries(d.cellules ?? {})) {
    const m = /^([A-Z]{1,3})(\d+)$/.exec(adresse);
    if (!m) { continue; }
    const ligne = Number(m[2]) > derniere ? Number(m[2]) + ajout : Number(m[2]);
    const cell = ws.getCell(`${m[1]}${ligne}`);
    cell.value = typeof v === 'number' ? v : (v === null || v === undefined ? null : (isNaN(Number(v)) ? String(v) : Number(v)));
  }

  // ---- canevas où une ligne TOTAL n'a pas de sens (rubriques de natures différentes) : total vidé
  if (d.code === 'CPT-06') {
    for (let r = premiere + total; r <= Math.min(ws.rowCount, premiere + total + 2); r++) {
      if (texteCellule(ws.getCell(r, 1).value).trim().toUpperCase() === 'TOTAL') {
        ws.getRow(r).eachCell({ includeEmpty: false }, (cell: any) => { if (cell.col > 1) { cell.value = null; } });
      }
    }
  }

  // ---- en-tête : Exercice / Période / Établi par / Date
  const e = d.entete ?? {};
  for (let r = 1; r < premiere - 1; r++) {
    const cell = ws.getCell(r, 1);
    const t = texteCellule(cell.value);
    if (t.startsWith('Exercice')) {
      cell.value = `Exercice : ${e.exercice ?? ''}    Période : ${e.periode ?? ''}    Établi par : ${e.etablePar ?? ''}    Date : ${e.date ?? ''}`;
    } else if (t.startsWith('Légende')) {
      cell.value = [e.entite ? `Entité : ${e.entite}` : '', d.precisions ?? '', 'Source : ERP CEFORE-RUSI (données comptabilisées)']
        .filter(x => !!x).join('    —    ');
    }
  }
  // ---- signatures : « Établi par » complété
  for (let r = premiere + total; r <= ws.rowCount; r++) {
    ws.getRow(r).eachCell({ includeEmpty: false }, (cell: any) => {
      const t = texteCellule(cell.value).trim();
      if (/^Établi par\s*:?$/i.test(t) && e.etablePar) { cell.value = `Établi par : ${e.etablePar}`; }
    });
  }
  // mise en page : A4 paysage, sur la largeur d'une page
  ws.pageSetup = { ...(ws.pageSetup ?? {}), orientation: 'landscape', paperSize: 9, fitToPage: true, fitToWidth: 1, fitToHeight: 0 };
  // ExcelJS écrit <pageSetUpPr> avant <outlinePr> : ordre refusé par Excel (« contenu illisible »). On retire outlinePr (inutile ici).
  if ((ws.properties as any)?.outlineProperties) { delete (ws.properties as any).outlineProperties; }
  ws.views = [{ state: 'frozen', ySplit: premiere - 1 }];
  return wb.xlsx.writeBuffer();
}
