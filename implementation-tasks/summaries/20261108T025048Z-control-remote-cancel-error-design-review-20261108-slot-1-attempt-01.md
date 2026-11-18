# control-remote-cancel-error-design-review-20261108 実行Summary

- Task: control-remote-cancel-error-design-review-20261108
- Worker: slot-1
- Attempt: dc675f61-9657-4d22-b234-09c92793d295
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-08T02:50:48.711Z

## 実行結果

Transport 固有 Error を除去する最小案は、想定内の入力拒否と stale Result を明示的な戻り値にし、その他の障害を組み込み Error と既存の repository Error に任せることです。指定された3ファイルの SHA-256 はすべて一致しました。Repository Error の識別実装と認可補助実装は指定 read scope 外のため、任意・偽装 Error に対する完全な同等性と認可の詳細は確認できませんでした。

## 変更Path

- なし

## 検証

- shasum -a 256 対象 transport と2 result route: 3件とも契約で指定された SHA-256 と一致。
- 対象 source、tests、要件、正式 Ticket の読み取り: 静的調査のみ。指示に従いテスト、DB、ネットワーク接続は実行していない。

## Findings

- 報告（未検証）: 観察: transport Error の生成元は src/control-server/runner-transport/remote-cancel-transport.ts:97,128,135,205,210,269-321 と、無効化 composition の src/control-server/workflow/finalizer/remote-cancel-production-composition.ts:65-68。transport 内では stale code 自体を生成しない。無効化 composition は3メソッドに unavailable を割り当てるが、通常の HTTP 経路では同 composition の authentication も unavailable のため先に認証で失敗する。
- 報告（未検証）: 観察: claim route の src/app/api/runner/v1/remote-cancel/claim/route.ts:18-41 は認証失敗を401、それ以外の例外を503とする。transport の claim は session/generation 欠落を invalid 例外、binding の欠落・不一致、配送情報不足、対応する action の target 不足を unavailable 例外とし、いずれも route では503。repository の識別済み stale は PAUSED/PROJECT_SCOPE_DENIED の200、対象なしは EMPTY の200。claim の JSON・protocol parse 失敗も現状503。
- 報告（未検証）: 観察: result route の src/app/api/runner/v1/remote-cancel/results/route.ts:23-59 は成功204、認証失敗401、識別済み transport stale または repository stale 409、その他 repository Error は既存 code と任意の field を付けて503、その他は固定の503。JSON・protocol parse 失敗は400ではなく503。transport の acceptResult は parse 後、credential principal と result を repository に渡し、例外をそのまま伝播する。
- 報告（未検証）: 観察: post-revert route の src/app/api/runner/v1/remote-cancel/post-revert-confirmations/route.ts:20-60 は成功204、認証失敗401、識別済み transport invalid 400、その他503。transport は principal の session/generation 欠落、入力 parse 失敗、入力と principal の runner/session/generation 不一致、confirmation 評価失敗または未 CONFIRMED、binding の runner/project/task 不一致を invalid とする。read/readiness 未設定、handoff 不在・action 不一致・RESULT_RECEIVED 以外は unavailable。JSON 自体の parse 失敗や依存先の任意例外は503。
- 報告（未検証）: 観察: production composition の src/control-server/workflow/finalizer/remote-cancel-production-composition.ts:146-159 は実 repository を接続する。src/control-server/persistence/remote-cancel-handoff-repository.ts:603-654 は operation、task、snapshot、binding、action、sequence、digest、dispatch attempt、claimed runner、claim 期限と repository/runner binding を検査し、保存済み session/generation を使って authority を再確認する。src/control-server/runner-transport/runner-authentication.ts:598-683 では session/generation がない場合の credential-only 検証と、指定時の session/generation 検証が分かれる。内部 authority 補助関数の実装は read scope 外であり、Project membership や失効の全条件はこの調査だけでは確証できない。
- 報告（未検証）: 観察: src/control-server/persistence/remote-cancel-handoff-repository.ts:496-599 は claim 選択、authority/source/dependency 検査、SENT 更新を transaction 内で行う。result の evidence 挿入と recordResult は同ファイル:613-741 の transaction 内で、統合 Revert の reconciliation callback は:742-750 の commit 後に実行される。戻り値化を transaction 内の失敗箇所へ直接移すと、それまでの mutation を commit し得るため、失敗時の throw と rollback を維持する必要がある。claim 後の binding read と command 構築は既に transaction の外にある。
- 報告（未検証）: 提案: transport の acceptPostRevertConfirmation はローカル検証で { outcome: 'INVALID' }、成功時 { outcome: 'ACCEPTED' } を返し、route は前者を既存の code/body で400、後者を204とする。依存先呼び出しの例外は分類せず既存の503へ流す。claim の principal 不備、binding 不整合、無効 TTL、無効化 composition は組み込み Error を投げ、claim の既存503を維持する。入力の検証順、repository read 順、readiness.accept の実行位置は変えない。
- 報告（未検証）: 提案: acceptResult は recordRunnerResult 呼び出しの境界で既存 repository guard により真正の stale のみ捕捉し { outcome: 'STALE' } に変換、成功を { outcome: 'ACCEPTED' } とする。result route はそれぞれ409と204に変換し、非 stale repository Error の既存503 code/detail 分岐と任意例外の固定503を維持する。repository transaction 自体は変更しない。claim の repository stale→PAUSED も既存の境界で維持する。任意の Error の code、message、形状だけを信用しない。
- 報告（未検証）: 未確証: tests/unit/awop-07-12-r6-remote-cancel-transport.test.ts:263-305 は注入した recordRunnerResult が公開 transport factory の stale Error を投げる fixture で、伝播を確認する。production で指定 composition が接続する実 repository は repository stale を発生させ、transport 自身は transport stale を発生させない。これは fixture 固有の互換前提と読めるが、注入可能な port に外部利用者が存在しないことや、依存先が同 factory を動的に呼ばないことは指定 scope から証明できない。提案ではその例外を409として扱う従来挙動は保証できないため、公開 factory を削除する際の明示的な互換性変更として扱う。
- 報告（未検証）: 未確証: repository guard の実装元は指定 scope 外であり、識別済み repository Error の偽装耐性や依存先からその Error が発生する全経路は検証できない。post-revert の依存先が本物の transport invalid Error を投げた場合、現状は400だが提案では503となる。通常 production の発生可能性も、指定範囲だけでは排除できない。
- 報告（未検証）: 直接影響するテスト: tests/unit/awop-07-12-r6-remote-cancel-transport.test.ts:177-197 の unavailable Error assertion と:263-305 の stale factory fixture、tests/unit/auth-server-runtime-owner.test.ts:363-443 の無効化 transport Error assertion を新契約に合わせる。正常 claim、Revert command、result forwarding の同 unit test も戻り値変更に合わせ確認する。
- 報告（未検証）: 専用 DB 最終確認: tests/integration/awop-07-12-r6-remote-cancel-transport.test.ts:238-477 は production bootstrap、並行 claim、stale attempt 409、Close→Delete、duplicate 204、terminal と integrated Revert を対象とする。RUN_DATABASE_INTEGRATION=1 と専用 TEST_DATABASE_URL が必要で、未設定時の skip は成功と扱えない。変更後はこれを専用 DB 上で実行し、認可失効・旧 session/generation・attempt、失敗後の evidence／handoff rollback と重複処理を確認する。提示された統合テストには post-revert confirmation route の呼び出しがなく、400/401/503、偽装・任意依存例外、認可拒否、および rollback の直接検証が具体的な追加候補。
- 報告（未検証）: 根拠要件: requirements/07-conflict-and-gates.md:321-333 は Remote 状態確認まで CANCELING と reservation を維持することを要求する。正式 Ticket AWOP-07-12-R6:63-90 は credential/session/generation/membership/binding、stale attempt、並行 claim と Close→Delete 順序を要求する。requirements/05-local-runner.md:102 は stale Result の拒否を要求する。

## Follow-up

- Repository guard と authority 補助実装、および実際の依存先の呼び出し範囲を追加 read scope として指定し、偽装耐性と transport factory を投げる production 経路の有無を確認する。
- 実装後、専用 Test DB と必須 integration gate で変更後の snapshot を検証する。
