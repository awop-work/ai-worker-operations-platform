# census-analysis-and-cancel 実行Summary

- Task: census-analysis-and-cancel
- Worker: slot-2
- Attempt: 5f2a6772-1e8e-437f-9a6e-0f5faaa41627
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-30T10:43:26.802Z

## 実行結果

指定された4項目を固定コミットの許可範囲内で静的に比較した。進捗報告と再接続後の分析、Revert後の通知配送には具体的な差がある。キャンセル後の旧実行cleanupは、両側の完全な本番経路を許可範囲内で対照できなかった。

## 変更Path

- なし

## 検証

- git ls-tree、git grep、git show（84ab9b8 と f25d5bc の指定範囲）: 静的調査のみ。テストや実装は実行していない。

## Findings

- 報告（未検証）: 進捗報告: TSの本番入口は src/runtime/remote-cancel-production-host.ts:1547,1736、送信制御は src/initial-analysis/runner.ts:543,609,725,745,807。段階変更時に送信し、10秒ごとに現在段階を再送する。送信失敗時は同じsequenceと内容を保持し、現在Sessionで再試行する。Rustの入口は crates/awop-runner/src/runtime/initial_analysis.rs:172,210、生成は crates/awop-runner/src/analysis/handler.rs:174,197,242、配送は crates/awop-runner/src/runtime/initial_analysis_mailbox.rs:67,129。Rustは段階変更時だけ非ブロッキングでキューに入れ、キュー満杯時や送信失敗時にその進捗を再試行せず、定期heartbeatも生成しない。両者とも古いSessionでは送信を止める。
- 報告（未検証）: 切断後の分析: TSの src/runtime/initial-analysis-production-loop.ts:51 は現Sessionで再claimし、Session変更やclaim失敗後は次回pollへ進む。src/initial-analysis/runner.ts:869,885,898,909 はJournal結果を再利用し、保存済みdraftを再配送する。Rustの crates/awop-runner/src/runtime/initial_analysis.rs:172,194,210,279 も再claimするが、mailboxはSession喪失時に実行をキャンセルする（initial_analysis_mailbox.rs:115,148）。analysis/transport.rs:95,111,120 は中断済みの重複実行について、停止の独立確認がなければUncertainを返し、installed laneはUncertainで終了する。installed mailboxはhandler::Outputの停止確認を実装しておらず、既定値false（analysis/handler.rs:26,32,246）を使う。両実装とも保存結果の再配送はあるが、Rustのこの本番経路では未完了実行の停止確認による復旧は成立しない。TSが未完了の分析処理そのものを再開することは、この範囲からは確認できない。
- 報告（未検証）: キャンセルcleanup: TSの src/runtime/main.ts:745 はTask ingressへcancelTaskを委譲するが、その実装は指定範囲外。Rustの通常の本番Cancel入口 crates/awop-runner/src/runtime/commands.rs:648 と runtime/execution.rs:433 はJournal経由で現在の所有実行に一致する場合だけstopを呼び、所有者がなければ拒否する。別の旧実行cleanupは runtime/operations.rs:92 から cancel/remote.rs:8 にあり、現Sessionと旧実行のidentity・generationを照合するが、指定範囲内の呼出しはテストのみで、本番からの呼出しは確認できない。したがって通常Cancelのstop経路と旧Sessionのcleanupを同一視できず、TS側の対になるcleanupの失敗・再試行条件も未確認。
- 報告（未検証）: Revert後通知の再配送: TSの src/runtime/remote-cancel-loop.ts:115,208 は未通知結果を先に処理し、isResultSentが真のconfirmationだけ送信する。拒否は隔離し、送信例外は外側のpollで再試行する。Rustの本番入口 crates/awop-runner/src/runtime/installed_remote_cancel.rs:316,325 は同順で revert_delivery::poll を呼び、runtime/revert_delivery.rs:35,71,134 は成功・通知済み・現restore generation・Revert統合状態のJournalとpayloadのTask、Project、Repository、snapshot一致を追加で要求する。cancel/outbox.rs:119,139 は現Sessionでのみ送信し、unknownは保留、拒否と成功は終端として記録する。静的に確認できる差は、Rustの配送時にこれらのJournalとpayload照合が明示されていること、および既存outboxだけを開くこと。

## Follow-up

- キャンセルcleanupの完全な対照には、TSのTask ingressとrecoveryの該当実装、およびRustのrecovery実装を読む範囲の指定が必要。
- 要件・正式Ticketの具体的な参照先は契約に示されておらず、受入仕様との適合は判定していない。
