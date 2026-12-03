# migration-source-verdict-020 実行Summary

- Task: migration-source-verdict-020
- Worker: slot-1
- Attempt: bd64e1df-77bb-4ea1-84d3-23fb8afe5ae7
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-30T15:51:04.718Z

## 実行結果

固定版 26d9455 と 81a55d6 のソースを照合した。15ファイルすべてについて入口と対応候補を特定したが、失敗時の副作用と永続化までの比較を完了できていない項目は保留とした。外部接続、実行テスト、ファイル変更は行っていない。

## 変更Path

- なし

## 検証

- git cat-file -t 26d9455; git cat-file -t 81a55d6: 両方とも commit と確認。読み取り時に Git が一時キャッシュを作れない警告を出したが、対象の git show・git grep は結果を返した。
- git show / git grep at 26d9455 and 81a55d6: 旧15ファイル、対応候補の Rust 関数、ルート登録、通常起動の composition、関連する旧テスト呼出元をソースとして確認。実行による検証はしていない。

## Findings

- 報告（未検証）: 1 | 旧試験・ライブラリ限定 | 旧:scripts/load/authenticated-command-result-measurement.ts:239 | 配布:scripts/load/authenticated-command-result-measurement.ts:239、tests/load/database-fair-dispatch-measurement.test.ts:1128 | loopback 限定で認証付き Result または Git operation report を1回送信し、時間・サイズ・HTTP／通信失敗を分類する計測ライブラリ。旧版の呼出元は tests/load にあり、配布版にも同じ TypeScript 計測コードとテスト呼出元が残る。Rust 製品機能としての対応を意味しない。
- 報告（未検証）: 2 | 旧試験・ライブラリ限定 | 旧:scripts/load/authenticated-runner-heartbeat-measurement.ts:144 | 配布:scripts/load/authenticated-runner-heartbeat-measurement.ts:144、tests/load/database-fair-dispatch-measurement.test.ts:616 | loopback 限定で heartbeat を1回送信し、応答サイズ・状態・経過時間と失敗を計測するライブラリ。旧版の呼出元は tests/load にあり、配布版にも TypeScript の計測コードとテスト呼出元が残る。
- 報告（未検証）: 3 | 保留 | 旧:src/app/api/auth/github/callback/route.ts:66 | 配布:crates/awop-control-plane/src/oauth.rs:237、crates/awop-control-plane/src/oauth_login.rs:116、crates/awop-control-plane/src/main.rs:252 | state と binding を検証・消費後に provider error／code を処理し、認証・ユーザー更新・session と CSRF cookie 発行へ進む経路はある。通常起動では OAuth secret が未設定でも start 用 state を構築でき、callback は login 未設定時に state 消費前に失敗する。旧版の同じ設定不備時の依存構築と、旧データ・失敗時の全副作用の比較が未完了。
- 報告（未検証）: 4 | 保留 | 旧:src/app/api/auth/github/start/route.ts:37 | 配布:crates/awop-control-plane/src/oauth.rs:203、crates/awop-control-plane/src/main.rs:252 | state と transaction binding を作成し、binding cookie と GitHub 認可先への302を返す経路があり、通常起動の local_router に接続される。旧 state 保存時の失敗・既存データの扱いと Rust issue の全分岐の照合が必要。
- 報告（未検証）: 5 | 保留 | 旧:src/app/api/auth/logout/route.ts:23 | 配布:crates/awop-control-plane/src/browser.rs:377、crates/awop-control-plane/src/browser.rs:637 | CSRF を確認し、session の失効後に session・CSRF cookie を消す経路が登録される。旧 revoke と Rust lookup_current／失効処理について、期限切れ・既失効・旧 digest の各分岐および store 失敗時の副作用をさらに照合する必要がある。
- 報告（未検証）: 6 | 保留 | 旧:src/app/api/auth/me/route-implementation.ts:81 | 配布:crates/awop-control-plane/src/browser.rs:333、crates/awop-control-plane/src/browser.rs:352 | session 認証、ユーザー読取、表示名の解決、401／503 と no-store 応答に対応する処理がある。旧表示名の全入力境界と旧 session データの認証分岐を照合する必要がある。
- 報告（未検証）: 7 | 対応確認 | 旧:src/app/api/auth/me/route.ts:1 | 配布:crates/awop-control-plane/src/browser.rs:643、crates/awop-control-plane/src/http.rs:163 | 旧ファイルは GET の再公開と動的指定に限られ、配布版は GET /api/auth/me を登録し browser router を通常起動に組み込む。GET の実質的な分岐は項目6で保留。
- 報告（未検証）: 8 | 保留 | 旧:src/app/api/auth/me/runners/[runnerId]/availability/route-implementation.ts:20 | 配布:crates/awop-control-plane/src/browser_availability.rs:46、crates/awop-control-plane/src/browser.rs:533 | 認証付き GET と CSRF 保護 POST があり、所有者・version・setup 状態を確認して意図を変更する。GET の接続・credential・cleanup 判定もある。旧 transaction と配布版の失敗・競合時の全副作用、既存データの境界の照合が必要。
- 報告（未検証）: 9 | 対応確認 | 旧:src/app/api/auth/me/runners/[runnerId]/availability/route.ts:1 | 配布:crates/awop-control-plane/src/browser.rs:645、crates/awop-control-plane/src/http.rs:163 | 旧ファイルは GET／POST の再公開と動的指定に限られ、配布版は同じ2メソッドを登録する。実処理の照合は項目8で保留。
- 報告（未検証）: 10 | 保留 | 旧:src/app/api/auth/me/runners/[runnerId]/route-implementation.ts:17 | 配布:crates/awop-control-plane/src/browser.rs:653、crates/awop-control-plane/src/runner_revocation.rs | session・CSRF を確認し、所有者の runner 削除を呼び、404／204／503 を返す経路はある。旧 removal と Rust remove_for_owner の credential・binding・関連データの失効、および途中失敗時の transaction 副作用を照合する必要がある。
- 報告（未検証）: 11 | 対応確認 | 旧:src/app/api/auth/me/runners/[runnerId]/route.ts:1 | 配布:crates/awop-control-plane/src/browser.rs:639、crates/awop-control-plane/src/http.rs:163 | 旧ファイルは DELETE の再公開と動的指定に限られ、配布版は同ルートの DELETE を登録する。削除処理の照合は項目10で保留。
- 報告（未検証）: 12 | 保留 | 旧:src/app/api/auth/session/activity/route-implementation.ts:15 | 配布:crates/awop-control-plane/src/browser.rs:409、crates/awop-control-plane/src/auth_store.rs | CSRF と session を検証し、activity を更新して期限付き cookie を再発行する経路がある。旧 recordUserOperation と Rust touch の期限計算、競合・期限切れ・更新後の cookie 生成失敗時の副作用を照合する必要がある。
- 報告（未検証）: 13 | 対応確認 | 旧:src/app/api/auth/session/activity/route.ts:6 | 配布:crates/awop-control-plane/src/browser.rs:649、crates/awop-control-plane/src/http.rs:163 | 旧 POST は production dependency を取得して activity 実装へ委譲し、取得失敗を503にする。配布版は browser state を伴う POST として通常 router に接続する。activity 実処理の照合は項目12で保留。
- 報告（未検証）: 14 | 保留 | 旧:src/app/api/invites/[token]/accept/route-implementation.ts:89、src/control-server/invite/invite-acceptance.ts:270 | 配布:crates/awop-control-plane/src/invite_accept.rs:209、crates/awop-control-plane/src/browser_invites.rs:39 | token・CSRF・認証・code を検証し、誤った有効形式の code では試行回数／監査を commit、成功時は membership・invite・監査を transaction 内で更新し、既存 active member は rollback する経路がある。旧 confirmation-code digest と既存データの互換性、失効・競合時の全分岐、および配布版の固定 digest version 1 が旧データを扱えるかの証拠が必要。
- 報告（未検証）: 15 | 対応確認 | 旧:src/app/api/invites/[token]/accept/route.ts:6 | 配布:crates/awop-control-plane/src/browser_invites.rs:39、crates/awop-control-plane/src/http.rs:173 | 旧 POST は production route がなければ unavailable を返し、あれば受諾処理へ委譲する。配布版は POST を acceptance::accept に登録し browser router に組み込む。受諾の実質的な照合は項目14で保留。

## Follow-up

- 保留項目について、旧依存先と Rust の永続化・失効・競合処理を固定版で引き続き照合する。
- 招待の confirmation-code digest version と既存データの互換性を、旧 digest 導出・key resolver・配布版 key 設定のソースで確認する。
