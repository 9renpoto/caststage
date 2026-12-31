# caststage

The Japanese reading of caststage is **キャストステージ**.

An inactive n8n template turns public GitHub event counts into a Japanese
two-speaker podcast. Ollama drafts the episode, vvoxd renders dialogue and
castd updates its RSS feed. All three run independently over HTTP APIs.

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

caststage（キャストステージ）は GitHub の公開イベント件数を日本語の対談番組にする
無効状態の n8n テンプレートです。独立したサービスの HTTP API を使い、
Ollama で台本を作り、vvoxd で合成し、castd で RSS を更新します。

[導入手順と制約](SETUP.md) · [インポート用 JSON](generated/github-podcast.json)

正本は `workflows/github-podcast/` です。Node.js 24 で上記のコマンドを実行し、
JSON を再生成して差分を確認し、合成データでオフラインテストします。

読み辞書、Compose、Community Nodes との統合は今後の検討事項です。

</details>
