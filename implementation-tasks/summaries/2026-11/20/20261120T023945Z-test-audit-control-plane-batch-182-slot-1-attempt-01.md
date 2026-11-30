# test-audit-control-plane-batch-182 実行Summary

- Task: test-audit-control-plane-batch-182
- Worker: slot-1
- Attempt: 206cfb08-cacb-4b6c-845b-1954277d2c14
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-20T02:39:45.088Z

## 実行結果

静的監査: test宣言17件、通常到達時に登録されるruntime testも17件。一次分類はA=16、U=1、B=C=D=E=F=0。ループはすべて各test本体内の入力反復で、追加testを登録しない。分類は削除の承認ではなく、複数アサーションが混在する宣言単位の評価。テスト実行・外部接続・変更はしていない。

## 変更Path

- なし

## 検証

- 静的読取のみ: 両対象ファイル、CI・コンパイル・テスト探索設定、関連要件および関連integration test宣言を確認。テスト・コマンド実行なし。

## Findings

- 報告（未検証）: 実行経路: tsconfig.control-plane-tests.json:53-60 が両unitファイルを明示的にコンパイルし、package.json:43-45,51-53 と scripts/quality/run-compiled-tests.ts:44-60,71-85,98-124 が生成された .test.js を収集してnode --testで起動する。.github/workflows/ci.yml:3-5,18-39 のPRおよび手動実行のcheckで npm run check が使われる。scripts/quality/database-gate-test-paths.ts:11-13,126-151 の除外はintegrationパスに限定され、対象unitは除外されない。両ファイルにskip条件はない。ただしCI成功や実行到達は未確認。実行状態と価値分類は別軸で重なり得るため、CI設定上の到達可能性をAの根拠にはしない。
- 報告（未検証）: 要件根拠: spec側 requirements/05-local-runner.md:46-48,70,147 はRunner認証・削除後の利用停止、解除後の連携失効と再試行、OwnerによるRepository実行許可を規定する。requirements/12-acceptance-scenarios.md:308 は管理者登録だけでは他人のRunnerで実行できないとする。以下のAは観測された境界に基づく暫定的な保持推奨であり、全テスト集合に対する形式的な唯一性証明ではない。
- 報告（未検証）: tests/unit/runner-registration-removal.test.ts:13 — A: revoked登録をread repositoryがowner指定の一覧から除外し、liveのみ返す。模擬findManyによるquery条件と射影の検出であり、実DBの検証ではない。
- 報告（未検証）: tests/unit/runner-registration-removal.test.ts:43 — A: cookieなし401、異なるoriginまたは不正CSRF 403、認証失敗401、全拒否でremove未呼出しを検証する認証・CSRF境界。
- 報告（未検証）: tests/unit/runner-registration-removal.test.ts:63 — A: 認証済みownerとpathのrunnerをremoveへ渡し、2回とも空の204とno-storeを返すHTTP契約。removeは常に成功するstubなので実データの冪等性自体は未検証。
- 報告（未検証）: tests/unit/runner-registration-removal.test.ts:79 — A: 本体内パラメータmissing・foreign・failure。前2者は同じnot-found stubにより404、例外は503、応答本文に詳細を含めない。missingとforeignの実所有権判定はこのテスト単体では行わない。
- 報告（未検証）: tests/unit/runner-registration-removal.test.ts:95 — A: missing・foreignでnot-foundかつ書込みなし、ownerでrunner/credential/session/binding/repository bindingに対象runnerの書込み、既にREVOKEDではrunner更新を省略して成功。delegate順序一致には私的実装詳細も混在し、mock transactionは実際の原子性を証明しない。
- 報告（未検証）: tests/unit/runner-registration-removal.test.ts:130 — A: P2034とP2010/SQLSTATE 40001それぞれの競合を2回受けた後、3回目で成功する再試行。ループは同一test内の2入力。
- 報告（未検証）: tests/unit/runner-registration-removal.test.ts:149 — A: P2010/40001が継続した場合、3回で打ち切り元の例外を伝播する障害回復境界。
- 報告（未検証）: tests/unit/runner-registration-removal.test.ts:162 — A: 一般例外、P2010/23505、SQLSTATE欠落のP2010、P2002/40001を各1回で伝播し、メッセージだけで競合扱いしない。4入力は同一test内。
- 報告（未検証）: tests/unit/runner-repository-setup.test.ts:16 — A: CATALOG・TASK_READ_CONTEXT・AUTHORIZEの正常parse、余分なowner・権限・local path、無効action・selector、null・配列・空objectをSyntaxErrorとして拒否。単一test内で複数入力。
- 報告（未検証）: tests/unit/runner-repository-setup.test.ts:28 — A: bearer欠落・不正で401、不正フィールド・壊れたJSONで400、各no-storeかつsetup未呼出し、正常なcatalogはcredential/authを引き渡し200とJSONを返す。4拒否入力はループ内。
- 報告（未検証）: tests/unit/runner-repository-setup.test.ts:51 — A: CATALOGとAUTHORIZEそれぞれで公開HTTPS設定下の内部HTTPと信用できないforwarded headerでも正常に通し、bearer欠落なら401かつ処理未追加。no-storeも検証する。2入力は単一test。
- 報告（未検証）: tests/unit/runner-repository-setup.test.ts:77 — A: 無効文字列・HTTP・末尾スラッシュ・path・query・fragment・userinfo付きの7種類の公開origin設定を、forwarded headerがあっても503/no-storeの安定エラーとし、setupに到達させない。userinfoの具体値は報告しない。
- 報告（未検証）: tests/unit/runner-repository-setup.test.ts:92 — A: AUTHENTICATION_FAILED/ACCESS_DENIED/NOT_FOUND/CONFLICTをそれぞれ401/403/404/409と対応コードへ変換し、認証風偽装例外、3種のコード風例外、一般例外はいずれも詳細を出さない503/no-storeとする。両ループは4＋5入力であり1 test。
- 報告（未検証）: tests/unit/runner-repository-setup.test.ts:119 — A: membership拒否後の模擬savepoint rollback、認証拒否、偽装認証例外とmembership依存例外の伝播を確認し、模擬commit stateが0であることを検証。実DB rollbackではない。
- 報告（未検証）: tests/unit/runner-repository-setup.test.ts:155 — U: 独立ロードした認証とsetupの組合せで不正credentialがAUTHENTICATION_FAILEDになることを確認。モジュール分離境界の価値はあるが、同一境界を他の安定testが検出するか、別モジュールロードが本番で必要な障害モデルかの証拠は未確認。
- 報告（未検証）: tests/unit/runner-repository-setup.test.ts:169 — A: SAVEPOINT・ROLLBACK・RELEASE・COMMITの各失敗は通常の認証拒否に変換せず元例外を伝播。4入力は1 testで、失敗はmock注入。
- 報告（未検証）: tests/unit/runner-repository-setup.test.ts:184 — A: 初期binding書込み後にrepository bindingの一意競合を起こし、CONFLICTを返して模擬fence・binding状態を0に戻す。実DBでの原子性を証明しない。
- 報告（未検証）: 比較・制約: tests/integration/runner-registration-removal.test.ts:114,162 と tests/integration/runner-repository-setup.test.ts:105,129 は実境界の関連ケースだが、入力・結果・注入障害の完全一致を確認していないためBとは判定しない。実境界保証は維持する。対象はunit testなのでEとはしない。DやFを裏付ける未実行条件・廃止契約の証拠はない。
- 報告（未検証）: 基準commitは依頼で指定された926772ffe2e8b13644de942190671860012db6c7。提供された開始時git状態は同じ短縮commitを示すが、現HEADを独立検証するツールは利用していない。後続変更の証拠は今回の読取では見つかっていない。

## Follow-up

- なし
