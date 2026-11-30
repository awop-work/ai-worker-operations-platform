# Runner Rust 移植の再開記録

- Worker: Coordinator
- Attempt: 中断後の状態照合
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-24T06:41:53Z

## 実行結果

Runner の `codex/rust-runner-migration`、基準 `84ab9b88` の差分と前回の受入記録を照合した。P6 の固定 Protocol は `a716dbb4`。R1 の起動・保存形式と R2 の登録継続・Session 接続は前回のローカル受入済み。R3 は個別部品の実装があり、Task、Cancel、Lease をサービス入口に接続する作業が残っていた。新しい Coordinator セッションには前回のタスク状態がなく、永続 Summary と現行ソースから再開箇所を特定した。 [R1 受入](../23/20261123T182021Z-coordinator-rust-r1-acceptance.md) [R2 受入](20261124T014229Z-coordinator-rust-r2-startup-acceptance.md) [前回の統合報告](20261124T044501Z-rust-r3-runner-runtime-integration-slot-1-attempt-01.md)

## 変更Path

- 再開時点で、Runner には `.gitignore` の変更と Cargo 設定、ロック、Rust crate の未追跡ファイルがあった。旧 TypeScript 実装の追跡差分はなく、既存の変更を保持した。
- Cancel の Worker が `crates/awop-runner/src/transport/message.rs` と `crates/awop-runner/src/transport/task_claim.rs` に型付き受信入口を追加した。旧版と同じ4項目を認可レコードへ渡すよう差し戻し、修正差分を確認した。 [実装報告](20261124T050306Z-rust-r3-runner-task-cancel-ingress-slot-1-attempt-01.md) [修正報告](20261124T050437Z-rust-r3-runner-task-cancel-ingress-slot-1-attempt-02.md)
- `crates/awop-runner/src/execution/ingress.rs` に Cancel の保存と再送を追加した。同一操作で停止を二重実行せず、保存後または再送前に認可が失効すると停止と成功応答を拒否する。対象テスト3件を確認して受け入れた。 [受入時の報告](20261124T052557Z-rust-r3-runner-cancel-journal-slot-1-attempt-03.md)
- `crates/awop-runner/src/execution/{lifecycle,stop}.rs` と `crates/awop-runner/src/security/vm_boundary.rs` に VM 所有と解放確認を接続した。VM Host の起動識別子と Control Plane の Execution ID を分け、同じ差分の検証後に受け入れた。 [受入時の報告](20261124T053157Z-rust-r3-runner-vm-execution-ownership-slot-1-attempt-07.md)
- R3 統合の初回差分は `crates/awop-runner/src/runtime.rs`、`runtime/{result,watchdog}.rs` と `transport/message.rs`。Heartbeat と Lease の送信を別処理にし、Cancel 結果の送信を追加した。サービスからの Task 受領と所有者の配線は残った。 [統合報告](20261124T054307Z-rust-r3-runner-runtime-integration-slot-1-attempt-01.md)
- `crates/awop-runner/src/runtime/execution.rs` に実行管理、Journal、Lease を組み合わせるコードを追加した。資源の解放まで所有者を保持し、所有者終了後も認可済み Cancel の保存結果を返す。未解放 VM、Worktree 失効、別 Task、Session 交代を合成入力で確認して受け入れた。 [実行所有者の受入報告](20261124T060429Z-rust-r3-runner-service-execution-slot-1-attempt-05.md)
- Runner サービスの Watchdog と実行所有者で、単一のタイマーと既存の LocalState／Journal を使うようにした。旧 Session に予約した送信を接続先切替後に拒否し、Lease 喪失は元の所有者と組にして内部チャネルへ渡す。 [Session 照合の報告](20261124T060630Z-rust-r3-runner-runtime-integration-slot-1-attempt-02.md) [タイマー統合の受入報告](20261124T060937Z-rust-r3-runner-service-watchdog-slot-1-attempt-01.md)
- VM 停止側が所有者ロックを保持したときも、Watchdog の確認が待たないようにした。競合中は所有者を保持し、解放は既存の判定に従う。合成入力と VM 所有・解放の計3件が通過した。 [ロック競合の受入報告](20261124T061137Z-rust-r3-runner-owner-stop-lock-slot-1-attempt-01.md)
- Lease 喪失の内部チャネルを、元の所有者の停止仲裁に接続した。停止や資源解放後も復旧確認前に Task 受付を再開しない。Checkpoint 入力なしの既定は旧版と同じく猶予を付けない。Checkpoint 待ちと停止待ちのどちらでも、新 Session の Heartbeat が進むことを合成入力で確認した。 [Lease 停止の完了報告](20261124T062341Z-rust-r3-runner-service-lease-stop-slot-1-attempt-03.md)
- 通常 Task の結果送信を追加し、同じ命令の canonical digest、保存結果、認可、Session と世代を照合する。応答が確認できた場合だけ通知済みにする。合成の通信テスト4件を独立に実行し、受け入れた。 [Task 結果送信の受入報告](20261124T062557Z-rust-r3-runner-service-task-result-slot-1-attempt-01.md)
- TaskClaim 応答の型付き受信を追加した。受付条件不成立では送信せず、独立した Scope と現在の Session を確認して Task／Cancel に変換する。分離コピーで2件を独立検証し、受け入れた。 [Claim 受信の受入報告](20261124T063122Z-rust-r3-runner-service-claim-ingress-slot-1-attempt-01.md)
- 認証済みの Claim を実行所有者と同じ Journal へ渡し、以前の結果を原文のまま再送する経路を追加した。Task の実行中に Heartbeat／Lease と元の所有者への Cancel を通し、Session 交代後には旧 Task を拒否する合成テストを受け入れた。 [実行と再送の差分](20261124T063504Z-rust-r3-runner-runtime-integration-slot-1-attempt-05.md) [合成経路の受入報告](20261124T064047Z-rust-r3-runner-commands-composite-validation-slot-1-attempt-01.md)

