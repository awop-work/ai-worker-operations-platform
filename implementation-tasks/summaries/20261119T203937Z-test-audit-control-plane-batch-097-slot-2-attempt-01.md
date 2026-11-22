# test-audit-control-plane-batch-097 実行Summary

- Task: test-audit-control-plane-batch-097
- Worker: slot-2
- Attempt: 5ab65a64-2750-4532-b177-201f28b420f8
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-19T20:39:37.270Z

## 実行結果

静的監査: 18個のテスト宣言から最大31 runtimeケース（親1件と子17件を含む）。主分類 A=29、U=2、B=C=D=E=F=0。Aは保持を推奨する重要境界であり、他の全テストとの完全な唯一性を証明したものではない。実行状態と検出価値は別軸であり、CIに登録されていても実際に実行・成功した証拠ではない。テスト・外部接続・ファイル変更は行っていない。指定baseline 926772ffe2e8b13644de942190671860012db6c7との差分は独立確認できていない。

## 変更Path

- なし

## 検証

- 静的読取: 対象3テスト、CI、package.json、compiled test runner、tsconfig、関連要件・正式Ticket: 完了。テスト実行なし。宣言数・最大runtime登録数はソースから算出。

## Findings

- 報告（未検証）: CI: .github/workflows/ci.yml:3-5,33-39 のPR／手動checkは npm run check を呼ぶ。package.json:43-45,51-53、tsconfig.control-plane-tests.json:69、scripts/quality/run-compiled-tests.ts:44-60,80-86,98-125 により3ファイルはコンパイル対象で .test.js として発見される。scripts/quality/database-gate-test-paths.ts:11-13,126-151 の除外はintegrationのみ。成功したビルドと先行チェックを条件とする静的な実行経路であり、実行結果は未確認。
- 報告（未検証）: 根拠要件: spec側 requirements/03-request-contract.md:70-80、requirements/13-decisions.md:117-124,180、implementation-tasks/05-local-runner/tickets/AWOP-05-10-R54-AUTH-runner-authentication-module-boundary.md:34-48 および AWOP-05-10-R55-CHAT-web-chat-runner-delivery.md:33-40。前者は認証モジュール分離と6 route、後者は配送・待機・履歴の冪等性を明記する。
- 報告（未検証）: R54 = tests/unit/awop-05-10-r54-runner-authentication-module-boundary.test.ts。8宣言、親1 + ループ子12 + 固定子5 = 最大18 runtime cases。親が途中で失敗すると後続の子は未登録になり得る。
- 報告（未検証）: R54:63 親「separately loaded Runner routes retain authentication and scope gates」A: 別ロードのreaderは別物で、ownerだけが認証済みprincipalを射影できることを検査し、route子テストを準備する。子の成否にも依存する。
- 報告（未検証）: R54:154 A 各6ケース（path=conversation/claim、conversation/send、conversation/delivery、finalizer/claim、finalizer/delivery、finalizer）: 別ロード境界で有効credentialとsessionを受け入れHTTP 200。共通の入力種別でも6つのroute wiringは別境界。
- 報告（未検証）: R54:157 A 各6ケース（path=conversation/claim、conversation/send、conversation/delivery、finalizer/claim、finalizer/delivery、finalizer）: 各routeが不正credentialをHTTP 401で拒否。
- 報告（未検証）: R54:161 A「Finalizer retains Project Scope denial」: finalizerの403とqueueが渡したauthorizeのDENIED判定を検査。ただしclaim/deliveryのHTTP応答は検査しておらず、scopeInputsの件数だけで各routeの全拒否動作を証明しない。
- 報告（未検証）: R54:169 A「private-brand projection rejects shape forgery and device-only principals」: plain shape、公開Symbol模倣、sessionなし認証をnullとし、偽principalを拒否。
- 報告（未検証）: R54:178 A「routes reject forged capabilities and unavailable projection」: 6 routeそれぞれについてJSON複製の偽capability、projection未提供の両方で401。ループは別登録でなく1テスト内の12 assertion。
- 報告（未検証）: R54:190 A「routes reject null before principal projection」: null認証を各6 routeで401にし、projectionにnullを渡さないことも検査。後者は実装順序だが主目的は認証拒否。
- 報告（未検証）: R54:199 A「current authentication rejects revoked, expired and stale bindings」: credential status/revokedAt/expiry、runner status、sessionのrunner/status/closedAt/generation、current generation、別session/runnerを連続してnull判定する1ケース。各mutation後に復元する。
- 報告（未検証）: R55 = tests/unit/awop-05-10-r55-production-conversation.test.ts。7宣言、ループ展開後10 runtime cases。DB I/Oはfakeであり実DBのatomicityや再起動後の実永続性を証明しない。
- 報告（未検証）: R55:109 A「R55 default production lookup persists an AVAILABLE Runner command and claim reads it」: production compositionでSENT→同一key REPLAY、message/command各1件、session紐付け、CLAIMED payloadと次のEMPTYを検査。fake persistenceである。
- 報告（未検証）: R55:127 A「R55 production lookup saves a PAUSED message without claiming delivery」: PAUSED時WAITING/RUNNER_PAUSED、message1件、command0件。
- 報告（未検証）: R55:127 A「R55 production lookup saves a OFFLINE message without claiming delivery」: OFFLINE時WAITING/RUNNER_OFFLINE、message1件、command0件。
- 報告（未検証）: R55:138 A「R55 an AVAILABLE Runner with an old Session generation waits without queuing」: 現行generationと異なるsessionにWAITING、command0件。
- 報告（未検証）: R55:146 A「R55 QUESTION succeeded Result appears once even after persistence failure and restart」: QUESTIONで旧session・別owner/project拒否、save失敗時履歴不変、再試行でAI返信を一度だけ投影、再生成controlでreplay、競合拒否と履歴アクセス拒否を検査。再生成は同じインメモリ変数を共有しプロセス再起動ではない。
- 報告（未検証）: R55:146 A「R55 ANSWER succeeded Result appears once even after persistence failure and restart」: ANSWER/questionIdでも同じ拒否、回復、AI返信投影・重複防止を検査。実DB／実プロセス再起動ではない。
- 報告（未検証）: R55:223 U「R55 SAFE_STOPPED Result does not create a successful conversation reply」: 2回accept後のRequester message数1のみ検査。Result履歴投影は検査せず、名前にある成功返信不在を直接証明しない。実際の検出価値と同境界の代替は未確定。
- 報告（未検証）: R55:223 U「R55 DUPLICATE Result does not create a successful conversation reply」: payload付きDUPLICATEを2回acceptしRequester message数1を検査するが、成功返信投影の不在は直接確認しない。Uでありassertion全体が無意味とするDの証拠はない。
- 報告（未検証）: R55:255 A「R55 stopped conversation shows a reason once without creating a User message or question」: 重複SAFE_STOPPEDの履歴を1件に集約、利用者向け日本語理由と内部reason code非表示、既存message数を検査。question永続化の非発生は直接検査していない。
- 報告（未検証）: R55:279 A「Web creates an empty Request without starting AI and keeps a stable retry identity」: 2回の同じPOSTで201、同一非空requestId、command/messageなし。fake createのため実DBにおける重複作成防止は未証明。
- 報告（未検証）: R6 = tests/unit/awop-05-10-r6-c0-runner-release-metadata.test.ts。3宣言、3 runtime cases。
- 報告（未検証）: R6:43 A「Runner release Metadata accepts only the exact supported artifact shape」: validのsha256正規化と13の拒否入力を1ケース内で検査。extra、異版URL、ZIP、外部URL、version/path traversal、短い／非hex hash、Intel、旧OS、別Node、unsigned、notarization failure。公開配布境界を守る。
- 報告（未検証）: R6:72 A「Runner release file loading fails closed and never returns file errors」: 未指定、実temp fileのvalid JSON、破損JSON、欠損fileを検査し、失敗時のunavailableを保証する。ファイルI/O自体は実境界だが、同一規則を十分代替する特定unit testを確認していないためEとはしない。
- 報告（未検証）: R6:97 A「project Settings and personal Runner reads share the validated distribution」: 同じvalidated distributionがprojectとowner別設定に投影され、指定なしはunavailable。DB readはfake。
- 報告（未検証）: 重複・廃止: B/Eに必要な同一入力境界・観測結果・故障を満たす具体的代替は確認していない。Fを判断する互換性・動的参照の網羅的証拠もないため指定しない。先行監査分類は使用していない。

## Follow-up

- なし
