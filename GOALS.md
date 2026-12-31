# Project goals for caststage

**Proposed for review, in priority order.** These milestones measure progress
under the [principles](PRINCIPLES.md). Review them at each release. A missing
trial means that the outcome is unknown. The goals do not authorize deployment.

## Project goals

### G1 — Hear one episode in isolation

- **Metric:** Playable episodes per synthetic GitHub thread.
- **Baseline:** 2026-12-31 — One inactive workflow imported and exported in n8n 2.49.2 with zero executions. Playback is untested.
- **Target:** At the isolated trial, one input produces one RSS item with the expected title and playable two-speaker audio.
- **Guardrail:** Zero external deliveries. Empty results, API errors and broken audio each produce zero uploads.
- **Method:** Run one synthetic thread against isolated services. Compare the test feed before and after, play the enclosure, then inspect the upload log for each negative case.

### G2 — Reproduce the distributed workflow

- **Metric:** Byte-identical JSON copies across a clean build, CI and a versioned Release.
- **Baseline:** 2026-12-31 — Local and [CI](https://github.com/9renpoto/caststage/actions/runs/52962363579) matched (2 of 3 paths). No Release asset yet.
- **Target:** All three copies match at the first versioned distribution.
- **Guardrail:** Zero tracked exports, embedded credentials or active workflows.
- **Method:** At the same revision run `npm ci --ignore-scripts && npm run check`, compare the three files with `sha256sum` and check `git ls-files generated` is empty.

### G3 — Validate a self-hosted installation

- **Metric:** Successful end-to-end trials on an operator's existing home lab.
- **Baseline:** 2026-12-31 — Zero documented integration trials. Internal transport and client playback remain unverified.
- **Target:** At a separately approved pilot, one synthetic episode plays for an authorized listener using existing services.
- **Guardrail:** Zero anonymous reads of either the feed or media and zero changes to the production feed.
- **Method:** Use a separate test feed, record the player result, compare authenticated and anonymous GET status codes for both URLs and compare production item IDs before and after.

## Subsystem goals

### Collection and script → serves G1

- **Metric:** Selected threads and GitHub requests per run.
- **Baseline:** 2026-12-31 — Synthetic PR fixtures select one thread with three planned requests.
- **Target:** At G1, one matching thread with at most three requests.
- **Guardrail:** Zero scripts from incomplete searches or mismatched discussion links.
- **Method:** Run `npm test` and compare the fixture paths with the isolated HTTP request log.

### Workflow export → serves G2

- **Metric:** Original fields preserved by n8n import and export.
- **Baseline:** 2026-12-31 — All five top-level fields matched, including 11 nodes and 10 connections.
- **Target:** Preserve every supplied field at the first versioned distribution.
- **Guardrail:** Zero executions and zero credential records during verification.
- **Method:** In an empty offline database run `n8n import:workflow --input=github-podcast.json` and `n8n export:workflow --all --output=out.json`. Compare each input field with the first exported workflow and count execution and credential rows.

## Open decisions and non-goals

For G3, discuss internal transport, fixed daily windows, stable edition IDs,
a retry that leaves one item, and a player such as Overcast. Today the window
rolls and a retry can duplicate an episode. See [Setup](SETUP.md).

After the pilot, evaluate a second source or multiple topics against listener
needs, then a pronunciation dictionary against observed errors. Consider
Compose or Community Nodes only if setup trials show recurring friction.
Building a model, speech engine or feed server is outside this project.

<details>
<summary>日本語</summary>

**優先順に並べたレビュー用の提案です。** [設計原則](PRINCIPLES.md)に沿って進捗を測り、
リリースごとに見直します。試験が未実施なら結果は不明です。この目標は導入の許可を意味しません。

**G1 — 隔離環境で 1 話を聴く**

合成 GitHub スレッド当たりの再生可能な話数を測ります。2026-12-31 時点で n8n 2.49.2
への取り込みと再出力は無効状態の 1 件、実行は 0 件で、再生は未検証です。隔離試験では
合成入力 1 件から期待したタイトルの RSS 項目 1 件が増え、対談音声を再生できることを確認します。
外部配信は 0 件とし、空の結果、API エラー、壊れた音声ではアップロードも各 0 件とします。
試験フィードの前後差分、音声の再生、各異常系のアップロードログで判定します。

**G2 — 配布したワークフローを再現する**

同じ JSON を取得できる経路数を測ります。2026-12-31 時点でローカルと
[CI](https://github.com/9renpoto/caststage/actions/runs/52962363579) の 2 経路は一致し、
Release 添付は未実施です。最初のバージョン付き配布で 3 経路すべての一致を目指します。
同じリビジョンで `npm ci --ignore-scripts && npm run check` を実行し、3 ファイルの
`sha256sum` を比較します。`git ls-files generated` の出力は空、資格情報の埋め込みと
有効状態のワークフローはいずれも 0 件とします。

**G3 — 手元の環境で導入を検証する**

既存ホームラボでの一連の試験の成功数を測ります。2026-12-31 時点で記録済み試験は 0 件、
内部通信とクライアント再生は未検証です。別途承認を得た試験で、既存サービスを使い、
許可された利用者が試験用フィードの合成エピソード 1 話を再生できることを目指します。
再生結果、フィードと音声の認証あり・なしの GET 応答、本番の項目 ID の前後差分を確認し、
匿名取得の成功と本番フィードの変更は各 0 件とします。

**収集と台本 → G1**　2026-12-31 の合成 PR 試験では 1 スレッドを選び、通信予定は 3 回です。
G1 でも該当 1 件、通信 3 回以内を目指します。不完全な検索やリンク不一致からの台本生成は 0 件です。
`npm test` の合成データのパスと隔離環境の HTTP ログを比較します。

**ワークフロー出力 → G2**　2026-12-31 時点で 11 ノード、10 接続を含む最上位 5 項目が一致しました。
最初のバージョン付き配布でも入力全項目を維持します。空のオフライン DB で
`n8n import:workflow --input=github-podcast.json` と `n8n export:workflow --all --output=out.json`
を実行し、先頭のワークフローと各項目を比較します。実行履歴と資格情報の行数は各 0 件とします。

**未決事項と対象外**　G3 では内部通信、固定の日次集計期間、安定した版 ID、再実行しても
1 件を維持すること、Overcast などの再生環境を議論します。現在は実行時から遡るため、
再実行で重複する場合があります。[導入手順](SETUP.md)を参照してください。

試験導入後にリスナーの需要から別の情報源や複数話題を、次に実際の誤読から読み辞書を検討します。
導入時の問題が繰り返し観測された場合に Compose や Community Nodes を検討します。
モデル、音声エンジン、フィードサーバーの開発は対象外です。

</details>
