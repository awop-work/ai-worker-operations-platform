# AWOP-10-35-C19: CancelレビューのDB fixture後片付け

- 状態：DONE
- 優先度：P0
- 見積もり：0.5人日
- 対応要件：AWOP-10-35 phase1-C／5、requirements/07-conflict-and-gates.md §12.5、requirements/10-deployment-and-quality.md §18.2
- 対応AC：該当なし（利用者の横断Refactor依頼）
- 依存：現在のSchema・既存依存・Root所有のローカルPG16。C11／C17の正式受入は前提にしない。

## 目的

C17を含む定期Cancelグループの最終検証で再現した、既存C1 fixtureの後片付け失敗を直す。製品のCancel判断や安全条件は変更しない。

## Write Scope

- `control-plane:tests/integration/awop-07-11-c1-cancel-diff-review.test.ts`

## 受け入れ条件

- [x] 同じcleanup TransactionでProject削除直前に、`fixture.projectId`に限定した`projectAutomationSettings.deleteMany`を加える。他の全Source byte、setup、既存4ケース・assertion・残る削除順を維持する。製品・Schema・CI・compiler・collector・依存は変更しない。
- [x] Workerは既存strict設定を保った対象emit／型検査、変更ファイルLintとdiff checkに成功する。新しいテストやassertion緩和は不要。Rootが実DB検証を所有し、Workerは未実行の検証を成功と書かず局所完了を報告する。
- [x] Rootがcleanupだけの差分・実行済みSourceとの対応・他者差分の保持を確認し、移行済み所有PG16で既存Cancel C0／C1／C2グループを共有TAP guard経由で実行して10 pass、0 fail・skip・cancel・todoを確認する。成功済みCritical104件の対象は変えず、不要な全体再実行はしない。

## 観察した失敗

Rootは現在の定期product compositeを実行し、全10件中6 pass／4 fail／0 skipを得た。失敗はすべてC1の`cleanup`内のProject削除で、`project_automation_settings_project_id_fkey`違反だった。C0／C2は成功した。C1はfixtureのProjectを作成するが、migration46が自動生成するAutomation Settingsを削除していない。同じProject限定の子削除を直前に加える最小修正とする。

変更前C1 SHA-256: `c4c9ed7818b37d9f43ca8fa5aa16582b868925138b04d3a944da8b5f263e4cb4`。既存4ケースの検証は、差分なしのCancel確定、差分ありのOPEN Review、古いVersion／別Project拒否、同一Transaction認可とKEEP_CHANGES fail-closed。これらの期待値や製品処理は変更しない。

## 検証と権限

既存の専用PG16・現行migration・共有nonempty／zero-skip／exit guardをRootが使う。DBとPrisma生成先は専有し、作成したContainerだけを所有ラベル確認後に削除する。既存DB、依存取得、外部変更、Commit・Push・公開は対象外。既存Node更新・他のRefactor差分は保持する。

## Coordinator最終確認

最終C1 test SHA4e80355ba1113c1484dce17f5b17e983ceb5d63dbb93912f846bc84283222d61は実行Sourceと一致。Rootが1行だけの追加と他1373入力の保持を確認し、既存Cancel C0／C1／C2の10件は全件pass、fail／skip／cancel／todo0。strict／Lint／diffと共有TAP guardも成功。正式受入は条件別Jev結果と別途判断し、上記の実行成功だけでDONEにはしない。

Jevの条件別結果はSATISFIED（0.70／0.79／0.72）。Rootは実差分・Source一致・実TAPを別に確認し、共通CLIでACCEPTEDとした。自動保存エラーはない。親の正式受入とは区別する。
