# 初回リリース後の将来要件

[要件定義目次](../requirements-draft.md)

この文書は、2026年9月30日の公開ベータに必須ではない将来要件を整理するための補助文書である。初回リリースの正本は`11-release-plan.md`の「19.2 公開ベータの基準機能」とし、同文書の「19.3 進捗が良い場合の実装順」に記載済みの追加機能は引き続きそちらを参照する。

ここに記載した内容は将来設計の方向性であり、実装時期、優先順位、受け入れ条件を確定するものではない。正式に着手する場合は、関連する要件、Protocol、Data Model、受け入れシナリオを改めて定義する。

## Execution Integrity / Alignment Monitoring

AI Workerが最終結果だけでなく、結果へ至る実行過程でもTask Contract、Execution Policy、許可された操作範囲に従っていたかを検証できる仕組みを、初回リリース後の拡張候補とする。

想定する構成は次の通り。

- Local Runnerは、AI CLIへ渡したContext、Command、File変更、Git操作、外部通信要求、Validationなどを構造化したAction Traceとして記録する。
- Raw Log、AI CLIの未加工Session出力、完全Diffは現在の方針どおりLocal Runnerに保持し、Control Serverへ自動送信しない。
- Control Planeは、Task Contract、Task Impact、ExecutionPolicySnapshot、Repository／Network／Gitの許可範囲とAction Traceを照合する。
- 明確な範囲違反や未許可操作は機械的なPolicy Checkで判定し、要求意図との意味的な不一致や制約回避の疑いは独立したAlignment Evaluatorで判定する。
- 判定結果は`PASS`、`WARN`、`BLOCK`、`INCIDENT`などの段階で扱い、重大度に応じてWorkflow継続、REVIEW表示、WAITING、安全停止、Human Gateや管理者確認へ接続できるようにする。
- Task Summaryには詳細な操作履歴を詰め込まず、Execution Integrityの結果だけを簡潔に表示し、詳細は構造化Trace、Evidence、Auditから追跡できるようにする。
- 実装Worker自身の自己申告だけに依存せず、可能な限り実行事実と独立した判定を分離する。

段階的に導入する場合は、まずAction Traceを記録するObservability、次にExecution終了後のAlignment Evaluation、最後に高確度な違反の自動停止やIncident処理へ進める。

この機能は公開ベータの必須要件には含めない。初回リリースで既に持つExecution、Artifact、Audit、Task Contract、Task Impact、ExecutionPolicySnapshot、Runner実行境界を土台として、第2リリース以降で追加することを想定する。
