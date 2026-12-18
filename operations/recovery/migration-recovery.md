# Migration・制約・復旧手順

Rust Control PlaneのMigrationは、同梱の `prisma/migrations` と既存の `_prisma_migrations` を使って `awop-db` で管理する。障害時は[Rollback / Recovery 判断Runbook](./rollback-recovery-decision.md)で書き込みを停止してから、対象ReleaseとDBを照合する。

## 現在のMigration境界

`prisma/migrations` の既存Baselineと後続のSQLを適用順に保持する。対象ReleaseのSQLと既存履歴の名前・チェックサムが一致することを確認する。

Table、Column、Index、Constraintを変更する場合は、新しいForward MigrationにSQLを追加する。制約違反の否定Testと復旧記録も同じReviewで確認する。

初期Baselineと業務Table・Indexの検証は [AWOP-SCHEMA-EVIDENCE Summary](../../implementation-tasks/summaries/legacy/AWOP-SCHEMA-EVIDENCE/20260821T115814Z-worker-3.md) に記録している。

## 役割と記録

| 役割 | 責務 |
| --- | --- |
| Migration Operator | 対象Databaseの再確認、検査、適用、停止、再実行を行い、安全なMetadataだけを記録する。 |
| Application Owner | 旧Schemaと新Schemaを同時に扱う互換期間、Read/Write切替、後続の削除時点を確認する。 |
| Coordinator / Reviewer | 対象、変更範囲、復旧手段と再開条件を確認する。 |

Summaryへ記録する項目は、Migration名、Version、論理的なDatabase名、実行結果、停止理由、次の操作者、再実行前の確認結果に限定する。接続URL、Password、Credential、Token、完全なCommand出力、絶対Pathは記録しない。

## 前進Migrationの検査と適用

### 1. 対象とMigration treeを確認する

Migration Operatorは対象Release、接続先DB、実行権限を確認する。開発用とTest用のDBは分離する。対象が確定できなければ停止する。

対象Releaseのルートで、Control Planeと同じ資格情報設定（`CREDENTIALS_DIRECTORY`、`AWOP_DATABASE_URL_CREDENTIAL`）を使う。次のコマンドはDBへ書き込まない。

```sh
bin/awop-db status-local prisma/migrations
bin/awop-db plan-local prisma/migrations
```

`status-local` は履歴と同梱SQLの照合結果を表示する。終了コード1には、予定どおりの未適用分と履歴の不整合の両方が含まれる。`plan-local` が成功したら、適用予定の名前とチェックサムが承認済みの範囲と一致することを確認する。障害時は書き込みを止めた状態で、実スキーマとデータへの影響も読み取りで照合する。

### 2. 互換期間を決める

業務Schemaを追加するMigrationでは、適用前に次の記録を作る。

| 項目 | 記録内容 |
| --- | --- |
| Migration | VersionとMigration名 |
| Expand | 旧Applicationが動作できる追加Column・Table・Index |
| Compatible period | 旧Read/Writeと新Read/Writeを同時に許容する開始条件と終了条件 |
| Switch | 新Applicationだけが新Schemaへ依存する切替条件 |
| Contract | 旧Column・旧Indexを削除できる確認条件 |
| Operator / Reviewer | 実行者、Application Owner、Coordinator / Reviewer |
| Recovery | 失敗時に停止する地点、補正Migration、再実行条件 |

互換期間は固定の日数を推測せず、旧Client・旧Runner・旧Applicationが対象Databaseへ書き込まなくなったこと、読み取り切替と監視が確認できたことを終了条件にする。Expand、Switch、Contractを一つの不可逆操作へまとめない。

#### PRの提出先を記録する前に受領した作業

`20261218040000_finalizer_submission` と `20261218050000_legacy_submission_confirmation` はこの順に適用する。前者を適用済みの環境では未適用分だけを進める。DBの履歴や過去の検証結果は書き換えない。

