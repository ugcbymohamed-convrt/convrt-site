---
title: "Peu de visiteurs lancent votre vidéo de démo : faut-il la filmer à nouveau ?"
excerpt: "Vérifiez si les visiteurs voient votre démo SaaS, choisissent de la lancer et comprennent son introduction avant d'investir dans une nouvelle vidéo."
category: SaaS Video Marketing
status: published
author: CONVRT Studio
authorType: organization
publishedAt: 2026-12-28
translationGroup: website-demo-video-low-play-rate
image: /blog/website-demo-video-low-play-rate/website-demo-video-low-play-rate.webp
imageAlt: "Une main pointe des graphiques en barres et en courbes colorés sur l’écran d’une tablette"
ogImage: /blog/website-demo-video-low-play-rate/website-demo-video-low-play-rate-og.webp
related: [accueil-saas-video-vs-demo-interactive, script-video-demo-saas, cout-maintenance-demo-saas-retouche-retournage]
seoTitle: "Faible taux de lecture d'une vidéo de démo | CONVRT Studio"
metaDescription: "Diagnostiquez un faible taux de lecture de votre démo avec les mesures d'exposition, de démarrage et de rétention. Testez deux vignettes avant de refilmer."
---

Votre équipe marketing a consacré plusieurs semaines à la production d'une démonstration logicielle de deux minutes. La vidéo figure sur la page d'accueil, mais les statistiques révèlent très peu de lectures. L'équipe commerciale souhaite un film plus court. Le fondateur veut changer de présentateur. L'équipe web pense qu'il faut déplacer le lecteur au-dessus de la ligne de flottaison.

Avant de réserver un nouveau tournage, distinguez trois problèmes : les visiteurs qui ne rencontrent jamais un lecteur visible et utilisable, ceux qui le voient mais choisissent de ne pas lancer la vidéo, et ceux qui commencent à regarder mais quittent la vidéo avant que le produit démontre sa valeur. Chaque situation nécessite une intervention différente. Un nouveau présentateur ne répare pas un lecteur qui ne se charge pas sur mobile ; une nouvelle vignette ne corrige pas une démonstration inexacte.

Commencez par le film existant, instrumentez le parcours jusqu'au démarrage de la vidéo et testez la plus petite modification pertinente. Commandez un nouveau montage ou un tournage lorsque les observations désignent le contenu lui-même, plutôt que sa présentation.

## Mesurer la possibilité de regarder, et pas seulement les lectures

Sur un site web, plusieurs étapes peuvent faire perdre un visiteur pourtant intéressé par une démonstration. La page doit se charger ; le lecteur doit devenir visible et utilisable ; le visiteur doit décider de lancer la vidéo ; les premières secondes doivent lui donner une raison de poursuivre. Enfin, la page doit lui proposer une suite adaptée. Un seul pourcentage ne permet pas de diagnostiquer toutes ces étapes.