## 検証

- 再開時の Rust 候補を固定依存でオフラインビルドし、macOS で Rust の既存テスト10件が通過した。Cancel 受信を加えた時点では11件が通過した。書式と対象ファイルの空白を確認した。
- 旧版の Task claim の Cancel fixture 1件が通過した。`action` と `operation` の許容形、両指定と余分なフィールドの拒否を合成 HTTP 応答で確認した。
- 既定の Cargo キャッシュで固定 Protocol を解決できないことを再現した。既存のキャッシュと Runner の Git 管理外の出力先を指定すると Worker でも実行でき、Cancel 受信の対象テストを確認して同タスクを受け入れた。 [受入時の報告](20261124T051358Z-rust-r3-runner-task-cancel-ingress-slot-2-attempt-03.md)
- macOS の検証で起動したプロセスグループを使い、親の終了後も子孫の終了を確認するまでグループを保持し、終了後に解放できることを確認した。
- VM 所有と Cancel の修正を含むスナップショットで、固定依存による Rust テスト18件が通過した。別の合成コマンド検証で、解放前の次実行拒否、解放後の受領、交代後の旧停止許可の拒否を確認した。
- R3 統合の初回差分を分離して、`runtime::watchdog` の2件と `transport::message` の3件に合格した。どちらも合成入力を使い、サービス入口からこれらを呼ぶ検証は残っている。
- 固定スナップショットと合成入力で、旧 Session の通知を取り出す前に同じ識別子で新 Session の Lease を登録すると、通知を Scope の4項目だけでは区別できないことを再現した。Lease 喪失を記録した時点の所有者を保持する条件を追加した。
- macOS の対象テスト4件で、通常終了、停止無視、子孫残存、観測不能時の結果を確認した。既存起動引数を選別する合成テスト1件も通過した。
- 旧 TypeScript の同系統の停止テスト5件を隔離出力でコンパイルして実行した。停止を無視した子への強制停止と、子孫残存・観測不能時に成功を返さないことを Rust 版と照合した。
- Worktree の権限が非同期認可中に失効しても実行されることと、Journal の実時刻を Lease に流用すると10秒後に更新されないことを隔離コピーで再現した。最終認可後の再確認と単調時計の分離を取り込んだ差分で実行所有者7件と通信3件が通過した。書式と追跡・未追跡ファイルの空白を確認した。
- タイマー統合後の `runtime::` 11件が通過した。Heartbeat を保留したまま Lease の更新を続け、60秒で元の所有者を伴う喪失を通知することと、旧 Session の送信を拒否することを確認した。
- 最新の `runtime::` 18件が固定依存のオフライン検証で通過した。このスナップショットの既存 Process 検証4件、通信4件、起動引数1件も通過した。通常起動サービスの Task と Cancel の経路は対象外だった。

## Findings

- 前回の統合報告には、補助検証ディレクトリの再帰削除を自動審査が拒否した記録がある。既存ビルド補助にも終了時の再帰削除があるため、今回は Cargo を直接実行した。前回の Coordinator 全体の中断原因との関係は確認できていない。
- 最初に指定した全件テストに、一時 Git リポジトリへの空コミットと再帰削除を含む既存ケースがあった。実際の操作は合成 fixture に限られた。後続の統合検証は対象名で絞り、該当ケースを外した。
- VM Host は現在、実行管理とは別にプロセスを所有する。終了と資源解放の確認前に同じ実行枠を再利用すると、旧実行と次の実行が重なる。既存の実行管理と停止仲裁が同じ VM 所有権を扱えるよう、変更範囲を3ファイルに限定して割り当てた。
- VM 候補は Host 起動時の `runId` を Control Plane の `Execution ID` として比較していた。固定 Protocol は前者を UUID、後者を別形式の ID として受け付ける。既存形式の2つの値を使い、候補が正しい Execution を拒否することを再現した。
- R3 の稼働サービスは軽量 Heartbeat のみ。R4 の Worktree／Git／復旧、R5 の AI CLI・会話、R6 の Artifact・診断、R7 の静的解析、R8 の導入・配布には旧版の比較結果と作業契約がある。各群の Rust 実装と受入は残っている。

## Follow-up

- R3 サービス統合は差し戻し。通常起動の Session 接続から安全に命令レーンを開始する呼び出し箇所と、独立したローカル認可・Worktree・資源証拠を供給する接続が残る。既定の本番 Task 受付は閉じた状態。最新の再試行理由は `IMPLEMENTATION_DEFECT`、確信度 0.64、閾値 0.70。実装確認の提案は 0.49。合成経路を受け入れた後の根拠で再評価したが、Host の再試行保留は残った。 [直近の統合報告](20261124T063652Z-rust-r3-runner-runtime-integration-slot-1-attempt-06.md)
- R4〜R8 は元の依存順を保持し、15件を登録済み。R3 の受入条件が未達のため、これらは未着手。
