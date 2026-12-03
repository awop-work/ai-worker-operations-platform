# port-cp-remote-sequencing 実行Summary

- Task: port-cp-remote-sequencing
- Worker: slot-1
- Attempt: fc4aa6db-6892-4db8-b58e-1d341952fd7e
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-30T14:11:08.632Z

## 実行結果

指定コミットの旧シーケンサーとRustのclaim・result・recovery SQLを部分照合した。Close成功と観測を待つ条件、終端時の証拠・予約解放、失効したclaimと結果再送の差を確認したが、旧試験と対象関数の全数照合は完了していない。

## 変更Path

- なし

## 検証

- git rev-parse --verify 26d9455^{commit}; git rev-parse --verify 81a55d6^{commit}: 両コミットの存在を確認。
- git show / git grep による指定コミットの実装・試験の読み取り: 対象実装と関連試験の一部を静的に確認。テストは実行していない。

## Findings

- 報告（未検証）: 観測事実・等価な条件: 旧 close-delete-state.ts:39、close-delete-support.ts:572 は、Closeの成功結果と証拠ID付きCLOSED観測がそろうまでDeleteを許可せず、Deleteも成功結果と証拠ID付きABSENT観測がそろうまで終端証拠を作らない。Rust 81a55d6 の runner_remote_cancel_claim.rs:69 は同一project・task・execution・snapshot・bindingの成功CloseとCONFIRMED/CLOSED証拠をDelete claimの前提とし、runner_remote_cancel_terminal.rs:26 はさらに両方の成功結果とCLOSED/ABSENT証拠を確認する。旧方式は結果と観測を別入力として受けるのに対し、Rustは成功結果に含まれる観測から証拠を作るため、入力手順まで同一とはいえない。
- 報告（未検証）: 観測事実・終端の共通点と差: 旧 revert-request-terminal.ts:1228 は確認不足ならCANCELINGと予約保持、確認済みならCANCELEDと予約解放を返す。Rust runner_remote_cancel_revert.rs:21 はREMOTE_BASEのREVERT_INTEGRATED証拠、対象と内容の一致などを検証し、runner_remote_cancel_terminal.rs:117 はトランザクション内で予約解放とCANCELEDへの更新を行う。Rustは別途、成功結果をコミット後にRevert終端を適用し、runner_remote_cancel_recovery.rs で未適用結果を再処理する。旧評価関数の全入力条件とRustの照合は未完了。
- 報告（未検証）: 観測事実・通知欠落時の差: 旧 close-delete-state.ts:197、320 と sequencer.ts:387 は通知欠落をRECONCILIATION_REQUIREDとして扱い、オンライン・認証回復だけでは解除しない。Rust claim.rs:69 はSENTのclaim期限切れを再claim可能とし、result.rs:138 は期限を過ぎた結果を受け付けない。したがって、通知欠落後に期限が切れた場合、旧公開シーケンサーの明示的な照合待ちとRustの再claimは同一の挙動ではない。再claim後のRunner側の外部操作は本調査範囲では確認していない。
- 報告（未検証）: 観測事実・結果再送条件の差: 旧 close-delete-state.ts:343 はidentityとsequenceを検査し、同一結果をDUPLICATE、異なる結果をRESULT_CONFLICTとして分類する。Rust result.rs:138、292、309 はclaim期限、Runnerセッション・権限などを再検査したうえで、保存済みdigestが一致する再送を受け付け、不一致を競合とする。期限切れや権限失効後の同一再送は旧の単純なDUPLICATE判定と同条件ではない。
- 報告（未検証）: 旧試験の実物として tests/unit/awop-07-12-r1-cancel-review-durable-handoff.test.ts:159、377 に依存Closeと成功結果の再検査、tests/unit/awop-07-12-r5-integrated-cancel-revert-binding.test.ts:297、484 にRevert証拠不足と再送一致、tests/unit/awop-07-12-r6-remote-cancel-transport.test.ts:217、241、351 にclaim・Revert結果のケースが存在する。tests/unit/awop-07-12-remote-cancel-contracts.test.ts:9 は対象supportのbranch構文を直接試験する。これらの全アサーションとRust側の対応をまだ照合していない。
- 報告（未検証）: 未解決: 指定された8旧ファイルの公開関数、関連する旧integration試験、Rust recoveryの全候補条件・production wiringを網羅的に追跡していない。そのため、上記以外の等価性や差異の不存在は判断できない。

## Follow-up

- 残る旧試験の全アサーションと公開関数を列挙し、各条件をRustのclaim・result・recovery・terminal SQLまで対応付ける。
- 通知欠落後の再claimについて、許可された範囲でRunnerの契約または実装を確認し、外部操作の重複防止まで評価する。
