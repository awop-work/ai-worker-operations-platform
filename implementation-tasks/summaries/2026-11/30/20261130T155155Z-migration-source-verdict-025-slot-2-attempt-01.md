# migration-source-verdict-025 実行Summary

- Task: migration-source-verdict-025
- Worker: slot-2
- Attempt: 18e123d0-ee7b-44e5-9dff-5ab14254169a
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-30T15:51:55.027Z

## 実行結果

固定版 26d9455 と 81a55d6 の両方を確認し、15ファイルそれぞれについて旧側の入口と配布Rust側の対応候補を特定した。ただし、全分岐、失敗時の副作用、通常起動からの呼出経路の照合は完了していないため、移植の成否は保留する。ファイル変更や外部接続は行っていない。

## 変更Path

- なし

## 検証

- git rev-parse 26d9455 81a55d6: 両固定版を解決した。
- git show 26d9455:<対象ファイル>、git grep 26d9455/81a55d6: 旧側の公開入口と配布Rust側の対応候補を部分的に調査した。網羅的なソース比較は未完了。

## Findings

- 報告（未検証）: 1 | 保留 | 旧:src/control-server/pairing-exchange.ts:229 | 配布:crates/awop-control-plane/src/runner_registration.rs:81 | 旧版はコード発行、再認証発行、交換、登録・再認証を持つ。配布側に発行と登録・再認証の入口はあるが、拒否時の挙動と呼出経路の一致には双方の分岐比較が必要。
- 報告（未検証）: 2 | 保留 | 旧:src/control-server/persistence/command-outbox/command-result-authorization.ts:269 | 配布:crates/awop-control-plane/src の command result・lease 関連探索 | 旧版はLeaseのProject、Task、Claim、Runner、Session、Restore Generation、状態と期限を検査する。配布側の結果適用入口からDB更新までの対応と拒否時の副作用を確認する必要がある。
- 報告（未検証）: 3 | 保留 | 旧:src/control-server/persistence/invite-repository.ts:493 | 配布:crates/awop-control-plane/src/browser_invites.rs:262 | 旧版は招待の発行、読取、一覧、トークン検索、失効を提供する。配布側には一覧と失効のSQLがあるが、発行・受諾・期限・競合および失敗時副作用の全比較が必要。
- 報告（未検証）: 4 | 保留 | 旧:src/control-server/persistence/membership-repository.ts:621 | 配布:crates/awop-control-plane/src/browser_members.rs:119 | 旧版には一覧と、別入口の作成・変更処理がある。配布側の一覧SQLは確認できるが、作成・変更時の監査とアクセス失効を含む対応確認が必要。
- 報告（未検証）: 5 | 保留 | 旧:src/control-server/persistence/pairing-code-store.ts:458 | 配布:crates/awop-control-plane/src/runner_registration.rs:167 | 旧版は発行、Runner指定発行、消費、登録・再認証を伴う消費を提供する。配布側にコード保存と条件付き消費があるが、失敗時のトランザクションと旧データの分岐を照合する必要がある。
- 報告（未検証）: 6 | 保留 | 旧:src/control-server/persistence/project-settings-read-repository.ts:103 | 配布:crates/awop-control-plane/src/browser_project_settings.rs:116 | 旧版は設定、Personal Runner、Automationの読取モデルを持つ。配布側にRunner設定読取SQLはあるが、各モデルと取得不能時の表現の比較が必要。
- 報告（未検証）: 7 | 保留 | 旧:src/control-server/persistence/project-settings-update-repository.ts:244 | 配布:crates/awop-control-plane/src/browser_project_settings.rs:224 | 旧版は設定更新とバージョン競合・不変条件エラーを扱う。配布側に設定更新の監査メタデータがあるが、設定項目、競合時の更新・監査副作用を比較する必要がある。
- 報告（未検証）: 8 | 保留 | 旧:src/control-server/persistence/repository-ownership/github-branch-verification.ts:37 | 配布:crates/awop-control-plane/src/browser_repository_register.rs:65 | 旧版はGitHub Branch検証を構築し、配布側は登録時にcanonical identityを作りprobe.verifyを呼ぶ。HTTP失敗、Branch・Commit検証、probeの通常起動への接続を比較する必要がある。
- 報告（未検証）: 9 | 保留 | 旧:src/control-server/persistence/repository-ownership/repository-ownership-contract.ts:19 | 配布:crates/awop-control-plane/src/browser_repository_disable.rs:128 | 旧版は所有権の監査、safety理由、競合・直接再割当・Generationなどの失敗契約を定義する。配布側にsafety拒否があるが、各契約と失敗時の監査・状態変更の照合が必要。
- 報告（未検証）: 10 | 保留 | 旧:src/control-server/persistence/repository-ownership/repository-ownership-input.ts:383 | 配布:crates/awop-control-plane/src/browser_repository_register.rs:65 | 旧版はRepository identityを正規化し、配布側もcanonical_identityを呼ぶ。受理形式、拒否条件、他の入力項目の差を実装本体で比較する必要がある。
- 報告（未検証）: 11 | 保留 | 旧:src/control-server/persistence/repository-ownership/repository-ownership-repository.ts:1085 | 配布:crates/awop-control-plane/src/browser_repository_register.rs:134 | 旧版はトランザクション内登録を含む所有権操作を提供し、配布側には登録と別ファイルの無効化がある。所有権競合、safety、監査失敗、ロールバックを入口から更新まで比較する必要がある。
- 報告（未検証）: 12 | 保留 | 旧:src/control-server/persistence/repository-runner-binding-input.ts:57 | 配布:crates/awop-control-plane/src/browser_runner_bindings.rs:280 | 旧版はBinding入力パーサを構築し、配布側に変更入口がある。許容フィールド、識別子、バージョンの各検証分岐を比較する必要がある。
- 報告（未検証）: 13 | 保留 | 旧:src/control-server/persistence/repository-runner-binding-mapping.ts:89 | 配布:crates/awop-control-plane/src/browser_runner_bindings.rs:164 | 旧版はProject、Repository、Runner、Binding等からスナップショットを構成し、配布側にも対象取得とprojectionがある。欠損・不整合行に対する拒否の一致を比較する必要がある。
- 報告（未検証）: 14 | 保留 | 旧:src/control-server/persistence/repository-runner-binding.ts:157 | 配布:crates/awop-control-plane/src/browser_runner_bindings.rs:235 | 旧版はBinding読取、認可、失効を提供し、配布側に読取・変更の入口がある。所有者・状態・バージョン競合、Project単位の失効、失敗時副作用の照合が必要。
- 報告（未検証）: 15 | 保留 | 旧:src/control-server/persistence/role-permission-repository.ts:346 | 配布:crates/awop-control-plane/src/browser_roles.rs:107 | 旧版はRole Permission、追加Role、割当一覧の読取を提供する。配布側には権限参照と追加Role一覧のSQLがあるが、レコード欠損時のデフォルトとProject Scopeの分岐を比較する必要がある。

## Follow-up

- 各保留項目について固定版の実装本体と呼出元を追い、失敗時のDB・監査副作用および通常起動への接続を照合する。
