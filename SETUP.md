# Setup and limits

1. Import `generated/github-podcast.json` into n8n and keep it inactive.
   In **Configure** edit the config object. Set `user` to a GitHub login,
   `hours` to the lookback from execution time (1–720, default 24) and
   `requests` to the fallback page budget (1–3, 100 events each). **Daily** runs at
   07:00 UTC by default. Adjust its time and the workflow timezone together.
2. Set trusted HTTPS origins without paths or trailing slashes for `ollama`,
   `vvoxd` and `castd`. Set `model` to an installed Ollama model with JSON
   support and `voices` to two distinct numeric IDs from vvoxd GET /v1/voices.
   Confirm voice usage terms and credits before distribution.
3. Select separate n8n Bearer Auth credentials on **Search threads** / **Read GitHub pages** (GitHub
   PAT with public read access only) and **Publish** (castd API token).
   Keep tokens out of exports, code and GitHub Secrets.
4. Use isolated mock services for trials. Manual execution can publish even
   while inactive. Review model output and feed access before enabling.
   Each execution uses a new timestamped episode ID. Repeating a run can
   publish a duplicate.

### Default public mode

One Search request selects the newest public thread by update time using
`involves:`. The user's own interaction may predate the window. Indexing can lag.
One comments request and, for PRs, one reviews request sample only the first
five of each and retain in-window entries. Ollama receives the title (160),
description (600) and excerpts (300 characters each). Later pages and inline
review comments are omitted. Treat these excerpts as untrusted content.
Rate limits, incomplete searches and failed requests stop processing.
Only zero matches trigger 1–3 Events pages instead (at most four calls in total).

On fallback, only explicitly public events from the public user events endpoint qualify.
GitHub history may lag or be capped. Up to five repository/event pairs ranked
by count reach Ollama. No topics means no upload. Model output may be inaccurate.
Invalid pages, malformed scripts and invalid or partial MP3 frames stop delivery.
Frame checks cannot detect omitted speech or truncation at a frame boundary.
castd receives one multipart PUT and handles feed updates.

### Optional repository scope

Leave `includePrivate: false, allowedRepos: []` for public access. To include
private material, set `includePrivate: true, allowedRepos: ["example/demo", "example/next"]`
in **Configure** on your local copy. Replace the examples with 1–8 approved
owner/repository entries. The input limit applies before case folding and
deduplication. One GitHub Search query combines repeated `repo:` qualifiers.
As a conservative limit, caststage rejects a full query over 256 characters
before URL encoding, including login and time range. Shorten the list if needed.
The first page requests one slot per distinct repository. Several hits can
come from the same repository. All returned hits must match the allowlist.
Only the latest thread overall supplies the episode, with response order
breaking ties. Keep configured exports out of version control.

For this mode replace the public-only credential on **Search threads** and
**Read GitHub pages** with the same fine-grained PAT restricted to the selected
repositories, with read-only Metadata, Issues and Pull requests access.
Search uses only the listed repositories (public or private). Zero matches stop the run,
even when GitHub hides inaccessible results. No Events fallback applies.
Search plus comments, optional reviews and a repository visibility check cost
at most four requests. Only one thread and the first five entries per list
qualify. Unknown visibility, conflicting repository identities and HTTP errors
stop processing before generation.

Ollama receives excerpts, vvoxd receives speech text and castd receives audio
and metadata. Private input does not guarantee private output. Use local or
trusted HTTPS services, restrict access to n8n, disable unnecessary execution
and error payload storage, and limit logs and backups. Protect both RSS and
audio downloads with authentication. The upload credential alone cannot do this.

<details>
<summary>日本語</summary>

1. n8n に `generated/github-podcast.json` を読み込み、無効のままにします。
   **Configure** の config で `user` に GitHub ログイン名、`hours` に実行時点から
   遡る時間（1〜720、既定 24）、`requests` に代替 Events のページ数（1〜3、各 100 件）を指定します。
   **Daily** の既定は毎日 07:00 UTC です。時刻とワークフローのタイムゾーンを調整します。
