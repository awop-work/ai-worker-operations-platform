# AWOP-10-35 条件・状態判断の整理：途中経過

- Worker: `coordinator`
- Attempt: 手動記録／decision-sweep-20261024 の継続
- Outcome: `partial`
- Execution Repository: `spec`（対象は5リポジトリ）
- Updated At: 2026-10-24T02:24:49Z

## 実行結果

対象は利用者が指定した5リポジトリのリファクタリング。複数の責務を混ぜた条件、判断の重複、暗黙の状態を整理し、入力の許可範囲、拒否理由、短絡評価、認可・世代・競合の境界を維持する。**全体は未完了**。

## 変更Path

- `protocol:runner-api/`：Request Intake、Code Graph、Decision Answer、Initial Analysis Transport、Conversation、Task Contract Schema。
- `protocol:common/`、`protocol:browser-api/project-removal-contract.ts`：既存エラーコードのメッセージ選択。
- `protocol:tests/code-graph-contract.test.ts`、`protocol:tests/runner-protocol-contract.test.ts`：意味のある不足ケース。
- `web:src/app/human-gates/`：編集可否と拒否理由。
- `control-plane:src/app/api/projects/`：13入口の認可結果解釈と対象12テストファイル。
- この手動記録。各実行の正確な変更ファイルはHostの実行Summaryに記録済み。

## 検証

- Protocol：Request Intake、Code Graph、4種類のエラーメッセージ選択、Decision Answerの共通Session照合、Initial Analysis Claim、Conversationの5判断を整理した。公開型・wire形式を変更していない。
- Protocolの統合検証：Node.js 24.22.1で現在の全ソース・設定・テストと一致する隔離コピーを使用。`npm run typecheck`、`npm test`が成功し、197件成功・失敗0・skip0。型定義36ファイルは変更前とbyte一致。`npm pack --dry-run --offline --json`は74ファイルで、削除済みRegistration中継ファイルの生成物は含まれない。12公開入口の型・実行対象24パスを確認した。公開・配布操作は行っていない。
- Web Human Gate：編集可否と拒否理由を一つのfeature内判断に統合。既存26件、可否500通り、理由優先順位98通りの比較が成功。表示文言・RETURN/ESCALATE・既存Boolean呼出しを維持した。実ソースと確認済み整理案のbyte一致をCoordinatorが再確認し、この限定タスクは受け入れた。
- Control Plane：13入口の認可結果を、本人・Project照合、役割・操作、Versionの各確認へ分けた。対象83件成功・skip0、型検査・対象lint成功。追加14件を含み、既存テストは維持。Coordinatorは13ソース全体のASTを、同じ拒否を返す連続guardを評価順に結合して比較し、一致を確認した。実DB・critical検証と全体チェックは最終snapshotで行うため未実施。

## Findings

Control Planeの応答形式と所有者・親との照合、Workflow、Task/Request、支援機能、Persistence、RunnerのRuntime・認証回復・fixture/native、Webの残りのfeature、仕様側Toolingに調査済みの修正候補が残る。必要な同種の入力形式・同一性・安全性の証明は、根拠を記録して維持する。

Webの受付状態・接続状態・polling、Control Planeの応答照合の修正を継続する。Runnerの受付判定は隔離コピーの整理案で既存9件・受理組合せと不正入力66件が変更前後一致したが、登録リポジトリへの適用はまだ完了していない。RunnerとWebの受付状態の受理範囲には既存の差があり、今回揃えない。

Persistenceの残り685候補には完了した分類結果がない。直近の読み取り担当は応答の出力上限で正式報告に至らなかった。完了扱いにせず、対象をさらに小さくして再調査する。その他の完了済みレビューにも未修正の指摘があり、レビューの受入を修正の完了とみなさない。

一部の実装報告は私有ledger保存や検証環境の制約でpartialだった。Coordinatorが不足成果物を回収しても過去の報告状態を書き換えず、必要な正式再報告・条件評価と最終検証を別に残す。共通基盤の閾値やGateを変更して通過させていない。

既存のNode更新、class・中継ファイル・署名処理の修正と他者の差分を維持した。commit、push、PR、deploy、外部サービスへの変更操作は行っていない。

## Follow-up

各リポジトリの残る修正候補を適用し、限定タスクごとの実差分・条件充足を確認する。Persistenceは更に小さい読み取り範囲で再調査する。最後に統合snapshotの必須DB・Runtime・Native・UI・package検証を行い、未解決の正式報告を回収する。現時点で全体完了とはしない。
