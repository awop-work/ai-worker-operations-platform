# test-audit-control-plane-batch-134 実行Summary

- Task: test-audit-control-plane-batch-134
- Worker: slot-3
- Attempt: 7a4bf1a3-dc4a-41c5-b4bb-0aaefea80bd1
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-20T14:38:50.962Z

## 実行結果

静的調査で17宣言・17登録ケースを確認。各ケースの検出内容を列挙したが、対応する他テストとの一意性・重複、および対象要件との照合が十分ではないため、確定分類はすべてUとする。実行やファイル変更は行っていない。

## 変更Path

- なし

## 検証

- 静的確認: 対象5ファイル、package.json、tsconfig.control-plane-tests.json、.github/workflows/ci.yml、scripts/quality/run-compiled-tests.ts、scripts/quality/database-gate-test-paths.ts: 17個の宣言を確認。テスト実行は禁止されているため未実行。要件・代替テストの網羅的照合は未完了。

## Findings

- 報告（未検証）: 件数: 静的なtest宣言17、Node testに登録されるケース17。ループはいずれもtestコールバック内部にあり、追加ケースを登録しない。確定分類 A=0、B=0、C=0、D=0、E=0、F=0、U=17。Uは無価値を意味しない。以下の重要性は観測された内容であり、一意性を確認したという主張ではない。
- 報告（未検証）: CI: .github/workflows/ci.yml:3-5,33-39 はPRと手動実行でnpm run checkを呼び、package.json:43-45,51-53 と tsconfig.control-plane-tests.json:38,69 により対象unitファイルをコンパイルして通常テストに渡す。scripts/quality/run-compiled-tests.ts:44-60,81-85,98-122 が .test.js を再帰収集し、scripts/quality/database-gate-test-paths.ts:11-13,126-151 の除外はintegrationパスに限る。実行条件とテストの価値は別軸であり、静的には通常CI対象だが、実際のCI完了・成功は未確認。
- 報告（未検証）: tests/unit/awop-09-04-c1-i2-human-gate-browser-composition.test.ts:125 — U: Browser compositionのroute key、Human Gate/settingsのfreeze、認証・認可関数の共有、各repository/read/update関数の存在を検証。配線の価値と内部オブジェクト形状への依存を含み、代替配線テストとの比較が必要。
- 報告（未検証）: tests/unit/awop-09-04-c1-i4-human-gate-browser-actor-context.test.ts:113 — U: Session由来userIdをactorContextに出し、攻撃者指定query/header/cookieを採用せず、自分宛gateを先頭にするDTOを確認。認証境界と公開結果に関わる。
- 報告（未検証）: tests/unit/awop-09-04-c1-i4-human-gate-browser-actor-context.test.ts:142 — U: 未認証403および別project 404でactorContext/gatesを出さず、repository listが呼ばれないことを確認。2入力を1ケースにまとめている。
- 報告（未検証）: tests/unit/awop-09-04-c2-i1-project-runner-settings-read-api.test.ts:170 — U: settings GETの200、no-store、project/automation/repositories/runners/distribution投影、旧providers非公開、機密らしいキー非出力、呼出数を確認。
- 報告（未検証）: tests/unit/awop-09-04-c2-i1-project-runner-settings-read-api.test.ts:225 — U: 未認証403、認可拒否403、予期しないquery 400、異なるprojectを返すread結果に対する503と情報非露出を1ケースで確認。
- 報告（未検証）: tests/unit/awop-09-04-c2-i1-project-runner-settings-read-api.test.ts:275 — U: Runner状態の15入力に対する公開200/503とJSONを確認。ループ内パラメータ(status,reconnecting,reconnectStatus→HTTP): (OFFLINE,true,RECONNECT_REQUIRED→200), (AVAILABLE,false,null→200), (PAUSED,false,null→200), (OFFLINE,false,null→503), (OFFLINE,false,RECONNECT_REQUIRED→503), (OFFLINE,true,null→503), (AVAILABLE,true,RECONNECT_REQUIRED→503), (AVAILABLE,true,null→503), (AVAILABLE,false,RECONNECT_REQUIRED→503), (PAUSED,true,RECONNECT_REQUIRED→503), (PAUSED,true,null→503), (PAUSED,false,RECONNECT_REQUIRED→503), (UNKNOWN,false,null→503), (AVAILABLE,0,null→503), (OFFLINE,true,UNKNOWN→503)。
- 報告（未検証）: tests/unit/awop-09-04-c2-i1-project-runner-settings-read-api.test.ts:313 — U: foreign project itemをrepositoriesとrunnersの2入力でserializer例外およびroute 503として拒否。Proxyでproperty descriptor読取順とdistribution未読取も検証するため、安全境界のアサーションとprivateな読取順アサーションが混在。
- 報告（未検証）: tests/unit/awop-09-04-c2-i1-project-runner-settings-read-api.test.ts:349 — U: 配列accessが投げる内部エラーを固定のserializerエラーに変換し、private detailを露出しないことを確認。
- 報告（未検証）: tests/unit/awop-09-04-c2-i1-project-runner-settings-read-api.test.ts:356 — U: 戻り値とrunner itemのfreezeに加え、runnerId空、unsafe displayName、undefined reconnectStatus、余分なproperty、独自prototypeを拒否。ループ内patchは前の4個、prototype入力は別assertで、いずれも追加登録ではない。
- 報告（未検証）: tests/unit/awop-09-04-c2-i1-project-runner-settings-read-api.test.ts:378 — U: 未検証の外部download URLを含むrunner distributionに対して503と固定エラーを確認。
- 報告（未検証）: tests/unit/awop-09-04-c2-i1-project-runner-settings-read-api.test.ts:403 — U: process-owned composition未設定時のproduction GETが503を返すことを確認。production wiringの正常ケースや代替テストとの比較は未完了。
- 報告（未検証）: tests/unit/awop-09-04-c2-i1-project-runner-settings-read-api.test.ts:409 — U: 模擬Prisma transactionでtrusted project scope、保存Map有無とdraftだけの場合のhasAnalysisResult、provider集約とaccountId非露出、偽造projectContext拒否を確認。実DB境界ではない。
- 報告（未検証）: tests/unit/awop-09-04-c2-i1-project-runner-settings-read-api.test.ts:505 — U: ALLOWED認可結果の異なるprojectId、異なるuserId、異なるprojectContext、TASK_EXECUTE、null roleKey、permissionVersion=-1/0.5/MAX_SAFE_INTEGER+1/文字列'4'の9入力で503かつread未実行を確認。ループは1登録ケース内部。
- 報告（未検証）: tests/unit/awop-09-05-c0-i1-dashboard-map-evidence-read.test.ts:299 — U: 模擬Prismaからcurrent map、runner、artifact/evidenceの読取とstale/deleted/unscannedやpendingの非表示、safe summary・rawLog非露出、serializerのuninitialized/draft投影を確認。複数の境界とアサーションを1ケースに含む。
- 報告（未検証）: tests/unit/awop-09-05-c1-i1-dashboard-integration-confirmation-contract.test.ts:113 — U: read結果がWAITING、server-owned候補、必要Evidenceの4コード、taskVersionを返す。requirements/04-workflow.md:226 はEvidenceなしで統合済みにできないことを要求するが、他テストとの重複は未照合。
- 報告（未検証）: tests/unit/awop-09-05-c1-i1-dashboard-integration-confirmation-contract.test.ts:137 — U: taskState=WAITINGとREVIEWの2回の反復で、confirm後のCONFIRMED/DONE遷移・version、公開evidenceからのtaskImpactId除去、およびpersistへのcandidate/evidence/actor/context引渡しを確認。2反復とも1登録ケース。
- 報告（未検証）: tests/unit/awop-09-05-c1-i1-dashboard-integration-confirmation-contract.test.ts:173 — U: stale versionと存在しないEvidenceのエラーコード、エラー形状・identityを確認。名前はwriter前の失敗を主張するが、persist mockには呼出数・throwの検証がなく、writer未呼出を直接検出できない。重要な拒否のassertionと検出できない部分が同居し、ケース全体をDとは断定しない。
- 報告（未検証）: 基準コミット 926772ffe2e8b13644de942190671860012db6c7 は依頼で指定されたもの。提供された開始時git statusは短縮ID 926772fを示すが、今回HEADの完全なIDや作業中の変更は検証できていない。以前の監査分類は参照していない。

## Follow-up

- 対象要件・正式Ticketと、各公開境界における具体的な代替テストを照合し、UをA–Fへ再分類する。特にloop内の個別条件を残す必要性と、設定serializerの内部読取順assertionを分けて評価する。
- HEADの完全IDと現在の差分を読み取り専用で確認し、基準コミットとの一致を確定する。
