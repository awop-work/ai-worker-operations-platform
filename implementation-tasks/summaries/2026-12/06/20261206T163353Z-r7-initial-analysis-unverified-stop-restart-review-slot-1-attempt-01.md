# r7-initial-analysis-unverified-stop-restart-review 実行Summary

- Task: r7-initial-analysis-unverified-stop-restart-review
- Worker: slot-1
- Attempt: 7a0bb610-efde-494b-afe1-efe292aee7dc
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-12-06T16:33:53.407Z

## 実行結果

指定された配布元 checkout の HEAD は Rust 版 6c62899ab9792e64544d2ccd616b10608d777e99、旧 TS 版は 84ab9b88b281af2aac237c1239f0b1e0951f273a と確認した。固定コミットのソースを照合した結果、Rust 版は停止未確認を実行中の lane では遮断するが、その遮断を再起動後まで維持しない。ファイル変更、テスト実行、実プロセスや外部サービスへの接続は行っていない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD 6c62899 84ab9b8; git status --short: 指定 checkout の HEAD と比較対象 SHA を確認。runtime.rs を含む既存の未コミット差分があるため、結論は作業ツリーではなく git show による固定コミットの内容に基づく。
- 固定 SHA の対象ソースと指定 Ticket・要件の読取: ソース静的調査のみ。既存テストの実行はタスク制約により行っていない。

## Findings

- 報告（未検証）: 観測事実: Rust の通常起動は初期解析 lane に子孫観測器として None を渡す（crates/awop-runner/src/runtime.rs:1211）。Supervisor は所有 ProcessGroup を使い、停止時は group 消失と子孫の観測を評価する。観測器なしで子孫の停止を証明できない場合、group が消えていても ReleaseBlocker になる（crates/awop-runner/src/process/supervisor.rs:528, :690）。Supervisor の停止結果は crates/awop-runner/src/analysis/initial_impact.rs:199 と analysis/supervisor.rs:27 で分類される。
- 報告（未検証）: 観測事実: Journal 作成後の停止確認成功は ProcessStopped として扱われ、SAFE_STOPPED / RESULT_UNCERTAIN の結果を永続化して当該呼び出しでは配信せず、後の受領で保存結果を再配信する。停止未確認は ReleaseBlocker として伝播し、Journal は STARTED のまま、Draft・結果は配信されず lane は終了する（crates/awop-runner/src/analysis/handler.rs:295、analysis/transport.rs:92、runtime/initial_analysis.rs:329）。ただし、停止未確認は実際に子プロセスが残存したこと自体を証明しない。
- 報告（未検証）: 欠陥: lane の停止はプロセス内の状態であり、再起動後に全初期解析を阻止する永続的な停止未確認記録や ProcessGroup の再確認分岐は、対象経路にはない。Journal 作成後の同一 binding は STARTED の Duplicate として producer の再実行を拒む一方、別 binding は新しい Journal ID を得て実行可能である（analysis/transport.rs:82、:95、:120、state/journal.rs:487）。そのため、以前の Supervisor の停止が確認されないまま別の解析を開始し得る。
- 報告（未検証）: 最も早い条件: Journal の受領より前に実施する binding 認可中の Git 停止が未確認になると、handler は ReleaseBlocker を返すが Journal はまだ作成されていない（analysis/handler.rs:103、:111、:173）。再起動後に同じ binding を受けても、この事象を記録した同一 binding の STARTED は存在しない。さらに Journal の重複判定自体が認可後なので、Journal 作成後の停止未確認でも再受領時にはその判定前の認可処理が先に動く。初期解析全体の再実行禁止は Ticket の implementation-tasks/09-interface-and-artifacts/tickets/AWOP-09-19-C26-initial-analysis-runner-delivery.md:14, :39, :51 と整合しない可能性がある。Supervisor 本体が残存する場合の別 binding の重複開始は、requirements/09-interface-and-artifacts.md:87 の不確定な委譲結果による自動再実行防止にも関係する。
- 報告（未検証）: 旧 TS 版の同等経路では Supervisor の例外を一律 ANALYSIS_FAILED の SAFE_STOPPED に変換している（84ab9b8 の src/initial-analysis/runner.ts:795）。これにより停止未確認を識別できない場合にも停止済みの結果を記録・配信し得る。旧 production loop は dispatch 例外を捕捉して次の poll を継続する（同 src/runtime/initial-analysis-production-loop.ts:51）。ただし、この調査だけでは旧 Supervisor 実装がどの停止未確認条件を例外として返すかまでは確定していない。
- 報告（未検証）: 既存試験の範囲: Rust の installed_lane_stays_stopped_when_descendants_cannot_be_observed は未確認時の lane 終了、STARTED、配信なしを確認するが、再起動後の同一・別 binding を検証しない（crates/awop-runner/src/runtime/initial_analysis.rs:624, :855）。確認済み停止の再配信試験は存在するが、fixture は Supervisor ではなく bridge の停止経路を使う（同 :634）。再起動後の停止未確認の維持、および Journal 作成前の停止未確認後の再受領は未検証である。

## Follow-up

- 停止未確認を再起動後も識別し、所有 ProcessGroup の実状態を確認できるまで同一・別 binding の処理をどう遮断・復旧するかを設計する。Journal 作成前の停止も対象に含める。
- 実装時は手動停止を緩めず、Journal 作成前と Supervisor 停止時の未確認、再起動後の同一・別 binding、確認済み停止の結果再配信を対象に局所試験を追加する。
