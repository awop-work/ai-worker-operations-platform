# migration-source-verdict-022 実行Summary

- Task: migration-source-verdict-022
- Worker: slot-2
- Attempt: 7c75a528-1a3e-456a-b9a2-716cbf5436e4
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-30T15:51:08.255Z

## 実行結果

固定版の主要ルートと通常起動への登録を確認したが、旧実装の全分岐、失敗時の副作用、旧データの扱いまで照合できていない。各項目は未確定の範囲を明記して保留とした。ファイル変更や外部接続は行っていない。

## 変更Path

- なし

## 検証

- git cat-file -t 26d9455; git cat-file -t 81a55d6: 両方がcommitであることを確認。Gitは一時キャッシュを作成できない警告を出したが、読み取りは成功した。
- git showおよびgit grepによる固定版ソースの読み取り: 主要な旧ファイル、Rustのルート、認証・永続化と起動登録を部分的に確認。全分岐の照合は未完了。

## Findings

- 報告（未検証）: 1 | 保留 | 旧:src/app/api/projects/[projectId]/repository-runner-bindings/route.ts:7 | 配布:crates/awop-control-plane/src/browser_runner_bindings.rs:24、http.rs:178 | 旧GET・POSTは依存取得失敗時に503を返す。Rustにも対応ルートと起動登録があるが、旧route-implementationの各認可・更新・失敗分岐との照合が必要。
- 報告（未検証）: 2 | 保留 | 旧:src/app/api/projects/[projectId]/roles/route-implementation.ts:170 | 配布:crates/awop-control-plane/src/browser_roles.rs:159、browser_role_mutations.rs:84 | 旧GETはoperationKeyを認可し、PATCHはCSRF・認証後にrole、additionalRole、leaveを処理しpermission編集を拒否する。Rustにも各入口があるが、権限失効・競合・監査の全分岐の照合が必要。
- 報告（未検証）: 3 | 保留 | 旧:src/app/api/projects/[projectId]/roles/route-input.ts:143 | 配布:crates/awop-control-plane/src/browser_roles.rs:62、browser_role_mutations.rs:26 | 旧は単一query、厳密なmutation形状と識別子・versionを検証する。Rustにも対応検証があるが、各入力境界値と拒否結果の同等性の確認が必要。
- 報告（未検証）: 4 | 保留 | 旧:src/app/api/projects/[projectId]/roles/route-serialization.ts:49 | 配布:crates/awop-control-plane/src/browser_roles.rs:145、browser_role_mutations.rs:67 | 旧は認可拒否・不正入力・競合・安全性拒否・CSRF・unavailableをHTTP応答に変換し、membership等を投影する。Rustにもエラー変換があるが、成功時の全フィールドと各失敗理由の比較が必要。
- 報告（未検証）: 5 | 保留 | 旧:src/app/api/projects/[projectId]/roles/route.ts:1 | 配布:crates/awop-control-plane/src/browser_roles.rs:127、http.rs:177、main.rs:267 | 旧はGET/PATCHを実装から公開する。Rustもルートを通常起動のrouterに登録するが、ハンドラ全体の機能同等性は2〜4の未確認事項に依存する。
- 報告（未検証）: 6 | 保留 | 旧:src/app/api/runner/v1/credentials/route.ts:15 | 配布:crates/awop-control-plane/src/runner_credentials.rs:20、runner_session.rs:228 | 旧はBearerおよびreplacement credentialをlifecycle処理に渡す。Rustにinspect、prepare、finishと資格情報状態更新があるが、旧の全操作・再試行・失敗時の永続化との照合が必要。
- 報告（未検証）: 7 | 保留 | 旧:src/app/api/runner/v1/pairing-codes/route.ts:53 | 配布:crates/awop-control-plane/src/runner_registration.rs:30、:81 | 旧はCSRF、ブラウザセッション、空body、HTTPS originを確認してコード発行する。Rustにもowner routeと発行・保存処理があるが、検証順序、失敗時の副作用、応答の比較が必要。
- 報告（未検証）: 8 | 保留 | 旧:src/app/api/runner/v1/reauthenticate/route.ts:12 | 配布:crates/awop-control-plane/src/runner_registration.rs:227、:265、runner_session.rs:223 | 旧は再認証処理へ委譲し拒否を401、例外を503とする。Rustはコード交換と既存credential失効を実装するが、旧の消費・失効・失敗時transactionを照合する必要がある。
- 報告（未検証）: 9 | 保留 | 旧:src/app/api/runner/v1/reauthentication-codes/route.ts:54 | 配布:crates/awop-control-plane/src/runner_registration.rs:89、:167 | 旧はCSRF、セッションおよびrunner指定を検証して再認証コードを発行する。Rustにも発行処理があるが、所有者・runner状態の全拒否条件と旧データに対する挙動の比較が必要。
- 報告（未検証）: 10 | 保留 | 旧:src/app/api/runner/v1/repository-bindings/route-implementation.ts:15 | 配布:crates/awop-control-plane/src/runner_repository_setup.rs:92、:196、:241 | 旧はHTTPS origin、Bearer、入力を検査してsetup結果を200/401/403/404/409/503に変換する。Rustにも入力・認可・更新があるが、各エラーと失敗時のDB副作用の照合が必要。
- 報告（未検証）: 11 | 保留 | 旧:src/app/api/runner/v1/repository-bindings/route.ts:4 | 配布:crates/awop-control-plane/src/runner_session.rs:215、http.rs:187、main.rs:231 | 旧は依存を組み立てsetupへ委譲し例外時503を返す。Rustもrunner stateが構成された通常起動でルートを登録するが、構成不備時の応答と処理本体は未照合。
- 報告（未検証）: 12 | 保留 | 旧:src/app/api/runner/v1/session/connect/route.ts:21 | 配布:crates/awop-control-plane/src/runner_session.rs:212、:319、:363、:432 | 旧はBearerとbodyをconnectSessionに渡し認証失敗を401とする。Rustにcredential照合と接続保存があるが、再接続、期限切れ、旧世代、競合時の副作用との比較が必要。
- 報告（未検証）: 13 | 保留 | 旧:src/auth/application-session-runtime.ts:24 | 配布:crates/awop-control-plane/src/main.rs:252、oauth_login.rs:116、browser.rs:285 | 旧runtimeはPrisma session store、session service、OAuth state storeを共通設定で組み立てる。Rustにログイン発行とブラウザ認証の起動経路があるが、OAuth stateを含む設定・失敗分岐の対応確認が必要。
- 報告（未検証）: 14 | 保留 | 旧:src/auth/application-session-store.ts:348 | 配布:crates/awop-control-plane/src/auth_store.rs:26、:87、:134、oauth_login.rs:155 | 旧storeはdigest検索、version付きexpire/revoke/touch、restore generationを確認したtransactional rotateを提供する。Rustに検索・失効・touch・発行があるが、旧rotateに相当するtransactionと既存データの取扱いを確認する必要がある。
- 報告（未検証）: 15 | 保留 | 旧:src/auth/application-session.ts:120、:163、:203、:245 | 配布:crates/awop-control-plane/src/auth_store.rs:26、:87、browser.rs:285、oauth_login.rs:116 | 旧は発行、旧restore generationのrevoke、期限切れのexpire、明示操作時のidle更新、絶対期限を維持するrotationを提供する。Rustで発行・認証・失効・touchは確認したが、rotationの呼出元と旧鍵version・旧データの全分岐の証拠が必要。

## Follow-up

- 固定版26d9455の各委譲先と81a55d6の対応関数を、失敗時のDB mutation、旧データ、競合、起動条件まで読み、15項目の保留を解消する。
