# Generac MobileLink

Générateurs Generac et Honeywell : état, alertes, heures de marche

## Installation

Dans Gladys, ouvrez **Intégrations**, puis le store des intégrations externes, cherchez **Generac MobileLink** et cliquez sur **Installer**.

## Configuration

MobileLink n'a pas d'API publique (ni locale : cette intégration passe uniquement par le **cloud**). Comme l'intégration Home Assistant qu'elle reproduit ([ha-generac](https://github.com/binarydev/ha-generac)), elle lit les mêmes données que l'application web MobileLink :

1. Connectez-vous à [app.mobilelinkgen.com](https://app.mobilelinkgen.com) dans votre navigateur.
2. Dans les outils de développement (onglet Réseau), copiez l'en-tête `Cookie` d'une requête vers ce site.
3. Collez-le dans **Cookie de session**, réglez l'**Intervalle de rafraîchissement** (60 s minimum), enregistrez, puis cliquez sur **Tester la connexion**.

Le cookie expire de temps en temps : collez-en un nouveau quand l'état indique que la session a expiré. Il est stocké comme un secret et jamais journalisé.

## Appareils

Chaque générateur de votre compte est proposé dans l'onglet Découverte, avec : état (texte), en marche, connecté au cloud, niveau d'alerte (0 aucune, 1 entretien, 2 alerte), heures de marche et tension de la batterie (quand MobileLink les fournit).

## Scènes et tableaux de bord

**Déclencheurs** : état du générateur changé, alerte du générateur (alerte ou entretien), connexion du générateur changée (en ligne ou hors ligne). Chacun part une fois par changement, avec des filtres sur le générateur.

**Action** : rafraîchir les générateurs (sorties : générateurs trouvés, en marche, avec une alerte).

**Widget** : _Générateurs_ affiche l'état de chaque générateur, avec un bouton de rafraîchissement.

## Limites

Les points d'accès MobileLink ne sont pas documentés par Generac et peuvent changer. Le pilotage du générateur (démarrage/arrêt) n'est pas proposé.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez une issue sur le [dépôt GitHub](https://github.com/gboulvin/gladys-generac-mobilelink/issues).
