# native-error-audit-control-plane-20261102 実行Summary

- Task: native-error-audit-control-plane-20261102
- Worker: slot-1
- Attempt: cf8c6f8f-bad0-41e8-b0b5-835030fd27a2
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-01T17:55:35.506Z

## 実行結果

読み取り専用の調査で、直接 Error に置換できる可能性がある認証境界の2件と、実際に識別・秘匿処理に使われるエラー契約を確認した。ただし候補は広範囲に及び、全候補の呼出元、要件、テスト、SHA256の照合は未完了。以下は完成した網羅的インベントリではなく、確認済みの所見である。

## 変更Path

- なし

## 検証

- rg searches across src and scripts TypeScript/TSX; targeted searches across tests and requirements: src/app 147、src/auth 15、src/control-server 452、src/shared 6、src/instrumentation.ts 1、scripts/database 1、scripts/demo 1、scripts/load 16、scripts/quality 6 のTypeScript/TSXを検索対象とした。new Error、Object.assign、WeakSet、name/code、instanceof、defineErrorFamilyを検索。defineErrorFamilyを含むファイルは209件。検索結果の一部は出力上限で切れ、個別追跡は未完了。
- shasum -a 256 on examined candidate sources: 確認済み候補のハッシュを findings に記載。テストや実装は実行していない。

## Findings

- 報告（未検証）: 【候補・条件付き】src/auth/display-name.ts（SHA256 edc9f5c5d3d6ad7d2d0199ca05bd2f385ba28f09610ecd46e9779f9933bb1fb8）は固定メッセージ、AUTH_DISPLAY_NAME_INVALID、独自name、発行済みidentityを付ける。検索範囲内で本番の isDisplayNameError または同codeの参照は見つからず、src/app/api/auth/me/route-implementation.ts:113 は例外の種類を問わず unavailable 応答に変換する。直接 new Error への置換は候補だが、exportされたfactory/guardとname/codeの利用契約、ログおよび動的参照は未確定。tests/unit/auth-browser-boundary.test.ts:173 と tests/unit/auth-input-validation.test.ts:84 は現行identity・metadataを固定している。対象利用者と契約を確認した後に既存テストを実際の応答と秘匿性の検証へ整理し、認証境界の対象テストと型検査を実行する。
- 報告（未検証）: 【候補・条件付き】src/auth/session-cookie.ts（SHA256 e7ccedf45bdebe4bf044835bf48bb29b2a0febe11d21509f487965205c2b10f6）は固定メッセージ、AUTH_SESSION_COOKIE_INVALID、独自name、発行済みidentityを持つ。検索範囲内で本番の guard/code 参照は見つからず、src/app/api/auth/session/activity/route-implementation.ts:25 では種類を問わず503に変換される。一方、callbackやlogoutにも呼出しがあり、それらの全例外処理と外部観測可能なログは未追跡。直接 Error への置換は全利用経路を確認した後の候補であり、cookie検証と入力値をエラーに含めない性質を維持する。tests/unit/auth-browser-boundary.test.ts:180 と tests/unit/auth-input-validation.test.ts:82 を対象に、既存の認証・cookieテストと型検査で検証する。
- 報告（未検証）: 【維持すべき区別】src/shared/runtime-configuration.ts（SHA256 c6a7bb7ed730b02b82d47b1d1e0b7655a21ad2cde3b6217d83cbca6e8c7955c2）のWeakSet guardはコード一致ではなく発行済みオブジェクトの同一性を判定する。toSafeConfigurationMessageはそのidentityのあるエラーだけのmessageを返し、その他は固定文字列を返す。src/app/api/health/route.ts:14 は結果をHTTP 500のbodyに使うため、無条件のError.message公開への置換は動作と秘匿境界を変える。URL検証内の捕捉構造は簡素化を検討できるが、安全なmessageの由来と外部応答を保持すること。tests/unit/runtime-configuration.test.ts:62以降が異物のmessage非公開とidentityを確認する。requirements/10-deployment-and-quality.md:81,104 は秘密値のログ等への露出を制限する。
- 報告（未検証）: 【維持すべき区別】src/shared/structured-logging.ts（SHA256 5493577ce3708549f27e07136cf4be83c95c2217b79e2f4aa4c3658b92a8abbb）のWeakSetは発行済みvalidation errorだけを通し、未知の例外を固定の安全なエラーに変換する。code/nameを真似た別オブジェクトを受け入れるだけのguardへの置換は同等ではない。tests/unit/structured-logging.test.ts:305以降は偽造・hostile proxyを含むケースと秘匿性を検証する。簡素化を行うなら公開されるmessage、code、fieldと未知の例外のサニタイズを保持し、同テストを実行する。
- 報告（未検証）: 【共有機構・保留】src/shared/error-family.ts（SHA256 81440cb4c9435d0c2761af692c7ffbc16278ff135493c12db4686dc0eb8b4b7e）は各familyにWeakSetを作り、生成したErrorのidentityを判定する。呼出しが多数あるため、上記の個別候補だけから共有機構全体の削除は判断できない。
- 報告（未検証）: 【実際のcode分岐】src/control-server/backup/backup-retention.ts（SHA256 70e1e42ff62502eecbb93466e9107b326f6361ccf2ce7b2b1fc438b3e6e8340d）:749以降は isBackupRestoreError による発行元identity確認の後、error.code により手動復旧必須と整合性失敗を別の保持エラーへ変換する。これはcode比較とidentity確認の両方であり、装飾なしのErrorへの一括置換は分岐を失う。要件 requirements/10-deployment-and-quality.md:134 は復旧途中の失敗時に安全境界を維持するよう求める。対応を検討する場合は実復旧経路と既存の統合テスト、必要な専用DB条件を個別に確認する。
- 報告（未検証）: 【境界の不確実性】package.json は private: true で exports フィールドを持たないが、各モジュールのexportが実行時の他consumerやログから観測されないことまでは証明しない。Browser/RunnerのProtocol契約、動的ロード、残る各familyの本番分岐、テストおよび要件との対応は未確認。

## Follow-up

- 残りの候補について、検索結果を分割して収集し、各生成器・guardの定義、SHA256、本番呼出元、code/name/status/identity、対応要件と既存テストを一覧化する。その結果に基づき削除可能、metadata保持の簡素化、維持、未確定を分類する。
- 実装時には候補ごとに公開応答・ログ・安全な固定メッセージを確認し、関連テスト、変更targetの型検査・lint・git diff --checkを実行する。DBや認可を横断する変更は専用テストDBの必須統合検証を追加する。
