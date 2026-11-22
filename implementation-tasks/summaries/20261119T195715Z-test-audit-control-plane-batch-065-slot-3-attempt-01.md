# test-audit-control-plane-batch-065 実行Summary

- Task: test-audit-control-plane-batch-065
- Worker: slot-3
- Attempt: bb8c9811-9167-4324-b24b-e63f9ec815b5
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-19T19:57:15.676Z

## 実行結果

静的調査で対象ファイルの22宣言・22登録テストを分類: A=19、C=1、U=2、B/D/E/F=0。ループはテスト内の反復であり、別テストの動的登録ではない。実行価値とCI実行状態は別軸で、未実行であること自体はDを意味しない。テスト実行・ファイル変更・外部接続なし。

## 変更Path

- なし

## 検証

- 静的読取: 対象テスト、package.json、CI workflow、tsconfig、compiled test runner、database gate filter、関連Ticket: 完了。テストやコマンドの実行は禁止されているため未実施。

## Findings

- 報告（未検証）: 参照の短縮表記 T = tests/unit/awop-03-02-requester-runner-supervisor-contract.test.ts。22件はいずれもトップレベルのtest()宣言で、登録数も22。test()を登録するループやデータ駆動登録はない。以下の各分類はテスト全体の主分類であり、1テスト内の全assertionが同じ価値を持つという意味ではない。
- 報告（未検証）: T:48 U — failures retain native metadata and reject forged identity: 入力欠落・未対応schemaのcode/field/messageと、偽装オブジェクト・Proxy・revoked Proxyの型判定を検証。エラー識別の安全性とObject.getPrototypeOfなど内部表現が混在し、全体の必須性・重複を確定できない。
- 報告（未検証）: T:73 A — defined command and result choices: 全許容値で生成でき、OTHERを各フィールドで拒否し、choice配列の変更を防ぐ。契約境界の肯定・否定を一括検証するが、値の一部はresultKindしか検証していない。
- 報告（未検証）: T:278 A — pending sends do not replay before success or retry after failure: fail=false/trueを反復し、送信保留中の異内容拒否・待機、完了後のISSUED/REPLAYまたはREJECTED、単一送信と保存状態を検証する。
- 報告（未検証）: T:307 A — pending command replay reauthorizes after send completes: 保留中の再送について、送信完了前の認可失効後は再送を拒否し、送信は1回のみ。
- 報告（未検証）: T:330 C — pending replay retains its prepared identity without allocating more IDs: replayが同一コマンドを返す確認は有益だが、主な差別化はID factory呼出し回数と同一参照という内部実装詳細。重複送信・replayの外部結果自体はT:278にもある。
- 報告（未検証）: T:360 A — queued Results independently reauthorize and validate after persistence: identical/changed/revoked/generation/failure各条件で並行結果のreplay、payload不一致、認可失効、世代不一致、保存失敗および保存1回を確認。
- 報告（未検証）: T:395 A — Clarifying port exceptions are ambiguous and cached without reading their properties: scope風・version conflict風の例外とthrowするcode getterについて、結果をinvalidとしてキャッシュし再保存しない。書込み成否不明な例外後の重複副作用防止を検出。
- 報告（未検証）: T:419 A — issues a typed command only to the selected requester-owned Runner: 選択されたRunner・Requester・Project・schema/generationの送信とCLARIFYでversionなし、転送先なしを確認。認可port呼出し回数・参照同一性のassertionも含む。
- 報告（未検証）: T:427 A — requires a Request version for CLARIFY and a Contract Version only for DRAFT: CLARIFYの不要なcontract versionおよびrequest version欠落、DRAFTのcontract version欠落を拒否し、正常DRAFTを発行。
- 報告（未検証）: T:463 A — rejects an owner mismatch before sending a command: 他User所有Runnerを認可拒否し送信しない。
- 報告（未検証）: T:468 A — returns a WAITING result for an offline Runner without selecting another Runner: オフライン時の理由、必要操作、元Runner、転送なし・未送信を確認。
- 報告（未検証）: T:473 A — accepts a new Result, replays the same identity, and rejects changed content: 新規受入、同一replay、同一result IDの内容変更、異なるresult IDの内容変更の各結果を確認。
- 報告（未検証）: T:480 U — maps explicit validation failures and retains the original command digest: generation・payload・identity等のエラー変換、CLARIFY digest、replay、変更拒否、未来世代拒否が混在。digestとreplayの一部はT:514と重なるが、個々の変換境界の代替と全体の必須性は未確認。
- 報告（未検証）: T:514 A — issued and parsed commands retain digest integrity and replay for both kinds: CLARIFY/DRAFT各々でpayload digest、JSON往復後のoperation identity、replay、変更、世代変更、認可失効を確認。
- 報告（未検証）: T:544 A — reauthorizes the saved command context before accepting a Result: permission拒否、Runner失効、Binding失効を個別に拒否後、回復した条件で受入。保存済みcommandに基づく受信時再認可の否定例を検証。
- 報告（未検証）: T:609 A — rejects a Result from an old restore generation: current generation 2の発行済commandに世代1のResultを渡しstale拒否。
- 報告（未検証）: T:613 A — does not replay an accepted Result after the restore generation advances: 一度受入済みのResultでもcurrent generation更新後はstale拒否、世代再読を確認。T:609とは受入済みreplayの境界が異なる。
- 報告（未検証）: T:617 A — fails closed when the CLARIFY result ingress is missing: 保存port未接続でResultをinvalid拒否。
- 報告（未検証）: T:639 A — fails closed when the current restore generation reader is missing: current generation reader未接続でstale拒否。
- 報告（未検証）: T:643 A — fails closed when the current restore generation reader returns an invalid value: undefined/null/文字列/負数/小数/NaN/objectの各値をstale拒否。
- 報告（未検証）: T:649 A — uses the closed payload contract and rejects an unexpected forwarding field: command payloadにforwardedRunnerIdを追加するとparse時にinvalid拒否。
- 報告（未検証）: T:653 A — Clarifying pre-write rejections map directly and permit a corrected result: SCOPE→authorization denied、STALE→stale、INVALID→invalidを検証し、明確な書込み前拒否の後は修正結果を受入、保存を再試行する。
- 報告（未検証）: テスト内ループの展開パラメータ: T:73 command=CLARIFY/DRAFT、result=CLARIFYING_PROPOSAL/DRAFT_PROPOSAL/WAITING/FAILURE、reason=RUNNER_OFFLINE/RUNNER_PAUSED/RUNNER_UNAVAILABLE/PROJECT_BINDING_UNAVAILABLE、action=RECONNECT_RUNNER/MAKE_RUNNER_AVAILABLE/RESTORE_PROJECT_BINDING/CONTACT_PROJECT_ADMIN、failure=AUTHORIZATION_DENIED/RUNNER_UNAVAILABLE/INVALID_REQUEST/INTERNAL_ERROR、invalid=resultKind/reason/requiredAction/failureCodeのOTHER、および5 choice配列のfreeze検証。値の定義はsrc/control-server/request/supervisor/requester-runner-supervisor-contract.ts:32。
- 報告（未検証）: その他の反復: T:278 fail=false/true; T:360 identical/changed/revoked/generation/failure; T:395 scopeコードの例外/version conflictコードの例外/throwするcode getter; T:480 stale/futureの2コードとinvalid identity/unsupported schema/invalid payload/hash unavailableの4コード; T:514 CLARIFY/DRAFTと各issued/JSON復元command; T:643 undefined/null/"0"/-1/1.5/NaN/{}; T:653 SCOPE/STALE/INVALID。いずれも1登録テスト内の逐次反復で、途中の失敗により後続反復は実行されない。
- 報告（未検証）: 要件根拠: spec側implementation-tasks/03-request-contract/tickets/AWOP-03-02.md:12は選択されたRequester所有Runner、offline非転送、duplicate/staleを要求し、同AWOP-03-02-R2-pr5-result-reauthorization-and-clarify-contract.md:47は受信時再認可とCLARIFY/DRAFT分離、同AWOP-03-02-R1-pr5-restore-generation.md:51はcurrent generation欠落・不正値のfail-closedを要求する。Aは対象行動の重要性に基づく判断であり、リポジトリ全体で唯一の検出器と断定したものではない。
- 報告（未検証）: CI静的経路: .github/workflows/ci.yml:18-39のPR及び手動checkがnpm run checkを呼び、package.json:51-53がcompile後test:run:regularを起動。tsconfig.control-plane-tests.json:69で対象を含み、scripts/quality/run-compiled-tests.ts:44-60,98-123がコンパイル済み.test.jsを収集・実行。database-gate-test-paths.ts:11-13,126-151の除外はintegrationに限定され、このunitファイルを除外しない。ビルド・依存準備成功を条件に実行対象であり、CI実績は未確認。
- 報告（未検証）: ベースライン926772ffe2e8b13644de942190671860012db6c7は依頼側の提示値。独立したHEAD照合は実施できておらず、後続変更の有無は未確認。

## Follow-up

- Uの2件について、関連契約と他テストの同一入力・結果・故障の対応関係を追加調査する場合は、重複判断を保留したまま個々のassertion単位で比較する。
- 最終スナップショットのHEADと実際のCI成否は別途確認する。
