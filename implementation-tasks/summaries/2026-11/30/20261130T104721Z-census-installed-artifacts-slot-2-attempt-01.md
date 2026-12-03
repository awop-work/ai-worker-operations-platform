# census-installed-artifacts 実行Summary

- Task: census-installed-artifacts
- Worker: slot-2
- Attempt: 636b0c5d-84f0-4f56-97a1-df96d06dc610
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-30T10:47:21.671Z

## 実行結果

静的調査の結果、TypeScript の通常ホストは artifact の scan・quarantine・送信機能を transport に組み込む一方、Rust の対応 composition は通常 runtime から生成・呼び出されていません。明示的 preview／confirm は両側とも調査範囲内では library-only です。会話診断は両側の通常 runtime に到達経路があります。

## 変更Path

- なし

## 検証

- git rev-parse 84ab9b8 f25d5bc; git ls-tree / git show / git grep on the declared read scope: 指定 commit の内容と範囲内の呼び出し元を静的に確認。テストや実装は実行していない。

## Findings

- 報告（未検証）: 観測 — 自動送信経路: 84ab9b8 の src/runtime/remote-cancel-production-host.ts:812-829 は実行スロット queue に ArtifactSecretScannerBoundary を接続し、ArtifactSecretCompositionAdapter を createRunnerTransportSession に渡す。src/transport/transport-session.ts:738-789 の sendArtifact は snapshot と digest を検証し、composition の sendArtifactWithOutcome を通して scan 後に送る。ただし、宣言された範囲内の production caller 検索では、この sendArtifact を呼ぶ producer は見つからなかった。したがって、ホストに組み込まれた送信 API は存在するが、通常処理が実際に artifact を生成して呼び出すことまでは確認できない。
- 報告（未検証）: 観測 — 対応する Rust 経路: f25d5bc の crates/awop-runner/src/runtime/installed_artifact.rs:135-176, 285-339 は InstalledArtifact::share_automatic／share から Scanner::scan_and_isolate と send::send_confirmed を構成する。しかし runtime.rs:18 は module を宣言するだけで、宣言範囲の production code に InstalledArtifact の生成や share 呼び出しは見つからず、同ファイルの生成箇所はテスト内だった。構成の存在を通常 runtime からの到達可能性と同一視できない。
- 報告（未検証）: 観測 — quarantine: TypeScript の ArtifactSecretScannerBoundary は host で注入された queue を使い、既定 quarantine は src/artifacts/artifact-secret-scanner.ts:560-565, 1357-1363 のメモリ store。Rust の InstalledArtifact は crates/awop-runner/src/runtime/installed_artifact.rs:141-145, 308-320 でメモリ Quarantine に隔離するが、前述のとおり通常 runtime の caller は確認できない。両方ともここで確認した既定隔離状態はプロセス再起動を越えて保持されない。
- 報告（未検証）: 観測 — preview／承認: TypeScript の ArtifactPreviewShareBoundary.preview／confirm（src/artifacts/artifact-preview-share.ts:913-953）と Rust の Previews::preview／confirm（crates/awop-runner/src/artifacts/preview.rs:271-340）は対になる library API。前者は明示 confirmation、後者は confirm 呼び出しと外部 authorization を必要とし、双方 scan 後に注入 transport で送る。調査範囲の production caller 検索では両者の生成・利用を確認できず、通常 runtime に preview／承認 UI または送信経路があるとは言えない。両 library の preview 種別は CODE_SNIPPET、DIFF_EXCERPT、LOG_EXCERPT、SCREENSHOT で一致する。
- 報告（未検証）: 観測 — 自動送信の対応クラス: TypeScript の transport-session-artifact.ts:90-103 は文字列、バイト列、または body/content を持つ構造化 payload を snapshot する。Rust の transport/artifact.rs:65-117 は PASSED、application/json、VALIDATION／INTEGRATION／OTHER の metadata と JSON object を表す文字列 body/content に限定する。ただし Rust の share_automatic は通常 runtime から未接続であり、この差を現在の実行可能な機能差として扱うことはできない。TypeScript 側も protocol・認可・scan の追加条件を満たす必要がある。
- 報告（未検証）: 観測 — 承認済み share の耐久性: TypeScript の preview 状態は artifact-preview-share.ts:917-945 の Map、送信済み・結果不明の追跡は artifact-secret-send-retry.ts:92-98 の Map にある。Rust の Previews は preview.rs:254-261 の HashMap、InstalledArtifact の ReceiptHistory は installed_artifact.rs:135-145 と artifacts/send.rs:61-102 の HashMap にある。確認したこれらの実装には永続化がなく、再起動後の既送信・不明状態の重複防止や承認の保持を保証しない。Rust の CurrentShare::approved は live host が供給する判定であり、その永続性はこの未接続 composition からは判定できない。
- 報告（未検証）: 観測 — 会話診断: TypeScript の remote-cancel-production-host.ts:897-899, 930-946 は設定済み provider に createConversationFailureDiagnostics を渡す。Rust の runtime.rs:784-788, 1195-1202 は設定された installed conversation lane を起動し、installed_conversation.rs:101-115, 499-506 が診断を接続する。双方とも private state directory 内の明示 opt-in 設定が必要（TypeScript conversation-failure-diagnostics.ts:79-95、Rust diagnostics.rs:228-240）。したがって診断の通常 runtime への到達性については限定的な no-change と判断できる。

## Follow-up

- なし
