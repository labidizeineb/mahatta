# Mahatta (محطة)

Système distribué de réservation de louages entre plusieurs stations.
Projet du module Systèmes parallèles et distribués (ISAMM).

Une place ne doit jamais être vendue deux fois, même la dernière, quand un guichet
et un voyageur en ligne la demandent en même temps.

## Problématique et objectifs

Comment vendre les mêmes 8 places d'un louage, au même instant, au guichet et sur
le téléphone, dans 7 stations, sans jamais vendre deux fois la même place ?

1. Réserver sa place depuis son téléphone, sans faire la queue.
2. Jamais deux billets pour une place, jamais un billet validé deux fois, jamais
   un départ avant 8/8.
3. Chaque station indépendante : si l'une s'arrête, les autres continuent.

## La programmation concurrente dans le projet

| Notion | Où | Pourquoi |
|---|---|---|
| `multiprocessing.Process` | `lancer_reseau.py` | une station par processus, avec sa mémoire et son port, comme 7 machines |
| `threading.Thread` | `serveur.py`, passerelle (`ThreadingHTTPServer`) | un thread par client : pendant qu'un client attend le réseau, les autres sont servis |
| `threading.Lock` | `modele/station.py`, `passerelle/comptes.py`, `serveur.py`, `sync/vente.py` | les listes de la station, les comptes, la flotte, l'affichage |
| `threading.Condition` | `modele/louage.py`, `sync/` | une par louage : tester puis agir sous le même verrou ; `wait()` / `notify_all()` pour le départ à 8/8 |
| Sockets TCP | `communication/reseau.py` | passerelle → station, station → station : une demande ne doit pas se perdre |
| Sockets UDP | `communication/diffusion.py` | station → écran en terminal : le tableau, renvoyé toutes les 2 s |

Il n'y a pas de base centrale : chaque louage n'existe que dans sa station de départ.
Les stations ne partagent rien et ne se parlent que par messages TCP.

La classe `Chauffeur` (`sync/depart.py`) est un thread qui attend le 8/8 avec la
Condition. Aucune page ne l'appelle : depuis le téléphone, le chauffeur appuie sur
« Partir » et `confirmerDepart` fait le même test sous le même verrou.

## Organisation

```
mahatta/
├── backend/                 tout le Python
│   ├── modele/              Louage, Station, Billet
│   ├── sync/                vente et départ (verrou et Condition du louage)
│   ├── communication/       messages, TCP, UDP
│   ├── donnees.py           stations, louages, ports
│   ├── serveur.py           la station en serveur TCP multi-thread
│   ├── passerelle/          lien HTTP avec les écrans, comptes
│   ├── clients/             écran public en terminal (UDP)
│   ├── flottes/             louages inscrits par les chauffeurs (créé au lancement)
│   └── lancer_reseau.py     les 7 stations, une par processus
├── frontend/                les écrans (React + Tailwind)
│   └── src/
│       ├── ecrans/          voyageur, guichet, chauffeur, écrans partagés, connexion
│       ├── composants/      éléments réutilisés
│       ├── station/         lien avec la station, par la passerelle
│       └── demo/            les trois rôles côte à côte, pour la soutenance
```

## Lancer l'application

Une seule fois, dans `backend/`, avec Python 3 : créer l'environnement et les
comptes de démonstration.

```
cd backend
python3 -m venv --without-pip .venv
source .venv/bin/activate
python -m passerelle.creer_comptes
```

Ensuite, un terminal par programme. Chaque terminal du backend commence par
`cd backend` et `source .venv/bin/activate` (dans le venv, `python` existe).

Terminal 1 : les 7 stations, une par processus (ports 50001 à 50007).

```
cd backend
source .venv/bin/activate
python lancer_reseau.py
```

Terminal 2 : la passerelle HTTP (port 8000).

```
cd backend
source .venv/bin/activate
python -m passerelle.passerelle
```

Terminal 3 : les écrans.

```
cd frontend
npm install
npm run dev
```

Terminal 4, facultatif : l'écran public en terminal, qui reçoit le tableau en UDP.

```
cd backend
source .venv/bin/activate
python -m clients.ecran_public
```

L'écran public demande le code de la station (`tunis`, `sousse`, `sfax`,
`monastir`, `nabeul`, `bizerte` ou `kairouan`). On peut en ouvrir plusieurs.

Les comptes de démonstration (agents, chauffeurs, un voyageur) sont définis dans
`backend/passerelle/creer_comptes.py`.

## Les écrans

Ouvrir `localhost:5173`, puis choisir un rôle :

- `#voyageur` : chercher un louage, retenir une place, payer, recevoir son billet ;
- `#guichet` : l'agent vend une place et valide un billet ;
- `#chauffeur` : le chauffeur inscrit son louage, valide les billets et part à 8/8 ;
- `#ecran` : le tableau des départs et l'écran de quai, en français et en arabe ;
- `#direct` : voyageur, guichet et chauffeur côte à côte, pour la démonstration.

## Les comptes

- **Voyageur** : il crée son compte avec son téléphone, son nom, un mot de passe
  (8 caractères dont un chiffre) et un e-mail facultatif. Le code de vérification
  est affiché à l'écran : l'envoi par SMS est simulé. Il se connecte ensuite avec
  son téléphone ou son e-mail.
- **Mot de passe oublié** : le code à 6 chiffres s'affiche dans le terminal de la
  passerelle (SMS et e-mail simulés). Il est valable 10 minutes, pour 3 essais.
- **Chauffeur** : « Inscrire mon louage » crée son compte et ajoute aussitôt le
  louage à la flotte de sa station, au quai qui suit le plus grand quai occupé.
  La série de la plaque (le nombre à gauche de « تونس ») devient le numéro du
  louage. La ligne se choisit parmi celles qui ont un tarif. La station garde ce
  louage dans `backend/flottes/<station>.json` : il revient quand on relance le
  réseau. Une fois parti, le chauffeur touche « Je suis arrivé » : la station
  d'arrivée le note et son tableau des départs l'affiche.
- **Agent de guichet** : son compte est créé par `creer_comptes`.

## Limites et suite

| Limite aujourd'hui | Amélioration |
|---|---|
| Les pages web redemandent l'état chaque seconde | WebSocket : la passerelle pousse le tableau dès qu'il change |
| Les ventes sont en mémoire : une station arrêtée les perd | une base SQLite par station, toujours sans base centrale |
| Pas de délai d'attente en TCP : une station figée bloque un thread de la passerelle | `settimeout` : la station figée devient « hors ligne » |
| Un thread par client, sans limite | un pool de threads (`ThreadPoolExecutor`) |

Tout tourne sur une seule machine (`localhost`) et le paiement est simulé.
