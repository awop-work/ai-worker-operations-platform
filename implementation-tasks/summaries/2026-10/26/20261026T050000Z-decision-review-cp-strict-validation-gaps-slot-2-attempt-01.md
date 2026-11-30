# decision-review-cp-strict-validation-gaps 実行Summary

- Task: decision-review-cp-strict-validation-gaps
- Worker: slot-2
- Attempt: 228e2e46-b089-45a9-ae74-07752dc6806c
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-10-26T05:00:00.522Z

## 実行結果

Principalの2件はテスト内の実認証fixtureで修正可能。回復Controllerの1件は現行実装が欠落しており、C2の前提不足としてstrict検証を阻害する。変更・実行検証は行っていない。

## 変更Path

- なし

## 検証

- shasum -a 256（契約記載の4対象ファイル）: 4件とも契約記載値と一致。
- rgによるSource参照検索、git log／ls-tree／worktree metadata確認: 現行Source、CPの参照可能な履歴と登録Worktreeの履歴、およびspec履歴で回復Controllerの実装を確認できなかった。別Checkoutの内容は開いていない。
- 対象テスト・認証・Transport・設定・正式Ticket・一次要件の静的照合: 以下の所有境界と修正案を確認。compile、import実行、テスト、DB接続は契約に従い未実行。

## Findings

- 報告（未検証）: 【観察：TS2307】control-plane:tests/integration/awop-04-13-result-continuation.test.ts:3の依存先は存在しない。createTaskWorkflowRecoveryControllerのSource定義、代替実装、WAITING_FOR_STOPのSource実装も検索で見つからない。HEADにも同じ未解決importがあり、git log -Sで現れる47bd5fa／cc9e7d0／4899441の対象はテストだけだった。今回の構造整理による改名・移動と判断できる証拠はない。
- 報告（未検証）: 【所有】spec:implementation-tasks/04-workflow/tickets/AWOP-04-13-C2-recovery-controller.md:34は欠落Moduleを明記し、:55–77はTimeout、停止確認、復帰Transaction、通常起動接続を未完了としている。C1-result-continuation.md:162は復旧実装を対象外とする。C3-checkpoint-receipt-persistence.md:38は停止済みResultと現在認可に基づくReceipt保存を所有する。requirements/04-workflow.md:81、:198、05-local-runner.md:96、:125、07-conflict-and-gates.md:266がこの分担の根拠となる。
- 報告（未検証）: 【回復の修正判断】既存blocker-recovery.ts:9は副作用のない判断、timeout-retry-policy.ts:288は評価APIであり、Controllerの代替にはならない。auth/server-runtime-owner.ts:753のpollもResult／Finalizer続行用。したがってimport修正だけで直せる正規実装は特定できない。C2の現行Source／採用revisionが必要であり、新規復旧実装を今回のrefactoring修正へ混ぜない。過去のattempt／dist成功記載は現行実装の証明にならない。
- 報告（未検証）: 【保持する回復テスト】result-continuation.test.ts:502は期限切れHELD Leaseでの通常Result拒否、safe-stop再送冪等性、変更Result拒否、Lease解放、Reservation保持、WAITING、Execution非増加を検証する。:692は直接／Safety QueueとReceipt確認可否の4組合せ、改変拒否、Metadata件数を検証する。Controller呼出しは両方の準備に必要。stub、alias、dist import、ケース削除、手動WAITING設定への置換ではこの前提不足を解消したことにできない。両ケースを残し、C2待ちとして扱う。
- 報告（未検証）: 【観察：TS2741×2】tests/unit/awop-09-22-c1/control-command-claim.test.ts:15の同じ無印objectが:84／:122へ渡る。前者は正式CLI payload・schemaVersion・再計算digest、後者はunexpected metadataによるTASK_TRANSPORT_UNAVAILABLEを検証している。偽造Principal拒否ケースではない。Principal型はrunner-authentication.ts:77の非公開brandを要求する一方、task-transport.ts:491の局所guardは形状検査なので、型消去後の成功だけでは認証済みfixtureを証明できない。
- 報告（未検証）: 【提案：限定fixture修正】書込み候補は上記control-command-claim.test.tsだけ。各テスト内のhelperで実createRunnerAuthentication(...).verifyRequest(...)からPrincipalを取得する。認証入力の構成はtests/unit/awop-05-10-r54-runner-authentication-module-boundary.test.ts:32–60、正規発行経路はtests/fixtures/task-workflow-continuity.ts:164–181に根拠がある。R54のPrisma型castはコピーせず、実PrismaClientの4読取delegateをt.mock.methodで置換する。合成credential／鍵は実行時生成し実HMAC照合を通す。新規依存、Source変更、brand公開、成功を返す偽issuer、unsafe assertionは不要。
- 報告（未検証）: 【境界・優先順位】2テストの既存assertionを保持する。task-transport.ts:1068のPrincipal検査→request解析→identity照合→Outbox→payload検証の順序と、:931の拒否コードを変えない。brandの検査先はreadAuthenticatedRunnerProjectScopePrincipal(value: unknown)。R54テスト:166以降の形状偽造／Symbol.for偽造／認証bridge拒否を保持し、現在のエラーWeakSet registryとisTaskTransportError判定も変更しない。
- 報告（未検証）: 【検証の手配】fixture修正後は両unitケースと既存認証境界ケースを含むstrict compile、対象runtime、限定Lint／diff確認を行う。C2解決後に両safe-stopケースを専用Test DBで実行し、C2自身の起動・競合・rollback検証と分けて受け入れる。既存tsconfigの明示includeには今回の2対象ファイルがなく、compiled runnerはemit済み.test.jsだけを発見するため、69-rootの入力manifestで両対象と必須ケースの保持を確認する必要がある。
- 報告（未検証）: 【未確認】c7e0157eの69 roots／732 inputs、3診断、runtime 200 passは提供された報告であり再現していない。noEmitOnError=falseは診断付きemitを許すだけでstrict成功にはならない。静的missing importはskip判定前のModule読込にも影響し、RUN_DATABASE_INTEGRATION未設定のskipもDB成功ではない。同一最終Snapshotでstrict終了コード0と必要な非skip結果が揃うまでFinalizer16を合格扱いできない。

## Follow-up

- C2について、正式Scope内の現行Controller Sourceと採用revisionの提示、または未実装前提としての扱いを確定する必要がある。履歴メモだけによる復元は支持できない。
- Principal修正を進める場合の候補Scopeはtests/unit/awop-09-22-c1/control-command-claim.test.tsのみ。最終検証には69-root入力manifestと同一Snapshotのstrict結果が必要。
