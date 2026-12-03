# port-finalizer-runner-loop-v4 実行Summary

- Task: port-finalizer-runner-loop-v4
- Worker: slot-2
- Attempt: 31eb3ece-fb42-419b-b461-4d19864a8e6d
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-12-02T05:01:33.881Z

## 実行結果

84ab9b8 の旧 Finalizer と配布対象 f25d5bc を静的に照合した。Rust の通常 service 起動では実行ホストが供給されず、新規 Finalizer 命令の自動取得・実行は到達できない。一方、保存済み結果の再送ループは起動するが、旧版と対象条件および配送失敗後の順序が異なる。

## 変更Path

- なし

## 検証

- git show 84ab9b8 および f25d5bc の対象ソースを読み取り: 静的照合。現在の作業ツリー HEAD とは区別して指定コミットを参照した。
- parity 資料の該当箇所を読み取り: 既存の比較結果を参照。新規試験、DB、外部サービス、実 Git 操作は行っていない。

## Findings

- 報告（未検証）: 呼出元と製品構成: 旧版は src/runtime/remote-cancel-production-host.ts:1597,1606,1617 で HTTP client があればループを構成し、src/runtime/main.ts:760 で停止信号を渡して起動する。Rust は crates/awop-runner/src/main.rs:565,606,617 → runtime.rs:666,676,691 → runtime.rs:781,1147 から再送ループを起動する。通常の service 引数では test VM 境界がなく、installed_vm_task.rs:60,64 の prepare は None、OwnedLane も None になるため、新規取得を行う poll には到達しない。この判定は製品構成の静的判定である。
- 報告（未検証）: 停止と周期: 旧版 src/runtime/finalizer-production-loop.ts:19,138 は abort を確認し、待機中も停止できる。保留処理の各件と新規取得前にも停止を確認する。Rust installed_finalizer.rs:267,270,314 は停止・接続・同一セッションを確認して待機する。取得側では同ファイル:223,228 と :122 で資格喪失を監視する。両版の停止タイミングの全競合条件は実測していない。
- 報告（未検証）: 保留先行: 旧版 finalizer-production-loop.ts:142-148 は現セッションを取得し、pendingCommands を順に dispatchAndSend してから新規 claim する。旧 git-finalizer.ts:1204-1216,1245-1254 は未通知の終端命令を列挙し、確定結果を再利用する一方、UNKNOWN は副作用なしの再観測を試みる。Rust installed_finalizer.rs:275-310 は保存済み結果を先に走査・送信した後、owner があれば claim するが、:41-77 は同一 session ID・restore generation 等の照合を要求し、UNKNOWN を再送対象から除外する。したがって保存結果の直接再送は、旧版の保留命令の再ディスパッチ全体には相当しない。
- 報告（未検証）: 新規取得と結果: 旧版 finalizer-production-loop.ts:148-150 は CLAIMED を配送経路に渡し、:87-134 は命令・結果を送って ACCEPTED または DUPLICATE のみ成功とする。Rust installed_finalizer.rs:215-254 はホスト準備と実行枠を満たす場合に claim し、:159-205 は対象 worktree の所有を確認して実行・配送する。通常起動の owner 不在ではこの分岐は使えない。テスト用境界などで owner が存在しても、installed_vm_task.rs:379-408 の readiness と対象所有の条件が必要である。
- 報告（未検証）: 配送失敗後: 旧版 finalizer-production-loop.ts:127-131,154-155 は拒否や例外でその周回を中断し、待機後に保留一覧から再開するため、失敗した保留より後の命令や新規 claim はその周回では進まない。Rust installed_finalizer.rs:84-113,288-310 は再送失敗を保持して次の保存結果へ進み、owner があれば同じ周回で新規 claim に進む。両版とも成功応答の受理前に通知済みにしないが、失敗が後続処理を遮るかは異なる。
- 報告（未検証）: 既存証拠: spec の docs/migrations/rust/2026-11-30-parity/all-findings.md:163-164 は通常起動での新規取得欠落と、同一復元世代でも旧 session ID の結果を Rust が再送対象から外す差を記録する。runner-finalizer-results.md:3,11 は試験入力による Git 操作・再試行の比較であり、実 Git や通常ポーリングのエンドツーエンド実測ではない。source-behavior-index.tsv:761 も当該単位を部分照合とする。

## Follow-up

- 配送失敗と停止の競合、および通常サービスから Control Plane までの結果は、新規の統合試験を要するため未実測。
