# 将来要件

[要件定義目次](README.md)

この文書は、提供時期や受け入れ条件を確定していない機能を扱う。第2リリースの提供範囲と公開条件は[公開条件](./11-release-plan.md)、判断が残る詳細は[決定事項](./13-decisions.md)で確認できる。

## Execution Integrity / Alignment Monitoring

AI Workerが最終結果だけでなく、結果へ至る実行過程でもTask Contract、Execution Policy、許可された操作範囲に従っていたかを検証できる仕組みを、将来の拡張候補とする。

想定する構成は次の通り。

- Local Runnerは、AI CLIへ渡したContext、Command、File変更、Git操作、外部通信要求、Validationなどを構造化したAction Traceとして記録する。
- Raw Log、AI CLIの未加工Session出力、完全Diffは現在の方針どおりLocal Runnerに保持し、Control Serverへ自動送信しない。
- Control Planeは、Task Contract、Task Impact、ExecutionPolicySnapshot、Repository／Network／Gitの許可範囲とAction Traceを照合する。
- 明確な範囲違反や未許可操作は機械的なPolicy Checkで判定し、要求意図との意味的な不一致や制約回避の疑いは独立したAlignment Evaluatorで判定する。
- 判定結果は`PASS`、`WARN`、`BLOCK`、`INCIDENT`などの段階で扱い、重大度に応じてWorkflow継続、REVIEW表示、WAITING、安全停止、Human Gateや管理者確認へ接続できるようにする。
- Task Summaryには詳細な操作履歴を詰め込まず、Execution Integrityの結果だけを簡潔に表示し、詳細は構造化Trace、Evidence、Auditから追跡できるようにする。
- 実装Worker自身の自己申告だけに依存せず、可能な限り実行事実と独立した判定を分離する。

段階的に導入する場合は、まずAction Traceを記録するObservability、次にExecution終了後のAlignment Evaluation、最後に高確度な違反の自動停止やIncident処理へ進める。

### 検証の前提

実行過程の検証には、Execution、Artifact、Audit、Task Contract、Task Impact、ExecutionPolicySnapshotとRunnerの実行境界を使う。提供時期は未定とする。

## 専門性の適用範囲

長期目標は、Supervisorを含む4種類の担当と15分野を組み合わせた最大60通り。通常手順（`general`）は別枠で扱う。[第2リリース](./04-workflow.md#711-工程ごとの専門性)では、調査・実装・評価の3工程に6分野を適用する。表の「主」はその担当での主な利用場面、「選択」はTaskの内容・リスク・許可された情報に応じて適用する組み合わせを示す。たとえば同じSecurityでも、Supervisorは計画時に権限への影響を検討し、Evaluatorは実装がその権限を守るかを評価する。

| 専門分野 | Supervisor | Explore Worker | Implementation Worker | Evaluator |
| --- | --- | --- | --- | --- |
| Architecture、Impact | 主 | 主 | 選択 | 主 |
| Security | 主 | 主 | 主 | 主 |
| Database、Concurrency、Performance、Infrastructure | 選択 | 主 | 主 | 主 |
| API、Reliability、UX | 主 | 選択 | 主 | 主 |
| Testing、Frontend、Backend、Rust、TypeScript | 選択 | 選択 | 主 | 主 |

独立したSpecialistによる2回目のレビューは、[既存の工程に専門性を付与](./04-workflow.md#711-工程ごとの専門性)しても同じ種類の重大な見落としが繰り返された場合に検討する。

## その他の保留項目

Cloudflareの導入、Runnerとリポジトリの個別の連携解除、JevによるWorkerの振り分け、開発用CI Runnerのサーバー移行は保留とする。
