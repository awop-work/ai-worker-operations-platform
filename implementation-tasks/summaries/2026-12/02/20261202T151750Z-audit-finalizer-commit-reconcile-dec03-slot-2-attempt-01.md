# audit-finalizer-commit-reconcile-dec03 実行Summary

- Task: audit-finalizer-commit-reconcile-dec03
- Worker: slot-2
- Attempt: 7daa58ba-91c2-4fac-9f76-fb8e2370f9d0
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-02T15:17:50.127Z

## 実行結果

固定版の通常経路と旧2ファイルの公開関数を照合した。Rustにはv2命令の生成・検査・digest・結果保存・重複判定があるが、旧v1契約との全入力・副作用の同等性と、照合要求に相当する別名操作の有無は確定できていない。

## 変更Path

- なし

## 検証

- 固定版の git show / git grep と移植台帳の既存証跡を読取: 比較版は旧Control Plane 26d9455、Rust配布側81a55d6。実行・再ビルド・試験環境の変更は行っていない。版の出典: docs/migrations/rust/2026-11-30-parity/README.md:202。
- finalizer-commit-command-contract.ts の公開操作を照合: 旧createは設定、worktree、Snapshotの整合性と鮮度を検査してv1命令を生成し、validateは発行済み命令または生成入力を検査、digestは検査済み命令のstable JSONをハッシュする（26d9455:src/control-server/workflow/finalizer/finalizer-commit-command-contract.ts:355、414、459、480、498）。Rustの手動入口はサーバー側Snapshotからv2命令を組み立て保存し、自動入口も設定・worktree・鮮度を検査して開始する（81a55d6:crates/awop-control-plane/src/browser_finalizer_start.rs:370、426、runner_finalizer_automatic.rs:275、306）。v2 digestはrunner_finalizer_queue.rs:96、105、153。旧v1のdigest値や全入力についての一致は未確認。
- finalizer-commit-result-reconcile.ts の公開操作を照合: 旧validateはv1結果を正規化し、projectionは命令と結果を結合、reconcileは識別・Snapshot・失敗・内容一致を判定する（26d9455:src/control-server/workflow/finalizer/finalizer-commit-result-reconcile.ts:331、421、461）。旧requestはRECONCILE_COMMIT_STATEを作り、classifyは命令digestでNEW／DUPLICATE／IDENTITY_CONFLICTを返す（同:509、523）。旧acceptはOperationResultに投影を保存する（同:605、641）。Rustはv2結果を命令に対して検査し、表示用状態を投影し、結果IDとdigestで重複を判定してrunner_finalizer_commandsに保存する（81a55d6:crates/awop-control-plane/src/browser_finalizer_read.rs:397、runner_finalizer_queue.rs:366、415、443）。旧の個別関数と完全に同一の契約とは判定できない。
- 固定版の入口・配送先・別名と既存試験の確認: Rustの配送先はPOST /api/runner/v1/finalizer/claimと/deliveryで、登録は81a55d6:crates/awop-control-plane/src/runner_session.rs:200、処理はrunner_finalizer_queue.rs:271、459。claimは同Runner・Session・世代のキューから命令を返し、deliveryは同キューへ結果を保存する（同:300、332、382、443）。固定版srcとcratesの文字列検索ではRECONCILE_COMMIT_STATEおよび旧request/classify/reconciler名は旧定義以外に見つからなかった。recover_finalizer_deliveryは成功配送後のWorkflow復旧として呼ばれるが、失われたCommit状態を問い合わせる旧要求と同等かは未確定。台帳のnative-test-registration.tsv:135は自動継続、同:139は同一配送競合、同:140は期限切れclaimと未知のリモート結果、同:141は手動3段階、同:142はJSONBからのdigest再構築を成功と記録する。139～141はignore指定のDB試験であり、今回再実行していない。これらは旧v1公開関数すべての等価性を証明しない。

## Findings

- なし

## Follow-up

- 固定版の通常Workflow開始からキュー投入までと、Runner側の未知結果観測・再配送を既存証跡で追い、旧RECONCILE_COMMIT_STATEに相当する別名操作の有無を確定する。
- 旧v1の各公開操作について既存の入力別比較とDB保存結果を確認し、Rust v2との対応範囲および未検証条件を確定する。
