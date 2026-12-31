# caststage

The Japanese reading of caststage is **キャストステージ**.

An inactive n8n template turns public GitHub discussions into a Japanese
two-speaker podcast. Ollama drafts the episode, vvoxd renders dialogue and
castd updates its RSS feed. All three run independently over HTTP APIs.

By default, Search selects the latest public Issue or PR updated in the window involving
the configured user. Only a successful empty search falls back to public Events.
Incomplete results, rate limits and API errors stop the run. The sample covers
one thread and the first five comments and PR reviews each, with at most four
GitHub requests. Public excerpts sent to Ollama may contain untrusted text.

**Private access is off by default.** Enabling `includePrivate: true` requires
1–8 entries in `allowedRepos`. One search across these repositories selects
the latest thread overall. No Events fallback runs in this mode. Private
content can reach Ollama, vvoxd and castd through excerpts, scripts and audio.
Use trusted services, require authentication for RSS and media, and limit log
and execution retention. Output is not automatically private.

[Setup and limits](SETUP.md) · [Import JSON](generated/github-podcast.json)

Edit TypeScript in `workflows/github-podcast/`. Node.js 24 strips erasable types
when loading the builder. Code nodes contain standalone JavaScript and need no
additional packages. CI checks strict types, export consistency and synthetic
fixtures. Run the final command only if you use hk.

```sh
npm ci --ignore-scripts
npm run build
npm run check
hk run pre-commit --all
```

Roadmap includes optional pronunciation rules, Compose and Community Nodes integration.

<details>
<summary>日本語</summary>

caststage（キャストステージ）は GitHub の公開の議論を日本語の対談番組にする
無効状態の n8n テンプレートです。独立したサービスの HTTP API を使い、
Ollama で台本を作り、vvoxd で合成し、castd で RSS を更新します。

既定では指定ユーザーが関与し、期間内に更新された最新の公開 Issue または PR を検索します。
正常に 0 件だった場合だけ公開 Events に切り替えます。不完全な結果、レート制限、
API エラーでは停止します。対象は 1 件でコメントと PR レビューは各先頭 5 件まで、
GitHub へのリクエストは最大 4 回です。Ollama に送る公開抜粋には信頼できない文が含まれ得ます。

**非公開アクセスは既定で無効です。** `includePrivate: true` の場合、`allowedRepos`
に 1〜8 件指定します。指定先を一度に検索して全体で最新の 1 件を選び、Events には切り替えません。
抜粋、台本、音声を通じて非公開情報が Ollama、vvoxd、castd に渡る可能性があります。
信頼できる接続先を使用し、RSS と音声に認証を設け、ログと実行履歴の保存を制限してください。
出力は自動で非公開になりません。

[導入手順と制約](SETUP.md) · [インポート用 JSON](generated/github-podcast.json)

正本は `workflows/github-podcast/` の TypeScript です。Node.js 24 が読み込み時に
型を除去し、Code ノードには追加パッケージ不要の JavaScript が入ります。
CI は厳格な型チェック、生成物の一致、合成データによるテストを確認します。
上記の最後のコマンドは hk 利用時のみ実行します。

読み辞書、Compose、Community Nodes との統合は今後の検討事項です。

</details>
