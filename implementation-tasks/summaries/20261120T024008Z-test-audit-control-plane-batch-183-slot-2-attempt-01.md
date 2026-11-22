# test-audit-control-plane-batch-183 実行Summary

- Task: test-audit-control-plane-batch-183
- Worker: slot-2
- Attempt: 207da17e-1ba0-498a-bc00-a80ec1e71fc2
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-20T02:40:08.764Z

## 実行結果

静的監査の結果、2ファイルに test() 宣言17箇所、登録時に展開されるケース19件を確認した。主分類は A=10、D=9、B/C/E/F/U=0。Dの9件は重要な回帰検出価値と実行漏れが重なっている。テスト実行・ファイル変更・外部接続は行っていない。

## 変更Path

- なし

## 検証

- 静的読取: 対象2ファイル、package.json、CI workflow、3 tsconfig、compiled test runner、関連実装・統合テスト・要件: 宣言・登録時展開・CI入口を確認。テスト、ビルド、gitコマンドは未実行。

## Findings

- 報告（未検証）: 実行経路: .github/workflows/ci.yml:18-39 の check は npm run check を実行し、package.json:51-53 の build 後に test:run:regular を呼ぶ。scripts/quality/run-compiled-tests.ts:44-61,71-122 は dist 内のコンパイル済み .test.js を収集する。DB Gate 除外は scripts/quality/database-gate-test-paths.ts:11-13,126-154 のとおり integration パスに限られる。
- 報告（未検証）: tests/unit/runner-self-revocation.test.ts は tsconfig.control-plane-tests.json:53-59 に明示され、通常 check の実行対象。成功したCI実行を確認したわけではない。
- 報告（未検証）: tests/unit/runner-task-read-context-conflict.test.ts は tsconfig.control-plane-tests.json:38-160、tsconfig.repository-remaining.json:33-105、tsconfig.repository-maintenance.json:28-38 のコンパイル対象に含まれず、リポジトリ内でファイル名を参照する箇所も見つからなかった。クリーンビルドでは通常CIに登録されないため、その9ケースを D とした。既存 dist に残留成果物がある場合の実際の実行状態は静的には確定できない。Dは価値が低いという判定ではない。
- 報告（未検証）: 要件根拠: requirements/13-decisions.md:34,123 は復元前credentialの拒否とuninstall時のRunner失効確認を要求し、requirements/12-acceptance-scenarios.md:227 は復元時のRunner credential失効を規定する。
- 報告（未検証）: tests/unit/runner-self-revocation.test.ts:45 — A: transactional device verification。正しいcredentialでownerを返し、不正形式・異なるdigest・失効済みを拒否、認証エラーを偽装したインフラ障害をそのまま伝播する。複数境界を1ケースで検査。
- 報告（未検証）: tests/unit/runner-self-revocation.test.ts:61 — A: self-revocation credential decision。正常認証、異常credentialと旧generationの拒否、Runnerとcredential失効後の読み取り専用再認証を検査。
- 報告（未検証）: tests/unit/runner-self-revocation.test.ts:74 — A: strict two-field input。正常値、null・配列・不足・余分なkey・空ID・負数・小数・文字列generation・例外を投げるgetterを検査。これらは1登録ケース内の反復であり、独立の登録ケースではない。
- 報告（未検証）: tests/unit/runner-self-revocation.test.ts:82 — A: unregister成功でbodyなし・no-store・204、Runner/credentials/sessions/bindings/repositoriesの各更新呼出しを検査。更新順序の厳密一致は実装詳細にも依存し、実DBの原子性はこのmockでは証明しない。実DB境界は tests/integration/runner-self-revocation.test.ts:122-149,193-200 が別途検査。
- 報告（未検証）: tests/unit/runner-self-revocation.test.ts:91 — A: cookieのみ、Basic認証、foreign Originで401、余分なbody keyと不正JSONで400、いずれも無更新。headersの3反復は独立登録ではない。
- 報告（未検証）: tests/unit/runner-self-revocation.test.ts:103 — A: Runner不存在と認証owner不一致を401とし無更新。2条件は1登録ケース。
- 報告（未検証）: tests/unit/runner-self-revocation.test.ts:119 — A: active Runnerへの digest、origin、generation、REVOKED、PREPARED、expired、DISABLED の7変種を反復し、それぞれ401・無更新。1登録ケース。tests/integration/runner-self-revocation.test.ts:151-170 はその一部を実DBで検査するが全7変種は同一ではない。
- 報告（未検証）: tests/unit/runner-self-revocation.test.ts:133 — A: 失効済みRunnerの期限切れcredentialによる再送は204・無更新で、通常認証は復活しない。実DBの再送は tests/integration/runner-self-revocation.test.ts:122-149 にあるが、同テストは期限経過条件を明示していない。
- 報告（未検証）: tests/unit/runner-self-revocation.test.ts:145 — A: 失効再送時、live edge 4種類（credential/session/binding/repository binding）とdigest/generation/originの3変種で401・修復書込みなし。計7反復は1登録ケース。実DBでlive edgeの4種類は tests/integration/runner-self-revocation.test.ts:173-190 にもあるが、この登録全体の同一条件をカバーしない。
- 報告（未検証）: tests/unit/runner-self-revocation.test.ts:166 — A: 予期せぬunregister例外とHTTP設定不正の各場合に503・no-store・非公開エラー文字列の非露出を検査。2反復は1登録ケース。不正HTTP設定ではrouteが例外投入前に終了するため、その反復は例外サニタイズを独立に検証していない。
- 報告（未検証）: tests/unit/runner-task-read-context-conflict.test.ts:23 — D（振る舞いの価値A）: 生成名「route preserves 403 from a setup outcome」。ACCESS_DENIEDをHTTP 403へ写像。
- 報告（未検証）: tests/unit/runner-task-read-context-conflict.test.ts:23 — D（振る舞いの価値A）: 生成名「route preserves 404 from a setup outcome」。NOT_FOUNDをHTTP 404へ写像。
- 報告（未検証）: tests/unit/runner-task-read-context-conflict.test.ts:23 — D（振る舞いの価値A）: 生成名「route preserves 409 from a setup outcome」。CONFLICTをHTTP 409へ写像。3ケースはstatus=[403,404,409]で登録時に生成される。
- 報告（未検証）: tests/unit/runner-task-read-context-conflict.test.ts:29 — D（振る舞いの価値A）: TASK_READ_CONTEXTでP2034を2回受けた後に新transactionで再試行し、3回目にACCESS_DENIEDとなること、Serializable指定と試行数3を検査。
- 報告（未検証）: tests/unit/runner-task-read-context-conflict.test.ts:34 — D（振る舞いの価値A）: TASK_READ_CONTEXTのP2034が続く場合、3試行でCONFLICTに打ち切る。
- 報告（未検証）: tests/unit/runner-task-read-context-conflict.test.ts:39 — D（振る舞いの価値A）: 非Prismaの権限エラーは伝播し1試行、AUTHORIZEのP2034はCONFLICTとなり1試行。両条件は1登録ケース。
- 報告（未検証）: tests/unit/runner-task-read-context-conflict.test.ts:48 — D（振る舞いの価値A）: AUTHORIZE中の P2034、P2002、P2010/meta.code=40001 はCONFLICT、P2010/23505とP2028は元の例外を伝播し、各1試行。5反復は1登録ケース。tests/unit/runner-repository-setup.test.ts:184-205 はAUTHORIZEのP2002とrollbackを検査するが、発生箇所と残りのコード群は異なるため登録全体をBとはしない。
- 報告（未検証）: tests/unit/runner-task-read-context-conflict.test.ts:68 — D（振る舞いの価値A）: transaction終了時P2034について (TASK_READ_CONTEXT,2,ACCESS_DENIED,3)、(TASK_READ_CONTEXT,3,CONFLICT,3)、(AUTHORIZE,1,CONFLICT,1) を反復し、試行数とmock状態の未コミットを検査。3反復は1登録ケースで、実DBの原子性を証明しない。
- 報告（未検証）: tests/unit/runner-task-read-context-conflict.test.ts:97 — D（振る舞いの価値A）: FINISHの未知エラー、ROLLBACKまたはRELEASE中のP2034をそのまま伝播し、いずれも再試行しない。phase=[FINISH,ROLLBACK,RELEASE]の3反復は1登録ケース。src/control-server/runner-transport/runner-repository-setup.ts:129-156 はrollback/release完了後のみFINISH phaseとし、FINISH時のP2034だけを変換する。
- 報告（未検証）: 登録数の内訳: self-revocation 10宣言・10登録ケース、task-read-context-conflict 7宣言・9登録ケース。ループ内の入力反復はそれぞれ別test登録ではなく、初期反復で失敗すれば後続の条件は検査されない。
- 報告（未検証）: 比較候補は上記に記載したが、B/Eに必要な同一入力境界・観測結果・故障の一致を登録ケース全体について確認できなかった。Aは重要な境界としての判定であり、リポジトリ全体に他の検出手段が存在しない証明ではない。
- 報告（未検証）: 指定baselineは 926772ffe2e8b13644de942190671860012db6c7。提示された開始時git情報の先頭commitは短縮形926772fで整合するが、現在のHEADや作業差分はこの静的監査では独立確認していない。後続変更の証拠は見つかっていない。

## Follow-up

- 必要なら task-read-context-conflict.test.ts を通常のテストコンパイル対象に含め、クリーンな成果物から9ケースが実際に実行されることを別途検証する。
