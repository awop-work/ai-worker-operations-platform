# control-remote-cancel-error-design-review-20261108 実行Summary

- Task: control-remote-cancel-error-design-review-20261108
- Worker: slot-1
- Attempt: 036928b7-280b-4e04-9597-8b0fb6f48138
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-08T03:08:55.628Z

## 実行結果

現行 production 構成について、transport 固有 Error を明示的な outcome と組み込み Error に置き換える最小案を特定した。公開 factory を注入依存先が使う場合の互換性は維持できず、動的・外部 consumer の有無も未確認である。

## 変更Path

- なし

## 検証

- shasum -a 256 対象 transport、2 result routes、inventory、2 reports: 指定された全 SHA-256 と一致。inventory に記載された composition と unit test 3ファイルの SHA-256 も一致。
- rg による src、tests、package.json の factory、guard、code、import の静的検索: inventory の production consumer と fixture を確認。package.json は private で exports はない。静的検索では動的・外部 consumer の不在を証明できない。
- 対象実装、要件、正式 Ticket、前回 reports の読み取り: 静的調査のみ。契約に従い、テスト、実 DB、ネットワーク接続は実行していない。

## Findings

- 報告（未検証）: 観察 — 識別: src/shared/error-family.ts は発行した object を WeakSet で識別する。src/control-server/runner-transport/remote-cancel-transport.ts:26-63 の family は INVALID、STALE、UNAVAILABLE を定義する。code や message が同じだけの偽造 Error は guard を通らない。repository family も src/control-server/persistence/remote-cancel-handoff-contract.ts:39-66 で同じ仕組みを使う。
- 報告（未検証）: 観察 — 生成元: transport.ts:91-100 は session または generation 欠落、:208-211 は不正 TTL を INVALID とする。:116-205 は binding の欠損・不一致、配送情報または action に必要な target の欠落を UNAVAILABLE とする。:263-328 は confirmation の入力・principal・decision・binding の不一致を INVALID、必要な依存先または適格 handoff の欠落を UNAVAILABLE とする。transport 自身は STALE を生成しない。src/control-server/workflow/finalizer/remote-cancel-production-composition.ts:61-87 の disabled 構成は全3メソッドで UNAVAILABLE を投げるが、同構成の認証も unavailable である。
- 報告（未検証）: 観察 — claim: src/app/api/runner/v1/remote-cancel/claim/route.ts:18-42 は正常 claim、EMPTY、PAUSED を200、認証拒否を401、その他の例外を503とする。JSON・protocol parse 失敗、principal 不備、binding 不備も現状503である。transport.ts:214-251 は真正な repository stale を PAUSED／PROJECT_SCOPE_DENIED に変換し、claim transaction の後で binding を読む。
- 報告（未検証）: 観察 — result: src/app/api/runner/v1/remote-cancel/results/route.ts:23-60 は成功204、認証拒否401、真正な transport または repository の STALE を409、その他の真正な repository Error を code と任意 detail 付き503、任意・偽装 Error を固定 body の503にする。JSON・protocol parse 失敗も503である。transport.ts:254-261 は parse 後に credential principal と Result を repository へ渡し、例外を伝播する。
- 報告（未検証）: 観察 — confirmation: src/app/api/runner/v1/remote-cancel/post-revert-confirmations/route.ts:20-60 は成功204、認証拒否401、真正な transport INVALID を400、その他を503とする。JSON 自体の parse 失敗は503で、認証後に transport が行う protocol parse の失敗は400である。この順序を変えると応答が変わる。
- 報告（未検証）: 観察 — production 依存先: enabled composition は実 handoff repository、target binding repository、integrated revert readiness を接続する（src/control-server/workflow/finalizer/remote-cancel-production-composition.ts:146-160、src/auth/server-runtime-owner.ts:463）。handoff contract・support・runtime・authority、target binding、readiness と src 全体の静的検索では、それらが transport factory を呼ぶ経路は見つからなかった。readiness は自身の repository 呼び出しと組み込み Error を使い、result commit 後の reconcile 失敗は handoff repository の catch で扱われる（src/control-server/persistence/integrated-cancel-revert-readiness.ts:266-314、317-393、src/control-server/persistence/remote-cancel-handoff-repository.ts:741-761）。これは現在の確認可能な構成に限る。
- 報告（未検証）: 観察 — 注入互換性: tests/unit/awop-07-12-r6-remote-cancel-transport.test.ts:263-305 は注入した recordRunnerResult が公開 transport factory の STALE を投げる fixture である。実 repository の stale は別の repository family から発行されるため、この fixture は確認できた production の実例ではなく、注入依存先への互換性前提である。factory 削除後、同様の真正な transport STALE を依存先から投げて409にする挙動は保持できない。confirmation の依存先が真正な transport INVALID を投げる場合の400も同様に保持できない。動的 import や repository 外の consumer の有無は不明である。
- 報告（未検証）: 提案 — 最小の接続変更: transport の confirmation メソッドは、現在 INVALID を生成する各局所検査で INVALID outcome、成功時に ACCEPTED outcome を返す。route は従来の body でそれぞれ400、204にする。依存先未提供、不適格 handoff、claim の構成不正や binding 不備、disabled composition は組み込み Error とし、既存 fallback 503 に流す。検査順・認証順・readiness.accept の位置は維持する。
- 報告（未検証）: 提案 — stale: acceptResult は recordRunnerResult の呼び出し境界で、既存 repository guard が認めた STALE だけを STALE outcome に変換し、成功を ACCEPTED とする。route は409／204に対応させる。非 stale repository Error は再 throw し、既存の code／detail 付き503を維持する。route 全体では transport family 側の混合 guard を削除し、transport 呼び出し以外の箇所から発生した真正な repository Error に対する既存 catch は残す。claim の repository stale→PAUSED も維持する。任意 Error の code、message、形状を信頼せず、新しい custom class、decorated Error、発行 registry、forwarding file を作らない。
- 報告（未検証）: 提案 — transaction と認可: stale を outcome に変換するのは repository の transaction 完了後とし、transaction 内の throw と rollback を維持する。repository は Result identity、dispatch attempt、期限を検査し、credential、保存済み session、現行 generation、membership、repository binding、task／execution を transaction 内で再検証する（src/control-server/persistence/remote-cancel-handoff-repository.ts:603-653、src/control-server/persistence/remote-cancel-handoff-runtime.ts:202-277）。Evidence 作成と recordResult は同一 transaction、integrated revert reconcile は commit 後である（repository.ts:656-751）。claim の binding 読取も現行どおり claim transaction 後に置く。変更後の rollback、競合、冪等性は実 DB 検証まで未証明。
- 報告（未検証）: 根拠: requirements/07-conflict-and-gates.md:323-333 は Remote 状態の確認まで CANCELING と Change Reservation を維持することを要求する。requirements/05-local-runner.md:102 は stale Result の拒否を要求する。implementation-tasks/07-conflict-and-gates/tickets/AWOP-07-12-R6-production-remote-cancel-transport.md:63-91 は認証、旧 session／generation／attempt、並行 claim、Close→Delete→terminal の順序を受入条件とする。
- 報告（未検証）: 直接影響する既存テスト: tests/unit/awop-07-12-r6-remote-cancel-transport.test.ts:177-197、263-305 の unavailable assertion と injected stale fixture、tests/unit/auth-server-runtime-owner.test.ts:363-445 の disabled composition、tests/unit/awop-runner-bearer-route-outcomes.test.ts の3 route の認証拒否、tests/integration/awop-07-12-r6-remote-cancel-transport.test.ts:238-477 の production 経路。integration test は並行 claim、旧 attempt の409、順序、重複204、terminal、integrated revert を扱う。
- 報告（未検証）: 検証上の具体的な不足: confirmation の各 INVALID→400 と成功204、各 route の401／503、真正 repository stale→409、同じ code／message の偽装 Error および任意依存例外→503、非 stale repository の code／detail 付き503、disabled composition、claim stale→PAUSED を確認する。専用 Test DB では旧 session／generation／attempt、認可失効、並行 claim、重複 Result、Evidence 書込み後の terminal 失敗時の rollback、commit 後 reconcile 失敗と再試行、post-revert confirmation を確認する。既存 integration test は RUN_DATABASE_INTEGRATION=1 と専用 TEST_DATABASE_URL が必要であり、skip は成功ではない。

## Follow-up

- 実装前に、公開 transport factory を動的に利用する外部 consumer または注入依存先の互換性が必要か確認する。factory 削除と、同 factory 発行例外を従来どおり識別する互換性は両立しない。
- 実装後、変更対象の unit test と専用 Test DB を使う必須 integration gate で最終 snapshot を検証する。
