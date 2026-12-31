# caststage

The Japanese reading of caststage is **キャストステージ**.

An inactive n8n template turns public GitHub discussions into a Japanese
two-speaker podcast. Ollama drafts the episode, vvoxd renders dialogue and
castd updates its RSS feed. All three run independently over HTTP APIs.

Search selects the latest public Issue or PR updated in the window involving
the configured user. Only a successful empty search falls back to public Events.
Incomplete results, rate limits and API errors stop the run. The sample covers
one thread and the first five comments and PR reviews each, with at most four
GitHub requests. Public excerpts sent to Ollama may contain untrusted text.

[Setup and limits](SETUP.md) · [Import JSON](generated/github-podcast.json)

Edit the source in `workflows/github-podcast/`. With Node.js 24, regenerate
and check the export and run offline tests with synthetic data.

```sh
node scripts/build-n8n-workflows.mjs
node scripts/build-n8n-workflows.mjs --check
node --test .github/scripts/*.test.ts test/*.test.mjs
hk run pre-commit --all
```

Roadmap includes optional pronunciation rules, Compose and Community Nodes integration.

<details>
<summary>日本語</summary>

caststage（キャストステージ）は GitHub の公開の議論を日本語の対談番組にする
無効状態の n8n テンプレートです。独立したサービスの HTTP API を使い、
Ollama で台本を作り、vvoxd で合成し、castd で RSS を更新します。

指定ユーザーが関与し、期間内に更新された最新の公開 Issue または PR を検索します。
正常に 0 件だった場合だけ公開 Events に切り替えます。不完全な結果、レート制限、
API エラーでは停止します。対象は 1 件でコメントと PR レビューは各先頭 5 件まで、
GitHub へのリクエストは最大 4 回です。Ollama に送る公開抜粋には信頼できない文が含まれ得ます。

[導入手順と制約](SETUP.md) · [インポート用 JSON](generated/github-podcast.json)

正本は `workflows/github-podcast/` です。Node.js 24 で上記のコマンドを実行し、
JSON を再生成して差分を確認し、合成データでオフラインテストします。

読み辞書、Compose、Community Nodes との統合は今後の検討事項です。

</details>
