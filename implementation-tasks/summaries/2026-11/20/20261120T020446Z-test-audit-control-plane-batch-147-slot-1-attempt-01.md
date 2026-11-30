# test-audit-control-plane-batch-147 実行Summary

- Task: test-audit-control-plane-batch-147
- Worker: slot-1
- Attempt: 4de2b041-b371-4cf1-838c-142b05f9fcff
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-20T02:04:46.051Z

## 実行結果

読み取り専用の独立監査。対象は32個のトップレベルtest宣言と5個のt.test宣言。静的展開ではトップレベル53件と子55件、計108登録（親6件を除く実行葉102件）。葉の暫定分類はA 100、U 2、B/C/D/E/F 0。Aは観測された重要な境界に基づく保持推奨であり、他ファイル全体との重複不存在は検証できていないため、厳密な一意性を要する分類は未完了。

## 変更Path

- なし

## 検証

- 静的閲覧: 対象テスト全体、CI workflow、package.json、テスト選択・除外ロジック、requirements/03-request-contract.md: ケース展開とCI到達経路を調査。テスト実行は禁止のため未実施。完全な他テスト比較とHEAD確認は未実施。

## Findings

- 報告（未検証）: 共通パスは tests/unit/awop-09-21-c2-request-plan-control.test.ts。以下の :行 はこのファイルを指す。ケース数は静的に登録される見込みであり実行結果ではない。親testは子testの集約で、葉の分類数には含めない。
- 報告（未検証）: CI: .github/workflows/ci.yml:18-39 はPRと手動実行で npm run check を実施し、package.json:43-45,51-53、tsconfig.control-plane-tests.json:69、scripts/quality/run-compiled-tests.ts:44-55,71-125 から本ファイルのコンパイル済みテストを発見する。scripts/quality/database-gate-test-paths.ts:11-13,126-153 の除外対象はintegrationのみ。本ファイルにskip条件は見当たらない。ただし実際のCI通過・到達は未確認。実行状況と価値は別軸であり、実行される予定でも価値が低い可能性、実行されなくても重要な保証である可能性がある。
- 報告（未検証）: 要求根拠: spec/requirements/03-request-contract.md:27-29,70-82 はWeb/CLI共通のRequesterフロー、Runner状態、保存メッセージの明示再送と所有者・世代・権限再確認、古い対応の拒否を要求。以下のAはこれらや認可・stale・冪等・公開エラー・production wiringの各重要境界を根拠とするが、類似テストとの完全な一意性は未証明。
- 報告（未検証）:  :84 A 空の認可済会話がIDLEで、permission読取が行われcommand書込なし。:91 A Runner不在の保存メッセージがUNSENT、retryがWAITING/RUNNER_UNAVAILABLE、書込なし。
- 報告（未検証）:  :104 A 8件: owner、withdrawn、membership、left、role、generation、permission、message。各々readとretryの両メソッドを単一ケース内で試し、nullとcommand書込なしを確認。permission/message以外はpermission読取前の停止も確認。
- 報告（未検証）:  :114 A command永続化失敗時にrejectしprivate failureを漏らさず、模擬transactionはabort・未commit。実DB rollbackの証明ではない。:161 A 4件 binding-missing、binding-replaced、context-missing、context-version。再検証時の変更でretryがnull、command未保存。読取回数の検査も含む。
- 報告（未検証）:  :197 U legacy bridgeにC2 controlがない場合production owner生成が例外。:207 U default compositionがrequestApi.createと3つのC2メソッドを公開。どちらもwiring検査だが維持価値と別テストとの完全な境界一致を検証できず、BやCと断定しない。:224 A MEMBERのreview成功とmembership失効後の認可拒否。:306 A production owner起動で3つのC2メソッドを公開し停止する実composition経路。
- 報告（未検証）:  :541 A WEBとCLIのRequest開始が両方SENT、entryPoint・Requester・versionをcommandに反映。:585 A 8件: offline/RUNNER_OFFLINE、paused/RUNNER_PAUSED、unavailable/RUNNER_UNAVAILABLE、inactive binding/PROJECT_BINDING_UNAVAILABLE の各々 initial textなし・あり。WAITING、適切なreason、送信なし。
- 報告（未検証）:  :612 A 保存済replyのappend stale拒否とretry null、既存メッセージ保持。:629 A append同一key replay、変更payload duplicate拒否、approval replay時の送信commandが1件でversion保持。:725 A 1ケース内の exact、projectId、requestId、actor、operation、contractVersionId、contractVersionNumber、requestVersion、payload を検査し、exactのみREPLAY、他はREJECTED、再送なし。
- 報告（未検証）:  :771 A 4件、goalパラメータは「Inspect the request」、「Inspect\tthe request\r\nPreserve authorization」、「Inspect the request\nPreserve authorization」、「Inspect the request\rPreserve authorization」。goalの厳密保持とタイトル正規化、create/replay、workflowSource受渡し、古いcontractの拒否を各ケースで確認。workflow経路では2回ともCREATEDを期待しており通常経路と異なる。
- 報告（未検証）:  :883 A ローカルplan差分をgraph reader失敗より先にCONFLICTとし、一致時にはreader例外を伝播。:919 親1件、:925 A 子12件。local × [exact replay, explicit task ID, task kind]、repository × [exact replay, explicit task ID, task kind, dependency graph]、create conflict × 同4件、storage failure × [exact replay]。kind正規化、明示・導出ID、scope、依存、衝突、各lookupのreplay/conflictまたはstorage例外伝播を検査し、calls配列などprivate順序も同居。storage failureの名前はexact replayだが実際の期待は例外伝播。
- 報告（未検証）:  :1027 A 重複タスクを依存で識別しID省略・順序変更でreplay、依存変更でconflict。:1068 A proposal外dependencyをINPUT_INVALIDで拒否しcreateなし。:1124 A 1ケース内で仕様reviewの6種拒否コードを対応するRequest Plan分類へ変換し、成功結果はconflict resolverへ渡す。
- 報告（未検証）:  :1186 A 結果再受信時の同一resultIdと古いsessionのSTALEを確認。テスト名のduplicate拒否とは異なり、同一resultIdの再取得を検査する。:1251 A 1ケース内でAPPLIED、STALE、AUTHORIZATION_DENIED、INVALID_OUTCOME、THROWNを展開し、成功commit／失敗rollback、公開分類とprivateエラー秘匿を模擬transactionで確認。
- 報告（未検証）:  :1314 A reapproval要求とRequester以外・明示DENIEDの拒否。:1404 親2件 reviewTaskPlan、requestPlanRevision。:1426 A 子22件は各method × [null, array, denied, wrong user, missing user, wrong project, wrong operation, accessor user, descriptor failure, authorization failure, allowed]。不正判断は拒否してeffectなし、認可例外は伝播、allowedは次のloadまで進む。property descriptorの読取順序assertionも含むが、分類は認可境界に基づく。
- 報告（未検証）:  :1517 親1件、:1537 A 子8件 [null, denied, wrong project, wrong user, wrong operation, descriptor failure, authorization failure, allowed]。表示はAVAILABLEのまま、適切なcanReviewPlanを確認しdescriptor読取順序も検査。:1578 A Requesterと別memberの表示・revision可否、Requesterへの送信、混在assignee時の表示とrevision拒否、送信なしを確認。
- 報告（未検証）:  :1755 A production Runner lookupでbindingなしと不正RequesterをそれぞれRUNNER_UNAVAILABLEとAUTHORIZATION_DENIEDに区別（2入力は1ケース内）。:1787 A Runner不在503と公開エラー、認可拒否403。:1798 A 予約語に一致する無関係なエラーメッセージを誤認可分類せず404/503を返す。:1814 A production authenticationがsessionをroute契約に投影。
- 報告（未検証）:  :1858 親1件、:1869 A 子8件: requestPlanRevision・reviewTaskPlan × [unapproved, other Project, other Request, other Contract]。各々STALE、Runner/書込effectなし、検証読取順序を確認。:1910 親1件、:1918 A 子5件 [Project, Requester, Runner owner, binding Project, binding Runner]。各不一致でAUTHORIZATION_DENIED、メッセージ保存・送信なし。
- 報告（未検証）: 分類集計は実行葉102件: A 100、B 0、C 0、D 0、E 0、F 0、U 2。親6件は子を登録する制御ケースで別集計。B/Eの根拠となる完全一致の代替は提示できず、Fの互換性・動的参照も精査していない。静的分析のみでテストは実行していない。指定baselineからの後続変更の有無はgit履歴を検証できていない。

## Follow-up

- Aの厳密な一意性を確定するには、各重要境界に対する他テストの入力・観測結果・故障を比較し、同等の代替が見つかった場合のみBを割り当てる。
- baseline 926772ffe2e8b13644de942190671860012db6c7 と実際の読取スナップショットの一致を確認する。
