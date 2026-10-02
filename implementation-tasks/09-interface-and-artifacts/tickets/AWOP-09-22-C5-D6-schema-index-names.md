# AWOP-09-22-C5-D6: 統合SnapshotのSchemaと既存Index名を一致させる

- 状態：DONE
- 優先度：P0
- 見積もり：0.5人日
- 親：AWOP-09-22-C5
- 所有Repository：awop-control-plane
- 依存：AWOP-09-21-C12-D2、AWOP-09-21-C13-D1（DONE）
- 対応要件：既存永続化契約の整合。機能・権限・Data変更なし

## 目的

PR引渡し前の既存Migration検査の失敗を解消する。既存DDLとPrismaのIndex名の不一致に限定する。

## Write Scope

- `prisma/schema.prisma`（SpecificationIntentReview／RunnerCliAvailabilityの既存Index名の対応のみ）
- `tests/integration/prisma-baseline.test.ts`（既存Index名比較のPostgreSQL識別子長への対応のみ）

## 受け入れ条件

- [x] 既存Migration 57／58の実Index名とSchemaの同じColumn／順序／一意性を照合し、正しい対応名をSchemaへ指定する
- [x] `prisma-baseline.test` の現在失敗する対象CaseとSchema validateが成功し、既存Migration・DB・認可・Task処理を変更しない
- [x] 実差分と検証結果を報告する。検査を省略・弱化しない

## Coordinator Handoff

最新mainを含むControl Plane 866eec4でrepository-maintenanceを再compileし、`node --test --test-name-pattern='the checked-in baseline stays empty' dist/repository-maintenance/tests/integration/prisma-baseline.test.js` を実行、0 pass／1 fail。不足と判定された名前は specification_intent_reviews_project_id_request_id_created__idx、specification_intent_reviews_project_id_decision_created_at_idx、specification_intent_reviews_project_id_contract_version_id_idx、runner_cli_availability_runner_session_id_restore_generatio_idx。

Migration57の既存Indexはrequest_id_created_idx／decision_created_idx／contract_map_idx、Migration58はrunner_session_id_restore_generation_idx。名前だけの不一致かColumnと順序も一致するか確認し、map指定で既存DDLに対応させる。実DDL変更・新Migration・DB reset・既存Migration書換え・assertion弱化は行わない。不一致が名前だけでなければ具体的な差分を報告する。

D5が同Repositoryの再開Sourceを実装中。schemaだけ非重複で作業し、共有Prisma Client生成やDB実行は行わない。今回の対象Caseは接続なしのPrisma migrate diffであり、reset用Caseを実行しない。必要なSchema validateと対象検査だけを行う。Branch切替・stash・Commit・外部接続なし。他者のdirty差分を保持する。

## READY確認

先行永続化Ticketは受入済み。Worker-3 IDLE、D5 SourceおよびRunner C5とWrite Scope非重複。既存Schema整合の修正のみで機能・公開契約を追加しない。

## attempt01回収と継続

partial ReportとSchemaの既存4 Indexへのmap指定を確認してcollect。Migration57の3件と58の1件は列・順序・一意性が一致。残るbaseline失敗は64バイトのDDL名をそのまま比較するTest側の不一致。PostgreSQL公式の識別子仕様は既定63バイトで、長い名前を切り詰めることを確認した（https://www.postgresql.org/docs/current/sql-syntax-lexical.html#SQL-SYNTAX-IDENTIFIERS）。

対象TestのIndex名抽出・比較だけへScopeを追加する。PostgreSQLの実際の識別子長で比較し、UTF-8文字を途中で壊さない。正常長・長すぎる識別子・異なる名前を混同しないことを必要な最小ケースで確認する。Index検査を削除・部分一致・無条件成功へ変更しない。既存MigrationやDBは変更しない。対象baselineとSchema validateを実行し、成功後はcompleted Reportを提出する。新たな汎用SQL parserや抽象Layerは不要。

## Coordinator受入（attempt02）

completed Reportを確認してcollect。Schemaの既存4 Indexへのmap指定、Migration57／58のColumn・順序・一意性の一致、TestのIndex名抽出のみをPostgreSQL既定63バイトの有効名へ正規化する差分を確認した。Unicodeの文字単位でバイト長を積み、文字の途中で切らない。既存のIndex集合比較と欠落拒否は維持され、Migration・DB・Task処理の変更はない。

Schema validate、repository-maintenance compile、対象baseline 1 pass／0 fail、識別子の63バイト境界・UTF-8境界・異なる名前の対象Case成功を確認。Coordinatorの差分検査も成功。3つのACを満たすためD6を受け入れる。成功済みの同じ対象Testを再実行せず、親C5の残る接続確認を継続する。