1. 切り替え前に旧版からの新規受領とGit操作の発行を止め、作業中、レビュー中、統合確認待ちの実行を把握する。送信済みで結果が分からないPushやPRは、リモートの状態を照合するまで再発行しない。
2. 専用DBで旧版の受領記録を使って移行を試し、実行、担当者、対象リポジトリ、検証結果、操作履歴が保たれることを確認する。移行後に受領情報が欠けた作業は旧版の作業に含めない。移行前の予約を引き継げるのは、移行時と本人の確認時の両方でRunnerが一度も取得しておらず、操作内容と設定の版が一致するものに限る。
3. サーバー、Web、Runnerが対応版に揃ったら、旧受領の担当者がWebのチケット詳細で提出先を確認する。確認前に手動操作・自動処理・統合確認が進まないこと、確認後も同じチケットと実行で続けられることを照合する。提出先への許可、検証、評価の記録が揃わない場合は、作業を止めて不足している根拠を確認する。
4. 確認の応答が途切れたら、同じチケットを再読み込みする。受領し直したり、DBの行を手作業で補ったりしない。移行結果が一致しなければ切り替えを止め、[復旧の分岐](#復旧の分岐)に従う。

### 3. 開発用Databaseへ適用する

検査と互換性の確認後、`awop-ops` のルートで次のコマンドを実行し、専用のローカル開発DBへ適用する。

```sh
make db-migrate
```

適用後は `awop-db check-local` で履歴とSQLが一致し、未適用分がないことを確認する。共有環境への適用は [配布手順](../deployment/release-operations.md) に従う。

### 4. Test Databaseで再現する

開発用DBと分離した使い捨てのPostgreSQLで再現する。ローカルランチャーが用意する専用DBと、Control Planeの結合試験が必要とする構成を先に確認する。[Local PostgreSQL 開発手順のRust結合試験](../../development/setup/local-postgresql.md#rust結合試験)

## SQL制約の追跡

部分Unique Index、部分Index、DB固有のCheckなどの制約を追加する場合は、対象TableとColumnが同じ変更で存在することを確認してから、後続VersionのSQL Migrationへ記録する。

- Migration DirectoryはVersion順で作り、`migration.sql`へSQLを保存する。
- 参照するTableとColumnのMigrationを制約追加より先に適用できる順序にする。
- Constraint名、対象Column、Predicate、適用Versionを手順とTest名から追跡できるようにする。
- 制約違反の否定Testは専用Test Databaseで合成Recordだけを使い、重複Insertまたは更新が非0で拒否されることを確認する。
- 適用済みSQL、Migration Directory、Checksumを後から編集しない。変更が必要なら新しい前進Migrationを作る。

## Migration失敗時の停止と復旧

### 共通の停止条件

次のいずれかを検出したら、Migrationの追加適用と外部書き込みを停止する。

- 未完了の移行履歴があるか、履歴と同梱SQLの名前・チェックサムが一致しない。
- 実スキーマやデータへの影響、対象DB、承認済みの実行権限のいずれかを確認できない。
- 現在のスキーマと対象Releaseの互換性を確認できない。

SQLの失敗やプロセスの停止が起きると、`awop-db` は未完了の履歴を残すことがある。未完了の履歴がある間は、スキーマに変更が残っていない場合も次の適用を拒否する。履歴を適用済み・取消済みに書き換えたり、適用済みSQLを編集したりしない。

停止時に記録するのは、Migration Version、論理的な対象Database、エラーCode、失敗段階、Databaseへ加わったことを確認できた変更の有無、次の操作者だけとする。Raw Logや接続情報は保存しない。

### 復旧の分岐

1. **適用開始前の失敗**。DBへの変更がないことを確認し、Operatorが事前検査の不備を修正する。対象と適用計画をReviewerが確認してから正規の適用手順へ戻る。
2. **未完了の履歴または状態不明**。書き込み停止を維持し、実スキーマとデータへの影響を読み取りで確認する。復旧経路は [Rollback / Recovery 判断Runbook](./rollback-recovery-decision.md) に従い、使用できる復元候補と復元の影響を確認する。
3. **履歴が整合し、適用後に互換性の問題が判明**。入口Runbookの条件に従ってApplication RollbackまたはForward修正を選ぶ。Forward修正はデータを保持でき、`plan-local` で適用計画を確認できる場合に進める。
4. **検証用DBで再現**。確認対象に合った専用DBを使う。[Rust結合試験](../../development/setup/local-postgresql.md#rust結合試験)

復旧後は、再開するReleaseのルートで `bin/awop-db check-local prisma/migrations` を実行する。履歴とSQLの一致を確認した後、実スキーマ、Applicationの互換性、入口Runbookの再開条件を確認し、結果を新しいSummaryへ記録する。

## Migrationを追加するとき

- 適用済みBaselineと後続Migrationを保持する。
- 将来用のTable・Column・Index・Constraintを先行作成せず、対象が確定した新しいForward Migrationへ追加する。
- 業務Schemaまたは制約を追加するときは、対象Table、前進Version、互換期間、制約SQL、否定Test、失敗時復旧を一つのReview単位で揃える。
