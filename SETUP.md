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
3. Select separate n8n Bearer Auth credentials on **Search public threads** / **Read public pages** (GitHub
   PAT with public read access only) and **Publish** (castd API token).
   Keep tokens out of exports, code and GitHub Secrets.
4. Use isolated mock services for trials. Manual execution can publish even
   while inactive. Review model output and feed access before enabling.
   Each execution uses a new timestamped episode ID. Repeating a run can
   publish a duplicate.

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

<details>
<summary>日本語</summary>

1. n8n に `generated/github-podcast.json` を読み込み、無効のままにします。
   **Configure** の config で `user` に GitHub ログイン名、`hours` に実行時点から
   遡る時間（1〜720、既定 24）、`requests` に代替 Events のページ数（1〜3、各 100 件）を指定します。
   **Daily** の既定は毎日 07:00 UTC です。時刻とワークフローのタイムゾーンを調整します。
2. `ollama`、`vvoxd`、`castd` に信頼できる HTTPS 接続先をパスや末尾のスラッシュなしで
   設定します。`model` は導入済みの JSON 対応 Ollama モデル、`voices` は vvoxd の
   GET /v1/voices で確認した異なる数値 ID 2 件です。配信前に利用条件とクレジットを確認します。
3. n8n の Bearer Auth 資格情報を **Search public threads** / **Read public pages**（公開情報の読み取り専用 GitHub PAT）
   と **Publish**（castd API トークン）に別々に割り当てます。トークンはエクスポート、
   コード、GitHub Secrets に含めません。
4. 試験には隔離したモックを使います。無効でも手動実行すると配信され得ます。
   有効化前に生成内容とフィードの公開範囲を確認します。実行ごとに時刻入りの新しい
   エピソード ID を使うため、再実行で重複配信する場合があります。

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

</details>
