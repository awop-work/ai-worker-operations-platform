# control-initial-delegation-race-design-20261104 実行Summary

- Task: control-initial-delegation-race-design-20261104
- Worker: slot-2
- Attempt: 490fde3a-d82d-4084-8f95-096c20b61b38
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-04T09:44:39.867Z

## 実行結果

静的レビューの結論は、再送を許可したまま、最初の送信の SAFE_STOP による失効を永続 Claim の比較更新で制限することです。再送開始を同じ行への書き込みとして記録し、その前に発行した失効権限を無効にします。既存の例外コード判定や新しい例外クラスは不要です。

## 変更Path

- なし

## 検証

- 指定範囲の静的読取、rg、git diff --stat、git show HEAD: 実施。テスト、DB、ネットワーク、実装の実行は契約に従い行っていない。

## Findings

- 報告（未検証）: 観察: src/control-server/persistence/analysis-binding-repository-store.ts:341 と :356 の claim・complete はそれぞれ別の Serializable transaction であり、送信はその間の transaction 外で行われる。analysis-binding-repository-snapshot.ts:241 は既存 IN_FLIGHT を返すだけで書き込まず、initial-analysis.ts:845 は CLAIMED と同様に再送する。complete は IN_FLIGHT を ACCEPTED に比較更新する。invalidate は store.ts:445 で別 transaction を使うが、:487 の条件は projectId、analysisBindingId、ACTIVE のみで、ACCEPTED も REVOKED／FAILED にできる。
- 報告（未検証）: 観察: A が CLAIMED、B が IN_FLIGHT を取得した後、A が ACCEPTED を記録し、B が SAFE_STOP を返すと、B の invalidate は A の ACCEPTED を失効させる。本番 transport は initial-analysis-production-transport.ts:102 で行を読み、:121 で IN_FLIGHT 以外を SAFE_STOP とするため、B が claim 後、delegate の読取前に A が完了するだけで成立する。delegate の読取と complete は同一 transaction ではない。Runner の実配送は :132 の claim が ACCEPTED の行を選び、Project scope を再認可した後に行う。
- 報告（未検証）: 観察: この競合は HEAD にも存在する。HEAD の initial-analysis.ts も IN_FLIGHT を再送し、既知 UNKNOWN 以外の送信失敗で無条件 invalidate する。現在の差分は ACCEPTED／SAFE_STOP／UNKNOWN の結果値に移行し、throw を UNKNOWN と扱うが、既存の stale SAFE_STOP 失効を残している。結果値移行そのものが競合を導入したとは判断しない。
- 報告（未検証）: 観察: AWOP-09-19-C33-D3-initial-analysis-binding-control-command.md:13, :30 は再送時に同じ Repository Runner Binding ID を要求し、AWOP-09-19-C26-initial-analysis-runner-delivery.md:14, :39, :49 は analysisBindingId を永続冪等キーとして並行受領・再送を一つの実行へ収束させる。Runner の tests/unit/initial-analysis/runner.test.ts:297 には完了済み Binding の DUPLICATE 再送例がある。したがって IN_FLIGHT の全再送禁止は、この回復経路の代替として提案できない。
- 報告（未検証）: 提案: analysis-binding-repository-snapshot.ts の PENDING→IN_FLIGHT claim で既存 version を原子的に更新し、その新しい version を最初の CLAIMED の失効権限として返す。既存 IN_FLIGHT の claim も、ACTIVE・IN_FLIGHT・観測 version を条件に version を原子的に増やしてから再送可能と返す。競合時は既存の Serializable transaction／競合再試行に収束させる。これにより再送が送信を始める前に、先行送信の失効権限が必ず古くなる。
- 報告（未検証）: 提案: initial-analysis.ts:853 の永続 Claim 経路では、SAFE_STOP に対する専用の条件付き失効 API を用いる。最初の CLAIMED のみが取得した version を渡し、store.ts の単一 updateMany で projectId、analysisBindingId、status=ACTIVE、runnerDelegationState=IN_FLIGHT、version=その claim version をすべて照合して REVOKED／FAILED とする。更新件数 0 は stale として失効せず false を返す。IN_FLIGHT からの再送の SAFE_STOP は失効しない。認証済み Runner の失敗報告を扱う既存 invalidate と分け、その検証・失効意味を変えない。
- 報告（未検証）: 提案の順序保証: 最初の definite SAFE_STOP が条件付き失効を先に確定すれば、後続 claim は ACTIVE 条件を満たさず送信しない。再送 claim が先に確定すれば version が変わり、最初の SAFE_STOP は失効できない。いずれかが ACCEPTED を記録した後も IN_FLIGHT 条件が不一致になる。再送が先に外部で ACCEPTED となり complete 前でも、version が古いため先行 SAFE_STOP は失効できない。単なる state=IN_FLIGHT ガード、または再送側だけの失効抑止では、この最後の順序を守れない。
- 報告（未検証）: 提案の UNKNOWN と認可: UNKNOWN、送信例外、完了記録失敗は従来どおり失効せず IN_FLIGHT に残し、同じ分析 Binding と保存済み Repository Runner Binding ID で再送できる。再送側 SAFE_STOP も過去の送信の成否を証明しないため失効しない。start 時の認可と、本番 claim の Session／Generation・Project scope の再確認は維持する。汎用 invalidate に ACCEPTED 禁止を一律適用すると、正当な Runner 失敗報告の扱いを変え得る。
- 報告（未検証）: 検証提案: tests/unit/automatic-initial-analysis.test.ts 等の制御可能な fake で、(1) A の complete 後に B が SAFE_STOP、(2) B が再送 claim・ACCEPTED 後、complete 前に A が SAFE_STOP、(3) UNKNOWN 後に同じ ID で再送し ACCEPTED、(4) 再送前の最初の definite SAFE_STOP は失効、(5) SAFE_STOP の比較更新と再送 claim の両順序、(6) complete 失敗後の再送と認可拒否を確認する。送信結果の現在の outcome 移行を維持する。
- 報告（未検証）: 最終 DB 検証提案: tests/integration/automatic-initial-analysis.test.ts または対象の初期解析 DB integration に、専用 Test DB と独立 transaction／明示的 barrier を使う競合試験を加える。再送 claim と条件付き失効の両順序、再送 ACCEPTED の complete 前後、最終 ACTIVE／ACCEPTED、失効時の後続送信不可、同じ両 Binding ID、Serializable 競合・再試行を実 DB で確認する。現行テスト実行や DB 挙動の確認は行っていない。
- 報告（未検証）: 未解決: version は他の Binding 更新でも増加するため、無関係な更新が先行した場合も安全側に失効が抑止され得る。version の用途と全更新経路、再送 claim の競合時に利用可能な更新結果、既存データと型・永続契約への影響は実装時に確認が必要。安全停止後に IN_FLIGHT が残る場合の再調停も必要であり、automatic-initial-analysis.ts:100 は自動再試行を抑止するため、その回復主体を別途確認する。

## Follow-up

- なし
