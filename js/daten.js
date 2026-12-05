// Alle Texte und Einstellungen des Spiels an einer Stelle.
// Ändert die Politik wieder etwas, wird nur diese Datei angepasst.

export const EINSTELLUNGEN = {
  // Ziel des Kreis-Knopfs: organisch auf Variante B, aus Anzeigen (?ad in der Adresse) auf Variante A.
  kreisUrl: 'https://lp.felixbuba.de/pflegeunternehmer-kreis-b?quelle=pnog-spiel',
  kreisUrlWerbung: 'https://lp.felixbuba.de/pflegeunternehmer-kreis-a?quelle=pnog-spiel-ad',
  impressumUrl: 'https://felixbuba.de/impressum',
  datenschutzUrl: 'https://felixbuba.de/datenschutz',
  // Wer das Spiel mit ?kreis in der Adresse öffnet, sieht das Ende für Mitglieder.
  mitgliedParameter: 'kreis',
  tagStart: 6 * 60,          // 06:00 in Minuten
  tagEnde: 18 * 60,          // 18:00, dann kommt der Endgegner
  tagDauerSek: 60,           // so lange dauert der Tag in echten Sekunden
};

// Eilmeldungen aus Berlin. "bei" = Sekunde im Tag. Während der Meldung fährt das Spiel in Zeitlupe.
export const EILMELDUNGEN = [
  { bei: 12, text: 'Entlastungsbetrag bei Pflegegrad 1 wird gestrichen.', wirkung: 'streichen' },
  { bei: 22, text: 'Kommando zurück: Er bleibt. Vorerst.', wirkung: 'zurueck' },
  { bei: 34, text: 'Neu: Sozialraumbudget. Wie es geht? Klären wir später.', wirkung: 'nebel' },
  { bei: 46, text: 'Einigung: Sozialraumbudget gestrichen. Die 131 € nach § 45b bleiben.', wirkung: 'tempo' },
];

// Hindernisse mit echten Problemen aus Umfrage und Chat des Pflegeunternehmer-Kreises (umformuliert).
// "schild" steht groß auf dem Hindernis, "spruch" kommt beim Aufprall.
export const HINDERNISSE = {
  md: [
    { schild: 'MD\n4. Prüftag', spruch: 'Der MD kommt. Zum vierten Prüftag.' },
    { schild: 'MD\nWo steht das?', spruch: 'Der MD will ein Dokument, das es nicht gibt.' },
    { schild: 'MD\nUnterschrift?', spruch: 'Fehlende Unterschrift. Seite 214.' },
  ],
  schranke: [
    { schild: 'KASSE\nFolge abgelehnt', spruch: 'Folgeverordnung abgelehnt. Ohne Begründung.' },
    { schild: 'KASSE\nKürzung 80 %', spruch: 'Rechnung gekürzt auf 80 %.' },
    { schild: 'KASSE\nzahlt später', spruch: 'Dem eigenen Geld hinterhertelefonieren.' },
  ],
  baustelle: [
    { schild: 'NEUES\nFORMULAR', spruch: 'Neues Formular. Dreifach.' },
    { schild: 'TI GEHT\nNICHT', spruch: 'Die TI läuft immer noch nicht.' },
    { schild: 'SUPPORT\nmeldet sich nicht', spruch: 'Software-Support: Ticket aufgenommen.' },
    { schild: 'RECHNUNG\nPflegeschule', spruch: 'Rechnung der Pflegeschule. Für den Jahresplan.' },
  ],
  blitzer: [
    { schild: 'SPRIT\n2,19 €', spruch: 'Spritpreis. Schon wieder.' },
    { schild: 'BLITZER', spruch: 'Geblitzt. Auf dem Weg zur Insulingabe.' },
  ],
};

export const SPRUECHE = {
  krank: '05:40 Uhr: „Bin krank.“ Die Frühtour ist offen.',
  verpasst: 'Klient verpasst. Die Tochter ruft an.',
  joker: 'Kreis-Joker! Antippen, wenn es eng wird.',
};

// Der Endgegner.
export const BOSS = {
  intro: 'Ich bin das PNOG.',
  phasen: [
    { ab: 2,  ruf: 'GESTRICHEN!', ticker: 'Der Minister streicht. Ausweichen!' },
    { ab: 8,  ruf: 'KOMMANDO ZURÜCK!', ticker: 'Alles zurück. Du bist umsonst ausgewichen.' },
    { ab: 10, ruf: 'SOZIALRAUMBUDGET!', ticker: 'Wie das geht? Klären wir später.' },
    { ab: 15, ruf: 'ÜBERGANGSREGELUNG FOLGT.', ticker: 'Allein kommst du nicht durch. Drück den Kreis-Joker!' },
  ],
  wurf: ['PG 1', 'VHP', 'Entlastung', 'Budget', 'Frist', 'Formular', 'Kürzung'],
  besiegt: 'Änderungsantrag zum Änderungsantrag',
};

// Ergebnis-Typen für den Abspann (erster Treffer gilt).
export const TYPEN = [
  { wenn: s => s.treffer >= 8, titel: 'Knautschzone auf vier Rädern', text: 'Du hast jedes Hindernis persönlich begrüßt.' },
  { wenn: s => s.klienten >= 22 && s.nerven >= 50, titel: 'Fels in der Brandung', text: 'Alle versorgt und noch Nerven übrig. Wie machst du das?' },
  { wenn: s => s.jokerBenutzt >= 2, titel: 'Konvoi-Kapitän', text: 'Du weißt: Allein fährt man Tour, zusammen fährt man Konvoi.' },
  { wenn: s => s.nerven < 25, titel: 'Menschliche Springerkraft', text: 'Du bist heute drei Touren gleichzeitig gefahren. Gefühlt.' },
  { wenn: () => true, titel: 'Ganz normaler Dienstag', text: 'Also: völlig verrückt, aber du kennst das.' },
];
