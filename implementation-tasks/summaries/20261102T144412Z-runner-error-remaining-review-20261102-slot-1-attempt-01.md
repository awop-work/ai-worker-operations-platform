# runner-error-remaining-review-20261102 実行Summary

- Task: runner-error-remaining-review-20261102
- Worker: slot-1
- Attempt: 69c40b05-40fc-4848-a114-3a0f459e3c28
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-02T14:44:12.787Z

## 実行結果

Runner の主要なカスタムエラーと、それに依存する本番処理を調査した。src 全体を対象にパターン検索したが、一部の出力が切り詰められ、全 production source の個別確認は完了していないため、網羅的な棚卸しとは判定しない。

## 変更Path

- なし

## 検証

- src、tests、protocol/runner-api に対する rg 検索と該当箇所の読み取り: 読み取りのみ実施。一部の広い検索結果は出力上限で切り詰められた。テストやアプリケーションは起動していない。
- requirements/05-local-runner.md の確認: 再接続時の照合、Session・世代の境界、認証情報の保護、実行停止に関する要件を確認した。

## Findings

- 報告（未検証）: 観測: src/tagged-error.ts:2 は WeakMap に発行済み Error と種別を記録する。name や code が同じだけの別 Error は isTaggedError に一致しない。ただし code などのフィールドは実行時には変更可能であり、TypeScript の Readonly は凍結を意味しない。
- 報告（未検証）: 観測: Task transport と Session は安全上のまとまりを形成する。src/transport/task-transport-http.ts:341 の認証失敗・古い Session・Credential 不可の判定は、同ファイル:953 で再照合、:1164 以降で channel close に使われる。src/transport/transport-session.ts:255 は Credential 検査失敗を分類し、:275 で Session を無効化し、:350 以降では restore generation と operation identity を検証する。src/execution/runner-task-ingress.ts:486 は Journal／Transport のエラーをそのまま伝播する。
- 報告（未検証）: 観測: 永続化と Git のグループでは、src/journal/operation-journal.ts:138 のエラーを src/finalizer/git-finalizer.ts:552 が identity・古い execution／session／generation の不一致として分類する。src/initial-analysis/runner.ts:892 は確定済み Journal result を特別扱いする。src/recovery/checkpoint.ts:63 の checksum／storage エラーは src/recovery/reconnect-reconcile.ts:225 で WAITING の理由を分ける。src/repository/git-operation-reconcile-support.ts:98 と task-worktree-lifecycle-support.ts:110 のエラーは、それぞれ Git 操作照合と Worktree 準備の失敗伝播に使われ、後者は src/execution/task-execution-gate-preparation.ts:104 で実行不能理由に変換される。
- 報告（未検証）: 観測: src/finalizer/git-finalizer.ts:177 の external error は同ファイル:323 で安全な理由コードへ変換され、src/finalizer/process-ports.ts:588、:743、:772 では認証失敗が特別扱いされる。src/transport/finalizer-transport.ts:36 は独自 WeakSet で発行元を判定し、同ファイル:126 などで既知エラーを伝播する。Object.assign を使うが、単純な形状判定ではない。
- 報告（未検証）: 観測: Artifact の src/artifacts/artifact-secret-scanner.ts:42、artifact-secret-send-retry-support.ts:62、artifact-preview-share.ts:68 は tagged error を使用する。scanner.ts:928 は送信失敗と queue 失敗を分け、send-retry-support.ts:666 は入力／設定エラーを区別する。src/artifacts/artifact-secret-send-retry.ts:180 以降では送信回数を制限し、失敗時に blocked result を返す。src/artifacts/artifact-secret-composition.ts:450 は scanner／retry の既知エラーを設定失敗として秘匿する。createSendRetryExhausted は名前付きの通常 Error であり、その名前の本番判定は確認できなかった。
- 報告（未検証）: 観測: その他の tagged family は、src/installation/launch-agent.ts:105 と launch-agent-plist.ts、src/repository/repository-identity.ts:72 と src/runtime/runner-repository-setup.ts:253、src/initial-analysis/runner.ts:374、src/runtime/cli.ts:224 と main.ts:1393 に分かれる。既知エラーの伝播、初期解析の安全な結果、Repository 設定の表示コード、CLI 終了コードなどが実際の用途である。これらをテスト専用とは扱えない。
- 報告（未検証）: 観測: src/runtime/cli-task-transport.ts:88 は Object.assign で code を付与し、:97 の guard は Error と許可コードの形状だけで判定する。:279、:384、:412、:452 は一致したエラーを伝播する。HTTP status、Credential、Session の失敗コードを生成するため、本番境界である。一方、src/runtime/cli-adapters/cli-adapter-contract.ts:58 は固定 message からコードを判定し、local-cli-adapter.ts:817 は認証、秘密候補、ローカル Path 候補を安全な停止理由へ写像する。src/runtime/runner-conversation.ts:79 は message と cause の組で識別し、:596 で stale Session とその他の停止理由を分ける。
- 報告（未検証）: 観測: 本番には特定 family の guard 以外でコードを消費する経路もある。src/journal/operation-journal-storage.ts:41 と src/recovery/checkpoint.ts:580 は filesystem の ENOENT を一般的に判定し、src/runtime/cli-task-coordinator-lock.ts:18 は EEXIST や database の errcode を扱う。src/runtime/cli-adapters/local-cli-adapter.ts:280 は protocol の検証エラーから code／field を読み、安全な検証結果に写像する。これらの外部境界コードを一律に Runner 固有の発行済みエラーへ置換すると動作を変え得る。
- 報告（未検証）: 観測: tests/fixtures 以下にも createTaggedError と Object.assign の使用があり、テスト専用 fixture として区別する必要がある。tests/unit/functional-boundary-identity.test.ts は発行済みエラーと偽装を比較し、tests/transport/finalizer-transport.test.ts:294 は finalizer transport の偽装を扱う。これらの存在だけでは他の本番 family の網羅的な検証を意味しない。
- 報告（未検証）: 提案: 最初の小さな変更候補は CLI Task HTTP の factory と guard の一体化である。現在の fixed code・message と status／Credential／Session の写像を維持し、発行元 identity を導入するなら、正規エラーと同じ code を持つ外部 Error、未知エラー、Credential 不可、401／403、409、応答不正を対象に、既存の伝播と安全な fallback を検証する。形状互換に依存する呼び出しがないか、変更前に残る全呼び出しを確認する。
- 報告（未検証）: 提案: CLI adapter の message ベース識別は別のまとまりとして factory と発行元に基づく code 取得へ移行する候補である。全 producer を同時に更新し、認証失敗、秘密／Path 候補、process 停止、未知・偽装エラー、workspace cleanup を検証する。request intake の reference 判定も message 依存として別途追跡し、既存の検証結果と情報秘匿を維持する。
- 報告（未検証）: 提案: Conversation の message＋cause による識別は独立して検討する。全 producer と delivery error の消費側を一緒に扱い、正規 stale Session、未知／偽装エラー、Journal 不可を比較し、停止理由と Session fencing を維持する。tagged family の機械的な統一は不要であり、変更する場合も Journal、再接続、Git の未確認操作、Artifact の retry／隔離を各まとまりで回帰検証する。

## Follow-up

- 切り詰めのない分割検索で src の全 production source における同等 factory、message／cause／code の汎用消費を確認し、各 family の間接呼び出しとテストを補完する。
- 提案する identity 強化の前に、CLI Task HTTP や Conversation の外部注入 port が意図的に同形エラーを返す契約か確認する。現時点では契約互換性を断定できない。
