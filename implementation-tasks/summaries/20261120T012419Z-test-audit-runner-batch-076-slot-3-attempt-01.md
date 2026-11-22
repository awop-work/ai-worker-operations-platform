# test-audit-runner-batch-076 実行Summary

- Task: test-audit-runner-batch-076
- Worker: slot-3
- Attempt: 84b92edb-0c84-40ef-89de-deafb2d64348
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-20T01:24:19.959Z

## 実行結果

静的調査。宣言18件、登録されるテスト18件（repository-setup 17、system-certificate-trust 1）。A 15、B 1、U 2、C/D/E/F 0。ループはすべてテスト本体内であり、追加のテスト登録はない。実行条件と価値分類は別軸であり、例えばmacOS限定テストは他OSではskipされるが、そのことだけではDではない。テストは実行していない。

## 変更Path

- なし

## 検証

- 静的閲覧のみ: テスト・ビルド・外部接続は契約に従い未実行。CIへの収集は設定から推定し、実際のCI実行結果は未確認。

## Findings

- 報告（未検証）: 基準: .git/refs/heads/main は ceec19caf5a86c11c8bd5c9709473338aa5586ae で指定baselineと一致。未コミット差分の現時点での有無は確認していない。要件根拠: requirements/05-local-runner.md:46-58, 143-149（credentialとlocal path、保存後の受領同意、手動pause、明示的Repository認可）。
- 報告（未検証）: CI: package.json:15-23 と tsconfig.test.json:1-8 により両ファイルはcompile後unit globに含まれ、.github/workflows/ci.yml:17-19,72-76 はmacOS ARM64で実行する。実行ログは未確認。system-certificate-trustは非DarwinでskipするがCIの通常条件では対象。
- 報告（未検証）: tests/unit/runner-repository-setup.test.ts:47 — A: CATALOG・AUTHORIZE・COMPLETE_SETUPのpayload、shell結果、実ファイルstoreへの保存とlocal path/credentialのbody非混入を同時検出する主要設定フロー。integration/runner-repository-setup.test.ts:13-49は一部重なるが固定payload全体やshell出力を検証しない。
- 報告（未検証）: tests/unit/runner-repository-setup.test.ts:67 — A: 確認なし、CANCEL、CATALOG余分path、注入ownerUserId、未登録を拒否し、通信・保存なし、未登録時のshell終了コード・出力を検証。4入力は内部反復で1ケース。
- 報告（未検証）: tests/unit/runner-repository-setup.test.ts:83 — B: remote不一致、branch欠落、root不一致で不完全となりAUTHORIZEしない。tests/integration/runner-repository-setup.test.ts:51-59が同じ3入力境界を実Gitで検出し、より具体的なエラーとAUTHORIZE数を確認する。反復パラメータはremote、branch、root。
- 報告（未検証）: tests/unit/runner-repository-setup.test.ts:99 — A: foreign/inactive server metadataを拒否しstore未保存。内部の11変種はbindingのrunnerId、ownerUserId、projectId、repositoryId、authorizedByUserId不一致、status DENIED、repositoryStatus DISABLED、runnerBindingStatus DISABLED、runnerStatus REVOKED、repository normalizedRemote不一致、repository status DISABLED。1ケース。
- 報告（未検証）: tests/unit/runner-repository-setup.test.ts:122 — A: 保存失敗は成功・completionを出さず、再試行成功、403拒否とshell出力のpath秘匿を確認。保存と通知の順序・回復に関する複数の観測を含む。
- 報告（未検証）: tests/unit/runner-repository-setup.test.ts:142 — A: AUTHORIZE応答中のrestore generation変更の拒否とshell出力、同一instanceの並行CATALOG拒否を確認。これらは異なる障害を含む1ケース。
- 報告（未検証）: tests/unit/runner-repository-setup.test.ts:167 — A: 空catalog受理、欠落projects、不正projectId、空repository、不正normalizedRemote拒否、shellエラー出力とfetch例外の秘匿を確認。4不正応答は内部反復。redirect拒否は共通fixtureのfetch option検査であり、実redirect自体は発生させていない。
- 報告（未検証）: tests/unit/runner-repository-setup.test.ts:183 — U: injected Response.jsonのhostile arrayに対するサイズ上限、例外、sparse配列の扱いなどを検査。外部JSONを通常parseした場合Proxy/getter/speciesは生成されず、注入可能なfetch境界でこれらを保証する必要性は未確認。nested=false/true、各5種（長さ1001、length例外、has例外、index get例外、getter例外）、変動length、sparse、長さ1000を内部で反復し、1ケース。length読み取り1回は実装詳細の観測も含む。
- 報告（未検証）: tests/unit/runner-repository-setup.test.ts:233 — U: injected配列の順序・remote正規化を確認しつつmap/speciesを呼ばないことを検査。通常JSON由来でないhostile配列の必要性と、順序・正規化に対応する完全な別検査は未確認。projectsとrepositoriesの2配列を内部反復し1ケース。
- 報告（未検証）: tests/unit/runner-repository-setup.test.ts:257 — A: compile済みCLIを子プロセス起動し、未確認stdinを拒否、終了コード・stdout・stderrのpath非露出を検証。関数呼び出しのみの:67とはプロセス境界が異なる。
- 報告（未検証）: tests/unit/runner-repository-setup.test.ts:270 — A: COMPLETE_SETUP通知失敗時のNOTIFICATION_PENDINGと再生成storeからの保存済みconsent確認。バックグラウンド再試行自体は実行していない。
- 報告（未検証）: tests/unit/runner-repository-setup.test.ts:284 — A: 追加Repository設定時のMANUALLY_PAUSED保持、RECONCILE/RESUME非送信を検査し、要件の手動pause保持に対応。
- 報告（未検証）: tests/unit/runner-repository-setup.test.ts:297 — A: consent checkpoint書込失敗でも設定は保存済み、明示的retry必要、completion/reconcile非送信を確認。
- 報告（未検証）: tests/unit/runner-repository-setup.test.ts:307 — A: 保存後のregistration generation変更またはcheckpoint機能欠落で保存済みretry必要、completion非送信、setup consent未記録を確認。missingCheckpoint=false/trueの内部反復で1ケース。
- 報告（未検証）: tests/unit/runner-repository-setup.test.ts:328 — A: authorization responseのbinding/repositoryそれぞれの未知fieldを拒否し、許容optional field一式は受理、拒否時は未保存・completionなしを確認。binding/repositoryの内部反復で1ケース。
- 報告（未検証）: tests/unit/runner-repository-setup.test.ts:352 — A: 最初または認可後の2回目のGit identity検査でremote変更したとき、同じ安全なshell診断と未保存を確認し、AUTHORIZE数が検査位置に対応する。failedInspection=1/2の内部反復で1ケース。
- 報告（未検証）: tests/unit/runner-repository-setup.test.ts:371 — A: stateStoreから信頼できないcode/messageがthrowされた場合、shellは偽装されたcodeを採用せずINPUT_INVALIDのみを出す。
- 報告（未検証）: tests/unit/runner-system-certificate-trust.test.ts:11 — A: macOSでSwift hostを実コンパイルしsynthetic Node実行ファイルのargvを観測、--use-system-caがentrypointより前にあり空白を含むCLI引数を保持することを検査。tests/integration/runner-native-cli-path.test.ts:7-30も同じflagを観測するがPATH/symlink経由で--helpのみ、空白引数の境界が異なるため完全重複とは判定しない。実TLS信頼検証は行わない。

## Follow-up

- Uの2件について、注入可能なfetchが通常JSON以外の配列オブジェクトを返すことを公開契約としてサポートするか確認する。
