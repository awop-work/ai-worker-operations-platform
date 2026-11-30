# control-remote-cancel-error-design-review-20261108 実行Summary

- Task: control-remote-cancel-error-design-review-20261108
- Worker: slot-1
- Attempt: 31baee94-8452-4fe5-8b6f-19069697296e
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-08T03:03:49.483Z

## 実行結果

現行の private application の production 経路では、transport 固有 Error を明示的な結果と組み込み Error に置き換える方針を特定した。ただし指定された消費者調査 JSON と前回 report を確認できず、その内容との照合および外部の動的 consumer との互換性は未検証。

## 変更Path

- なし

## 検証

- shasum -a 256 対象 transport と results／post-revert-confirmations routes: 3 ファイルとも契約に指定された SHA-256 と一致。
- rg による src、tests、package.json の transport family・factory・guard・code の静的検索: production の直接 consumer と指定された fixture を確認。動的 import や repository 外の consumer の不在は証明できない。
- rg --files -g 'control-remote-cancel-error-consumers-20261108.json' -g '*dc675f61*' .: control-plane 作業ツリー内では対象ファイルを発見できず、指定 JSON の SHA-256 と内容、前回 report を検証できなかった。
- テスト・DB・外部接続: 契約に従い実行していない。

## Findings

- 報告（未検証）: 観察: src/shared/error-family.ts は発行済み object の WeakSet で identity を判定する。src/control-server/runner-transport/remote-cancel-transport.ts:33-63 の transport family は INVALID、STALE、UNAVAILABLE を持つが、STALE を production transport 自身が生成する箇所はない。同じ code や message を持つ偽造 Error は guard を通らない。
- 報告（未検証）: 観察: transport.ts:91-100、208-211 は session／generation 欠落と不正 TTL を INVALID とする。claim は repository stale を PAUSED／PROJECT_SCOPE_DENIED に変換し、空なら EMPTY、binding の不一致・欠損または action ごとの target 不足を UNAVAILABLE とする（同:116-205、214-251）。claim route は parse 後に認証し、成功 200、認証失敗 401、その他 503 を返す（src/app/api/runner/v1/remote-cancel/claim/route.ts:18-42）。不正 JSON や claim の input error も現状 503 である。
- 報告（未検証）: 観察: result は parse 後、認証済み credential principal と Result を repository に渡す（transport.ts:254-261）。results route は成功 204、認証失敗 401、発行済み transport または handoff repository の stale を 409、それ以外の発行済み handoff repository Error を code と任意 field 付き 503、その他を固定値の 503 にする（src/app/api/runner/v1/remote-cancel/results/route.ts:23-60）。parse error も現状 503 である。
- 報告（未検証）: 観察: post-revert confirmation は認証後、principal 欠落、parse 失敗、runner/session/generation 不一致、未確認 decision、binding と runner/project/task の不一致を INVALID とし 400 にする。read/readiness 未提供または対象 handoff 不在・action/status 不適合は UNAVAILABLE で 503、成功は 204、認証失敗は 401、その他は 503 である（transport.ts:263-328、src/app/api/runner/v1/remote-cancel/post-revert-confirmations/route.ts:20-60）。
- 報告（未検証）: 観察: disabled composition は全 3 transport method から発行済み UNAVAILABLE を throw する一方、認証も unavailable である（src/control-server/workflow/finalizer/remote-cancel-production-composition.ts:61-87、118-124）。enabled composition は実 handoff repository、target binding repository、readiness を接続する（同:146-160、src/auth/server-runtime-owner.ts:463）。静的検索および handoff contract/support/runtime/authority、target binding と readiness の経路では、これら production dependency が transport factory を呼ぶ箇所は確認できなかった。readiness は組み込み Error と自身の repository 呼び出しを使い、result commit 後の reconcile は repository catch により handoff persistence error 等へ変換される（src/control-server/persistence/integrated-cancel-revert-readiness.ts:266-314、317-393、remote-cancel-handoff-repository.ts:741-761）。これは静的に確認した現在の構成についての結論で、外部の動的 consumer を否定するものではない。
- 報告（未検証）: 観察: tests/unit/awop-07-12-r6-remote-cancel-transport.test.ts:263-305 は injected recordRunnerResult が transport factory の STALE を throw する fixture である。実 production repository は自身の発行済み repository STALE を使うため、この fixture の挙動は現行 production の実例ではなく、injected dependency への明示的な互換性前提である。factory の削除により、この注入契約と、それに依存する未確認 consumer の挙動は保持できない。
- 報告（未検証）: 提案: transport の外部向け method の結果に必要な分類だけを置く。post-revert は成功と INVALID の判別 union を返し、route が INVALID を 400 に対応させる。result は成功と STALE の union を返し、route が STALE を 409 に対応させる。実 handoff repository が発行した stale のみを transport の repository 呼び出し直後の catch で既存 repository guard により変換し、その他の repository Error は再 throw して既存の詳細付き 503 を維持する。claim の既存 repository stale→PAUSED も維持する。transport 由来の unavailable、構成不正、disabled composition には組み込み Error を使い、各 route の既存 fallback 503 に到達させる。code／message による任意の例外の分類、custom class、decorated Error、新規 registry、forwarding file は不要。transport family の export と混合 guard を削除し、呼び出し側・fixture を一緒に更新する。
- 報告（未検証）: 提案の重要な境界: outcome を transaction callback 内の stale throw の代わりに返すと、将来または既存の途中 mutation が commit され得る。repository 内の throw と Serializable transaction は維持し、transaction 完了後に既存の信頼済み repository identity を判定する。repository は Result の identity、attempt、期限を検査し、credential、session、現行 generation、membership、repository binding、task／execution を transaction 内で再検証する（src/control-server/persistence/remote-cancel-handoff-repository.ts:603-653、src/control-server/persistence/remote-cancel-handoff-runtime.ts:202-277）。Evidence 作成と recordResult は同じ transaction 内で、integrated revert reconcile は commit 後である（repository.ts:656-751）。claim の binding 読取は claim transaction の後という現在の順序も維持する。これらを動かさない設計だが、変更後の rollback・idempotence は実 DB での確認が必要。
- 報告（未検証）: 検証対象: tests/unit/awop-07-12-r6-remote-cancel-transport.test.ts の binding 不備と injected stale、tests/unit/auth-server-runtime-owner.test.ts:363-445 の disabled composition、tests/unit/awop-runner-bearer-route-outcomes.test.ts:98 の 3 route 認証拒否、tests/integration/awop-07-12-r6-remote-cancel-transport.test.ts:238 以降の production 経路が直接影響する。後者は並行 claim、旧 attempt の 409、順序、重複 204、terminal／reservation、integrated revert を確認するが、RUN_DATABASE_INTEGRATION=1 と専用 TEST_DATABASE_URL が必要であり skip を成功扱いできない。
- 報告（未検証）: 意味のある追加確認: 3 route の 401／503、confirmation の各 INVALID→400 と成功 204、repository stale→409、同じ code/message の偽造 Error と任意 dependency Error→503、非 stale repository の既存 code/detail 付き 503、disabled composition、claim stale→PAUSED を確認する。専用 DB では旧 session／generation／attempt、認可失効、並行 claim、重複 Result、Evidence 書込み後の terminal 失敗時の rollback、post-commit reconcile 失敗・再試行と post-revert confirmation を確認する。未変更の transaction に関しても結果変換の位置を検証するため必要。
- 報告（未検証）: 要件根拠: requirements/07-conflict-and-gates.md:329-333 は remote 状態確認まで CANCELING と reservation を維持することを要求し、implementation-tasks/07-conflict-and-gates/tickets/AWOP-07-12-R6-production-remote-cancel-transport.md:80-91 は旧 session／generation／attempt、並行 claim、Close→Delete→terminal の順序を受入条件とする。今回の調査では指定 JSON と前回 report が未確認のため、全 consumer の完全性と提案の完全な挙動保存は断定できない。

## Follow-up

- control-remote-cancel-error-consumers-20261108.json と前回 report の読み取り可能な正確なパスまたは内容を提供してください。指定 SHA-256 を照合し、静的検索との差分を確認する必要があります。
- transport factory を動的に import する外部 consumer や、injected dependency が発行済み transport Error を throw する互換性を維持する必要があるか確認してください。factory の削除とその例外互換性は両立しません。
