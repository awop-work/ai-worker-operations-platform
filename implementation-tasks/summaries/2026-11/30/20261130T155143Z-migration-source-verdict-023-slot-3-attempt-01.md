# migration-source-verdict-023 実行Summary

- Task: migration-source-verdict-023
- Worker: slot-3
- Attempt: f3bad617-d695-43ee-ae14-45247417b3a0
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-30T15:51:43.292Z

## 実行結果

固定コミット 26d9455 と 81a55d6 のソースを読み取り専用で比較した。15ファイルすべてを記載したが、広い構成・認可処理と一部の失敗分岐は照合が完了していないため、全機能の移植判定は未完了。

## 変更Path

- なし

## 検証

- git rev-parse --verify 26d9455^{commit} / 81a55d6^{commit}、git show、git grep: 両コミットの存在を確認し、指定された旧ファイルと配布側の関連ソースを調査した。テストや製品の実行は行っていない。

## Findings

- 報告（未検証）: 1 | 保留 | 旧:src/auth/auth-input-validation.ts:1 | 配布:crates/awop-control-plane/src/auth.rs:36 | 旧版は識別子・materialの長さ、前後空白、制御文字とenvironment内の空白を検証し、日時の妥当性も検証する。RustのopaqueとHMAC入力検証は文字列条件に対応するが、全呼出元の識別子・日時検証を比較する必要がある。
- 報告（未検証）: 2 | 保留 | 旧:src/auth/csrf.ts:28 | 配布:crates/awop-control-plane/src/auth.rs:99、crates/awop-control-plane/src/browser.rs:274 | 32バイト相当トークン、重複Cookie拒否、定数時間比較、厳密なOrigin一致、Cookie生成・消去がある。BrowserStateから呼ばれるが、旧版の全変更系入口に相当する配布側入口での適用範囲は未照合。
- 報告（未検証）: 3 | 対応確認 | 旧:src/auth/current-user.ts:13 | 配布:crates/awop-control-plane/src/browser.rs:352 | 旧版のuserIdによるdisplayNameとgithubAccountNameの選択読取に対し、配布版get_meは認証後に同じ2列をusersから取得し、欠損・DBエラーを処理する。
- 報告（未検証）: 4 | 対応確認 | 旧:src/auth/display-name.ts:9 | 配布:crates/awop-control-plane/src/browser.rs:333 | 前後空白除去、空値でGitHubアカウント名へfallback、256 UTF-16単位上限と制御文字拒否があり、get_meから呼ばれる。
- 報告（未検証）: 5 | 対応確認 | 旧:src/auth/github-identity.ts:13 | 配布:crates/awop-control-plane/src/oauth_login.rs:145 | GitHub数値IDをキーにユーザーを新規作成し、既存ユーザーのアカウント名を更新する。配布版ではOAuthログイン完了処理から実行する。
- 報告（未検証）: 6 | 保留 | 旧:src/auth/github-oauth.ts:182 | 配布:crates/awop-control-plane/src/oauth.rs:203、crates/awop-control-plane/src/oauth_login.rs:83、crates/awop-control-plane/src/main.rs:252 | 認可開始、token交換、GitHub user取得と入力・応答拒否の処理があり、設定された場合に通常ルーターへ接続される。旧プロバイダーの全入力境界、HTTP応答失敗時の副作用と配布側callbackの完全な比較が必要。
- 報告（未検証）: 7 | 保留 | 旧:src/auth/invite-production-composition.ts:17 | 配布:crates/awop-control-plane/src/browser_invites.rs:129、crates/awop-control-plane/src/main.rs:185 | 旧版は招待発行・再発行・取消、確認コード、受諾時membership作成と監査、配送結果監査を組み立てる。配布版に認可付き招待入口とメール構成があるが、配送失敗後の監査・確認コード発行後送信失敗・受諾トランザクションを各Rust呼出経路まで照合する必要がある。
- 報告（未検証）: 8 | 保留 | 旧:src/auth/oauth-state-store.ts:136 | 配布:crates/awop-control-plane/src/oauth.rs:95 | HMAC digest、5分有効、restore generation、bindingを保存し、消費時に期限・世代不一致をEXPIRED、binding不一致をREVOKED、成功をCONSUMEDにする。callbackはGitHub接続前に消費する。旧版の全入力検証・競合分岐と旧データの取扱いの照合が必要。
- 報告（未検証）: 9 | 保留 | 旧:src/auth/server-bootstrap.ts:2046 | 配布:crates/awop-control-plane/src/main.rs:195、crates/awop-control-plane/src/http.rs:154 | 旧版は認証サーバーの各依存を組み立てる。配布版はBrowser、Runner、OAuthを構成しルーターに接続するが、旧bootstrapの多数の依存・失敗処理との対応表が必要。
- 報告（未検証）: 10 | 保留 | 旧:src/auth/server-production-runtime.ts:888 | 配布:crates/awop-control-plane/src/main.rs:150 | 旧版は本番設定・credential・OAuth・メール等を読みruntime ownerを組み立てる。配布版もDB、credential、メール、OAuthを通常起動で構成するが、各設定の必須条件、無効設定時の失敗と旧分岐の全照合が必要。
- 報告（未検証）: 11 | 保留 | 旧:src/auth/server-runtime-owner.ts:363 | 配布:crates/awop-control-plane/src/main.rs:267、crates/awop-control-plane/src/runtime.rs | 旧版は複数workerの起動、起動失敗時の後始末、停止と状態管理を持つ。配布側通常起動とruntimeの存在は確認したが、各workerの起動接続と部分起動失敗時の停止・後始末の証拠が必要。
- 報告（未検証）: 12 | 保留 | 旧:src/auth/session-cookie.ts:74 | 配布:crates/awop-control-plane/src/auth.rs:340、crates/awop-control-plane/src/browser.rs:319 | session materialの構文・重複Cookie拒否、HttpOnly、SameSite、Secure、早い方の期限、消去処理があり、Browser認証とOAuthログインから使われる。日時と無効設定の旧版全分岐の比較が必要。
- 報告（未検証）: 13 | 保留 | 旧:src/control-server/api/internal-api-auth.ts:497 | 配布:crates/awop-control-plane/src/browser.rs:259、crates/awop-control-plane/src/runner_conversation_context.rs:244 | 旧版はBrowserとRunnerそれぞれの認証・Project Scope判定を入口で行い、失敗時に拒否する。配布版にはBrowser認証と個別Runner認可があるが、旧middlewareの全入口、対象record照合、失効時の拒否が各配布routeへ接続される証拠が必要。
- 報告（未検証）: 14 | 保留 | 旧:src/control-server/authorization/project-authorization.ts:404 | 配布:crates/awop-control-plane/src/browser_roles.rs、crates/awop-control-plane/src/browser_invites.rs:129 | 旧版はsession、membership、role・permissionを再読取して認可し、device ownerのtask実行判定も持つ。配布版は招待等からbrowser_roles::authorizeを呼ぶが、追加role、失効・世代、device owner分岐とDB mutationまでの再確認を比較する必要がある。
- 報告（未検証）: 15 | 保留 | 旧:src/control-server/authorization/project-scope-browser.ts:260 | 配布:crates/awop-control-plane/src/auth.rs:196、crates/awop-control-plane/src/browser_roles.rs、crates/awop-control-plane/src/browser_requests.rs:187 | 旧版は認可結果のuser・project・operation一致とrestore generationを検査し、recordを含めたProject Scope判定に渡す。配布版にはscope比較関数とrouteからの認可呼出があるが、対象recordのproject一致と全失敗分岐の実運用経路を確認する必要がある。

## Follow-up

- 保留項目について、各旧分岐から配布側の通常起動・HTTP入口・DB mutationまで追跡し、特に失敗時の状態変更、監査、旧データ、worker停止を確認する。
