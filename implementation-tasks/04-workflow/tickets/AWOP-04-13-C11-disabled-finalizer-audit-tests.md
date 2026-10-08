# AWOP-04-13-C11: 監査保存停止後の既存テスト整合

- 状態：DONE
- 優先度：P0
- 見積もり：1人日
- 対応要件：利用者のFinalizer監査保存コメントアウトと未完成コード整理指示
- 対応AC：該当なし（C9変更の型・既存回帰整合）
- 親チケット：AWOP-04-13
- 依存：AWOP-04-13-C9
- 所有Repository：control-plane

## 目的

監査保存を停止したC9の戻り型に、影響を受けた既存テストだけを合わせ、optional auditEvent由来の型エラーと古い保存期待を残さない。

## Write Scope

- `src/app/api/projects/[projectId]/tasks/[taskId]/finalizer/route-implementation.ts`（利用者がCoordinatorへ直接小修正を指示。監査未保存のserializer整合だけ）

- tests/unit/awop-09-19-c11-finalizer-settings-execution.test.ts
- tests/integration/awop-04-10-d2-finalizer-safety-audit.test.ts
- dist/disabled-finalizer-audit-test-validation

## 対象

- [x] Finalizer戻り値の保存済みauditEventを前提にする旧期待だけを未保存へ合わせる
- [x] 呼ばれない監査appendに対する旧修復／再試行／保存失敗期待を整理する。純粋なAudit入力validatorの正負やGit／Snapshot／認可の必要なguardを削らない
- [x] 対象型検査と2ファイルの必要な回帰を実行し、変更境界と結果をReportへ返す

## 対象外

製品Source、C10、V1 Fixture、監査再有効化、監査機能拡充、503分類、全体テスト反復、外部Git／AI／サービス、DB Reset、Commit／Push、Host操作。今回の変更と関係のないテストを変更しない。

## 受け入れ条件

- [x] auditEvent未保存に対する型エラーや古い保存成功期待が対象テストへ残らない
- [x] Gitの成功／UNKNOWN／FAILED、不正入力やSnapshot／認可拒否の既存期待を保ち、監査appendを成功の必須条件にしない
- [x] 必要な型／対象回帰／限定lint／diffが通る。全体型検査はC10 Reportで既失敗のため、今回の型修正を確認する1回だけ実行してよい

## 検証

- [x] 関連する既存2テストと型検査。DB不要のfixtureなら実DBを追加しない
- [x] 既存全体型検査の残るエラーがあれば、今回の影響かを区別して具体Pathとcodeだけ報告する

## 実行Context

IDLE Workerが担当。worker-1はV1正常結合、C10製品2fileは受入済み。製品コードに手を加えず、現在の自分以外の差分を保持し、監査停止に影響した旧期待だけを片付ける。Source変更を増やすための調査は不要。型・近い回帰・Reportまで一つの作業で終わらせる。

## Coordinator直接修正

利用者の明示指示によりCoordinatorが残りの2行を修正。C11 attempt01 partialを回収後、Worker-2はIDLE。監査保存停止でauditEventがない場合、Route serializerはauditEventIdを返さず、型もoptionalとして扱う。監査Recordを捏造せずGit結果・認可・Snapshotの処理は変更しない。関連2Test・全体型・限定lintで残りを確認する。

### Root直接完了の検証

Route serializer2行修正後、関連32Test全pass、全体tsconfig.control-plane-tests型検査PASS、限定lintPASS。新featureや監査再有効化は行わず、未保存auditEventIdはJSONへ出さない。古い保存前提による失敗と型エラーは解消。

## 最終read-only Report指示

Rootがserializer2行を修正し32Test／全体test型／限定lint／diffを成功確認済み。次attemptはSource／Testを変更しない。実差分と上記Evidenceを確認し、古いAudit保存必須期待が残らずGit／Snapshot／認可guardが保たれていることをReportへ記載してcompletedを返す。成功済みTest／型／lintは再実行しない。V1／C10／R1／DB／Artifactは触らない。
