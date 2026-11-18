# AWOP-10-35-C18: Child ReceiptのDB fixture後片付け

- 状態：DONE
- 優先度：P0
- 見積もり：0.5人日
- 対応要件：AWOP-10-35 phase1-C／5、requirements/06-task-assignment.md §9.1、requirements/10-deployment-and-quality.md §18.2
- 対応AC：該当なし（利用者依頼）
- 依存：現行Schema・既存依存・所有するローカルPG16。C12の正式受入は前提にしない。

## 目的

C12で置き換え根拠にした既存Child Receiptテストを、現行migrationで正しく終了できるようにする。製品動作やテストの安全条件は変えない。

## Write Scope

- `control-plane:tests/integration/awop-06-04-child-task-receipt-transaction.test.ts`

## 対象

- [x] fixtureのProject削除前に、そのProjectの自動生成されたAutomation Settingsを削除する。
- [x] 既存9ケースのassertionを維持し、専用DBで成功を確認する。

## 対象外

製品・Schema・認可・受領policy、他のfixture、CI・compiler・collector・依存、Audit削除、既存DB操作の変更。

## 受け入れ条件

- [x] 既存`deleteFixture`の同じTransaction内で、Projectを削除する前に`project_automation_settings`を既存の`WHERE project_id = $1`によるfixture限定削除へ加える。他の削除順、setup、9ケースの本文とassertionは維持する。
- [x] Workerは関連strict型検査・変更ファイルのLint・diff checkに成功する。Rootは現行migrationを適用した所有する一時PG16と共有必須TAP guardで既存9ケースを実行し、9 pass／0 fail・skip・cancel・todoを確認する。新しいテストやassertion緩和で代用しない。
- [x] Rootがcleanupだけの差分、実行済みtestと現在のSourceの一致、他者差分の保持を確認する。全体check・Critical・workflow DB回帰は親が担当する。Workerは局所実装をcompletedとして報告できるが、Rootの未実行検証を成功と書かない。

## 検証と根拠

Rootは変更前SHA `1df6829ae9681661ab008414af718506339a8c9ba23b34cd3b1bc954c99c0acd` を専用の現行PG16で実行した。9ケースとも`deleteFixture`のProject削除時に同じ`23503 / project_automation_settings_project_id_fkey`で失敗し、skipは0。migration46はProject作成時に子レコードを自動生成し、Project外部キーは削除を制限する。既存cleanupはこのテーブルを削除していない。C11で修正したCancel fixtureと同じ種類の後片付け漏れであり、製品の受領結果を変更する修正ではない。

RootはDB検証ごとにmutable Prisma packageと生成先を所有し、reset時のClient生成を共有しない。local image `--pull=never`、専用ラベル・loopback・awop_test・現行migration・共有guardを使い、所有ラベルを確認して作成したContainerだけを削除する。既存DBには接続しない。依存取得・Commit・Push・PR投稿・外部変更は行わない。

## Coordinator検証結果

現行test SHA `6cf0471b03d93f9c91a12604b26695d2a16ab78351ccd5e78fa60aa841f03fa0` で9件すべてpass、fail/skip/cancel/todoは0。Claim・Lease・Reservation・Execution・Outbox・Automation Settingsはfixture終了後すべて0件。Rootは実TAPと現在のtestの一致、既存SQL loopへ1テーブルを追加しただけで他の全Source byteがHEADと同じことを確認した。mutable Prismaとreset生成先を専有し、共有Clientのbefore/after hashも一致した。通常checkの全工程も同じtest byteを含むSourceで成功している。

正式受入では、Rootが変更前後の凍結Sourceを比較し、対象以外の1373 trackedファイルの一致も確認した。Jevの条件別結果はSATISFIED（0.82／0.86／0.79）。Coordinatorは実行・差分・他者変更保持を別途確認し、共通CLIでACCEPTEDとした。最終sourceレビューもcleanupの1行と既存9ケースの維持を確認した。親の全体受入とは区別する。
