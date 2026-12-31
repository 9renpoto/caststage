# Setup and limits

## Get the JSON

- **Local build** — With Node.js 24, run `npm ci --ignore-scripts` and
  `npm run check` from the repository root. This builds and verifies
  `generated/github-podcast.json`. Use `npm run build` to regenerate it alone.
  Keep local settings elsewhere because builds overwrite this file.
- **CI** — Sign in to GitHub, open Actions → CI and choose a successful run
  for the intended PR or commit. Under Artifacts, download `caststage-n8n`
  and extract `github-podcast.json`. Check the source before importing PR
  builds. If the artifact expired, build the corresponding commit locally.
- **Versioned releases** — When available, download `github-podcast.json`
  from the matching GitHub Release assets. Maintainers can attach the
  verified JSON from the matching tag's CI run to an existing draft release
  with `gh release upload TAG github-podcast.json` from the extracted directory.
  Replace TAG with the actual tag. CI does not create or publish releases.

## Configure n8n

1. Import `github-podcast.json` into n8n and keep it inactive.
   In **Configure** edit the config object. Set `user` to a GitHub login,
   `hours` to the lookback from execution time (1–720, default 24). **Daily** runs at
   07:00 UTC by default. Adjust its time and the workflow timezone together.
2. Set trusted HTTPS origins without paths or trailing slashes for `ollama`,
   `vvoxd` and `castd`. Set `model` to an installed Ollama model with JSON
   support and `voices` to two distinct numeric IDs from vvoxd GET /v1/voices.
   Confirm voice usage terms and credits before distribution.
3. Select the same n8n Bearer Auth credential on **Search threads** and
   **Read GitHub pages**. Use a fine-grained GitHub PAT with read-only Issues,
   Pull requests and Metadata permissions. Select only the private repositories
   you need in GitHub. Public repositories remain readable. Use a separate
   castd Bearer Auth credential on **Publish**.
   Keep tokens out of exports, code and GitHub Secrets.
4. Use isolated mock services for trials. Manual execution can publish even
   while inactive. Review model output and feed access before enabling.
   Each execution uses a new timestamped episode ID. Repeating a run can
   publish a duplicate.

### Search and privacy

GitHub applies `involves:LOGIN updated:START..END` in UTC, sorted by most
recent update with one result. Participation may predate the window. The
login defines the subject. The PAT controls access. There is no local repository
filter. GitHub can silently omit inaccessible results or lag behind updates.
Zero results end the run without an Events fallback. Reported permission
errors, rate limits, incomplete searches and mismatched thread URLs stop it.

At most three GitHub requests retrieve the thread, comments and PR reviews.
Only the first five comments and first five reviews are checked for in-window
entries. No inline reviews or later pages are fetched. Treat the title (160
characters), description (600) and excerpts (300 each) as untrusted input.

Ollama receives excerpts, vvoxd receives speech text and castd receives audio
and metadata. Private input does not guarantee private output. Use local or
trusted HTTPS services, restrict access to n8n, disable unnecessary execution
and error payload storage, and limit logs and backups. Protect both RSS and
audio downloads with authentication. The upload credential alone cannot do this.

<details>
<summary>日本語</summary>

## JSON の取得

- **ローカルビルド** — Node.js 24 でリポジトリ直下から `npm ci --ignore-scripts`、
  `npm run check` の順に実行し、`generated/github-podcast.json` を生成・検証します。
  再生成のみなら `npm run build` を使います。上書きされるため個別設定は別に保管してください。
- **CI** — GitHub にログインし、Actions → CI で該当 PR またはコミットの成功した実行を開きます。
  Artifacts から `caststage-n8n` をダウンロードし、`github-podcast.json` を展開します。
  PR 版のインポート前にソースを確認してください。保存期限が切れていれば該当コミットでビルドします。
- **バージョン指定** — 該当する GitHub Release の Assets に `github-podcast.json` が
  あれば取得できます。メンテナーは同じタグの CI で検証した JSON を展開し、そのディレクトリで
  `gh release upload TAG github-podcast.json` の TAG を実際のタグに置き換えて、
  既存のドラフト Release に添付できます。CI は Release を作成・公開しません。

## n8n の設定

1. n8n に `github-podcast.json` を読み込み、無効のままにします。
   **Configure** の config で `user` に GitHub ログイン名、`hours` に実行時点から
   遡る時間（1〜720、既定 24）を指定します。
   **Daily** の既定は毎日 07:00 UTC です。時刻とワークフローのタイムゾーンを調整します。
2. `ollama`、`vvoxd`、`castd` に信頼できる HTTPS 接続先をパスや末尾のスラッシュなしで
   設定します。`model` は導入済みの JSON 対応 Ollama モデル、`voices` は vvoxd の
   GET /v1/voices で確認した異なる数値 ID 2 件です。配信前に利用条件とクレジットを確認します。
3. **Search threads** と **Read GitHub pages** に同じ n8n Bearer Auth 資格情報を割り当てます。
   fine-grained PAT は Issues、Pull requests、Metadata の読み取り権限だけにし、GitHub 側で
   非公開アクセスを必要なリポジトリに限定します。全公開リポジトリは引き続き読み取り可能です。
   **Publish** には別の castd Bearer Auth 資格情報を割り当てます。トークンはエクスポート、
   コード、GitHub Secrets に含めません。
4. 試験には隔離したモックを使います。無効でも手動実行すると配信され得ます。
   有効化前に生成内容とフィードの公開範囲を確認します。実行ごとに時刻入りの新しい
   エピソード ID を使うため、再実行で重複配信する場合があります。

### 検索とプライバシー

GitHub に UTC で `involves:LOGIN updated:START..END` を指定し、更新日時の降順で
1 件取得します。本人の関与は期間より前の場合もあります。ログイン名で番組のテーマを、
PAT でアクセス範囲を指定します。ローカルのリポジトリフィルターはありません。
GitHub が権限のない結果を通知なく省略したり、検索への反映が遅れたりする場合があります。
0 件なら Events に切り替えず終了します。権限エラー、レート制限、不完全な検索結果、
スレッド URL の不一致では停止します。

検索、コメント、PR レビューの取得は最大 3 回です。コメントとレビューの各先頭 5 件から
期間内のものだけを使います。行単位のレビューや後続ページは取得しません。タイトル（160 字）、
説明（600 字）、抜粋（各 300 字）は信頼できない入力として扱ってください。

Ollama に抜粋、vvoxd に発話文、castd に音声とメタデータを送信します。出力は自動で非公開に
なりません。ローカルまたは信頼できる HTTPS 接続先を使い、n8n のアクセスを制限し、
不要な実行履歴・エラー本文の保存を無効化し、ログとバックアップの保持を制限してください。
アップロード用の認証だけでは保護できないため、RSS と音声の取得にも認証を設けてください。

</details>
