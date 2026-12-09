# review-r5-task-watch-three-runtime-cases 実行Summary

- Task: review-r5-task-watch-three-runtime-cases
- Worker: slot-1
- Attempt: c43fc6c3-297e-47b4-b184-a24c5826a478
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-12-05T04:04:38.705Z

## 実行結果

静的比較では、通常の producer が生成する履歴上限と、同一判断が一度消えて再出現する場合の抑制は同じ結果です。残る差は、不正フレームを CLI が受け入れる範囲、A→B→A の判断再提示、および補助平面文字を含む表示文字数です。ファイル変更・テスト実行・外部接続は行っていません。

## 変更Path

- なし

## 検証

- 静的ソース比較: git show 84ab9b8 と指定された現行ファイルの読取: 実施。テストや実装は実行していません。現行 runtime.rs、task_decision_cli.rs、cli_task.rs は未コミット変更を含む作業ツリーを比較しました。

## Findings

- 報告（未検証）: 根拠: C3 Ticket 29–34 行は CLI 受領 Task の進捗・部分結果・完了・追加判断を受領元 Session に返し、切断・再接続時に照合することを求める。requirements/09-interface-and-artifacts.md:115 は正式結果の反映と CLI 内容の非自動転送を定める。これらはフレーム検証や文字数の具体的な互換仕様までは規定していない。
- 報告（未検証）: 生成から消費: 旧 84ab9b8 の src/runtime/runner-cli-bridge.ts blob e1d39e5237a5dad5ee5e1487ab8ad8709f0b6364:101–119 は認可後 projectRunnerTaskWatch を送り、claim identity の変更で終了する。現行 crates/awop-runner/src/runtime.rs 作業 blob 862d1a0d29da090c059f3993c89a8cc16bff132c:902–949 は watch_frame を毎秒呼ぶ。task_decision_cli.rs blob fae264953b5ce041484a4a97c13f3e0ead4cd578:145–165,200–220 は保存 Session・restore generation・scope を確認し、認可前後の claim を照合して cli_task の投影を呼ぶ。status.rs blob 1e283910c091df57be55b2462187bd2906e8082a:346–367 が IPC に載せ、task_terminal.rs blob d2af35b1fd59b820d7cf4af865bf9b5921597d95:262–295 が表示する。
- 報告（未検証）: フレーム検証 — 観測: 旧 src/runtime/runner-task-watch.ts blob c7890ea94cdefff4a6ed5891b7399d7ad0be17ae:89–121 は正確なフィールド集合、execution ID、historyTruncated の値、通知間の runner／binding／session／user／client 一致を検証し、bridge.ts:230 は外側の watch 以外のキーも拒否する。現行 task_terminal.rs:173–229,269–272 は scope、execution の継続、phase、個別通知、種類を検証するが、余分なキー、無効な execution ID、通知間の上記 identity 不一致、historyTruncated の不正値を同等には拒否せず、欠落 pending も null として扱う。例えば正常な通知に別 session の正常な通知を混ぜたフレームは旧 CLI が拒否し、現行 Display は受理し得る。現行 producer は cli_task.rs blob 2ab8bb33e1529d71a094d8826e167ebd15d94e1f:571–588 で claim の全 identity に一致する通知だけを投影するため、通常 producer から同じ不正フレームが生成される証拠はない。結論: 入力拒否の互換差は実在するが、通常の製品経路で発生する障害とは確認できない。
- 報告（未検証）: 同一判断の再提示 — 観測: 旧 runner-task-interaction.ts blob 760cd0fda29c20d48d7e12465217212407cf8493:61,90–107 は watch 全期間の offered Set を使う。現行 task_terminal.rs:223–246 は最後の offered ID 一つを保持し、pending 消失時には current だけを消す。A→null→A は両方とも A を再提示しないので同結果。A→B→A では旧は A を再提示せず、現行は再提示する。現行の producer は現在の未回答通知を選び、同一 watch の claim 変更を拒否するため、Session 変更を A の再提示例として扱えない。A→B→A が正常な永続状態遷移で到達可能かは指定範囲の静的証拠だけでは未確定であり、製品上の実害は未確定。
- 報告（未検証）: 進捗・履歴 — 観測: 旧 runner-task-watch.ts:74–86 と現行 cli_task.rs:562–563,641–669 は、最新側から最大128件、投影フレームを240 KiB以内に収め、欠落時 historyTruncated を付ける同じ計算を使う。両表示は新規通知を表示し、通知が履歴から消えれば seen からも外す。旧 runner-task-interaction.ts:8–9,80–87 は表示を JavaScript の UTF-16 コード単位で4000に切り、現行 task_terminal.rs:26–33,205–222 は Unicode scalar 値4000個に切る。例えば絵文字だけの長い合法 message は旧で約2000個、現行で最大4000個表示される。これは表示長の実際の互換差だが、履歴の件数・バイト上限の差ではなく、Ticket が厳密な表示文字数を要求する根拠は確認できない。
- 報告（未検証）: 提案: 既存 crates/awop-runner/src/runtime/task_terminal.rs に置く単一の比較 fixture で、正常な長い補助平面文字を含む進捗、A→null→A→B→A の pending 列、別 session 通知を混ぜた不正フレームを順に検査する。producer 側は既存 crates/awop-runner/src/state/cli_task.rs:769–819 のテスト群を参照し、同じ fixture の入力について現在 claim のフィルタと128件／240 KiB／truncation を確認する。旧 tests/unit/runner-task-watch.test.ts:72–80 は大きな進捗の byte 上限を既に扱う。これはテスト追加の提案であり、実施していない。

## Follow-up

- A→B→A が同一 claim で正式に到達可能か、状態遷移の所有者による確認があれば、再提示差の製品影響を確定できる。
