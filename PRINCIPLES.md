# Design principles for caststage

**Draft for maintainer review.** The examples reflect current choices. The
rules and their priority are proposed. When rules conflict, apply the earlier
one and flag the conflict for review. See [Goals](GOALS.md) for outcomes.

## P1 — Decide who may listen separately

- **Rule:** When source access is broader than the intended audience, protect every downstream copy before enabling delivery.
- **Because:** A fine-grained GitHub PAT limits private access while retaining public reads. It says nothing about who can hear the episode.
- **Example:** Let GitHub credentials alone govern repository access. Keep the workflow inactive until the operator reviews model and speech services, log retention, RSS and audio access separately.

## P2 — Stop on broken evidence

- **Rule:** When inputs are incomplete or inconsistent, skip the episode even if a scheduled slot goes empty.
- **Because:** A fluent script can conceal a failed search or a comment from a different thread.
- **Example:** End quietly on zero matches. Surface an incomplete search or a mismatched review URL and stop before synthesis.

## P3 — Keep services replaceable

- **Rule:** When adding a capability, keep source selection, script preparation and service calls in caststage. Leave model inference, speech synthesis and feed hosting to independent services.
- **Because:** Self-hosters can reuse what they run and change one service at a time.
- **Example:** Start with GitHub activity and orchestrate Ollama, vvoxd and castd over HTTP. A second source should reuse the speech and delivery stages.

## P4 — Start with an importable n8n workflow

- **Rule:** When a shortcut requires a new deployment, prefer a workflow that fits an existing n8n installation.
- **Because:** Operators should be able to inspect connections and own their credentials.
- **Example:** Keep transport and authentication in n8n HTTP Request nodes. Do not require a Compose stack or Community Nodes to try the workflow.

## P5 — Use maintained contracts and check real data

- **Rule:** When a maintained dependency reduces handwritten contracts, use it after checking license, security and compatibility. Retain runtime checks at external boundaries.
- **Because:** Strict TypeScript can catch a misspelled parameter. It cannot guarantee the shape of a response.
- **Example:** Use Octokit types at build time and validate unknown JSON before forming a URL. Code nodes remain standalone JavaScript.

## P6 — Review source and distribute builds

- **Rule:** When review convenience and direct downloads compete, keep TypeScript in Git and distribute reproducible JSON separately.
- **Because:** Contributors can inspect one change without reviewing generated code twice.
- **Example:** Use the ordinary OSS repository and the CI artifact. A future versioned Release can carry the same verified file without requiring a GitHub template repository.

## Changelog

- 2026-12-31 — Proposed from the workflow, credential and distribution decisions in PRs #2–#9. Approval pending.

<details>
<summary>日本語</summary>

**メンテナー確認用の草案です。** 例は現在の選択を踏まえています。規範と優先順位は提案です。
競合時は上位を優先し、競合点をレビューに出します。成果の測り方は[目標](GOALS.md)に記載します。

**P1 — 聴取できる人は別に決める**

情報源の閲覧範囲が想定リスナーより広い場合、配信前に各処理先のデータを保護します。
fine-grained PAT で非公開アクセスを限定しても公開情報は読み取れ、聴取者は制限されません。
リポジトリ権限は GitHub の資格情報に一本化し、モデルと音声サービス、ログ保持、RSS、
音声へのアクセスを運用者が個別に確認するまでは無効のままにします。

**P2 — 根拠が崩れたら停止する**

入力の欠落や矛盾があれば定時配信を見送ります。自然な台本でも検索失敗や別スレッドの混入を
隠せるためです。検索が 0 件ならそのまま終了し、不完全な検索やレビュー URL の不一致は
エラーとして音声合成前に停止します。

**P3 — サービスを交換できるようにする**

機能追加時も caststage は情報源と話題の選定、台本の準備、サービスの呼び出しを担当します。
推論、音声合成、フィード配信を独立させれば、手元の環境を活用し個別に交換できます。
まず GitHub の活動を扱い、HTTP で Ollama、vvoxd、castd を連携します。
次の情報源でも音声と配信の処理を再利用します。

**P4 — n8n に取り込める構成から始める**

新たな環境構築が必要になる場合は、既存の n8n に導入できる構成を優先します。
運用者が接続と資格情報を管理できるよう、通信と認証は n8n の HTTP Request ノードに任せます。
試用に Compose や Community Nodes を必須としません。

**P5 — 保守される型を活用し、実データも検証する**

自前の型定義を減らせる依存はライセンス、安全性、互換性を確認して採用します。
厳格な TypeScript は引数の誤記を検出できますが、実際の応答形式まで保証できません。
ビルド時に Octokit の型を使い、URL を組み立てる前に未知の JSON を実行時に検証します。
Code ノードは単独で動く JavaScript を維持します。

**P6 — ソースをレビューし、生成物を配布する**

入手しやすさとレビューのしやすさが競合したら、TypeScript を Git で管理し、再現可能な JSON を
別に配布します。同じ変更を二度確認せずに済みます。通常の OSS リポジトリと CI 成果物を使い、
将来は検証済みのファイルをバージョン付き Release にも添付できます。GitHub テンプレート化は不要です。

**変更履歴**　2026-12-31 — PR #2〜#9 のワークフロー、認証、配布の判断から起草。承認待ちです。

</details>
