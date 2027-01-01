# caststage

[![Coverage](https://9renpoto.github.io/caststage/coverage.svg)](https://github.com/9renpoto/caststage)

The Japanese reading of caststage is **キャストステージ**.

An inactive n8n template turns GitHub discussions into a Japanese
two-speaker podcast. Ollama drafts the episode, vvoxd renders dialogue and
castd updates its RSS feed. All three run independently over HTTP APIs.

GitHub Search selects the latest Issue or PR involving the configured user
and updated within the time window. An empty result ends the run. API errors
and incomplete searches stop generation. There is no Events fallback.

**The GitHub credential determines access.** Use one short-lived fine-grained
PAT with read-only Issues, Pull requests and Metadata permissions for both
GitHub nodes. Limit private access to the necessary repositories. All public
repositories remain readable, so matching public discussions elsewhere can
also appear. Avoid classic PATs because they can grant much broader access.
See [GitHub token permissions](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens)
and [Search access limits](https://docs.github.com/en/rest/search/search).

Private content can reach Ollama, vvoxd and castd through excerpts, scripts
and audio. Use trusted services, authenticate RSS and media downloads, and
minimize execution and log retention. Output is not automatically private.

[Get the workflow and configure n8n](SETUP.md)

The JSON is a build output ignored by Git. Run `npm run build` locally or
download and extract the `caststage-n8n` artifact from a successful CI run.
For a versioned build, look for `github-podcast.json` under the matching
[Release](https://github.com/9renpoto/caststage/releases) when available.

Edit TypeScript in `workflows/github-podcast/`. Node.js 24 strips erasable types
when loading the builder. Code nodes contain standalone JavaScript and need no
additional packages. CI checks strict types, export consistency and synthetic
fixtures. Run the final command only if you use hk.

[Octokit types](https://github.com/octokit/types.ts) check GitHub REST parameters
and response field names at build time. External values still undergo runtime
validation. The HTTP Request nodes own authentication and transport. No Octokit
client or module permissions are required inside n8n.

```sh
npm ci --ignore-scripts
npm run build
npm run check
hk run pre-commit --all
```

Roadmap includes optional pronunciation rules, Compose and Community Nodes integration.

<details>
<summary>日本語</summary>

[![カバレッジ](https://9renpoto.github.io/caststage/coverage.svg)](https://github.com/9renpoto/caststage)

caststage（キャストステージ）は GitHub の議論を日本語の対談番組にする
無効状態の n8n テンプレートです。独立したサービスの HTTP API を使い、
Ollama で台本を作り、vvoxd で合成し、castd で RSS を更新します。

指定ユーザーが関与し、対象期間内に更新された最新の Issue または PR を GitHub で検索します。
0 件で終了し、API エラーや不完全な検索結果では生成を停止します。Events には切り替えません。

**アクセス範囲は GitHub の資格情報で決まります。** 両方の GitHub ノードに同じ短期の
fine-grained PAT を使い、Issues、Pull requests、Metadata の読み取り権限だけを付与します。
非公開アクセスは必要なリポジトリに限定してください。全公開リポジトリは引き続き読み取り可能で、
他の公開リポジトリの議論も検索条件に合えば対象になります。権限が広くなり得る classic PAT は避けてください。
[GitHub のトークン権限](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens)
と[検索のアクセス制限](https://docs.github.com/en/rest/search/search)を参照してください。

抜粋、台本、音声を通じて非公開情報が Ollama、vvoxd、castd に渡る可能性があります。
信頼できる接続先を使用し、RSS と音声に認証を設け、ログと実行履歴の保存を制限してください。
出力は自動で非公開になりません。

[ワークフローの取得と n8n の設定](SETUP.md)

JSON は Git の追跡対象外です。ローカルで `npm run build` を実行するか、
成功した CI の成果物 `caststage-n8n` をダウンロードして展開してください。
特定バージョンは、該当する [Release](https://github.com/9renpoto/caststage/releases) に
`github-podcast.json` が添付されていれば取得できます。

正本は `workflows/github-podcast/` の TypeScript です。Node.js 24 が読み込み時に
型を除去し、Code ノードには追加パッケージ不要の JavaScript が入ります。
CI は厳格な型チェック、生成物の一致、合成データによるテストを確認します。
上記の最後のコマンドは hk 利用時のみ実行します。

[Octokit の型](https://github.com/octokit/types.ts)で GitHub REST のパラメーターと応答の
フィールド名をビルド時に確認し、外部の値は実行時にも検証します。通信と認証は
HTTP Request ノードが担当します。n8n 内で Octokit クライアントの導入や外部モジュールの
許可は不要です。

読み辞書、Compose、Community Nodes との統合は今後の検討事項です。

</details>