2. `ollama`、`vvoxd`、`castd` に信頼できる HTTPS 接続先をパスや末尾のスラッシュなしで
   設定します。`model` は導入済みの JSON 対応 Ollama モデル、`voices` は vvoxd の
   GET /v1/voices で確認した異なる数値 ID 2 件です。配信前に利用条件とクレジットを確認します。
3. n8n の Bearer Auth 資格情報を **Search threads** / **Read GitHub pages**（公開情報の読み取り専用 GitHub PAT）
   と **Publish**（castd API トークン）に別々に割り当てます。トークンはエクスポート、
   コード、GitHub Secrets に含めません。
4. 試験には隔離したモックを使います。無効でも手動実行すると配信され得ます。
   有効化前に生成内容とフィードの公開範囲を確認します。実行ごとに時刻入りの新しい
   エピソード ID を使うため、再実行で重複配信する場合があります。

### 既定の公開モード

Search を 1 回実行し、`involves:` で最新の公開スレッドを更新日時順に 1 件選びます。
本人が関与した時刻は対象期間より前の場合があります。検索索引の反映には遅延があります。
コメントと PR の場合はレビューを各 1 回取得し、先頭 5 件ずつから期間内の分を抽出します。
Ollama に渡す上限はタイトル 160 字、説明 600 字、抜粋各 300 字です。後続ページと
行単位のレビューコメントは含みません。抜粋は信頼できない入力として扱ってください。
レート制限、検索の不完全な結果、取得失敗時は停止します。
検索が正常に 0 件を返したときだけ Events を 1〜3 ページ取得します（合計最大 4 回）。

代替時は GitHub の公開ユーザーイベント API で公開と明示されたイベントだけが対象です。
履歴には遅延や件数制限があります。リポジトリとイベント種別の組を件数順に最大 5 件
Ollama に渡します。話題がなければ配信しません。モデルの出力には誤りがあり得ます。
ページや台本の形式異常、MP3 フレームの異常や途中切断で停止します。発話の欠落や
フレーム境界での切断は検出できません。castd が 1 回の multipart PUT を受けて
フィードを更新します。

### 任意のリポジトリ限定モード

公開限定では `includePrivate: false, allowedRepos: []` のまま使います。非公開情報も
対象とする場合は手元の **Configure** に `includePrivate: true, allowedRepos: ["example/demo", "example/next"]`
を指定し、例を許可した所有者名/リポジトリ名 1〜8 件に置き換えます。入力件数の検査後に
小文字へ正規化して重複を除去し、複数の `repo:` 条件を 1 回の GitHub Search にまとめます。
caststage は安全側の上限として、ログイン名と期間を含む URL エンコード前の検索式が
256 文字を超える場合は停止します。その場合はリストを短くしてください。
先頭ページの取得枠は重複を除いた件数分です。同じリポジトリから複数件返る場合もあります。
返された候補をすべて許可リストと照合し、全体で最新の 1 件だけをエピソードに使います。
同時刻なら先に返されたものを選びます。設定済みのエクスポートはバージョン管理から除外します。

このモードでは **Search threads** と **Read GitHub pages** の公開用資格情報を、
指定リポジトリだけに限定した同一の fine-grained PAT に変更します。Metadata、Issues、
Pull requests の読み取り権限だけを使います。公開・非公開を問わず検索先は指定したリスト内のみです。
権限不足で検索結果が隠された場合を含め、0 件なら終了し Events には切り替えません。
検索、コメント、PR の場合のレビュー、リポジトリの公開区分の確認で合計最大 4 回です。
対象は 1 スレッド、各リストの先頭 5 件までです。公開区分が不明、リポジトリ情報が矛盾、
HTTP エラーの場合は生成前に停止します。

Ollama に抜粋、vvoxd に発話文、castd に音声とメタデータを送信します。出力は自動で非公開に
なりません。ローカルまたは信頼できる HTTPS 接続先を使い、n8n のアクセスを制限し、
不要な実行履歴・エラー本文の保存を無効化し、ログとバックアップの保持を制限してください。
アップロード用の認証だけでは保護できないため、RSS と音声の取得にも認証を設けてください。

</details>
