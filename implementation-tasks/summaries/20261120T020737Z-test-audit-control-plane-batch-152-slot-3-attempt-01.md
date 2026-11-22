# test-audit-control-plane-batch-152 実行Summary

- Task: test-audit-control-plane-batch-152
- Worker: slot-3
- Attempt: ca3db890-0384-40aa-8d56-fe83e91789ac
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-20T02:07:37.065Z

## 実行結果

読み取り専用の静的監査。対象は15件のtest宣言（decision 11、member removal 4）、ループによる追加test登録はなく、各宣言が1件のテストを登録する。暫定分類はA 12、U 3、B/C/D/E/F 0。Aは対象で観測した重要な境界を示し、リポジトリ全体の厳密な重複不存在まで証明したものではない。CI経由の実行可否と価値の分類は独立しており、実行されることをAの根拠にはしていない。重複や正式要件の網羅的照合が未完了のためpartial。

## 変更Path

- なし

## 検証

- 静的読取: 対象2ファイル、CI workflow、package.json、tsconfig、compiled runner、関連Ticket: 実施。テストやコマンドは実行せず、成功・失敗の実績は未確認。

## Findings

- 報告（未検証）: CI入口: .github/workflows/ci.yml:18-39 のcheckはPRと手動実行で npm run check を起動し、package.json:43-45,51-53 はコンパイル後 regular runnerを使う。tsconfig.control-plane-tests.json:69 のflat globに対し tests/unit/awop-09-22-c5-d1.test.ts:2 はtriple-slash reference、tests/unit/awop-09-23-member-removal.test.ts:1 はimportで対象をコンパイル対象にする。scripts/quality/run-compiled-tests.ts:44-60,81-86,98-122 はdist以下の.test.jsを発見・実行し、database-gate-test-paths.ts:11-13,126-151 の除外はintegrationに限定される。実行実績ではなく静的な条件判定。
- 報告（未検証）: CIでの登録回数に注意: member-removal本体はコンパイル済みtestファイルとして直接発見され、さらにflat wrapperにもimportされるため、通常のNode testファイル分離では4件が各2回登録・実行される見込み。decisionのflat wrapperはreferenceのみなので実行importを追加しない。したがって対象の論理ケース15件に対し通常CIの想定実行は19件（decision 11 + member 8）；実行による確認はしていない。同じテストの二重実行は独立した代替テストではなくBにはしない。
- 報告（未検証）: tests/unit/awop-09-22-c5-d1/task-decision-answer.test.ts:50 — A: verified principalの正常投影と、runnerId空、ownerUserId空白入り、sessionId未定義、generation負数・小数・NaN・安全整数超過を拒否。7反復は単一test内のassertionであり7登録ではない。
- 報告（未検証）: tests/unit/awop-09-22-c5-d1/task-decision-answer.test.ts:78 — A: 正規通知の受理、operationId/userId/projectId/taskId/executionId/runnerId/runnerBindingId/sessionIdの各不一致とclient不一致の拒否、部分通知のnullを確認。8反復は登録ではない。
- 報告（未検証）: tests/unit/awop-09-22-c5-d1/task-decision-answer.test.ts:96 — A: 模擬transactionで同一通知再送を受け入れ、projectId/taskId/executionId/decisionOperationId/notificationId/userId/runnerId/runnerBindingId/runnerSessionId/restoreGeneration/client/decisionKind/choicesの13変更を拒否しcreate回数0を確認。DBの並行性や実transactionの原子性は検証しない。
- 報告（未検証）: tests/unit/awop-09-22-c5-d1/task-decision-answer.test.ts:129 — A: mutation入力にrequestとprincipalを渡し、ACCEPTEDの全envelope identityおよびWAITINGを照合。これは結果整形と待機状態の確認で、実際に自動再開が発生しないDB検証ではない。
- 報告（未検証）: tests/unit/awop-09-22-c5-d1/task-decision-answer.test.ts:163 — A: mutationのINVALID_CHOICE拒否を完全な型付きREJECTED envelopeへ保持する。テスト名のdenied choice全般ではなくこの拒否結果の変換を検証する。
- 報告（未検証）: tests/unit/awop-09-22-c5-d1/task-decision-answer.test.ts:192 — A: HTTP POSTでBearer materialとrunnerId/sessionId/restoreGenerationを認証portに渡し、200とACCEPTEDを確認。実認証はmockであり失効判定の実装を直接検証しない。
- 報告（未検証）: tests/unit/awop-09-22-c5-d1/task-decision-answer.test.ts:229 — A: 不正bodyが400、認証port例外が503になるHTTP境界を確認。例外はstale generationの実認証ではなくmockの一般例外。
- 報告（未検証）: tests/unit/awop-09-22-c5-d1/task-decision-answer.test.ts:259 — A: 認証null時401・公開エラーと回答mutation呼出し0を確認するfail-closed境界。
- 報告（未検証）: tests/unit/awop-09-22-c5-d1/task-decision-answer.test.ts:273 — U: 不正ownerUserIdなら回答0回、空resultIdなら回答1回でともに503と公開errorを返す。2反復は1登録。前者は認証境界、後者は副作用後の結果生成失敗を含むが、他テストとの完全な重複・契約重要度を未確定。
- 報告（未検証）: tests/unit/awop-09-22-c5-d1/task-decision-answer.test.ts:298 — A: 同Session回答済みのresume許可、別Session未回答の許可、同Session未回答・非Decision待機のSESSION_ID_REUSED拒否を単一ケースで検証。
- 報告（未検証）: tests/unit/awop-09-22-c5-d1/task-decision-answer.test.ts:348 — A: execution validatorに実identityを含むfixtureを渡し、同Session回答済みVALID、未回答SESSION_ID_REUSEDを比較。identity不一致自体の各変異はこのテストでは検証しない。
- 報告（未検証）: tests/unit/awop-09-23-member-removal/project-member-removal.test.ts:49 — A: 自己削除のSELF_REJECTEDと永続化呼出し0を確認する認可・安全境界。
- 報告（未検証）: tests/unit/awop-09-23-member-removal/project-member-removal.test.ts:71 — A: ACCEPTEDに加えactorIdとauthorizedActorId、target user、membership/project version、確認名がatomic leave portへ渡ることを確認。実DB内での再認可・原子性は検証しない。
- 報告（未検証）: tests/unit/awop-09-23-member-removal/project-member-removal.test.ts:92 — U: mockされたMEMBERSHIP_VERSION_CONFLICTをVERSION_CONFLICT拒否へ変換する。名称と異なりDB無変更を直接確認しておらず、他の同一境界・同一障害を扱うテストの有無を確定できていない。
- 報告（未検証）: tests/unit/awop-09-23-member-removal/project-member-removal.test.ts:110 — U: PARTICIPANT_NAME_MISMATCH→同名拒否、ALREADY_LEFT→DUPLICATE_REQUESTの2パラメータを単一test内で検証する。2つのエラー変換の代替と契約重要度は未確定。
- 報告（未検証）: 正式Ticket implementation-tasks/09-interface-and-artifacts/tickets/AWOP-09-22-C5-D1-control-task-decision-resume.md:32-38,63-67 は本人・session・再送・明示再開と自動許可／自動再開をしないことを要求。対象のunitはそれぞれの一部のみを観測する。tests/integration/awop-09-23-member-removal/member-removal.test.ts:123-145 は実DB構成の別境界であり、同一入力・故障・結果の代替とはまだ確認できないためB/Eには使わない。
- 報告（未検証）: Fは動的参照や互換性を含め陳腐化を確認できず0。DはCI上不実行の根拠なしとして0。基準commitは依頼で示された926772ffe2e8b13644de942190671860012db6c7であり、現在HEADの独立確認は利用可能な読み取りツールでは行っていない。

## Follow-up

- Aの一意性を確定するため、対象境界ごとの既存unit/integrationテストと正式要件を追加照合する。特にU 3件の同一入力・結果・障害を実際に検出する独立代替を確認する。
- 必要であれば別途許可された環境で通常CIのケース数とmember-removal二重実行を実測し、baseline HEADを独立確認する。
