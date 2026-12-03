# AWOP-10-35 条件・状態判断の整理：途中経過

- Worker: `coordinator`
- Attempt: 手動記録／decision-sweep-20261024 の継続
- Outcome: `partial`
- Execution Repository: `spec`（対象は5リポジトリ）
- Updated At: 2026-10-24T03:29:44Z

## 実行結果

利用者が指定した全Repositoryの同種の問題を整理している。複数責務を混ぜた条件、判断の重複、暗黙の状態を対象とし、既存の入力、拒否理由、認可・世代・競合・副作用順序を維持する。**全体は未完了**。実装・局所検証の完了、限定タスクの正式受入、全体完了を区別する。

## 変更Path

- `control-plane:src/app/api/projects/`：認可13入口、応答照合23箇所、Map表示、Settings接続状態。
- `control-plane:src/auth/`：招待コード発行、OAuth State消費、Finalizer本番構成の前提判定。
- `runner:src/runtime/runner-availability-sync.ts`：入力形状、本人照合、状態整合、Session利用可否。
- `web:src/app/current-user/`、Project Settings、Runner Settings：接続状態と受付結果、pollingの適用条件。Human Gateの編集可否は前回記録を参照。
- `spec:implementation-tasks/13-decisions/traceability-ticket-effort.ts`：集計対象の共通判断。
- `spec:scripts/deployment/run-local-migration-verification.ts`：schema／lock／migrationの分類。
- `spec:deployment/staging/remote-deploy.sh`、`deployment/production/remote-deploy.sh`：既存inline検証の実行対象・成功根拠・Migration証拠。
- 対応する既存テスト。正確な実行別変更PathはHostのSummaryに記録済み。ローカル設定の整理案は隔離領域だけで検証しており、登録ソースには未適用。

## 検証

- Control Planeの認可・応答照合・Auth前提：対象83件、76件、Authユニット23件、招待の仮想8通り、Finalizer関連3件が成功。Coordinatorは23ソース全体について、同じ拒否の連続guardを評価順に結合したASTの一致を確認。18テストファイルの既存文・検証を保持したことも確認した。既存テストには不足ケースの追加がある。
- Map表示：既存・追加18件が変更前後成功、応答と生の読み取り・拒否順27通り一致。Settings：17件が変更前後成功。各型検査・対象lint・diff確認に成功し、最終ソース・テストのhashをCoordinatorが照合した。
- Runner受付同期：既存9件と入力・拒否・読み取り66通りが変更前後一致。Web受付・接続：153件と1,939通り、追加の本人照合分離は24件と2,117通りに成功。各限定報告は回収済み。最終Runner／Web統合検証は未実施。
- Ticket effort：75入力を2公開関数で変更前後比較、型検査成功。Migration分類：19件が変更前後成功。Deployment inline検証：35件成功、許可・拒否・診断・読み取り・終了コード1,062通り一致、`bash -n`成功。実DB、SSH、sudo、デプロイを実行した記録ではない。
- ローカル設定の隔離修正案：既存9件成功。URL1,024通り、URL対162通り、Postgres設定54通り、設定状態192通り、計1,432通りの結果・診断が変更前と一致。現在の登録ソースと修正案のhashを記録した。実利用者の設定・認証情報は参照していない。
- Protocolは前回記録の統合197件成功・公開型36ファイル一致から変更なし。Web Human Gateの限定タスクは受入済み。

## Findings

Persistenceの追加調査は、最初の30候補と別の25候補をすべて分類して受け入れた。後者は5修正候補・20維持で、提案実装は未着手。別の16候補の報告は1項目がHostの長さ制限を超えて不受理となり、正式受入とはしていない。内容の観察記録は保持し、元報告や状態を書き換えていない。続く55候補の読み取り調査を実行中。

未修正の指摘はControl PlaneのTask／Request、Workflow、Persistence、支援機能、RunnerのRuntime・認証回復・fixture／Native、Webの残る各featureにある。必要な単一の形状・同一性・原子性の証明は具体的な根拠を記録して維持する。

一部のJev評価が閾値に届かず、現在の根拠では適用・正式受入できていない限定タスクがある。具体的な修正案や実検証を追加し、該当する軸だけを確認している。閾値変更、評価の自己上書き、完了報告の偽装は行っていない。許可されたplan網羅性確認は、対象の3条件と元要求をCoordinatorが比較した場合だけ使用した。

Node更新、class・中継ファイル・署名処理の既存修正と他者の差分を維持。commit、push、PR、公開、deploy、外部サービスへの変更操作は行っていない。

## Follow-up

RunnerのCredential Authority request整理とPersistenceの読み取り調査を実行中。Repository Runner Bindingのaction別入力、ローカル設定、Request承認・返信状態を具体化して適用し、残る全分類・修正を継続する。限定報告の条件充足を確認し、各Repositoryの最終Snapshotで必須DB・Critical・Runtime・Native・UI・package検証を行う。
