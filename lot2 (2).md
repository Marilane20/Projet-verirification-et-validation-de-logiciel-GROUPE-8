# BendSkin Go — Lot 2 : dossier de conception des tests

**INF563 — Vérification et Validation de Logiciel** · Master 2 professionnel SIGL, semestre 1  
**Groupe 08** · Enseignant : Evaris Fomekong  
**Référentiel :** cahier des charges BendSkin Go, version 1.0 · **Version :** 2.0 (validée par le groupe) — 6 décembre 2026

> Fichier commun du groupe, à placer dans `docs/lot2.md`. Toute modification passe par une branche et une demande de fusion relue par un autre membre.

## Sommaire

1. [Objet et périmètre](#1-objet-et-périmètre)
2. [Formalisme commun (séance 3)](#2-formalisme-commun-séance-3)
3. [F1 — Inscription chauffeur : classes d'équivalence et valeurs limites](#3-f1--inscription-chauffeur--classes-déquivalence-et-valeurs-limites)
4. [F3 — Tarif : distance, attente, heure et fuseau](#4-f3--tarif--distance-attente-heure-et-fuseau)
5. [F4 — Éligibilité et choix du chauffeur : table de décision](#5-f4--éligibilité-et-choix-du-chauffeur--table-de-décision)
6. [F6 — Annulation et frais : table de décision](#6-f6--annulation-et-frais--table-de-décision)
7. [F5 — Cycle de vie d'une course : diagramme d'états](#7-f5--cycle-de-vie-dune-course--diagramme-détats)
8. [Couverture atteinte et traçabilité](#8-couverture-atteinte-et-traçabilité)
9. [Ambiguïtés de la spécification et décisions de conception](#9-ambiguïtés-de-la-spécification-et-décisions-de-conception)

## 1. Objet et périmètre

Ce dossier constitue le livrable du Lot 2 du projet final INF563 : la conception des tests de BendSkin Go. Il est construit à partir du seul cahier des charges version 1.0, sans référence au code source : si l'application contredit le cahier des charges, c'est un défaut de l'application. Il prépare les lots 3 (tests unitaires), 4 (tests d'API), 5 (calculs) et 9 (vérification formelle).

Conformément à l'énoncé (lot 2, séances 3 et 4), il couvre :

- les classes d'équivalence valides et invalides et les valeurs limites de chaque champ de l'inscription chauffeur (F1) ;

- les classes et limites du tarif (F3) sur la distance, l'attente et l'heure, y compris la question du fuseau horaire ;

- les tables de décision de l'éligibilité d'un chauffeur (F4) et de l'annulation (F6) ;

- le diagramme d'états d'une course (F5), avec la couverture des transitions permises et interdites ;

- pour chaque cas : données d'entrée, résultat attendu, oracle, mesure d'erreur, tolérance et justification (modèle de la séance 3).

| **Famille**              | **Technique (séance 4)**                                                     | **Exigences**                         | **Risques (lot 1)** | **Cas**           |
|--------------------------|------------------------------------------------------------------------------|---------------------------------------|---------------------|-------------------|
| F1 Inscription chauffeur | Classes d'équivalence, valeurs limites, classes usuelles par type            | EF-CHF-01 à 11, EF-AUT-01, ENF-HOR-01 | RIS-13, RIS-14, RIS-18  | 131 (+ 44 rejeux) |
| F3 Tarif                 | Classes, limites, partition des sorties, oracle de référence et différentiel | EF-TAR-01 à 09, ENF-HOR-01            | RIS-02, RIS-08, RIS-13       | 64 + 4 familles   |
| F4 Éligibilité et choix  | Table de décision réduite et exhaustive, limites                             | EF-ATT-01 à 04                        | RIS-07                 | 54                |
| F6 Annulation            | Table de décision, limites                                                   | F6 R1 à R5, EF-CYC-01                 | RIS-09            | 21                |
| F5 Cycle de vie          | Transitions d'états : états, 0-switch, 1-switch, transitions invalides       | F5, EF-CYC-01/02, EF-PAI, EF-NOT-01   | RIS-01, RIS-03 à RIS-06, RIS-10, RIS-17 | 87                |

Aucun test n'a encore été exécuté : tous les verdicts sont « à exécuter ». Les écarts éventuellement prévus ici sont des prévisions, pas des résultats observés.

## 2. Formalisme commun (séance 3)

Chaque cas suit le modèle de la séance 3 : on prépare le contexte, on exécute le système sous test g sur les données DE, puis l'oracle O compare la sortie y au résultat attendu RA à l'aide de la mesure d'erreur N et de la tolérance Tol. O accepte si N ≤ Tol.

### 2.1 Notation

| **Notation** | **Sens**                                                   | **Exemple BendSkin Go**                                              |
|--------------|------------------------------------------------------------|----------------------------------------------------------------------|
| SC           | Identifiant et objectif du cas                             | F1-T03 : un téléphone de 8 chiffres est refusé                       |
| DE           | Entrées et contexte initial (données, horloge, passerelle) | telephone = "+23768812345", autres champs nominaux                   |
| g            | Système sous test                                          | POST /api/chauffeurs, ou la fonction de tarif exportée de src/domain |
| y            | Sortie et effets observés                                  | statut HTTP, corps, état relu, débits de la passerelle               |
| RA           | Résultat attendu, tiré du cahier des charges               | 400, clé telephone dans erreurs                                      |
| O            | Prédicat d'acceptation (oracle)                            | profil O1 ci-dessous                                                 |
| N            | Mesure d'erreur                                            | 0 si conforme, 1 sinon                                               |
| Tol          | Écart maximal admis                                        | 0                                                                    |
| res          | Verdict après exécution                                    | à exécuter                                                           |

### 2.2 Profils d'oracle, mesure d'erreur et tolérance

Toutes les sorties de ce lot sont discrètes ou entières. Trois profils suffisent ; chaque tableau de cas indique celui qui s'applique.

| **Profil** | **Sortie comparée**                                                                                                        | **Mesure N**                                          | **Tol** | **Justification**                                                                                                                                                       |
|------------|----------------------------------------------------------------------------------------------------------------------------|-------------------------------------------------------|---------|-------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| O1         | Statut HTTP, état de la course, booléen (nuit, éligible), tranches, minutes, identifiant choisi, clé présente dans erreurs | 0 si toutes les propriétés du RA sont vraies, 1 sinon | 0       | Valeurs discrètes : aucun écart possible                                                                                                                                |
| O2         | Montant, frais, commission (FCFA)                                                                                          | \|y − RA\| et type entier                             | 0 FCFA  | Le FCFA n'a pas de sous-unité ; le cahier impose les arrondis                                                                                                           |
| O3         | distanceM (entier, en mètres)                                                                                              | \|y − RA\| et type entier                             | 0 m     | Le cahier prescrit l'arrondi au mètre. Une tolérance de 1 m masquerait une troncature au lieu d'un arrondi. Les coordonnées de test sont choisies loin d'une demi-unité |

Le texte des messages d'erreur n'est jamais comparé, car il n'est pas spécifié : seuls le statut et les clés de erreurs sont vérifiés. Types d'oracle utilisés : **référence** (cahier des charges et montants recalculés indépendamment du code), **différentiel** (notre propre formule de haversine, R = 6 371 000 m, comparée à l'API), **propriété** (symétrie de la distance), **implicite** (aucune réponse 500), ce dernier seulement là où le cahier ne fixe pas le statut.

### 2.3 Verdicts

| **Verdict** | **Signification**                                                                                                                       |
|-------------|-----------------------------------------------------------------------------------------------------------------------------------------|
| PASS        | L'oracle accepte, ou l'erreur attendue se produit (par exemple 422 « distance hors zone », ou l'exception hors zone d'un test unitaire) |
| FAIL        | L'oracle rejette la sortie : défaut probable du système                                                                                 |
| ERROR       | Exception imprévue : défaut du système ou du test                                                                                       |
| INCONCLUSIF | Environnement défaillant (base, réseau, horloge non appliquée) : on ne conclut pas                                                      |

Un FAIL est rejoué avant d'être qualifié ; s'il ne se reproduit pas, on recherche un problème d'environnement. Un défaut confirmé donne lieu à un test préfixé ANO- et à un rapport d'anomalie (lot 11). Les erreurs d'infrastructure ne sont jamais comptées comme des défauts du produit.

### 2.4 Contexte fixe et jeu de données nominal

Avant chaque cas : POST /api/test/reset, horloge fixée par l'en-tête X-Test-Now, passerelle réglée par POST /api/test/passerelle (mode ok sauf mention). L'application est lancée avec TEST_MODE=1.

- **Horloge de référence :** X-Test-Now: 2026-11-23T10:00:00+01:00 (09:00 UTC). C'est la date de l'exemple d'EF-CHF-06. L'année courante à Douala est 2026, donc les bornes de l'année de la moto sont \[2017 ; 2026\].

- **Une seule classe invalide par cas :** tous les autres champs gardent leur valeur nominale, pour savoir quel champ cause le refus. Seuls les cas d'agrégation F1-X03 et F1-X04 font exception.

| **Champ**     | **Valeur nominale**        | **Justification**                                                              |
|---------------|----------------------------|--------------------------------------------------------------------------------|
| nom           | Paul Ngô                   | Exemple valide du cahier ; contient un accent et une espace                    |
| telephone     | +237688123456              | Format valide, premier chiffre 6, numéro libre (aucun compte de démonstration) |
| motDePasse    | motdepasse1                | 11 caractères, loin de la limite de 8                                          |
| permis        | LT1234567                  | Exemple du cahier                                                              |
| plaque        | LT 123 AB                  | Exemple du cahier                                                              |
| dateNaissance | 1990-05-15                 | 36 ans, loin de la limite de 21 ans                                            |
| anneeMoto     | 2022                       | Entier à l'intérieur de \[2017 ; 2026\]                                        |
| position      | {lat: 4.0511, lon: 9.7679} | Point de Douala                                                                |

Les valeurs nominales sont choisies à l'intérieur des classes, et non sur une limite : un cas nominal ne doit pas tester une frontière à son insu.

## 3. F1 — Inscription chauffeur : classes d'équivalence et valeurs limites

**Technique (séance 4) :** classes d'équivalence valides et invalides, puis analyse des valeurs limites à 3 valeurs (la limite et ses deux voisines). Pour chaque champ on ajoute les classes usuelles de son type (null, absent, mauvais type, chaîne vide, caractères accentués, dates impossibles, année bissextile). Les classes sont construites dans l'ordre absence et type, puis format ou longueur, puis contenu, afin qu'elles forment une partition sans chevauchement.

**g** = POST /api/chauffeurs. **Oracle O1, Tol = 0.** RA « V » = 201 et corps contenant un id. RA « I » = 400, corps {erreur, erreurs} et champ testé présent comme clé de erreurs (EF-CHF-09).

### 3.1 Classes et limites par champ

| **Champ (exigence)**   | **Classes valides**                                                                                                     | **Classes invalides**                                                                                                                                     | **Valeurs limites**                                             |
|------------------------|-------------------------------------------------------------------------------------------------------------------------|-----------------------------------------------------------------------------------------------------------------------------------------------------------|-----------------------------------------------------------------|
| nom (CHF-01)           | 2 à 50 caractères commençant par une lettre : ASCII ; lettres accentuées (é, ô, ç) ; espace, tiret, apostrophe internes | vide ; longueur 1 ou \> 50 ; initiale non lettre (chiffre, tiret, espace) ; caractère interdit (chiffre interne, @, balise HTML) ; nombre ; null ; absent | 1 / 2 / 3 et 49 / 50 / 51 caractères                            |
| telephone (CHF-02)     | « +237 » + 9 chiffres, 1er chiffre 6 ; idem 1er chiffre 2                                                               | 8 ou 10 chiffres ; 1er chiffre 5 ou 7 ; indicatif +236 ; sans « + » ; sans indicatif ; 00237 ; espace ; lettre ; vide ; nombre ; null ; absent            | 8 / 9 / 10 chiffres                                             |
| motDePasse (CHF-03)    | chaîne de 8 caractères ou plus, sans règle de complexité                                                                | 0 à 7 caractères ; nombre ; null ; absent                                                                                                                 | 7 / 8 / 9 caractères                                            |
| permis (CHF-04)        | 2 majuscules + 7 chiffres                                                                                               | 1 ou 3 lettres ; 6 ou 8 chiffres ; minuscules ; lettre parmi les chiffres ; espace ; vide ; nombre ; null ; absent                                        | 1 / 2 / 3 lettres ; 6 / 7 / 8 chiffres                          |
| plaque (CHF-05)        | AA 999 AA (9 car.) ; AA 9999 AA (10 car.)                                                                               | 2, 5, 6, 7 chiffres ; minuscules ; 1 ou 3 lettres ; espace manquante ou doublée ; vide ; nombre ; null ; absent                                           | 2 / 3 / 4 / 5 chiffres ; longueurs 11 / 12 / 13                 |
| dateNaissance (CHF-06) | date réelle AAAA-MM-JJ, 21 ans révolus à Douala (dont 29 février d'une année bissextile)                                | moins de 21 ans ; date future ; date impossible ; autre format ; vide ; nombre ; null ; absent                                                            | 2005-11-22 / 23 / 24 ; minuit à Douala                          |
| anneeMoto (CHF-07)     | entier dans \[année Douala − 9 ; année Douala\] = \[2017 ; 2026\]                                                       | \< 2017 ; \> 2026 ; décimal ; chaîne ; null ; absent                                                                                                      | 2016 / 2017 / 2018 et 2025 / 2026 / 2027 ; 31 décembre à minuit |
| position (CHF-08)      | lat ∈ \[−90 ; 90\] et lon ∈ \[−180 ; 180\], bornes incluses                                                             | composante hors bornes, chaîne, null, absente ; objet null, chaîne ou absent                                                                              | ±90 et ±180 et leurs voisins à δ = 10⁻⁶ degré                   |

Les longueurs de nom sont comptées en caractères normalisés NFC (un « é » vaut un caractère). Les limites testées en ASCII ne dépendent d'aucune convention de comptage ; F1-N08 vérifie la même limite avec des accents.

### 3.2 Cas de test par champ

#### Nom (EF-CHF-01)

| **Id** | **DE (champ remplacé)**      | **RA** | **Classe ou limite visée** |
|--------|------------------------------|--------|----------------------------|
| F1-N01 | ""                           | I      | vide                       |
| F1-N02 | "A" (1 caractère)            | I      | limite basse − 1           |
| F1-N03 | "Ab" (2)                     | V      | limite basse               |
| F1-N04 | "Abc" (3)                    | V      | limite basse + 1           |
| F1-N05 | "A" répété 49 fois           | V      | limite haute − 1           |
| F1-N06 | "A" répété 50 fois           | V      | limite haute               |
| F1-N07 | "A" répété 51 fois           | I      | limite haute + 1           |
| F1-N08 | 50 lettres NFC dont 10 « é » | V      | limite haute avec accents  |
| F1-N09 | "Hervé N'Diaye"              | V      | accent, espace, apostrophe |
| F1-N10 | "Jean-Paul"                  | V      | tiret                      |
| F1-N11 | "François Ngô"               | V      | ç et ô                     |
| F1-N12 | "1Paul"                      | I      | initiale chiffre           |
| F1-N13 | "-Paul"                      | I      | initiale séparateur        |
| F1-N14 | " Paul"                      | I      | initiale espace            |
| F1-N15 | "Paul2"                      | I      | chiffre interne            |
| F1-N16 | "Paul@Ngo"                   | I      | symbole interdit           |
| F1-N17 | "\<b\>Paul\</b\>"            | I      | balise HTML                |
| F1-N18 | 12345 (nombre)               | I      | mauvais type               |
| F1-N19 | null                         | I      | null                       |
| F1-N20 | champ absent                 | I      | champ obligatoire          |

#### Téléphone (EF-CHF-02)

| **Id** | **DE (champ remplacé)** | **RA** | **Classe ou limite visée** |
|--------|-------------------------|--------|----------------------------|
| F1-T01 | "+237688123456"         | V      | 9 chiffres, 1er chiffre 6  |
| F1-T02 | "+237233123456"         | V      | 1er chiffre 2              |
| F1-T03 | "+23768812345"          | I      | 8 chiffres                 |
| F1-T04 | "+2376881234567"        | I      | 10 chiffres                |
| F1-T05 | "+237788123456"         | I      | 1er chiffre 7              |
| F1-T06 | "+237588123456"         | I      | 1er chiffre 5              |
| F1-T07 | "+236688123456"         | I      | mauvais indicatif          |
| F1-T08 | "237688123456"          | I      | « + » absent               |
| F1-T09 | "688123456"             | I      | sans indicatif             |
| F1-T10 | "00237688123456"        | I      | indicatif 00237            |
| F1-T11 | "+237 688123456"        | I      | espace                     |
| F1-T12 | "+23768812345A"         | I      | lettre                     |
| F1-T13 | ""                      | I      | vide                       |
| F1-T14 | 237688123456 (nombre)   | I      | mauvais type               |
| F1-T15 | null                    | I      | null                       |
| F1-T16 | champ absent            | I      | champ obligatoire          |

#### Mot de passe (EF-CHF-03)

| **Id** | **DE (champ remplacé)**         | **RA** | **Classe ou limite visée** |
|--------|---------------------------------|--------|----------------------------|
| F1-M01 | ""                              | I      | vide                       |
| F1-M02 | "abcdefg" (7)                   | I      | limite − 1                 |
| F1-M03 | "abcdefgh" (8)                  | V      | limite                     |
| F1-M04 | "abcdefghi" (9)                 | V      | limite + 1                 |
| F1-M05 | "12345678" (chaîne de chiffres) | V      | aucune complexité exigée   |
| F1-M06 | 12345678 (nombre)               | I      | mauvais type               |
| F1-M07 | null                            | I      | null                       |
| F1-M08 | champ absent                    | I      | champ obligatoire          |

#### Permis (EF-CHF-04)

| **Id** | **DE (champ remplacé)** | **RA** | **Classe ou limite visée** |
|--------|-------------------------|--------|----------------------------|
| F1-P01 | "LT1234567"             | V      | format nominal             |
| F1-P02 | "L1234567"              | I      | 1 lettre                   |
| F1-P03 | "LTA1234567"            | I      | 3 lettres                  |
| F1-P04 | "LT123456"              | I      | 6 chiffres                 |
| F1-P05 | "LT12345678"            | I      | 8 chiffres                 |
| F1-P06 | "lt1234567"             | I      | minuscules                 |
| F1-P07 | "LT123A567"             | I      | lettre parmi les chiffres  |
| F1-P08 | "LT 1234567"            | I      | espace                     |
| F1-P09 | ""                      | I      | vide                       |
| F1-P10 | 123456789 (nombre)      | I      | mauvais type               |
| F1-P11 | null                    | I      | null                       |
| F1-P12 | champ absent            | I      | champ obligatoire          |

#### Plaque (EF-CHF-05)

| **Id** | **DE (champ remplacé)** | **RA** | **Classe ou limite visée** |
|--------|-------------------------|--------|----------------------------|
| F1-L01 | "LT 123 AB"             | V      | 3 chiffres                 |
| F1-L02 | "CE 4567 CD"            | V      | 4 chiffres                 |
| F1-L03 | "LT 12 AB"              | I      | 2 chiffres                 |
| F1-L04 | "LT 12345 AB"           | I      | 5 chiffres, 11 caractères  |
| F1-L05 | "LT 123456 AB"          | I      | 6 chiffres, 12 caractères  |
| F1-L06 | "LT 1234567 AB"         | I      | 7 chiffres, 13 caractères  |
| F1-L07 | "lt 123 AB"             | I      | minuscules au début        |
| F1-L08 | "LT 123 ab"             | I      | minuscules à la fin        |
| F1-L09 | "L 123 AB"              | I      | 1 lettre au début          |
| F1-L10 | "LT 123 A"              | I      | 1 lettre à la fin          |
| F1-L11 | "LT 123 ABC"            | I      | 3 lettres à la fin         |
| F1-L12 | "LT123AB"               | I      | sans espaces               |
| F1-L13 | "LT123 AB"              | I      | une espace manquante       |
| F1-L14 | "LT 123 AB"             | I      | espace doublée             |
| F1-L15 | ""                      | I      | vide                       |
| F1-L16 | 123 (nombre)            | I      | mauvais type               |
| F1-L17 | null                    | I      | null                       |
| F1-L18 | champ absent            | I      | champ obligatoire          |

La limite de 12 caractères ne peut pas être atteinte par une plaque au bon format (10 caractères au plus) : F1-L04 à L06 couvrent les longueurs 11, 12 et 13, toutes refusées pour leur format.

#### Date de naissance (EF-CHF-06), horloge au 23/11/2026 à Douala

| **Id** | **DE (champ remplacé)** | **RA** | **Classe ou limite visée**            |
|--------|-------------------------|--------|---------------------------------------|
| F1-D01 | "2005-11-22"            | V      | 21 ans et 1 jour                      |
| F1-D02 | "2005-11-23"            | V      | 21 ans le jour même                   |
| F1-D03 | "2005-11-24"            | I      | veille des 21 ans (exemple du cahier) |
| F1-D04 | "2004-02-29"            | V      | 29 février d'une année bissextile     |
| F1-D05 | "2003-02-29"            | I      | 29 février d'une année non bissextile |
| F1-D06 | "2005-02-30"            | I      | jour inexistant                       |
| F1-D07 | "2000-13-15"            | I      | mois inexistant                       |
| F1-D08 | "15/05/1990"            | I      | autre format                          |
| F1-D09 | "2027-01-01"            | I      | date future                           |
| F1-D10 | ""                      | I      | vide                                  |
| F1-D11 | 19900515 (nombre)       | I      | mauvais type                          |
| F1-D12 | null                    | I      | null                                  |
| F1-D13 | champ absent            | I      | champ obligatoire                     |

#### Année de la moto (EF-CHF-07), année courante 2026

| **Id** | **DE (champ remplacé)** | **RA** | **Classe ou limite visée** |
|--------|-------------------------|--------|----------------------------|
| F1-A01 | 2016                    | I      | limite basse − 1           |
| F1-A02 | 2017                    | V      | limite basse               |
| F1-A03 | 2018                    | V      | limite basse + 1           |
| F1-A04 | 2025                    | V      | limite haute − 1           |
| F1-A05 | 2026                    | V      | limite haute               |
| F1-A06 | 2027                    | I      | limite haute + 1           |
| F1-A07 | 2020.5                  | I      | non entier                 |
| F1-A08 | "2020"                  | I      | chaîne                     |
| F1-A09 | null                    | I      | null                       |
| F1-A10 | champ absent            | I      | champ obligatoire          |

#### Position (EF-CHF-08)

Une seule composante change, l'autre reste nominale. Le pas δ = 10⁻⁶ degré est un choix de données (voisin le plus proche qui reste distinct en double précision), pas une tolérance.

| **Id**           | **DE**                                                                     | **RA**                    | **Classe ou limite visée** |
|------------------|----------------------------------------------------------------------------|---------------------------|----------------------------|
| F1-LAT01 à LAT07 | lat = −90.000001 / −90 / −89.999999 / 0 / 89.999999 / 90 / 90.000001       | I / V / V / V / V / V / I | bornes à 3 valeurs         |
| F1-LAT08 à LAT10 | lat = "4" / null / absente                                                 | I                         | type, null, absence        |
| F1-LON01 à LON07 | lon = −180.000001 / −180 / −179.999999 / 0 / 179.999999 / 180 / 180.000001 | I / V / V / V / V / V / I | bornes à 3 valeurs         |
| F1-LON08 à LON10 | lon = "4" / null / absente                                                 | I                         | type, null, absence        |
| F1-POS01 à POS03 | position = null / "GPS" / absente                                          | I                         | objet invalide             |

Pour la position, l'oracle accepte la clé position ou une clé désignant la composante (position.lat) : le cahier ne fixe pas la forme d'une clé imbriquée.

### 3.3 Frontières de minuit à Douala (ENF-HOR-01)

Ces cas visent le défaut d'un serveur qui utiliserait la date UTC au lieu de la date de Douala. Chacun est rejoué avec le serveur lancé sous TZ=UTC, TZ=Africa/Douala et TZ=America/New_York : la décision ne doit pas changer.

| **Id** | **DE**                                                     | **Instant à Douala**                           | **RA**            |
|--------|------------------------------------------------------------|------------------------------------------------|-------------------|
| F1-H01 | dateNaissance 2005-11-24 ; X-Test-Now 2026-11-23T22:59:59Z | 23/11 à 23:59:59                               | 400 dateNaissance |
| F1-H02 | dateNaissance 2005-11-24 ; X-Test-Now 2026-11-23T23:00:00Z | 24/11 à 00:00:00 (encore le 23 en UTC)         | 201               |
| F1-H03 | anneeMoto 2017 ; X-Test-Now 2026-12-31T22:59:59Z           | 31/12/2026 à 23:59:59                          | 201               |
| F1-H04 | anneeMoto 2017 ; X-Test-Now 2026-12-31T23:00:00Z           | 01/01/2027 à 00:00:00 ; bornes \[2018 ; 2027\] | 400 anneeMoto     |
| F1-H05 | anneeMoto 2027 ; X-Test-Now 2026-12-31T23:00:00Z           | 01/01/2027 à 00:00:00                          | 201               |
| F1-H06 | anneeMoto 2027 ; X-Test-Now 2026-12-31T22:59:59Z           | 31/12/2026 à 23:59:59                          | 400 anneeMoto     |

### 3.4 Règles transversales

| **Id** | **Exigence** | **DE**                                               | **RA**                                                                    | **Justification**                                       |
|--------|--------------|------------------------------------------------------|---------------------------------------------------------------------------|---------------------------------------------------------|
| F1-X01 | CHF-10       | telephone +237699000001 (chauffeur de démonstration) | 409                                                                       | Unicité entre chauffeurs                                |
| F1-X02 | CHF-10       | telephone +237677000001 (passagère de démonstration) | 409                                                                       | « par tout compte » : un compte passager suffit         |
| F1-X03 | CHF-09       | nom "A" et motDePasse "abcdefg"                      | 400 ; erreurs contient nom ET motDePasse                                  | Toutes les erreurs listées, pas seulement la première   |
| F1-X04 | CHF-09       | les 8 champs invalides à la fois                     | 400 ; erreurs contient les 8 clés                                         | Même règle, cas extrême                                 |
| F1-X05 | CHF-11       | jeu nominal, puis GET /api/chauffeurs/:id            | 201 {id} ; disponible, non suspendu, sans note, 0 course, 0 avertissement | Oracle sur l'état créé, pas seulement sur le statut 201 |

### 3.5 Rejeu sur l'inscription passager (EF-AUT-01)

POST /api/auth/inscription {nom, telephone, motDePasse} applique les mêmes règles que EF-CHF-01 à 03. Les cas F1-N01 à N20, F1-T01 à T16, F1-M01 à M08, F1-X01 et F1-X02 y sont rejoués avec le même résultat attendu (201, 400 ou 409), sous les identifiants F1-AUT-N01, F1-AUT-T01, etc.

## 4. F3 — Tarif : distance, attente, heure et fuseau

**Technique (séance 4) :** classes et limites sur les trois entrées (distance, attente, heure) et sur les coordonnées, complétées par une partition des **sorties** (montant au minimum ou au-dessus, arrondi nécessaire ou déjà exact). **g** = POST /api/estimations ; au niveau unitaire, la fonction de tarif exportée de src/domain, une fois son contrat identifié.

### 4.1 Oracle de référence

Le montant attendu se calcule à partir des seules exigences EF-TAR-03 à 07 (⌈x⌉ = arrondi à l'entier supérieur) :

```text
T  = 0 si d ≤ 1 000 m, sinon ⌈(d − 1 000) / 500⌉
M  = 0 si a ≤ 180 s, sinon ⌈(a − 180) / 60⌉
S  = 300 + 75·T + 25·M
S′ = 130·S / 100 si nuit (heure de Douala ≥ 22 h ou < 6 h), sinon S
montant = max(500, 25·⌈S′ / 25⌉)
```

Pour éviter toute erreur d'arrondi flottant dans l'oracle, le montant de nuit est calculé en entiers : 25 × ⌈130 S / 2 500⌉, puis le minimum. On vérifie toutes les propriétés de EF-TAR-09 : statut 200, distanceM (O3), montant (O2), detail.tranches, detail.minutesAttente et detail.nuit (O1). Tol = 0 partout. Les montants de ce chapitre ont été recalculés par un script indépendant du code et contrôlés sur les quatre exemples du cahier (600, 500, 625 et 800 FCFA).

### 4.2 Coordonnées manufacturées

Pour obtenir une distance estimée d voulue (solution manufacturée) : départ {lat: 4, lon: 9}, arrivée {lat: 4 + d / (1,25 × 6 371 000) × 180 / π, lon: 9}, latitude gardée à 9 décimales. Sur un même méridien, la distance haversine vaut R × \|Δφ\| : la distance estimée arrondie vaut donc d, sans appeler l'application. Exemples vérifiés : 1 000 m → lat 4.007194573 (1 000,00002 m) ; 1 001 m → 4.007201767 ; 2 600 m → 4.018705889 ; 30 000 m → 4.215837185 ; 30 001 m → 4.215844380. Toutes ces valeurs sont loin d'une demi-unité, ce qui justifie Tol = 0 m.

### 4.3 Distance

Attente 0, heure 2026-11-23T12:00:00+01:00 (jour). Chaque cas se joue au niveau unitaire (distance en mètres) et par l'API (coordonnées de 4.2). RA : 200, distanceM = d, tranches T, minutesAttente 0, nuit faux, montant ci-dessous. Profils O1, O2, O3.

| **Id** | **d (m)** | **T** | **Montant (FCFA)**                                                 | **Limite visée**                     |
|--------|-----------|-------|--------------------------------------------------------------------|--------------------------------------|
| F3-D01 | 0         | 0     | 500                                                                | points identiques, minimum           |
| F3-D02 | 1         | 0     | 500                                                                | première distance positive           |
| F3-D03 | 800       | 0     | 500                                                                | exemple du cahier                    |
| F3-D04 | 999       | 0     | 500                                                                | prise en charge − 1                  |
| F3-D05 | 1 000     | 0     | 500                                                                | fin de la prise en charge            |
| F3-D06 | 1 001     | 1     | 500                                                                | 1re tranche entamée                  |
| F3-D07 | 1 499     | 1     | 500                                                                | fin de tranche 1 − 1                 |
| F3-D08 | 1 500     | 1     | 500                                                                | fin de tranche 1                     |
| F3-D09 | 1 501     | 2     | 500                                                                | 2e tranche entamée                   |
| F3-D10 | 1 999     | 2     | 500                                                                | fin de tranche 2 − 1                 |
| F3-D11 | 2 000     | 2     | 500                                                                | dernier montant au minimum           |
| F3-D12 | 2 001     | 3     | 525                                                                | premier montant au-dessus du minimum |
| F3-D13 | 2 499     | 3     | 525                                                                | fin de tranche 3 − 1                 |
| F3-D14 | 2 500     | 3     | 525                                                                | fin de tranche 3                     |
| F3-D15 | 2 501     | 4     | 600                                                                | 4e tranche entamée                   |
| F3-D16 | 2 600     | 4     | 600                                                                | exemple du cahier                    |
| F3-D17 | 29 999    | 58    | 4 650                                                              | plafond − 1                          |
| F3-D18 | 30 000    | 58    | 4 650                                                              | plafond inclus                       |
| F3-D19 | 30 001    | —     | 422 « distance hors zone » (exception attendue au niveau unitaire) | plafond + 1                          |

F3-D06 à D11 donnent tous 500 FCFA à cause du minimum : l'oracle porte donc d'abord sur detail.tranches, sinon un défaut de calcul des tranches resterait invisible.

**Famille paramétrée F3-DK(k, δ)** : d = 1 000 + 500 k + δ, k de 0 à 58, δ ∈ {−1, 0, +1}, d ≤ 30 000. T = k si δ ≤ 0, k + 1 si δ = +1 ; montant par la formule de 4.1. Elle couvre chaque changement de tranche, y compris ceux masqués par le minimum ; le tableau en donne des exemples explicites, les doublons étant supprimés à l'implémentation (test.each).

### 4.4 Attente

Distance 2 600 m, de jour. RA des cas valides : 200, distanceM 2 600, tranches 4, nuit faux, minutesAttente et montant ci-dessous. Cas invalides : 400 (EF-TAR-08), profil O1.

| **Id** | **attenteSec**   | **M** | **Montant (FCFA)** | **Limite visée**          |
|--------|------------------|-------|--------------------|---------------------------|
| F3-A01 | −1               | —     | 400                | entier négatif            |
| F3-A02 | 0                | 0     | 600                | borne basse               |
| F3-A03 | 1                | 0     | 600                | intérieur de la franchise |
| F3-A04 | 179              | 0     | 600                | franchise − 1             |
| F3-A05 | 180              | 0     | 600                | fin de la franchise       |
| F3-A06 | 181              | 1     | 625                | 1re minute entamée        |
| F3-A07 | 239              | 1     | 625                | fin de minute 1 − 1       |
| F3-A08 | 240              | 1     | 625                | fin de minute 1           |
| F3-A09 | 241              | 2     | 650                | 2e minute entamée         |
| F3-A10 | 299              | 2     | 650                | fin de minute 2 − 1       |
| F3-A11 | 300              | 2     | 650                | fin de minute 2           |
| F3-A12 | 301              | 3     | 675                | 3e minute entamée         |
| F3-A13 | 180.5            | —     | 400                | non entier                |
| F3-A14 | "180"            | —     | 400                | chaîne                    |
| F3-A15 | null             | —     | 400                | null                      |
| F3-A16 | absente          | 0     | 600                | valeur par défaut 0       |
| F3-A17 | 240 avec 2 900 m | 1     | 625                | exemple du cahier         |

**Famille paramétrée F3-AK(k, δ)** : attenteSec = 180 + 60 k + δ, δ ∈ {−1, 0, +1} ; M = k si δ ≤ 0, k + 1 sinon ; montant = 600 + 25 M. Le cahier ne fixe pas d'attente maximale : on retient k = 0, 1, 2, 10 et 60 (par exemple 780 s → 10 minutes → 850 FCFA), sans prétendre à l'exhaustivité.

### 4.5 Heure et fuseau horaire

Distance 2 600 m, attente 0. Le test vérifie l'heure de Douala correspondant à l'instant fourni, et non l'heure configurée sur la machine. RA : 200, tranches 4, minutesAttente 0, nuit et montant ci-dessous. Les cas H01 à H15 sont rejoués avec le serveur sous TZ=UTC, TZ=Africa/Douala et TZ=America/New_York, à instant identique : le résultat ne doit pas changer (ENF-HOR-01).

| **Id** | **heure envoyée**                              | **Heure à Douala** | **Nuit** | **Montant**                                               |
|--------|------------------------------------------------|--------------------|----------|-----------------------------------------------------------|
| F3-H01 | 2026-11-24T00:00:00+01:00                      | 00:00:00           | vrai     | 800                                                       |
| F3-H02 | 2026-11-24T05:59:59+01:00                      | 05:59:59           | vrai     | 800                                                       |
| F3-H03 | 2026-11-24T06:00:00+01:00                      | 06:00:00           | faux     | 600                                                       |
| F3-H04 | 2026-11-24T06:00:01+01:00                      | 06:00:01           | faux     | 600                                                       |
| F3-H05 | 2026-11-23T12:00:00+01:00                      | 12:00:00           | faux     | 600                                                       |
| F3-H06 | 2026-11-23T21:59:59+01:00                      | 21:59:59           | faux     | 600                                                       |
| F3-H07 | 2026-11-23T22:00:00+01:00                      | 22:00:00           | vrai     | 800 (exemple du cahier : 780 arrondi)                     |
| F3-H08 | 2026-11-23T22:00:01+01:00                      | 22:00:01           | vrai     | 800                                                       |
| F3-H09 | 2026-11-23T23:59:59+01:00                      | 23:59:59           | vrai     | 800                                                       |
| F3-H10 | 2026-11-23T20:59:59Z                           | 21:59:59           | faux     | 600                                                       |
| F3-H11 | 2026-11-23T21:00:00Z                           | 22:00:00           | vrai     | 800                                                       |
| F3-H12 | 2026-11-24T04:59:59Z                           | 05:59:59           | vrai     | 800                                                       |
| F3-H13 | 2026-11-24T05:00:00Z                           | 06:00:00           | faux     | 600                                                       |
| F3-H14 | 2026-11-23T23:00:00+02:00                      | 22:00:00           | vrai     | 800                                                       |
| F3-H15 | absente ; X-Test-Now 2026-11-23T22:30:00+01:00 | 22:30:00           | vrai     | 800                                                       |
| F3-H16 | absente ; X-Test-Now 2026-11-23T10:00:00+01:00 | 10:00:00           | faux     | 600                                                       |
| F3-H17 | "invalide" (non ISO 8601)                      | —                  | —        | aucune réponse 500 (oracle implicite) ; statut non imposé |

F3-H17 est exploratoire : EF-TAR-08 ne cite que les coordonnées et l'attente comme causes de 400, donc un refus comme un calcul sur l'heure courante serait conforme (ambiguïté A6). Ce cas ne peut pas conclure à un défaut.

### 4.6 Nuit, minimum et arrondis : partition des sorties

De jour, le sous-total est toujours un multiple de 25 (300 + 75 T + 25 M) : l'arrondi au multiple de 25 ne joue que la nuit. Les cas suivants couvrent les classes de sortie : minimum appliqué après majoration, arrondi nécessaire, majoration déjà multiple de 25, montant maximal. Heure 2026-11-23T23:00:00+01:00, profil O2.

| **Id** | **Données**    | **Calcul**                  | **Montant attendu** | **Classe de sortie**             |
|--------|----------------|-----------------------------|---------------------|----------------------------------|
| F3-N01 | 800 m, 0 s     | 300 × 1,3 = 390 → 400       | 500                 | minimum après majoration         |
| F3-N02 | 1 001 m, 0 s   | 375 × 1,3 = 487,5 → 500     | 500                 | arrondi qui tombe sur le minimum |
| F3-N03 | 2 001 m, 0 s   | 525 × 1,3 = 682,5 → 700     | 700                 | arrondi nécessaire               |
| F3-N04 | 2 900 m, 240 s | 625 × 1,3 = 812,5 → 825     | 825                 | attente et nuit combinées        |
| F3-N05 | 2 000 m, 300 s | 500 × 1,3 = 650             | 650                 | majoration déjà multiple de 25   |
| F3-N06 | 30 000 m, 0 s  | 4 650 × 1,3 = 6 045 → 6 050 | 6 050               | montant maximal sans attente     |

### 4.7 Coordonnées, oracle différentiel et symétrie

Oracle différentiel : notre propre haversine (R = 6 371 000 m) × 1,25, arrondie au mètre. La valeur avant arrondi est donnée pour montrer qu'elle est loin d'une demi-unité (Tol = 0 m). Départ (4.0511 ; 9.7679), de jour, attente 0.

| **Id** | **Arrivée**                          | **Référence avant arrondi** | **distanceM attendue** | **Montant**         | **Ce qui est vérifié**                                    |
|--------|--------------------------------------|-----------------------------|------------------------|---------------------|-----------------------------------------------------------|
| F3-G01 | (4.0711 ; 9.7679)                    | 2 779,87 m                  | 2 780                  | 600                 | haversine, détour 1,25, format EF-TAR-09                  |
| F3-G02 | (4.25 ; 9.7679)                      | 27 645,84 m                 | 27 646                 | 4 350 (54 tranches) | grande distance sous le plafond                           |
| F3-G03 | (4.3 ; 9.7679)                       | 34 595,52 m                 | —                      | 422                 | plafond dépassé après détour                              |
| F3-G04 | identique au départ                  | 0 m                         | 0                      | 500                 | distance nulle (EF-TAR-01)                                |
| F3-G05 | départ et arrivée de F3-D16 inversés | 2 600 m                     | 2 600                  | 600                 | symétrie (EF-TAR-01), contrôlée contre la valeur attendue |

**Famille paramétrée F3-C(P, c, v)** : P ∈ {depart, arrivee}, c ∈ {lat, lon}, b = 90 ou 180, δ = 10⁻⁶ degré ; une seule composante invalide par cas. **F3-CX(P, v)** : point P absent, null ou chaîne, l'autre nominal → 400.

| **Valeurs v**                                                     | **RA**                        | **Profil** |
|-------------------------------------------------------------------|-------------------------------|------------|
| −b − δ ; b + δ                                                    | 400                           | O1         |
| −b ; −b + δ ; 0 ; b − δ ; b (l'autre point identique, donc d = 0) | 200, distanceM 0, montant 500 | O1, O2, O3 |
| "4" ; null ; composante absente                                   | 400                           | O1         |

## 5. F4 — Éligibilité et choix du chauffeur : table de décision

**Technique (séance 4) :** table de décision (une règle = au moins un cas), combinée aux valeurs limites sur le rayon de 3 000 m, la note de 4,0 et le seuil de 10 courses. **Oracle O1, Tol = 0** : éligible oui ou non, identifiant choisi, statut, état.

**Règle (EF-ATT-01) :** E = C1 ∧ C2 ∧ C3 ∧ (C4 ∨ C5).

| **Condition**   | **Vrai**                     | **Faux**            | **Valeurs concrètes (vrai / faux)** |
|-----------------|------------------------------|---------------------|-------------------------------------|
| C1 disponible   | disponible = true            | disponible = false  | true / false                        |
| C2 non suspendu | suspendu = false             | suspendu = true     | false / true                        |
| C3 assez proche | distance au départ ≤ 3 000 m | \> 3 000 m          | 2 000 m / 4 000 m                   |
| C4 bien noté    | note moyenne ≥ 4,0           | \< 4,0 ou sans note | 4,5 / 3,5                           |
| C5 nouveau      | moins de 10 courses          | 10 courses ou plus  | 9 / 10                              |

La distance est la distance haversine brute au point de départ, sans le coefficient de détour 1,25 que le cahier réserve à l'estimation (point à confirmer, ambiguïté A9). Les valeurs concrètes de la table exhaustive sont choisies loin des limites pour isoler la logique ; les limites ont leurs propres cas (5.3).

### 5.1 Table de décision réduite

« – » signifie indifférent : le résultat est déjà décidé par une autre condition.

| **Condition / action** | **R1**  | **R2**  | **R3**  | **R4**  | **R5**  | **R6**  |
|------------------------|---------|---------|---------|---------|---------|---------|
| C1 disponible          | F       | V       | V       | V       | V       | V       |
| C2 non suspendu        | –       | F       | V       | V       | V       | V       |
| C3 ≤ 3 000 m           | –       | –       | F       | V       | V       | V       |
| C4 note ≥ 4,0          | –       | –       | –       | V       | F       | F       |
| C5 \< 10 courses       | –       | –       | –       | –       | V       | F       |
| **Éligible**           | **non** | **non** | **non** | **oui** | **oui** | **non** |
| Combinaisons couvertes | 16      | 8       | 4       | 2       | 1       | 1       |

Les six règles couvrent les 32 combinaisons sans chevauchement (16 + 8 + 4 + 2 + 1 + 1). R5 illustre le rôle du « ou » : un chauffeur mal noté reste éligible tant qu'il a effectué moins de 10 courses.

### 5.2 Table exhaustive (32 cas)

Chaque ligne est une combinaison unique, avec les valeurs concrètes ci-dessus. Par l'API : une course DEMANDEE, son passager et un seul candidat contrôlé ; RA = 200 et attribution à ce candidat si éligible, sinon 409 et course DEMANDEE. Si un profil (note, nombre de courses) ne peut pas être créé par les interfaces autorisées, le cas se joue sur le prédicat exporté de src/domain, ou il est déclaré bloqué.

| **Id** | **C1** | **C2** | **C3** | **C4** | **C5** | **Éligible** | **Règle** |
|--------|--------|--------|--------|--------|--------|--------------|-----------|
| F4-T01 | V      | V      | V      | V      | V      | oui          | R4        |
| F4-T02 | V      | V      | V      | V      | F      | oui          | R4        |
| F4-T03 | V      | V      | V      | F      | V      | oui          | R5        |
| F4-T04 | V      | V      | V      | F      | F      | non          | R6        |
| F4-T05 | V      | V      | F      | V      | V      | non          | R3        |
| F4-T06 | V      | V      | F      | V      | F      | non          | R3        |
| F4-T07 | V      | V      | F      | F      | V      | non          | R3        |
| F4-T08 | V      | V      | F      | F      | F      | non          | R3        |
| F4-T09 | V      | F      | V      | V      | V      | non          | R2        |
| F4-T10 | V      | F      | V      | V      | F      | non          | R2        |
| F4-T11 | V      | F      | V      | F      | V      | non          | R2        |
| F4-T12 | V      | F      | V      | F      | F      | non          | R2        |
| F4-T13 | V      | F      | F      | V      | V      | non          | R2        |
| F4-T14 | V      | F      | F      | V      | F      | non          | R2        |
| F4-T15 | V      | F      | F      | F      | V      | non          | R2        |
| F4-T16 | V      | F      | F      | F      | F      | non          | R2        |
| F4-T17 | F      | V      | V      | V      | V      | non          | R1        |
| F4-T18 | F      | V      | V      | V      | F      | non          | R1        |
| F4-T19 | F      | V      | V      | F      | V      | non          | R1        |
| F4-T20 | F      | V      | V      | F      | F      | non          | R1        |
| F4-T21 | F      | V      | F      | V      | V      | non          | R1        |
| F4-T22 | F      | V      | F      | V      | F      | non          | R1        |
| F4-T23 | F      | V      | F      | F      | V      | non          | R1        |
| F4-T24 | F      | V      | F      | F      | F      | non          | R1        |
| F4-T25 | F      | F      | V      | V      | V      | non          | R1        |
| F4-T26 | F      | F      | V      | V      | F      | non          | R1        |
| F4-T27 | F      | F      | V      | F      | V      | non          | R1        |
| F4-T28 | F      | F      | V      | F      | F      | non          | R1        |
| F4-T29 | F      | F      | F      | V      | V      | non          | R1        |
| F4-T30 | F      | F      | F      | V      | F      | non          | R1        |
| F4-T31 | F      | F      | F      | F      | V      | non          | R1        |
| F4-T32 | F      | F      | F      | F      | F      | non          | R1        |

**Préparation du lot 3 (MC/DC).** La table exhaustive n'est pas le jeu minimal MC/DC demandé au lot 3, mais elle en contient un de 6 cas (n + 1 pour 5 conditions) : {T02, T18, T10, T06, T04, T03}. Chaque condition y change seule le résultat : C1 (T02 / T18), C2 (T02 / T10), C3 (T02 / T06), C4 (T02 / T04), C5 (T03 / T04).

### 5.3 Valeurs limites

Sauf mention : disponible et non suspendu. Pour la distance, les points sont placés sur un méridien depuis (4 ; 9), Δlat = d / 6 371 000 × 180 / π, sans coefficient 1,25 : 2 999 m → lat 4.026970655 ; 3 000 m → 4.026979648 (2 999,99998 m) ; 3 001 m → 4.026988641. La limite exacte de 3 000 m n'est garantie qu'au niveau unitaire ; par l'API, un écart de représentation flottante n'est jamais qualifié de défaut. Avec 10 courses, C5 est faux et la note décide seule.

| **Id** | **Distance (m)**    | **Note**             | **Courses** | **Éligible** | **Limite visée**              |
|--------|---------------------|----------------------|-------------|--------------|-------------------------------|
| F4-B01 | 2 999               | 4,1                  | 10          | oui          | rayon − 1                     |
| F4-B02 | 3 000               | 4,1                  | 10          | oui          | rayon inclus                  |
| F4-B03 | 3 001               | 4,1                  | 10          | non          | rayon + 1                     |
| F4-B04 | 2 000               | 3,9 (neuf 4 et un 3) | 10          | non          | note sous le seuil            |
| F4-B05 | 2 000               | 4,0                  | 10          | oui          | note au seuil                 |
| F4-B06 | 2 000               | 4,1                  | 10          | oui          | note au-dessus du seuil       |
| F4-B07 | 2 000               | 3,5                  | 9           | oui          | nouveau : 9 courses           |
| F4-B08 | 2 000               | 3,5                  | 10          | non          | seuil de 10 courses           |
| F4-B09 | 2 000               | 3,5                  | 11          | non          | au-dessus de 10               |
| F4-B10 | 2 000               | sans note            | 0           | oui          | nouveau sans note (EF-CHF-11) |
| F4-B11 | 2 000, indisponible | sans note            | 0           | non          | nouveau mais indisponible     |
| F4-B12 | 2 000, suspendu     | sans note            | 0           | non          | nouveau mais suspendu         |
| F4-B13 | 3 001               | sans note            | 0           | non          | nouveau hors rayon            |

Les pas de 1 m et de 0,1 point de note sont des choix de données, pas des tolérances. Une note moyenne obtenue par de vraies notations (EF-NOT-02) rend ces cas jouables par l'API.

### 5.4 Choix du chauffeur (POST /api/courses/:id/attribuer)

Course DEMANDEE du passager connecté, horloge fixée par X-Test-Now. Candidats éligibles : disponibles, non suspendus, note 4,5, 10 courses, sauf mention.

| **Id** | **Exigence** | **Situation**                                                                         | **RA**                                                                                                                                           |
|--------|--------------|---------------------------------------------------------------------------------------|--------------------------------------------------------------------------------------------------------------------------------------------------|
| F4-S01 | ATT-02       | deux éligibles à 500 m et 800 m                                                       | 200 ; celui à 500 m                                                                                                                              |
| F4-S02 | ATT-02       | deux éligibles à la même distance, identifiants distincts                             | le plus petit identifiant en ordre lexicographique (« chf-10 » avant « chf-2 ») ; identifiants réellement attribués s'ils ne sont pas imposables |
| F4-S03 | ATT-01, 02   | le plus proche est suspendu ; un éligible à 2 000 m                                   | l'éligible : le filtre passe avant le classement                                                                                                 |
| F4-S04 | ATT-01, 02   | le plus proche est Martin Fotso (chf-2, note 3,3, 11 courses) ; un éligible plus loin | l'éligible, jamais chf-2                                                                                                                         |
| F4-S05 | ATT-03       | aucun éligible (suspendus ou à plus de 3 km)                                          | 409 ; la course reste DEMANDEE                                                                                                                   |
| F4-S06 | ATT-04       | attribution réussie                                                                   | 200 ; ACCEPTEE ; chauffeur indisponible ; date d'acceptation = instant X-Test-Now                                                                |
| F4-S07 | AUT-03       | un autre passager appelle attribuer                                                   | 403 ; la course reste DEMANDEE                                                                                                                   |
| F4-S08 | AUT-03       | un chauffeur appelle attribuer                                                        | 403 ; la course reste DEMANDEE                                                                                                                   |
| F4-S09 | ATT-01, F6   | seul candidat proche suspendu par l'annulation F6-12                                  | 409 : il n'est plus attribué                                                                                                                     |

## 6. F6 — Annulation et frais : table de décision

**Technique (séance 4) :** table de décision combinée aux valeurs limites (délai de 120 s, suspension au troisième avertissement). **g** = POST /api/courses/:id/annuler. **Conditions :** qui annule, état de la course, délai depuis l'acceptation, avertissements du chauffeur avant l'annulation. **Actions :** statut HTTP, état final, fraisAnnulation, effet sur le chauffeur.

| **Condition / action**   | **R1**   | **R2**     | **R3**     | **R4**     | **R5a**               | **R5b**                 | **X1**                                                  | **X2**            |
|--------------------------|----------|------------|------------|------------|-----------------------|-------------------------|---------------------------------------------------------|-------------------|
| Annulée par              | passager | passager   | passager   | passager   | chauffeur assigné     | chauffeur assigné       | acteur autorisé                                         | autre utilisateur |
| État                     | DEMANDEE | ACCEPTEE   | ACCEPTEE   | ARRIVEE    | ACCEPTEE ou ARRIVEE   | ACCEPTEE ou ARRIVEE     | EN_COURS, TERMINEE, PAIEMENT\_ EN_COURS, PAYEE, ANNULEE | état annulable    |
| Délai depuis acceptation | s\. o.   | \< 120 s   | ≥ 120 s    | –          | –                     | –                       | –                                                       | –                 |
| Avertissements avant     | –        | –          | –          | –          | 0 ou 1                | 2                       | –                                                       | –                 |
| Statut HTTP              | 200      | 200        | 200        | 200        | 200                   | 200                     | 409                                                     | 403               |
| État final               | ANNULEE  | ANNULEE    | ANNULEE    | ANNULEE    | ANNULEE               | ANNULEE                 | inchangé                                                | inchangé          |
| Frais passager (FCFA)    | 0        | 0          | 200        | 300        | 0                     | 0                       | inchangés                                               | inchangés         |
| Effet chauffeur          | aucun    | disponible | disponible | disponible | +1 avert., disponible | +1 avert. (3), suspendu | aucun                                                   | aucun             |

R5a et R5b découpent la règle R5 du cahier selon le compteur d'avertissements, pour tester la frontière de suspension. X1 et X2 ne figurent pas dans la table du cahier : elles découlent de la règle de F5 (« action non prévue : 409 ; acteur non autorisé : 403 »).

**Oracle O1 + O2, Tol = 0.** N = 0 si statut, état, fraisAnnulation, disponibilité, suspension et nombre d'avertissements correspondent tous au RA, sinon 1. Les frais sont seulement enregistrés (pas de débit automatique) : GET /api/test/passerelle ne doit montrer aucun nouveau débit. Pour un chauffeur suspendu, on vérifie suspendu = vrai et l'absence d'attribution (F4-S09), sans imposer la valeur de disponible, que le cahier ne fixe pas.

**Préparation :** l'attribution se fait avec X-Test-Now 2026-11-23T10:00:00+01:00, l'annulation avec X-Test-Now = 10:00:00 + délai. Les compteurs de 1 et 2 avertissements s'obtiennent en enchaînant des annulations R5 du même chauffeur sur d'autres courses, aucune interface ne permettant de les fixer directement.

| **Id** | **Règle**   | **Acteur / état / délai / avertissements avant** | **RA**                                                         |
|--------|-------------|--------------------------------------------------|----------------------------------------------------------------|
| F6-01  | R1          | passager / DEMANDEE / – / –                      | 200 ; ANNULEE ; frais 0 ; aucun effet chauffeur                |
| F6-02  | R2          | passager / ACCEPTEE / 0 s / 0                    | 200 ; frais 0 ; chauffeur disponible, avertissements inchangés |
| F6-03  | R2, limite  | passager / ACCEPTEE / 119 s / 0                  | 200 ; frais 0 ; chauffeur disponible                           |
| F6-04  | R3, limite  | passager / ACCEPTEE / 120 s / 0                  | 200 ; frais 200 ; chauffeur disponible                         |
| F6-05  | R3, limite  | passager / ACCEPTEE / 121 s / 0                  | 200 ; frais 200                                                |
| F6-06  | R3          | passager / ACCEPTEE / 3 600 s / 0                | 200 ; frais 200                                                |
| F6-07  | R4          | passager / ARRIVEE / 30 s / 0                    | 200 ; frais 300 (le délai ne compte pas)                       |
| F6-08  | R4          | passager / ARRIVEE / 119 s / 0                   | 200 ; frais 300                                                |
| F6-09  | R4          | passager / ARRIVEE / 121 s / 0                   | 200 ; frais 300                                                |
| F6-10  | R5a         | chauffeur / ACCEPTEE / 120 s / 0                 | 200 ; frais 0 ; 1 avertissement ; disponible, non suspendu     |
| F6-11  | R5a         | chauffeur / ACCEPTEE / 120 s / 1                 | 200 ; frais 0 ; 2 avertissements ; disponible, non suspendu    |
| F6-12  | R5b, limite | chauffeur / ACCEPTEE / 120 s / 2                 | 200 ; frais 0 ; 3 avertissements ; suspendu                    |
| F6-13  | R5a         | chauffeur / ARRIVEE / 120 s / 0                  | 200 ; frais 0 ; 1 avertissement ; disponible, non suspendu     |
| F6-14  | R5a         | chauffeur / ARRIVEE / 120 s / 1                  | 200 ; frais 0 ; 2 avertissements ; non suspendu                |
| F6-15  | R5b, limite | chauffeur / ARRIVEE / 120 s / 2                  | 200 ; frais 0 ; 3 avertissements ; suspendu                    |
| F6-16  | X1          | passager / EN_COURS                              | 409 ; état inchangé                                            |
| F6-17  | X1          | passager / TERMINEE                              | 409 ; état inchangé                                            |
| F6-18  | X1          | passager / PAYEE                                 | 409 ; état inchangé, aucun frais                               |
| F6-19  | X1          | passager / ANNULEE (seconde annulation)          | 409 ; frais inchangés                                          |
| F6-20  | X2          | un autre passager / ACCEPTEE                     | 403 ; aucune modification                                      |
| F6-21  | X2          | un chauffeur non assigné / ACCEPTEE              | 403 ; aucune modification                                      |

Le cas X1 dans l'état PAIEMENT_EN_COURS est joué dans la matrice de F5 (section 7.2), car il exige une passerelle ralentie.

## 7. F5 — Cycle de vie d'une course : diagramme d'états

**Technique (séance 4) :** test de transitions d'états avec les quatre critères du cours : tous les états, toutes les transitions (0-switch), paires de transitions (1-switch), transitions invalides. Une action non prévue dans l'état courant doit être refusée avec 409, une action par un acteur non autorisé avec 403 ; les deux contrôles sont testés séparément.

### 7.1 Diagramme et transitions

```mermaid
stateDiagram-v2
    [*] --> DEMANDEE : t1 créer (passager)
    DEMANDEE --> ACCEPTEE : t2 attribuer (passager)
    ACCEPTEE --> ARRIVEE : t3 arriver (chauffeur)
    ARRIVEE --> EN_COURS : t4 démarrer (chauffeur)
    EN_COURS --> TERMINEE : t5 terminer (chauffeur)
    TERMINEE --> PAIEMENT_EN_COURS : t6 payer (passager)
    PAIEMENT_EN_COURS --> PAYEE : t7 succès passerelle
    PAIEMENT_EN_COURS --> TERMINEE : t8 refus 502 / délai 504
    DEMANDEE --> ANNULEE : t9 annuler (passager)
    ACCEPTEE --> ANNULEE : t10 annuler (passager ou chauffeur)
    ARRIVEE --> ANNULEE : t11 annuler (passager ou chauffeur)
    PAYEE --> PAYEE : t12 noter (une seule fois)
    ANNULEE --> [*]
    PAYEE --> [*]
```

*Figure 1 — Diagramme d'états d'une course (8 états, 12 transitions)*

| **Id** | **Action**                         | **Départ → arrivée**         | **Acteur autorisé (garde)**                                                   |
|--------|------------------------------------|------------------------------|-------------------------------------------------------------------------------|
| t1     | créer                              | (aucun) → DEMANDEE           | passager connecté                                                             |
| t2     | attribuer                          | DEMANDEE → ACCEPTEE          | passager de la course ; au moins un chauffeur éligible                        |
| t3     | arriver                            | ACCEPTEE → ARRIVEE           | chauffeur assigné                                                             |
| t4     | démarrer                           | ARRIVEE → EN_COURS           | chauffeur assigné                                                             |
| t5     | terminer                           | EN_COURS → TERMINEE          | chauffeur assigné ; trace d'au moins 2 points valides                         |
| t6     | payer                              | TERMINEE → PAIEMENT_EN_COURS | passager de la course ; opérateur ORANGE ou MTN                               |
| t7     | paiement réussi                    | PAIEMENT_EN_COURS → PAYEE    | passerelle (événement interne)                                                |
| t8     | refus (502) ou délai dépassé (504) | PAIEMENT_EN_COURS → TERMINEE | passerelle (événement interne)                                                |
| t9     | annuler                            | DEMANDEE → ANNULEE           | passager de la course                                                         |
| t10    | annuler                            | ACCEPTEE → ANNULEE           | passager ou chauffeur assigné (règles F6)                                     |
| t11    | annuler                            | ARRIVEE → ANNULEE            | passager ou chauffeur assigné (règles F6)                                     |
| t12    | noter                              | PAYEE → PAYEE                | passager de la course ; course non encore notée ; note et commentaire valides |

### 7.2 Matrice états × actions : 9 cases permises, 47 interdites

« tN » = transition permise ; « 409 » = transition interdite, à tester. 8 états × 7 actions = 56 cases ; chaque case interdite est un cas F5-M(état, action).

| **État \\ action**  | **attribuer** | **arriver** | **démarrer** | **terminer** | **payer** | **annuler** | **noter**      |
|---------------------|---------------|-------------|--------------|--------------|-----------|-------------|----------------|
| DEMANDEE            | t2            | 409 ¹       | 409 ¹        | 409 ¹        | 409       | t9          | 409            |
| ACCEPTEE            | 409           | t3          | 409          | 409          | 409       | t10         | 409            |
| ARRIVEE             | 409           | 409         | t4           | 409          | 409       | t11         | 409            |
| EN_COURS            | 409           | 409         | 409          | t5           | 409       | 409         | 409            |
| TERMINEE            | 409           | 409         | 409          | 409          | t6        | 409         | 409            |
| PAIEMENT_EN_COURS ² | 409           | 409         | 409          | 409          | 409       | 409         | 409            |
| PAYEE               | 409           | 409         | 409          | 409          | 409       | 409         | t12 (une fois) |
| ANNULEE ³           | 409           | 409         | 409          | 409          | 409       | 409         | 409            |

**Oracle O1, Tol = 0 :** statut 409, état relu par GET /api/courses/:id inchangé, et aucun effet non autorisé (pas de débit dans GET /api/test/passerelle, pas de notation, pas de changement de chauffeur). Chaque case est jouée par l'acteur autorisé pour l'action, afin que le refus vienne de l'état et non du contrôle d'accès. L'état de ligne est atteint par les transitions légales.

¹ En DEMANDEE, aucun chauffeur n'est assigné : arriver, démarrer et terminer ne peuvent être joués que par un chauffeur non assigné. Deux gardes échouent alors à la fois et le cahier ne dit pas laquelle est évaluée en premier. RA retenu : refus (403 ou 409 acceptés) et état inchangé. Le couple interdit lui-même est vérifié sur le modèle TLA+ du lot 9.

² PAIEMENT_EN_COURS est un état transitoire : la passerelle est réglée en mode ok avec latenceMs = 3 000 (sous le délai de 5 000 ms) ; l'action est envoyée pendant l'attente, après avoir relu l'état PAIEMENT_EN_COURS. On attend un signal observable, jamais un simple délai arbitraire. Si l'état n'est pas observable de façon sûre, le cas est déclaré bloqué et couvert au lot 9.

³ ANNULEE : la course est annulée après attribution, pour que l'ancien chauffeur assigné existe. Si le système ne conserve pas l'assignation, les actions du chauffeur sont jugées comme en ¹.

### 7.3 Séquences de couverture

| **Id** | **Séquence**                                                            | **Transitions**          | **Résultat final attendu**                                            |
|--------|-------------------------------------------------------------------------|--------------------------|-----------------------------------------------------------------------|
| F5-S01 | créer, attribuer, arriver, démarrer, terminer, payer (ok), noter, noter | t1 t2 t3 t4 t5 t6 t7 t12 | PAYEE ; la 2e notation reçoit 409                                     |
| F5-S02 | créer, annuler (passager)                                               | t1 t9                    | ANNULEE                                                               |
| F5-S03 | créer, attribuer, annuler (passager)                                    | t1 t2 t10                | ANNULEE                                                               |
| F5-S04 | créer, attribuer, arriver, annuler (passager)                           | t1 t2 t3 t11             | ANNULEE                                                               |
| F5-S05 | … terminer, payer (echec), payer (ok)                                   | t5 t6 t8 t6 t7           | 502, TERMINEE, dernierPaiement = ECHEC, puis PAYEE avec un seul débit |
| F5-S06 | … terminer, payer (delai)                                               | t5 t6 t8                 | 504, TERMINEE, dernierPaiement = DELAI, aucune écriture               |
| F5-S07 | créer, attribuer, annuler (chauffeur)                                   | t1 t2 t10                | ANNULEE ; +1 avertissement                                            |

**Tous les états** sont atteints (S01 à S04) et **toutes les transitions** t1 à t12 sont couvertes (0-switch). Pour le critère des **paires de transitions** (1-switch), on compte 12 paires réalisables (une transition qui arrive dans un état suivie d'une transition qui en part) ; les sept séquences les couvrent toutes :

| **État intermédiaire** | **Paires réalisables** | **Couvertes par** |
|------------------------|------------------------|-------------------|
| DEMANDEE               | t1→t2, t1→t9           | S01, S02          |
| ACCEPTEE               | t2→t3, t2→t10          | S01, S03          |
| ARRIVEE                | t3→t4, t3→t11          | S01, S04          |
| EN_COURS               | t4→t5                  | S01               |
| TERMINEE               | t5→t6, t8→t6           | S01, S05          |
| PAIEMENT_EN_COURS      | t6→t7, t6→t8           | S01, S05          |
| PAYEE                  | t7→t12                 | S01               |

La paire t12→t12 est interdite par la garde « une seule notation » : elle est jouée comme refus (seconde notation de S01 → 409).

### 7.4 Transitions permises et effets observables

Données nominales : départ (4 ; 9), arrivée calculée pour 2 600 m (4.2) ; horloge 2026-11-23T10:00:00+01:00 (jour) ; trace de terminer = \[{lat: 4, lon: 9}, {lat: 4.023382362, lon: 9}\], attenteSec 0. Cette trace mesure 2 599,9998 m sans détour, soit 2 600 m arrondis (EF-PAI-01) et 600 FCFA (EF-PAI-02). Commission : 15 % de 600 = 90 FCFA (exemple du cahier). Profils O1, O2, O3.

| **Id** | **Action et contexte**                                      | **RA**                                                                                                                                                                                            |
|--------|-------------------------------------------------------------|---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| F5-V01 | créer ; passager connecté                                   | 201 ; DEMANDEE                                                                                                                                                                                    |
| F5-V02 | attribuer ; DEMANDEE ; un éligible                          | 200 ; ACCEPTEE ; effets EF-ATT-04 (= F4-S06)                                                                                                                                                      |
| F5-V03 | arriver ; ACCEPTEE ; chauffeur assigné                      | 200 ; ARRIVEE                                                                                                                                                                                     |
| F5-V04 | démarrer ; ARRIVEE ; chauffeur assigné                      | 200 ; EN_COURS                                                                                                                                                                                    |
| F5-V05 | terminer ; EN_COURS ; trace nominale                        | 200 ; TERMINEE ; distance 2 600 m ; montant 600 FCFA                                                                                                                                              |
| F5-V06 | payer ORANGE ; passerelle ok                                | 200 ; PAYEE ; un débit de 600 dans la passerelle ; débit passager 600, crédit chauffeur 510, commission 90 ; chauffeur +1 course et disponible ; Σ débits = Σ crédits + Σ commissions (EF-PAI-07) |
| F5-V07 | payer MTN ; passerelle ok                                   | même RA que F5-V06 (seconde valeur valide de l'opérateur)                                                                                                                                         |
| F5-V08 | payer ; passerelle echec                                    | 502 ; TERMINEE ; dernierPaiement = ECHEC ; aucune écriture, aucun débit                                                                                                                           |
| F5-V09 | payer ; passerelle delai (au-delà de 5 000 ms)              | 504 ; TERMINEE ; dernierPaiement = DELAI ; aucune écriture, aucun débit                                                                                                                           |
| F5-V10 | payer ok après F5-V08                                       | 200 ; PAYEE ; un seul débit accepté pour la course                                                                                                                                                |
| F5-V11 | noter ; PAYEE non notée ; note 4, commentaire « Très bien » | 200 ; PAYEE ; une notation créée                                                                                                                                                                  |
| F5-V12 | payer avec latenceMs 3 000 ; lecture pendant l'attente      | GET renvoie PAIEMENT_EN_COURS avant l'issue                                                                                                                                                       |

Les annulations permises (t9, t10, t11) ont leurs cas au chapitre 6. Les effets sont observés par les interfaces autorisées (GET de la course, GET /api/test/passerelle, GET /api/chauffeurs/:id), par différence avec l'état initial, sans imposer un champ de réponse que le cahier ne nomme pas.

### 7.5 Gardes, acteurs et concurrence

| **Id** | **Contexte**                                                        | **RA**                                                | **Ce qui est vérifié**           |
|--------|---------------------------------------------------------------------|-------------------------------------------------------|----------------------------------|
| F5-G01 | ACCEPTEE ; chauffeur assigné ; démarrer                             | 409 ; ACCEPTEE                                        | bon acteur, mauvais état         |
| F5-G02 | ACCEPTEE ; autre chauffeur ; arriver                                | 403 ; ACCEPTEE                                        | bon état, mauvais acteur         |
| F5-G03 | ARRIVEE ; autre chauffeur ; démarrer                                | 403 ; ARRIVEE                                         | bon état, mauvais acteur         |
| F5-G04 | chaque transition t2 à t6 et t9 à t12 rejouée par un mauvais acteur | 403 ; état inchangé                                   | contrôle d'accès des transitions |
| F5-G05 | action sans jeton, jeton invalide ou expiré (3 cas)                 | 401 ; état inchangé                                   | EF-AUT-03                        |
| F5-G06 | PAYEE ; payer                                                       | 409 ; aucun débit supplémentaire                      | état final                       |
| F5-G07 | ANNULEE après attribution ; ancien chauffeur ; démarrer             | refus ; ANNULEE (409 si l'acteur reste autorisé)      | état final                       |
| F5-G08 | PAYEE déjà notée ; noter                                            | 409 ; note inchangée                                  | notation unique                  |
| F5-G09 | TERMINEE ; payer, opérateur "AUTRE"                                 | 400 ; aucun paiement                                  | EF-PAI-03                        |
| F5-G10 | TERMINEE ; payer sans opérateur                                     | 400 ; aucun paiement                                  | EF-PAI-03                        |
| F5-G11 | PAYEE ; noter avec note 0, 6 ou 4.5                                 | 400 ; pas de notation                                 | EF-NOT-01, limites               |
| F5-G12 | PAYEE ; noter avec note 1 ou 5                                      | 200                                                   | EF-NOT-01, limites               |
| F5-G13 | PAYEE ; commentaire de 280 / 281 caractères                         | 200 / 400                                             | EF-NOT-01, limites               |
| F5-G14 | TERMINEE ; deux demandes payer simultanées                          | une seule aboutit, l'autre reçoit 409 ; un seul débit | EF-PAI-03 (concurrence)          |

### 7.6 Lecture d'une course (EF-CYC-02)

| **Id** | **GET /api/courses/:id appelé par**          | **RA** |
|--------|----------------------------------------------|--------|
| F5-L01 | le passager de la course                     | 200    |
| F5-L02 | le chauffeur assigné                         | 200    |
| F5-L03 | l'administrateur                             | 200    |
| F5-L04 | un autre passager                            | 403    |
| F5-L05 | un autre chauffeur                           | 403    |
| F5-L06 | sans jeton, jeton invalide ou expiré (3 cas) | 401    |
| F5-L07 | l'administrateur, identifiant inexistant     | 404    |

### 7.7 Événements internes de la passerelle

Les réponses de la passerelle (succès, refus, délai) ne sont pas des routes de l'API : dans le modèle, elles ne surviennent qu'en PAIEMENT_EN_COURS. Sur 8 états × 3 événements, 3 couples sont permis (F5-V06, V08, V09) ; pour les 21 autres, aucune transition ni écriture ne doit avoir lieu. Ces couples ne reçoivent pas de statut HTTP et sont vérifiés sur le modèle TLA+ du lot 9.

## 8. Couverture atteinte et traçabilité

Le dossier compte 357 cas nommés, auxquels s'ajoutent 44 rejeux sur l'inscription passager et 4 familles paramétrées. Les critères de couverture de la séance 4 sont atteints sur les cinq familles.

### 8.1 Critères de la séance 4

| **Famille** | **Critère**                                                    | **Couverture**                                                                                 | **Cas**           |
|-------------|----------------------------------------------------------------|------------------------------------------------------------------------------------------------|-------------------|
| F1          | une classe valide = au moins un cas                            | toutes                                                                                         | 131 (+ 44 rejeux) |
| F1          | une classe invalide = un cas dédié, une seule invalide par cas | toutes ; agrégation traitée à part (X03, X04)                                                  |                   |
| F1          | valeurs limites à 3 valeurs                                    | nom, téléphone, mot de passe, permis, plaque, âge, moto, latitude, longitude ; minuit à Douala |                   |
| F3          | classes et limites de distance, attente, heure                 | toutes les tranches et minutes (familles DK, AK), heure locale, UTC, +02:00, 3 fuseaux serveur | 64 + familles     |
| F3          | partition des sorties                                          | minimum, au-dessus, arrondi nécessaire, déjà exact, maximal                                    |                   |
| F4          | une règle de la table = au moins un cas                        | 6 règles et 32 combinaisons ; jeu MC/DC identifié pour le lot 3                                | 54                |
| F6          | une règle de la table = au moins un cas, avec limites          | 8 règles ; 119/120/121 s ; avertissements 0, 1, 2 dans 2 états                                 | 21                |
| F5          | tous les états                                                 | 8 sur 8                                                                                        | 87                |
| F5          | toutes les transitions (0-switch)                              | 12 sur 12                                                                                      |                   |
| F5          | paires de transitions (1-switch)                               | 12 paires réalisables sur 12                                                                   |                   |
| F5          | transitions invalides                                          | 47 cases sur 47 ; 403 sur chaque transition ; 401                                              |                   |

**Technique non retenue : la combinatoire (each-choice, pairwise).** Elle sert à combiner des valeurs valides de plusieurs entrées. En F1, chaque champ est validé indépendamment et chaque cas ne fait varier qu'un champ ; en F3, les trois entrées se combinent par une formule entièrement couverte par la partition des sorties (4.6). Elle n'apporterait aucun cas utile à ce lot.

### 8.2 Traçabilité exigences, cas et risques

| **Exigences**                      | **Cas**                                      | **Risques (lot 1)** |
|------------------------------------|----------------------------------------------|---------------------|
| EF-CHF-01 à 05                     | F1-N, T, M, P, L                             | RIS-14, RIS-18                 |
| EF-CHF-06 à 08 ; ENF-HOR-01        | F1-D, A, LAT, LON, POS, H                    | RIS-13, RIS-14            |
| EF-CHF-09 à 11                     | tous les cas F1 invalides ; F1-X01 à X05     | RIS-14 (CHF-10 et 11 : non répertoriés)       |
| EF-AUT-01                          | F1-AUT (rejeux)                              | RIS-18            |
| EF-TAR-01 à 03, 08, 09             | F3-D, DK, G, C, CX                           | RIS-02, RIS-08            |
| EF-TAR-04 à 07 ; ENF-HOR-01        | F3-A, AK, H, N                               | RIS-02, RIS-13            |
| EF-ATT-01 à 04                     | F4-T, B, S                                   | RIS-07                 |
| F6 (R1 à R5)                       | F6-01 à F6-21 ; F5-S02 à S04, S07            | RIS-09            |
| F5 ; EF-CYC-01                     | F5-M, S, V01 à V04, G01 à G08                | RIS-05                 |
| EF-CYC-02 ; EF-AUT-03 ; ENF-SEC-01 | F5-L, G02 à G05 ; F4-S07, S08 ; F6-20, F6-21 | RIS-03, RIS-10                 |
| EF-PAI-01 à 07 ; ENF-ROB-01        | F5-V05 à V10, V12, G06, G09, G10, G14        | RIS-01, RIS-04, RIS-06, RIS-08  |
| EF-NOT-01                          | F5-V11, G08, G11 à G13                       | RIS-17                 |

Cette table sera reprise dans la matrice de traçabilité du lot 11 (annexe B de l'énoncé), complétée par le chemin de chaque test automatisé et son résultat.

## 9. Ambiguïtés de la spécification et décisions de conception

Douze points ne sont pas tranchés par le cahier des charges. Aucun cas ne les traite comme un défaut, car un test qui échouerait sur une version conforme serait un faux positif.

| **N°** | **Point ambigu**                                                                                                               | **Exigence**      | **Décision de conception**                                                |
|--------|--------------------------------------------------------------------------------------------------------------------------------|-------------------|---------------------------------------------------------------------------|
| A1     | Un nom peut-il finir par un séparateur (« Paul- ») ou en contenir deux à la suite (« Jean--Paul ») ? Seul le début est imposé. | EF-CHF-01         | Pas de test de rejet                                                      |
| A2     | Longueur comptée avant ou après normalisation Unicode ? « é » décomposé (NFD) compte 2 points de code.                         | EF-CHF-01         | Limites en ASCII et en NFC seulement                                      |
| A3     | Une majuscule accentuée (« ÉT1234567 ») est-elle une « lettre majuscule » ? Une espace insécable est-elle une « espace » ?     | EF-CHF-01, 04, 05 | Pas de test : A–Z et espace U+0020 seulement                              |
| A4     | Le mot de passe n'a pas de longueur maximale.                                                                                  | EF-CHF-03         | Pas de test de rejet ; une saisie très longue sert au lot 8 (ENF-PERF-04) |
| A5     | Une personne née un 29 février a-t-elle 21 ans le 28 février ou le 1er mars d'une année non bissextile ?                       | EF-CHF-06         | Pas de test à cette date anniversaire                                     |
| A6     | Statut attendu si heure n'est pas au format ISO 8601.                                                                          | EF-TAR-08         | Oracle implicite seulement (F3-H17)                                       |
| A7     | Ordre de deux erreurs simultanées (par exemple distance hors zone et attente invalide : 422 ou 400 ?).                         | EF-TAR-08         | Une seule classe invalide par cas                                         |
| A8     | Chauffeur sans aucune note mais avec 10 courses ou plus : C4 est-elle fausse ?                                                 | EF-ATT-01         | Pas de test ; les cas C4 utilisent des notes existantes                   |
| A9     | Le rayon de 3 km se mesure-t-il sur la distance brute ou sur la distance × 1,25 ?                                              | EF-ATT-01         | Distance brute ; à confirmer avant d'exécuter F4-B01 à B03 et B13         |
| A10    | Le texte des messages d'erreur n'est pas spécifié.                                                                             | EF-CHF-09         | Seules les clés de erreurs sont vérifiées                                 |
| A11    | Mauvais acteur et mauvais état simultanés : 403 ou 409 en premier ?                                                            | F5                | RA « refus 403 ou 409, état inchangé » (7.2, notes ¹ et ³)                |
| A12    | Valeur de disponible pour un chauffeur suspendu.                                                                               | F6 R5             | Non vérifiée ; on vérifie la suspension et la non-attribution             |

### Limites de la conception

- Aucun cas n'est exécuté : les verdicts restent « à exécuter ».

- Certains profils de chauffeur (note, nombre de courses, avertissements) peuvent ne pas être créables par les interfaces autorisées ; ces cas se jouent alors au niveau unitaire ou sont déclarés bloqués, sans jamais modifier src/.

- L'état PAIEMENT_EN_COURS et les événements internes de la passerelle dépendent de la synchronisation ; ce qui n'est pas observable de façon sûre est reporté au modèle TLA+ du lot 9.

- Le jeu nominal, l'horloge de référence, les pas de limite (1 m, 0,1 point, δ = 10⁻⁶ degré) et les profils O1 à O3 sont des choix de conception du groupe, justifiés dans ce dossier.

### Références

- BendSkin Go — Énoncé du projet final INF563, lot 2 (séances 3 et 4).

- BendSkin Go — Cahier des charges fonctionnel et technique, version 1.0, sections F1 à F8, ENF et données de démonstration.

- E. Fomekong, INF563 Vérification et Validation de Logiciel, séance 3 (modèle de cas de test, oracles, mesure d'erreur et tolérance, verdicts) et séance 4 (conception en boîte noire).

- Groupe 08 — Lot 1 : matrice des risques produit (RIS-01 à RIS-20) et plan de test.
