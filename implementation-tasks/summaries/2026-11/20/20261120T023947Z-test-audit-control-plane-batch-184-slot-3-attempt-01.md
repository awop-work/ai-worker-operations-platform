# test-audit-control-plane-batch-184 実行Summary

- Task: test-audit-control-plane-batch-184
- Worker: slot-3
- Attempt: 48bf3038-e761-4282-b71d-dda7b06e8537
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-20T02:39:47.742Z

## 実行結果

静的調査: 14 test宣言・14実行時登録ケース（runtime 5、logging 6、repository 3）。主分類 A=12、U=2、B=C=D=E=F=0。実行状態は価値分類と独立しており、repositoryの3ケースはAである一方、現行CIのビルド対象外というD相当の実行上の問題がある。テスト実行やファイル変更はしていない。基準コミットは指定値926772ffe2e8b13644de942190671860012db6c7を使用し、実際のHEADは独立確認できていない。

## 変更Path

- なし

## 検証

- 静的閲覧: 対象3ファイル、package.json、CI workflow、各build tsconfig、compiled test runner、関連実装・要件・統合テスト: 完了。テスト実行・外部接続なし。HEADの独立確認は未実施。

## Findings

- 報告（未検証）: CI経路: .github/workflows/ci.yml:33-39 は npm run check、package.json:22,45,51-53 は対象をコンパイルして通常テストを実行、scripts/quality/run-compiled-tests.ts:44-60,81-86,98-125 はdist配下の対象を検出しDB gate対象を除外する。tsconfig.repository-remaining.json:72-74 にruntimeとloggingが明示されている。条件付きskipもなく、ビルドと先行チェックが成功し除外されなければ通常CIで実行される。実行結果を確認したわけではない。
- 報告（未検証）: CI実行上のD: tests/unit/task-contract-repository-boundaries.test.ts は tsconfig.repository-remaining.json:33-105、tsconfig.control-plane-tests.json:38-160、tsconfig.repository-maintenance.json:28-37 のいずれのincludeにも該当せず、ファイル名参照の検索でもコンパイル対象・importは見つからなかった。クリーンビルドの通常CIでは3宣言すべて未登録。ローカルの古いdistの有無は確認していない。
- 報告（未検証）: tests/unit/runtime-configuration.test.ts:8 — U: CONTROL_SERVER_URLに既に正規化済みのHTTP originを渡し同一値を確認。正規化が必要な入力ではなく、正規化不備を検出できない。単純な有効設定契約としての独自性は未確認。
- 報告（未検証）: tests/unit/runtime-configuration.test.ts:12 — A: APP_BASE_URLとCONTROL_SERVER_URLそれぞれで未設定、空白、資格情報付きURL、不正URL、FTP、path、query、fragmentを拒否し項目別エラーと秘密非露出を確認。2×8=16のループ反復は1テスト登録。src/shared/runtime-configuration.ts:21-42 が対象境界。
- 報告（未検証）: tests/unit/runtime-configuration.test.ts:31 — A: healthの環境読取が例外を投げた場合に500と固定エラーのみを返すことを確認。HTTP境界で予期せぬ内部情報漏洩を検出する（src/app/api/health/route.ts:5-11）。
- 報告（未検証）: tests/unit/runtime-configuration.test.ts:48 — A: healthのAPP_BASE_URL未設定と資格情報付き不正値について500および項目名のみのエラー、有効値について200を確認。ヘルスAPI上の設定診断・漏洩防止を検出。
- 報告（未検証）: tests/unit/runtime-configuration.test.ts:70 — A: 子プロセスでNext設定を実際にimportし、未設定・資格情報付きURLで非ゼロ終了、項目別エラー、秘密非露出、正しいoriginで正常終了を確認。2反復と正常1回は1登録で、healthとは設定起動境界が異なる。
- 報告（未検証）: tests/unit/structured-logging.test.ts:22 — U: schemaVersion、level、event、correlation、プリミティブ属性を確認。テスト名にerror codeがあるが実際には設定も検証もしていない。これらの値保持の契約上の必須性・他テストとの完全な重複は確認できない。
- 報告（未検証）: tests/unit/structured-logging.test.ts:37 — A: apiToken、Cookie、credentialを秘匿しnormalは保持、繰り返しが決定的でシリアライズ結果に元の値がないことを確認。requirements/10-deployment-and-quality.md:81,104 の秘密をLogへ出さない境界に対応。
- 報告（未検証）: tests/unit/structured-logging.test.ts:56 — A: Unix・Windowsローカルパスと長大値をredactし、入れ子payloadの拒否時に内容をエラーへ出さないことを確認。複数の漏洩防止アサーションを含む1登録。
- 報告（未検証）: tests/unit/structured-logging.test.ts:93 — A: 不正level、event内パス、operationId内パスの3反復で例外とパス非露出を確認し、さらに不正JSONの固定エラーを確認。例外型以外の個別理由は検証していない。1登録。
- 報告（未検証）: tests/unit/structured-logging.test.ts:125 — A: 未知のtop-levelキー2種（秘密らしいキー、ローカルパス）について検証失敗、エラーのfieldプロパティ不在、キーと値の非露出を確認。2反復は1登録。
- 報告（未検証）: tests/unit/structured-logging.test.ts:153 — A: sessionIdをcorrelationとして保持し、未知のauthorizationとBearer値を含むcorrelationを拒否してエラーに漏らさない。秘密非露出と相関情報の入力境界を同時に検出。
- 報告（未検証）: tests/unit/task-contract-repository-boundaries.test.ts:54 — A、実行状態D: 未信頼project contextと空version IDをストレージ読取前に拒否し、ストレージ例外を汎用エラーへ変換することを確認。readsカウンタで順序も観測。src/control-server/persistence/task-contract-repository.ts:108-129,235-254,393-397。
- 報告（未検証）: tests/unit/task-contract-repository-boundaries.test.ts:71 — A、実行状態D: mockストレージが別Projectの行を返す異常を永続化不変条件違反として拒否。統合テスト tests/integration/awop-03-04-task-contract-scope-evidence.test.ts:514-524 は通常の別Project検索でnullを確認するもので、異常行返却境界は同じではない。
- 報告（未検証）: tests/unit/task-contract-repository-boundaries.test.ts:80 — A、実行状態D: requester不一致、repository欠落・他Project、evidence欠落・他Projectを各々拒否。書込みmockは到達すれば例外を投げ、その場合期待するscopeエラーと一致しない。ただしwrote()は呼ばれずcommittedWrites()は常に0なので、このカウンタ自体は書込みやDB rollbackを検出しない。実DBの対応事例は tests/integration/awop-03-04-task-contract-scope-evidence.test.ts:529-612 にあるが、mockが他Projectの行を返すケースや欠落を含む全境界の代替とは断定しない。
- 報告（未検証）: B/Eの認定なし: 同一入力境界・観測結果・故障を検出する安定した代替を特定できていない。Fの認定なし: 互換性と動的参照を含めた到達不能性・廃止の証拠がない。テスト内のforループは登録生成ではなく、各宣言内の反復である。

## Follow-up

- repositoryの3ケースをCIで有効化するか、同じ境界を実行中のテストで代替するかを検討する。実DBのトランザクション保証はmockによる判定で代替しない。
- runtimeの正規化テストとlogging schemaテストのUを解消するには、正規化を要する入力およびschemaの正式契約・実行中の代替を照合する。
