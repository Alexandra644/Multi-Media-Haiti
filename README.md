# Multi Média Haïti — Cloudflare Worker + R2

Site vitrine noir & or avec catalogue d'écoute, lecteur Radio City Inter, contact WhatsApp et bibliothèque audio administrable.

## Fonctions
- Site public responsive.
- Catalogue public : seuls les jingles publiés sont visibles et écoutables.
- Lecteur Radio City Inter Haïti 87.5 FM : `https://stream.zeno.fm/axx2xqseb8zuv`.
- Pack Jingles : 40 $ US.
- WhatsApp : +509 3131 9164.
- Upload MP3/audio, publication/masquage et suppression dans `/admin`.
- Stockage audio dans Cloudflare R2.
- Accès admin prévu via Cloudflare Access avec Google et restriction à `djchachoumix13@gmail.com`.

## Déploiement (nécessite un compte Cloudflare)
1. Installer Node.js LTS et Wrangler : `npm install -g wrangler`.
2. Se connecter : `wrangler login`.
3. Depuis ce dossier, créer le bucket : `wrangler r2 bucket create multi-media-haiti-jingles`.
4. Déployer : `wrangler deploy`.
5. Dans Cloudflare Zero Trust > Access > Applications, créer une application Self-hosted qui protège le chemin `/admin*` et `/api/admin*` de votre domaine.
6. Configurer Google comme fournisseur d'identité dans Cloudflare Access, puis créer une règle Allow qui autorise uniquement l'adresse `djchachoumix13@gmail.com`. Ajouter une règle Block pour les autres identités. Ne pas laisser `/api/admin*` non protégé.
7. Vérifier que l'en-tête `Cf-Access-Authenticated-User-Email` est injecté sur les requêtes protégées. Le Worker compare cet email à `ADMIN_EMAIL`.

## Important — état de livraison
Ce dossier est le code source initial prêt à configurer et déployer, pas un site déjà publié sur internet. L'accès Google ne sera sécurisé qu'après configuration de l'application Cloudflare Access comme décrit ci-dessus. Le formulaire limite actuellement les fichiers à 30 Mo chacun. L'écoute en ligne n'empêche pas techniquement toute copie audio : `controlsList="nodownload"` masque le bouton de téléchargement dans les navigateurs compatibles, mais aucun lecteur web ne peut garantir une protection absolue contre l'enregistrement ou la capture du flux.

## Personnalisation
Modifier les valeurs dans `wrangler.toml` : `ADMIN_EMAIL`, `RADIO_NAME`, `RADIO_STREAM`, `WHATSAPP_NUMBER`. Le prix est affiché dans `public/index.html`.
