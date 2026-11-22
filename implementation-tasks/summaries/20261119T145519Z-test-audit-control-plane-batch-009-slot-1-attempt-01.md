# test-audit-control-plane-batch-009 実行Summary

- Task: test-audit-control-plane-batch-009
- Worker: slot-1
- Attempt: d25df265-1250-40c3-9a35-f6740827e4cc
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-19T14:55:19.949Z

## 実行結果

静的調査による分類。宣言15件、登録されるテストケース15件：A 9、D 5、U 1、B/C/E/F 0。ループ内の反復は追加のテスト登録ではない。DはCIでの未実行を主分類とし、各テストの潜在的な検出価値を別記した。テスト実行・ファイル変更は行っていない。基準commitは指定された926772ffe2e8b13644de942190671860012db6c7であり、現在のHEADは独立に検証していない。

## 変更Path

- なし

## 検証

- 静的読取：対象2ファイル、package.json、tsconfig、CI workflowとdatabase gate登録、compiled-test runner、関連要件: 実施。テスト・コマンドの実行は契約により行っていない。

## Findings

- 報告（未検証）: CI根拠：tsconfig.repository-remaining.json:69,87 が両ファイルをコンパイル対象に含め、package.json:22,43-45,52 と scripts/quality/run-compiled-tests.ts:44-54,71-86,98-125 が生成済みテストを探索する。tsconfig.control-plane-tests.json:168 の除外は別コンパイル対象に関するもので、repository-remaining側の対象化を取り消さない。
- 報告（未検証）: CI根拠：.github/workflows/ci.yml:18-39 のregular checkは RUN_DATABASE_INTEGRATION=0。DBファイルの tests/integration/awop-03-01-request-persistence.test.ts:14,120-125,166-168 はopt-in以外でskipし、opt-in時も専用ローカルDB URLが必要。ワークフローおよび .github/actions 以下で対象ファイル名への登録は見つからなかったため、手動dispatchを含む現行CIのDB gateからも実行されない。ローカルで適切に設定すれば実行可能であり、Dは到達不能なコードを意味しない。in-memory側は同じopt-in条件を持たない。CI成功実績は確認していない。
- 報告（未検証）: tests/integration/awop-03-01-request-api/in-memory-api.test.ts:28 — U — Request reads preserve missing, invalid and unexpected repository failures：3つのreadでnot-found→null、invalid/version conflict→APIエラー、予期しない例外の伝播を検証。API層のエラー変換に価値はあるが、同境界・同故障を検出する代替の有無と公開契約上の独自性を確認できず、A/B/Cを断定しない。
- 報告（未検証）: tests/integration/awop-03-01-request-api/in-memory-api.test.ts:58 — A — Requester can create and read only their pre-approval Request：POST 201、初期状態とサーバー生成ID、GET 200、所有者とversion 0を検証。重要な利用フロー。名前のonlyに対応する他者拒否はこのケース単体ではなく:93で検証。
- 報告（未検証）: tests/integration/awop-03-01-request-api/in-memory-api.test.ts:93 — A — other users, admins, and other Projects receive the same not-found response：別ユーザー、PROJECT_ADMIN、別Projectに共通404とエラー本文を要求し、所有権と存在秘匿の境界を検出。
- 報告（未検証）: tests/integration/awop-03-01-request-api/in-memory-api.test.ts:144 — A — public IDs are server-owned and cross-Project ID guesses have no existence signal：別Projectと不存在の読取を同じ404にし、呼出側指定Request IDを両方400、呼出側指定message IDも400、生成IDの成功を検証。公開入力境界と存在秘匿。
- 報告（未検証）: tests/integration/awop-03-01-request-api/in-memory-api.test.ts:269 — A — PROJECT_VIEW reads remain available when REQUEST_CREATE is disabled：権限変更後もrequestとconversationを読め、conversation mutationは404になることを検証。読取と変更の認可分離。
- 報告（未検証）: tests/integration/awop-03-01-request-api/in-memory-api.test.ts:333 — A — Conversation remains requester-only and does not expose a generic Project list：作成者のmessage追加と履歴全フィールド、および別ユーザーへの404を検証。名前にあるgeneric Project listの不存在自体は直接assertしていない。
- 報告（未検証）: tests/integration/awop-03-01-request-api/in-memory-api.test.ts:401 — A — state changes carry expected Version, stale updates conflict, and withdrawal is terminal：version更新、stale 409、withdraw、終端状態からの2遷移拒否、成功操作のaudit actionを検証。メモリrepositoryを使うためDBでの競合原子性は保証しない。
- 報告（未検証）: tests/integration/awop-03-01-request-api/in-memory-api.test.ts:487 — A — mutations require CSRF and reject unknown body fields：CSRF欠落の403と未知・偽装フィールド入力の400を検証。両方の入力に不正フィールドがあるため、欠落CSRF時に正常bodyでも403となることは単独では検証しない。
- 報告（未検証）: tests/integration/awop-03-01-request-api/in-memory-api.test.ts:524 — A — Browser can start Chat when the configured internal API boundary is present：実validatorを注入した作成成功、メッセージ送信、日本語本文、偽装入力400と権限無効403を検証。conversation routeは通常のharness側であり、同validatorを通したものとは限らない。
- 報告（未検証）: tests/integration/awop-03-01-request-api/in-memory-api.test.ts:560 — A — invalid and throwing internal API validators cannot reach authentication or authorization：validatorの拒否、throw、ok getterのthrowを全て安全な400に変換し、認証・認可呼出しなしを確認。呼出順だけでなく例外詳細を外に出さない公開境界も検証。
- 報告（未検証）: tests/integration/awop-03-01-request-persistence.test.ts:166 — D、潜在価値A — Request and ConversationMessage persist under separate Project+Request scopes：実DBで作成後のrequestとmessageの保存値、version、sequence、一覧を検証。ただし同一ケース内で別Projectを作成して比較はしない。
- 報告（未検証）: tests/integration/awop-03-01-request-persistence.test.ts:226 — D、潜在価値A — state transitions use conditional Version updates and reject stale writes：実DBで遷移後に古いversionを拒否し、保存済みstatus/versionを変更しないことを検証。
- 報告（未検証）: tests/integration/awop-03-01-request-persistence.test.ts:272 — D、潜在価値A — equal-version concurrent transitions have one winner：別Prisma clientの同version並行更新について成功1件・version conflict 1件と最終DB状態を検証。並行実行を意図するが厳密な同時衝突をバリアで強制してはいない。
- 報告（未検証）: tests/integration/awop-03-01-request-persistence.test.ts:326 — D、潜在価値A — Project越境 reads are empty and writes are rejected：別Projectのread null、message一覧空、transitionとappend拒否、message未保存を実DBで検証。
- 報告（未検証）: tests/integration/awop-03-01-request-persistence.test.ts:384 — D、潜在価値A — withdrawal uses withdrawnAt history and cannot return to an approval state：withdrawnAt・元status・versionをDBと返却値で確認し、withdraw後の遷移拒否と状態維持を検証。
- 報告（未検証）: 反復パラメータ：in-memory:28はread/readOwnedConversation/readLatestPendingContractVersion、repository errorはINPUT_INVALID/VERSION_CONFLICT、さらにnot-foundと例外。:93は別ユーザーとPROJECT_ADMIN、別Projectはループ外。:401はwithdraw後のCLARIFYING/APPROVED。:560はinvalid返却/throw/getter throw。これらはいずれも単一test内の反復で、動的test登録は両対象ファイルにない。
- 報告（未検証）: Aは各ケース内の重要な公開契約・認可・利用フローの保護を理由にした評価であり、全リポジトリで代替が存在しないとの網羅的証明ではない。B/Eには同じ入力境界・観測結果・故障を検出する特定の代替が必要なため、未確認の類似テストを根拠に割り当てていない。要件上の位置づけは requirements/03-request-contract.md:70-72 のWeb Chat入口を参照。

## Follow-up

- なし
