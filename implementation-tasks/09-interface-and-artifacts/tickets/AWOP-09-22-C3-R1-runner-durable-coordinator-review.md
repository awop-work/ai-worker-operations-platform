# AWOP-09-22-C3-R1: Runner PR #43 の耐久 Coordinator 状態を修正する

- 状態：DONE
- 優先度：P1
- 見積もり：1人日
- 親：AWOP-09-22-C3
- 所有Repository：`awop-runner`
- 依存：AWOP-09-22-C3（DONE）。公開Protocol変更は不要
- 対応要件：`requirements/05-local-runner.md` §11、`requirements/09-interface-and-artifacts.md` §14.2、§15.1
- 対応AC：AWOP-09-22-C3 の Session切断・再接続・再送と手動Finalizer

## 目的

Installed Host と one-shot CLI の同時更新で Journal を失わず、Finalizer の終了結果を回収した後に次の明示操作を受け付ける。

## 対象と判断根拠

[Runner PR #43](https://github.com/awop-work/awop-runner/pull/43) のレビューは、Head `cb96fbaeacfc279753b255c077efb344595641dd`、Base `9cd22fe89ecc4fa4187426dd79f7e92af4177817` を対象とする。

1. 必須修正：Process内の Promise と atomic rename だけでは、別Processの read-modify-write が互いの更新を上書きする。C3 の耐久Journalと再送・復旧条件を満たさない。
2. 必須修正：Finalizerの失敗結果、または終了したCLIが回収しなかった終端結果が受付枠に残り、後続の明示操作を拒否し続ける。§14.2 の手動Finalizerと§15.1 の保存済み結果の再送を満たさない。

C3は受入済みなので、元Ticketの完了状態とACを変更せず、この追補で扱う。

## Write Scope

- `src/runtime/cli-task-coordinator-state.ts`
- `src/runtime/cli-task-coordinator-lock.ts`
- `src/runtime/cli-task-finalizer-mailbox.ts`
- `tests/integration/cli-task-coordinator-state-process.test.ts`
- `tests/integration/cli-task-coordinator-state/process-fixture.ts`

## 対象

- [x] 状態のread-modify-write全体にProcess間排他を適用する
- [x] 排他の保有Processが終了しても後続の更新を受け付ける
- [x] 終端結果の耐久保存と受付枠の解放を同じ更新で行う
- [x] 未回収の同一入力の結果を再実行せず回収し、失敗を安全に返す
- [x] 既存の認可、Operation ID、検証Snapshot、Git結果照合と安全停止を維持する

## 対象外

- Protocol／Control Plane／Webの契約変更
- Force Push、Merge、利用者に代わる許可、Git操作の無条件再実行
- 認証済み実Claude CodeとWebの親E2E Gateの代替

## 受け入れ条件

- [x] 実際の別ProcessでHostのJournal追加とCLIのClaim更新を重ねても両変更が残る
- [x] Process強制終了と更新失敗の後も状態更新できる
- [x] Finalizerが1回失敗すると安全な失敗を返し、次の明示操作を処理できる
- [x] 呼出元Processの終了後、別CLIが成功・失敗結果を再実行せず回収できる
- [x] 実装担当以外による排他・復旧・外部書込み境界の再レビュー

## 検証

- [x] 修正前実装でlost updateと失敗後busyを再現する回帰Test
- [x] 新規Process境界5件、既存C3／D0／C5-D3を含む局所27件成功、失敗・skipなし
- [x] Typecheck、Test compile、`git diff --check`
- [x] 最終Runner HeadのPR CI（全体Unit／Integration／Build／配布検証）

## 実装メモ

Process間排他はNode標準SQLiteのwriter lockを使う。sidecarはTaskデータを持たず、既存JSONが状態の正本である。新しい外部Packageは導入しない。Finalizerの結果はrequest IDと入力Digestで保存し、観測済みかを記録する。未回収結果はprocessorを再実行せず返し、新しい明示開始は既存Finalizerの認可と操作履歴照合を通す。

状態Fileは元の870行から832行へ縮小し、排他とFinalizer mailboxを独立したmoduleへ抽出した。旧slotの全置換・失敗時放置経路を置き換えた。通常ShellとInstalled Hostの呼出元、結果回収、型検査対象とCIのIntegration収集を確認した。

## Runner修正の引渡し

Runner commit: `dbfb06e146d4cd8715e9cbe238988580f4f8beee`。元PRのHead BranchへPush済み。

最初の[CI実行](https://github.com/awop-work/awop-runner/actions/runs/36948543266)ではclean install・Typecheck・Test compile・全Unitが成功。Integrationは133件中132件成功、失敗1件、skipなし。追加Process境界5件はすべて成功した。失敗した既存C3-D0のresource gate確認はCoordinator状態の生成前にDISABLEDとなり、ログには個別probeの理由がないため原因は未確定。Buildと配布検証は未実行。CIの全体成功と実装担当以外の再レビューを受入済みとしない。

同じHeadの再実行（attempt 2）は成功。全Unit 489/489、Integration 133/133、失敗0・skip0。初回に失敗したC3-D0と追加Process境界5件も成功。Runner Buildとunsigned distribution検証も成功した。初回probeの原因自体は確定せず、異なるコードの成功として扱わない。全体回帰はこの最終Head CIを正本とする。

補足のLocal Integration全体は130/133成功、skip0。loopback HTTPSの2件はSandboxのlisten EPERMとFixture HTTPS不成立、既存VM AppKit finalizationの1件は正常終了を確認できず失敗した。Local全体を成功とは記録せず、同じHeadのCI成功と区別する。認証済み実Claude Codeの親Gateと実装担当以外の再レビューは未確認である。

## 利用者の完了確認による記録訂正（2026-10-03）

利用者が本Ticketを含む9件について「これらは全部終わっています」と明示したため、完了状況とチェック項目を訂正する。先の残Ticket整理は古い未完了・延期記録を現況として扱っていた。既存の実装差分・局所検証・統合記録と、今回の利用者による完了確認を根拠とする。

今回、新しい製品修正・実CLI試験・Staging操作・CI照会は行っていない。個別検証の新しい実行結果やCI runを作成せず、過去の未確認・延期の記述は当時の履歴として保持する。既存attempt結果も書き換えない。本Ticketを残作業や再Dispatch候補として再掲しない。