Les hébergeurs vidéo utilisent leurs propres définitions. Par exemple, la [documentation Wistia relative aux statistiques](https://support.wistia.com/en/articles/8215868-analytics-troubleshooting) distingue les chargements du média, les lectures totales et les lectures uniques, et utilise les lectures uniques pour calculer son taux de lecture. Un chargement ne signifie pas nécessairement qu'une personne a effectivement regardé le lecteur. Les définitions et les filtres de l'hébergeur peuvent aussi différer de ceux de votre outil d'analyse web. Ne divisez pas le nombre brut d'événements de lecture, reprises comprises, par le nombre de visiteurs uniques de la page pour en faire un taux de lecture comparable.

Pour ce diagnostic, définissez votre propre entonnoir au niveau des sessions. Choisissez les sessions éligibles sur la page contenant la démonstration et utilisez le même identifiant vidéo, la même période et la même population mesurable selon les règles de consentement pour les étapes du parcours. Comptabilisez chaque étape admissible au plus une fois par session, dans l'ordre. Avant de collecter les données, décidez de ce qui rend le lecteur visible : par exemple, au moins la moitié du lecteur dans la zone visible de l'écran pendant une seconde continue. C'est une règle de mesure proposée, pas une norme du secteur ni une preuve d'attention. Vérifiez séparément que le lecteur est prêt à fonctionner ; l'exposition à un emplacement vide ne constitue pas une réelle possibilité de lancer la vidéo.

| Étape | Indicateur de diagnostic proposé | Ce qu'il vous apprend |
|---|---|---|
| Visite éligible de la page | Sessions sur la page et la version vidéo assignées | Possibilité de rencontrer l'expérience |
| Lecteur visible et utilisable | Sessions exposées selon le critère / sessions éligibles | La présentation donne-t-elle aux visiteurs une chance de regarder ? |
| Démarrage volontaire | Sessions exposées avec lancement par l'utilisateur / sessions exposées | L'invitation à regarder déclenche-t-elle une lecture ? |
| Progression initiale | Sessions ayant démarré et atteint le moment de preuve choisi / sessions ayant démarré | L'ouverture emmène-t-elle le public jusqu'à la démonstration ? |
| Action commerciale | Actions suivantes qualifiées / ensemble des sessions éligibles assignées | L'expérience de la page soutient-elle le parcours d'achat ? |

Nommez séparément le taux de démarrages par session exposée plutôt que de l'assimiler au taux de lecture de l'hébergeur. Un site avec lecture automatique exige une définition différente de l'intention : un démarrage automatique ne démontre pas une décision volontaire de regarder. Pour l'expérience proposée plus loin, utilisez un lancement au clic dans les deux groupes. Excluez le trafic de test et indiquez les pertes de mesure. Ne classez pas comme non-spectateurs avérés les sessions non mesurables à cause du consentement ou des bloqueurs.

Si vous utilisez GA4, contrôlez votre implémentation avant d'interpréter le tableau de bord. La [documentation Google sur la mesure améliorée](https://support.google.com/analytics/answer/9216061?hl=en) décrit des événements vidéo automatiques pour les intégrations YouTube prenant en charge l'API JavaScript. Elle ne garantit pas que tous les lecteurs auto-hébergés ou tiers émettent ces événements. Une intégration supplémentaire peut s'avérer nécessaire. Vérifiez lors d'une session de test que les événements se déclenchent une seule fois pour chaque action ou jalon attendu, portent l'identifiant de la vidéo attendu et n'incluent pas de données personnelles. Un événement de progression vidéo ne signifie pas forcément que toutes les secondes précédentes ont été regardées, notamment si l'utilisateur peut avancer dans la vidéo.

## Trois configurations qui appellent des corrections différentes

Les chiffres suivants sont fictifs et volontairement simplifiés. Chaque ligne représente un site différent comptant 1 000 sessions éligibles mesurables. Les comptages sont dédupliqués et imbriqués dans l'ordre décrit précédemment. Le « moment de preuve » désigne un repère choisi au début de la même démonstration, où le résultat utile est montré. Ces valeurs servent à illustrer le diagnostic : elles ne constituent ni des taux attendus, ni des références du secteur.

| Configuration | Sessions exposées | Démarrages volontaires | Atteignent la preuve | Taux d'exposition | Démarrages parmi les exposés | Preuve atteinte parmi les démarrages |
|---|---:|---:|---:|---:|---:|---:|
| A : peu voient le lecteur | 250 | 100 | 75 | 25 % | 40 % | 75 % |
| B : peu choisissent de lancer la vidéo | 800 | 100 | 75 | 80 % | 12,5 % | 75 % |
| C : abandon précoce | 800 | 320 | 80 | 80 % | 40 % | 25 % |

Les configurations A et B totalisent autant de démarrages. Pourtant, dans le premier cas, il faut examiner la disposition de la page et le chargement ; dans le second, il faut tester l'invitation à regarder. Dans C, le nombre plus élevé de démarrages masque une ouverture qui perd peut-être les spectateurs avant de leur montrer l'action importante. Aucun de ces profils n'établit seul une cause. Examinez la source d'acquisition, l'appareil, l'intention de visite et le rôle de l'acheteur avant de choisir la prochaine étape. Un client existant venu chercher le lien de connexion n'a peut-être aucune raison de regarder une démonstration commerciale.

### Configuration A : contrôler le lecteur avant de revoir la production

Sur un véritable téléphone, ouvrez la page avec une connexion mobile ordinaire et suivez le parcours depuis l'annonce ou le résultat de recherche. La vidéo apparaît-elle après le contenu que le visiteur est venu chercher ? Le bouton de lecture est-il visible, accessible au clavier et clairement nommé ? Un appui déclenche-t-il bien la lecture ? Le statut de consentement modifie-t-il le fonctionnement du lecteur intégré ? Une personne peut-elle comprendre la page et passer à l'étape suivante sans regarder la vidéo ?

Le [guide de web.dev sur les performances vidéo](https://web.dev/learn/performance/video-performance) explique l'incidence des images d'aperçu, des paramètres de préchargement et des lecteurs intégrés sur le chargement. Ses conseils dépendent du contexte de la page : donner la priorité à une image peut aussi concurrencer des ressources plus importantes, et les navigateurs ne suivent pas forcément toutes les indications de préchargement. Demandez à l'équipe web de tester les performances réelles et la disponibilité du lecteur. N'appliquez pas systématiquement une règle de chargement différé à une vidéo mise en avant sur la page d'accueil.

Si les visiteurs rencontrent rarement le lecteur, testez son emplacement sans modifier le film. Gardez accessibles le texte important et l'action de conversion. Si la page produit nécessite un format différent, consultez notre [guide pour choisir entre vidéo et démo interactive sur une page d'accueil SaaS](https://www.convrt.studio/fr/blog/accueil-saas-video-vs-demo-interactive) plutôt que de supposer qu'une démonstration filmée doit absolument occuper la première section de la page.

## Tester deux vignettes avec exactement la même vidéo

Imaginons un logiciel fictif de reporting proposant une démonstration de 90 secondes. On y montre à un responsable financier comment transformer un export de tableur en synthèse mensuelle. La vignette actuelle représente un présentateur assis à un bureau. L'autre option montre le rapport terminé dans l'interface réelle de la démonstration, à une échelle permettant de le lire. Les deux images fixes sont issues de contenus validés. Aucune ne promet un résultat que le film ne permettrait pas d'étayer.

Ne modifiez pas encore l'introduction de la vidéo. Vous cherchez à savoir si l'image fixe rend la démonstration existante plus pertinente aux yeux du visiteur ciblé. Une vignette promettant une action différente rendrait le test trompeur.

| Élément | Version A | Version B |
|---|---|---|
| Vignette | Présentateur tenant le rapport fictif | Gros plan du rapport fictif terminé |
| Film et son | Même master de 90 secondes | Même master de 90 secondes |
| Emplacement et commandes du lecteur | Identiques | Identiques |
| Format, résolution et mode de chargement de la vignette | Comparables | Comparables |
| Titre environnant, appel à l'action et offre | Inchangés | Inchangés |
| Affectation | Aléatoire | Aléatoire |
| Indicateur principal | Démarrages volontaires par session exposée | Même définition |
| Indicateurs de contrôle | Exposition, progression initiale et actions qualifiées par session assignée | Mêmes définitions |

Utilisez le même traitement graphique du bouton de lecture et le même nom accessible, plutôt qu'un bouton plus grand sur l'une des images. Rapprochez autant que possible le poids des fichiers afin qu'une vignette plus rapide à charger ne soit pas interprétée comme une préférence créative. Vérifiez que le cadrage sur petit écran ne supprime pas les libellés importants du rapport. Dans une expérience distincte, vous pourrez tester le texte du bouton, l'indication de durée ou l'emplacement. Modifier tous ces éléments ensemble pourrait vous indiquer si l'ensemble fonctionne mieux, sans révéler lequel a fait la différence.

Le [guide Wistia sur les tests A/B, daté du 2 octobre 2026](https://support.wistia.com/en/articles/8215131-a-b-testing), décrit la comparaison aléatoire de vidéos intégrées sur les formules payantes éligibles, avec des rapports sur les lectures et l'engagement. Il précise également que l'affectation peut impliquer un cookie. C'est un exemple de méthode proposée par un hébergeur, pas une preuve qu'un type de vignette l'emporte sur un autre. Vérifiez l'accès depuis votre compte, l'implémentation des mesures et les exigences de consentement avant toute expérience.

### Une décision illustrée, pas un objectif universel

Supposons 500 sessions assignées mesurées par groupe, dont 400 exposées dans chacun. A génère 80 démarrages volontaires et B en génère 120. Cela correspond à 20 % contre 30 % parmi les sessions exposées, soit dix points de pourcentage d'écart. Si 60 % des sessions ayant démarré en A et 35 % en B atteignent le moment de preuve, on obtient respectivement 48 et 42 sessions. En A, 9,6 % des sessions assignées atteignent la preuve ; en B, 8,4 %. Dans cet exemple, davantage de démarrages ne s'est pas traduit par davantage de sessions atteignant la preuve.

| Indicateur | A | B |
|---|---:|---:|
| Sessions assignées mesurables | 500 | 500 |
| Sessions exposées | 400 | 400 |
| Démarrages | 80 | 120 |
| Démarrages / exposées | 20 % | 30 % |
| Preuve atteinte / démarrages | 60 % | 35 % |
| Preuve atteinte / assignées | 9,6 % | 8,4 % |
| Actions qualifiées (fictives) | 12 | 11 |
| Actions qualifiées / assignées | 2,4 % | 2,2 % |

Ce sont des exemples arithmétiques, pas les résultats d'une expérience. Ils ne permettent pas d'établir la significativité statistique. Les taux conditionnels comparent également des personnes qui ont choisi de lancer la vidéo ; une nouvelle vignette peut attirer un public différent, même sous affectation aléatoire. Les indicateurs rapportés aux sessions assignées sont donc essentiels pour évaluer l'ensemble du traitement. Définissez en amont l'amélioration minimale qui justifierait une décision, la durée de l'expérience, l'unité d'affectation et la méthode d'analyse. Si l'affectation persiste au niveau du visiteur, analysez l'incertitude à ce niveau plutôt que de considérer ses sessions répétées comme des observations indépendantes. Recueillez suffisamment de données sur le résultat principal et n'arrêtez pas le test dès l'apparition d'un pourcentage favorable. Si les prospects qualifiés sont rares, recueillez les retours des acheteurs et traitez les faibles écarts de comptage comme incertains.

## Quand un nouveau montage ou un nouveau tournage se justifie

Si le lecteur fonctionne, si l'invitation est exacte et si les personnes pertinentes choisissent de regarder, examinez les premières secondes du film. Repérez le moment où l'acheteur voit une action reconnaissable et son résultat. Arrive-t-il après une introduction animée, une longue présentation de l'entreprise ou une visite inutile des menus ? Comparez l'ouverture réelle à la promesse affichée à côté du lecteur.

Imaginons que la démonstration de reporting commence par une animation de douze secondes, puis consacre quinze secondes à la présentation de l'entreprise. Le premier écran utile apparaît à la vingt-septième seconde. Un nouveau montage pourrait commencer par un résultat approuvé, expliquer l'action puis montrer les étapes dans l'ordre, en conservant la narration d'origine lorsqu'elle reste pertinente. Notre [méthode de rédaction d'un script de démo SaaS](https://www.convrt.studio/fr/blog/script-video-demo-saas) propose une structure plus détaillée. Vérifiez cette nouvelle ouverture à partir d'une version réelle du logiciel et veillez à ce qu'elle suscite des attentes exactes.

| Constat | Plus petite intervention de production raisonnable |
|---|---|
| Lecteur rarement visible ou utilisable | Corriger la disposition ou la diffusion du lecteur ; garder la vidéo |
| Vignette peu représentative de l'action réelle | Tester une autre image fixe approuvée ; garder la vidéo |
| Ouverture qui retarde la preuve | Remonter à partir de plans existants et exacts |
| Un écran ou une affirmation orale obsolète | Remplacer le module concerné si possible |
| Film montrant le mauvais parcours ou incapable de présenter correctement le produit actuel | Définir le périmètre d'une nouvelle capture ou d'un tournage |

Un petit changement d'écran peut être corrigé localement ; une interaction modifiée ou une affirmation non étayée peut exiger une révision plus importante. Utilisez notre [guide pour choisir entre retouche et nouveau tournage d'une démo](https://www.convrt.studio/fr/blog/cout-maintenance-demo-saas-retouche-retournage) afin de délimiter le contenu affecté. Un montage qui cache simplement une étape manquante n'est pas une correction. Si un logiciel sensible sur le plan de la sécurité ne peut être enregistré avec des données représentatives, préparez d'abord un environnement de démonstration approuvé.

## Le brief à transmettre avant de valider une nouvelle production

Fournissez à vos équipes marketing, web et produit une fiche commune : version vidéo, audience, destination, mesures d'exposition et de lecture observées, repère temporel du premier résultat significatif, segments concernés, enregistrement du fonctionnement du lecteur sur mobile et expérience envisagée. Documentez les droits sur les images et le son, les fichiers sources modifiables disponibles au titre de votre contrat et les personnes chargées de valider les affirmations relatives au produit. Utilisez des données synthétiques dans toute capture transmise à un partenaire de production.

Demandez une estimation distincte pour les changements de présentation, le remontage de l'introduction et un nouvel enregistrement. Attribuez un responsable à chaque intervention et précisez quel indicateur doit suffisamment s'améliorer pour justifier l'étape suivante. Conservez la vidéo d'origine pour permettre une comparaison contrôlée. Si le trafic est trop faible, demandez à plusieurs acheteurs représentatifs de trouver et de lancer la démo, puis d'expliquer ce qu'ils attendaient. Considérez leurs observations comme des indices qualitatifs, et non comme une amélioration mesurée.

L'objectif est d'aider les acheteurs qualifiés à comprendre votre produit et à passer à une étape pertinente, pas simplement d'augmenter le compteur de lectures. Si les observations désignent le film, apportez ce diagnostic et le parcours produit validé lors de votre échange avec le [service de production vidéo SaaS de CONVRT Studio](https://www.convrt.studio/fr/saas-video-production) pour que le périmètre réponde au véritable obstacle.
